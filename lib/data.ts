import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';
import { CONSENT_VERSION, missingRequired } from './consent';

export type Company = {
  id: string;
  name: string;
  kind: 'corp' | 'ind';
  fiscal_end: number;
  plan: string | null;
  consultant_id: string | null;
  invite_code: string;
};
export type License = { id: string; company_id: string; type: string; reg_no: string | null; reg_date: string | null };
export type DocRequest = {
  id: string;
  company_id: string;
  title: string;
  note: string | null;
  purpose: string | null;
  due_date: string | null;
  status: 'needed' | 'submitted' | 'approved' | 'rejected';
  reject_reason: string | null;
  file_name: string | null;
  submitted_at: string | null;
};
export type Diagnosis = {
  id: string;
  base_date: string;
  assets: number;
  liabilities: number;
  bad_assets: number;
  real_capital: number;
  required_capital: number;
  items: { name: string; amount: number; deducted: boolean }[];
  summary: string | null;
};
export type Profile = { id: string; role: 'customer' | 'staff' | 'admin'; display_name: string | null; consultant_code: string | null };

/**
 * 로그인한 사용자와 프로필. 로그인하지 않았으면 로그인 화면으로 보냅니다.
 * 고객이 현재 버전의 필수 개인정보 동의를 하지 않았으면 동의 화면으로 보냅니다(동의 화면 자신은 skipConsent).
 */
export async function requireUser(opts: { skipConsent?: boolean } = {}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { data: profile } = await supabase.from('profiles').select('id, role, display_name, consultant_code').eq('id', user.id).single<Profile>();
  if (!opts.skipConsent && profile?.role === 'customer') {
    const { data: rows } = await supabase.from('consents').select('item, version, agreed').eq('user_id', user.id).eq('version', CONSENT_VERSION);
    if (missingRequired(rows ?? []).length) redirect('/consent');
  }
  return { supabase, user, profile };
}

/** 고객이 연결된 회사. 아직 없으면 초대 코드 입력 화면으로 보냅니다. */
export async function requireCompany() {
  const ctx = await requireUser();
  if (ctx.profile?.role !== 'customer') redirect('/staff');
  const { data: member } = await ctx.supabase.from('company_members').select('company_id').eq('user_id', ctx.user.id).limit(1).maybeSingle();
  if (!member) redirect('/join');
  const { data: company } = await ctx.supabase.from('companies').select('id, name, kind, fiscal_end, plan, consultant_id, invite_code').eq('id', member.company_id).single<Company>();
  if (!company) redirect('/join');
  return { ...ctx, company };
}
