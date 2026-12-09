-- 누리 고객 포털 초기 스키마
-- Supabase SQL Editor 에서 그대로 실행하거나 `supabase db push` 로 적용합니다.
-- 모든 테이블은 RLS(행 단위 접근 제어)를 켜고, 고객은 자기 회사 데이터만, 컨설턴트(staff)는 전체를 봅니다.

create extension if not exists pgcrypto;

-- 사용자 프로필 (auth.users 와 1:1)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer','staff','admin')),
  display_name text,
  phone text,
  consultant_code text unique,          -- 컨설턴트만: 누리01 ~ 누리24
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 고객사
create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  biz_no text,
  ceo text,
  kind text not null default 'corp' check (kind in ('corp','ind')),
  fiscal_end smallint not null default 12 check (fiscal_end between 1 and 12),
  consultant_id uuid references public.profiles(id),
  plan text check (plan in ('basic','standard','premium')),
  invite_code text not null unique default upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),
  memo text,
  created_at timestamptz not null default now()
);

-- 고객 계정과 회사 연결 (한 회사에 담당자 여러 명 가능)
create table public.company_members (
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (company_id, user_id)
);

-- 보유 면허
create table public.licenses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  type text not null check (type in ('pro','arch','civil','cb','elec','ict','fire')),
  reg_no text,
  reg_date date,
  created_at timestamptz not null default now()
);

-- 실질자본 진단 (컨설턴트가 확정해 published=true 로 공개해야 고객에게 보임)
create table public.diagnoses (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  base_date date not null,
  assets bigint not null,
  liabilities bigint not null,
  bad_assets bigint not null default 0,
  real_capital bigint generated always as (assets - liabilities - bad_assets) stored,
  required_capital bigint not null,
  items jsonb not null default '[]',    -- [{name, amount, deducted}]
  summary text,
  published boolean not null default false,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

-- 서류 요청과 제출
create table public.document_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  title text not null,
  note text,
  purpose text,                          -- 예: 2027 시공능력평가
  due_date date,
  status text not null default 'needed' check (status in ('needed','submitted','approved','rejected')),
  reject_reason text,
  file_path text,                        -- storage: documents/{company_id}/{request_id}/{file}
  file_name text,
  submitted_at timestamptz,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- 문의
create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id),
  body text not null check (char_length(body) between 1 and 2000),
  status text not null default 'open' check (status in ('open','answered','closed')),
  answer text,
  created_at timestamptz not null default now()
);

-- 관리 플랜 신청
create table public.plan_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id),
  plan text not null check (plan in ('basic','standard','premium')),
  status text not null default 'open' check (status in ('open','quoted','contracted','closed')),
  created_at timestamptz not null default now()
);

create index on public.licenses(company_id);
create index on public.diagnoses(company_id, base_date desc);
create index on public.document_requests(company_id, status);
create index on public.inquiries(company_id, created_at desc);
create index on public.companies(consultant_id);

-- ---------- 도우미 함수 ----------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('staff','admin') and active);
$$;

create or replace function public.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from company_members where company_id = cid and user_id = auth.uid());
$$;

-- 가입 시 프로필 자동 생성
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, display_name, phone)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'nickname', split_part(coalesce(new.email,''),'@',1)), new.phone)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 컨설턴트 자동 배정: 담당 고객사가 가장 적은 활성 컨설턴트에게 배정
create or replace function public.assign_consultant() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.consultant_id is null then
    select p.id into new.consultant_id
    from profiles p
    left join companies c on c.consultant_id = p.id
    where p.role in ('staff','admin') and p.active and p.consultant_code is not null
    group by p.id, p.consultant_code
    order by count(c.id), p.consultant_code
    limit 1;
  end if;
  return new;
end $$;
create trigger companies_assign before insert on public.companies
  for each row execute function public.assign_consultant();

