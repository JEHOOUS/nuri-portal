-- 개인정보 동의 기록
-- 고객이 첫 로그인 때 동의한 항목과 문서 버전을 남깁니다. 처리방침이 바뀌면 새 버전으로 다시 동의받습니다.
-- 한 번 남긴 기록은 고치거나 지울 수 없습니다(증빙용).

create table public.consents (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  item text not null check (item in ('privacy_collect','privacy_outsource','privacy_overseas','terms','marketing')),
  version text not null,
  agreed boolean not null,
  created_at timestamptz not null default now()
);
create index on public.consents(user_id, version);

grant select, insert on public.consents to authenticated;
grant usage on sequence public.consents_id_seq to authenticated;

alter table public.consents enable row level security;

create policy consents_read on public.consents for select using (user_id = auth.uid() or is_staff());
create policy consents_insert on public.consents for insert with check (user_id = auth.uid());
