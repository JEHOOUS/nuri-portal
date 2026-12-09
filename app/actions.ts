'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireCompany, requireUser } from '@/lib/data';
import { LICENSES } from '@/lib/licenses';
import { CONSENT_ITEMS, CONSENT_VERSION } from '@/lib/consent';
import type { ActionResult } from '@/components/ActionForm';

const PLANS = ['basic', 'standard', 'premium'] as const;

/* ---------- 고객 ---------- */

export async function saveConsent(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase, user } = await requireUser({ skipConsent: true });
  const rows = CONSENT_ITEMS.map((i) => ({ user_id: user.id, item: i.id, version: CONSENT_VERSION, agreed: form.get(i.id) === 'on' }));
  const missing = CONSENT_ITEMS.filter((i) => i.required && !rows.find((r) => r.item === i.id)?.agreed);
  if (missing.length) return { error: `필수 항목에 동의해 주세요: ${missing.map((m) => m.title).join(', ')}` };
  const { error } = await supabase.from('consents').insert(rows);
  if (error) return { error: '동의 내용을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  redirect('/portal');
}

export async function joinCompany(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireUser();
  const code = String(form.get('code') || '').trim();
  if (!/^[A-Za-z0-9]{8}$/.test(code)) return { error: '초대 코드는 영문과 숫자 8자리입니다.' };
  const { error } = await supabase.rpc('join_company', { code });
  if (error) return { error: '코드를 찾지 못했습니다. 담당 컨설턴트에게 받은 코드를 다시 확인해 주세요.' };
  redirect('/portal');
}

export async function sendInquiry(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase, company, user } = await requireCompany();
  const body = String(form.get('body') || '').trim();
  if (!body) return { error: '문의 내용을 적어 주세요.' };
  if (body.length > 2000) return { error: '2,000자 이내로 적어 주세요.' };
  const { error } = await supabase.from('inquiries').insert({ company_id: company.id, user_id: user.id, body });
  if (error) return { error: '문의를 보내지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  revalidatePath('/portal');
  return { ok: '담당 컨설턴트에게 문의를 보냈습니다. 답변은 이 화면과 연락처로 드립니다.' };
}

export async function requestPlan(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase, company, user } = await requireCompany();
  const plan = String(form.get('plan'));
  if (!PLANS.includes(plan as (typeof PLANS)[number])) return { error: '플랜을 다시 골라 주세요.' };
  const { data: open } = await supabase.from('plan_requests').select('id').eq('company_id', company.id).eq('status', 'open').limit(1);
  if (open?.length) return { ok: '이미 접수된 신청이 있습니다. 담당 컨설턴트가 곧 견적을 보내 드립니다.' };
  const { error } = await supabase.from('plan_requests').insert({ company_id: company.id, user_id: user.id, plan });
  if (error) return { error: '신청하지 못했습니다. 잠시 후 다시 시도해 주세요.' };
  return { ok: '신청했습니다. 담당 컨설턴트가 견적과 계약서를 보내 드립니다.' };
}

/* ---------- 컨설턴트 ---------- */

async function requireStaff() {
  const ctx = await requireUser();
  if (ctx.profile?.role !== 'staff' && ctx.profile?.role !== 'admin') redirect('/portal');
  return ctx;
}

export async function createCompany(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireStaff();
  const name = String(form.get('name') || '').trim();
  if (!name) return { error: '상호를 적어 주세요.' };
  const kind = form.get('kind') === 'ind' ? 'ind' : 'corp';
  const fiscal_end = Math.min(12, Math.max(1, Number(form.get('fiscal_end')) || 12));
  const type = String(form.get('license') || '');
  const reg_date = String(form.get('reg_date') || '') || null;
  const { data, error } = await supabase
    .from('companies')
    .insert({ name, biz_no: String(form.get('biz_no') || '') || null, ceo: String(form.get('ceo') || '') || null, kind, fiscal_end })
    .select('id, invite_code')
    .single();
  if (error || !data) return { error: '고객사를 만들지 못했습니다.' };
  if (LICENSES.some((l) => l.id === type)) await supabase.from('licenses').insert({ company_id: data.id, type, reg_date });
  revalidatePath('/staff');
  return { ok: `${name}을(를) 만들었습니다. 고객에게 초대 코드 ${data.invite_code}를 알려 주세요.` };
}

export async function addDocRequest(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireStaff();
  const company_id = String(form.get('company_id') || '');
  const title = String(form.get('title') || '').trim();
  if (!company_id || !title) return { error: '고객사와 서류 이름을 적어 주세요.' };
  const { error } = await supabase.from('document_requests').insert({
    company_id,
    title,
    purpose: String(form.get('purpose') || '') || null,
    due_date: String(form.get('due_date') || '') || null,
    note: String(form.get('note') || '') || null,
  });
  if (error) return { error: '서류 요청을 만들지 못했습니다.' };
  revalidatePath('/staff');
  return { ok: '고객 서류함에 요청을 추가했습니다.' };
}

export async function reviewDoc(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireStaff();
  const id = String(form.get('id'));
  const decision = form.get('decision') === 'approve' ? 'approved' : 'rejected';
  const reason = String(form.get('reason') || '').trim();
  if (decision === 'rejected' && !reason) return { error: '반려 사유를 적어 주세요. 고객에게 그대로 보입니다.' };
  const { error } = await supabase
    .from('document_requests')
    .update({ status: decision, reject_reason: decision === 'rejected' ? reason : null, reviewed_at: new Date().toISOString() })
    .eq('id', id);
  if (error) return { error: '처리하지 못했습니다.' };
  revalidatePath('/staff');
  return { ok: decision === 'approved' ? '승인했습니다.' : '반려했습니다.' };
}

export async function answerInquiry(_: ActionResult, form: FormData): Promise<ActionResult> {
  const { supabase } = await requireStaff();
  const answer = String(form.get('answer') || '').trim();
  if (!answer) return { error: '답변을 적어 주세요.' };
  const { error } = await supabase.from('inquiries').update({ answer, status: 'answered' }).eq('id', String(form.get('id')));
  if (error) return { error: '답변을 저장하지 못했습니다.' };
  revalidatePath('/staff');
  return { ok: '답변을 저장했습니다.' };
}