-- 초대 코드로 회사에 연결 (고객이 처음 로그인한 뒤 1회)
create or replace function public.join_company(code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into cid from companies where invite_code = upper(trim(code));
  if cid is null then raise exception 'invalid code'; end if;
  insert into company_members (company_id, user_id) values (cid, auth.uid()) on conflict do nothing;
  return cid;
end $$;
revoke all on function public.join_company(text) from public, anon;
grant execute on function public.join_company(text) to authenticated;

-- 고객이 서류를 제출하면 상태만 바꿀 수 있게 하는 함수 (다른 칸은 못 바꿈)
create or replace function public.submit_document(req uuid, path text, fname text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update document_requests
     set status = 'submitted', file_path = path, file_name = fname, submitted_at = now(), reject_reason = null
   where id = req
     and is_member(company_id)
     and status in ('needed','rejected')
     and path like company_id::text || '/' || req::text || '/%';
  if not found then raise exception 'cannot submit'; end if;
end $$;
revoke all on function public.submit_document(uuid,text,text) from public, anon;
grant execute on function public.submit_document(uuid,text,text) to authenticated;

-- 로그인한 사용자에게 표 접근 권한을 줍니다. 실제로 볼 수 있는 행은 아래 RLS 정책이 정합니다.
-- (프로젝트 생성 시 "Grant API access to new tables automatically"를 꺼도 동작하도록 명시)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on function public.is_staff() to authenticated;
grant execute on function public.is_member(uuid) to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.licenses enable row level security;
alter table public.diagnoses enable row level security;
alter table public.document_requests enable row level security;
alter table public.inquiries enable row level security;
alter table public.plan_requests enable row level security;

-- 프로필: 본인 것과(이름·전화만 수정) 담당 컨설턴트 이름 보기, staff 는 전체
create policy profiles_self_read on public.profiles for select using (
  id = auth.uid() or is_staff()
  or exists (select 1 from companies c join company_members m on m.company_id = c.id
             where m.user_id = auth.uid() and c.consultant_id = profiles.id)
);
create policy profiles_staff_write on public.profiles for update using (is_staff()) with check (is_staff());

create policy companies_read on public.companies for select using (is_staff() or is_member(id));
create policy companies_staff on public.companies for all using (is_staff()) with check (is_staff());

create policy members_read on public.company_members for select using (is_staff() or user_id = auth.uid());
create policy members_staff on public.company_members for all using (is_staff()) with check (is_staff());

create policy licenses_read on public.licenses for select using (is_staff() or is_member(company_id));
create policy licenses_staff on public.licenses for all using (is_staff()) with check (is_staff());

create policy diag_read on public.diagnoses for select using (is_staff() or (published and is_member(company_id)));
create policy diag_staff on public.diagnoses for all using (is_staff()) with check (is_staff());

create policy docs_read on public.document_requests for select using (is_staff() or is_member(company_id));
create policy docs_staff on public.document_requests for all using (is_staff()) with check (is_staff());

create policy inq_read on public.inquiries for select using (is_staff() or is_member(company_id));
create policy inq_insert on public.inquiries for insert with check (is_member(company_id) and user_id = auth.uid() and status = 'open' and answer is null);
create policy inq_staff on public.inquiries for update using (is_staff()) with check (is_staff());

create policy plan_read on public.plan_requests for select using (is_staff() or is_member(company_id));
create policy plan_insert on public.plan_requests for insert with check (is_member(company_id) and user_id = auth.uid() and status = 'open');
create policy plan_staff on public.plan_requests for update using (is_staff()) with check (is_staff());

-- ---------- 파일 저장소 ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 20971520)
on conflict (id) do nothing;

-- 경로 첫 폴더 = company_id. 고객은 자기 회사 폴더에만 올리고 읽음, staff 는 전체.
create policy docs_obj_read on storage.objects for select using (
  bucket_id = 'documents' and (is_staff() or is_member(((storage.foldername(name))[1])::uuid))
);
create policy docs_obj_insert on storage.objects for insert with check (
  bucket_id = 'documents' and (is_staff() or is_member(((storage.foldername(name))[1])::uuid))
);
create policy docs_obj_staff_delete on storage.objects for delete using (bucket_id = 'documents' and is_staff());
