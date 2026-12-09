import { redirect } from 'next/navigation';
import ActionForm from '@/components/ActionForm';
import { addDocRequest, answerInquiry, createCompany, reviewDoc } from '../actions';
import { requireUser } from '@/lib/data';
import { LICENSES, licenseName, upcomingEvents, todayKST, ddayLabel } from '@/lib/licenses';

type Row = {
  id: string;
  name: string;
  invite_code: string;
  fiscal_end: number;
  plan: string | null;
  consultant: { consultant_code: string | null } | null;
  licenses: { type: string; reg_date: string | null }[];
};

export default async function StaffPage() {
  const { supabase, profile } = await requireUser();
  if (profile?.role !== 'staff' && profile?.role !== 'admin') redirect('/portal');
  const today = todayKST();

  const [{ data: companies }, { data: subs }, { data: inq }, { data: plans }] = await Promise.all([
    supabase.from('companies').select('id, name, invite_code, fiscal_end, plan, consultant:profiles!companies_consultant_id_fkey(consultant_code), licenses(type, reg_date)').order('name').returns<Row[]>(),
    supabase.from('document_requests').select('id, title, file_name, file_path, submitted_at, company:companies(name)').eq('status', 'submitted').order('submitted_at'),
    supabase.from('inquiries').select('id, body, created_at, company:companies(name)').eq('status', 'open').order('created_at'),
    supabase.from('plan_requests').select('id, plan, created_at, company:companies(name)').eq('status', 'open').order('created_at'),
  ]);

  const paths = (subs ?? []).map((s) => s.file_path).filter(Boolean) as string[];
  const signed = paths.length ? (await supabase.storage.from('documents').createSignedUrls(paths, 600)).data ?? [] : [];
  const urlOf = (p: string | null) => signed.find((s) => s.path === p)?.signedUrl;
  const nameOf = (c: unknown) => (c as { name?: string } | null)?.name ?? '';

  const soon = (companies ?? [])
    .flatMap((c) => upcomingEvents({ fiscalEnd: c.fiscal_end, licenses: c.licenses.map((l) => ({ type: l.type, regDate: l.reg_date })) }, today, 30, 0).map((e) => ({ ...e, company: c.name, cons: c.consultant?.consultant_code })))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <main className="staffwrap">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>컨설턴트 업무</h1>
        <form action="/auth/signout" method="post">
          <button className="btn sm" type="submit">
            로그아웃
          </button>
        </form>
      </div>
      <p className="sub">
        {profile.consultant_code ?? ''} · {today} · 검토 대기 서류 {subs?.length ?? 0}건, 미답변 문의 {inq?.length ?? 0}건, 플랜 신청 {plans?.length ?? 0}건
      </p>

      <h2>30일 이내 기한</h2>
      {soon.length ? (
        <div className="scroll">
          <table>
            <thead>
              <tr><th>날짜</th><th>고객사</th><th>일정</th><th>담당</th></tr>
            </thead>
            <tbody>
              {soon.map((e) => (
                <tr key={e.company + e.ruleId + e.date}>
                  <td style={{ whiteSpace: 'nowrap' }}>{e.date} · {ddayLabel(e.dday)}</td>
                  <td>{e.company}</td>
                  <td>{e.name}</td>
                  <td>{e.cons ?? '미배정'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">30일 이내 기한이 없습니다.</p>
      )}

      <h2>제출된 서류 검토</h2>
      {subs?.length ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {subs.map((s) => (
            <div className="box" key={s.id}>
              <b>{nameOf(s.company)}</b> · {s.title}
              <div style={{ fontSize: 14, color: 'var(--mute)' }}>
                {s.file_name} · {s.submitted_at?.slice(0, 16).replace('T', ' ')}{' '}
                {urlOf(s.file_path) && (
                  <a href={urlOf(s.file_path)} target="_blank" rel="noopener noreferrer">
                    파일 열기 (10분간 유효)
                  </a>
                )}
              </div>
              {/* 승인과 반려를 따로 보냅니다. 한 폼의 두 버튼 값(submitter)은 서버 액션에 전달되지 않을 수 있습니다. */}
              <div className="row">
                <ActionForm action={reviewDoc}>
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <button className="btn sm pri" type="submit">승인</button>
                </ActionForm>
                <ActionForm action={reviewDoc} className="row" >
                  <input type="hidden" name="id" value={s.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <input name="reason" placeholder="반려 사유 (고객에게 보입니다)" aria-label="반려 사유" style={{ flex: 1, minWidth: '14em' }} />
                  <button className="btn sm danger" type="submit">반려</button>
                </ActionForm>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">검토할 서류가 없습니다.</p>
      )}

      <h2>문의</h2>
      {inq?.length ? (
        <div style={{ display: 'grid', gap: 12 }}>
          {inq.map((q) => (
            <div className="box" key={q.id}>
              <b>{nameOf(q.company)}</b> · {q.created_at.slice(0, 10)}
              <p style={{ margin: '6px 0' }}>{q.body}</p>
              <ActionForm action={answerInquiry} className="row">
                <input type="hidden" name="id" value={q.id} />
                <input name="answer" placeholder="답변" style={{ flex: 1, minWidth: '14em' }} required />
                <button className="btn sm pri" type="submit">답변 저장</button>
              </ActionForm>
            </div>
          ))}
        </div>
      ) : (
        <p className="empty">미답변 문의가 없습니다.</p>
      )}

      {plans?.length ? (
        <>
          <h2>관리 플랜 신청</h2>
          <ul>
            {plans.map((p) => (
              <li key={p.id}>
                {nameOf(p.company)} · {p.plan} · {p.created_at.slice(0, 10)}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2>고객사</h2>
      <div className="scroll">
        <table>
          <thead>
            <tr><th>상호</th><th>면허</th><th>담당</th><th>플랜</th><th>초대 코드</th></tr>
          </thead>
          <tbody>
            {(companies ?? []).map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.licenses.map((l) => licenseName(l.type)).join(', ') || '—'}</td>
                <td>{c.consultant?.consultant_code ?? '미배정'}</td>
                <td>{c.plan ?? '—'}</td>
                <td><code>{c.invite_code}</code></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid2">
        <ActionForm action={createCompany} className="box">
          <div className="h">고객사 추가 (담당 컨설턴트는 자동 배정)</div>
          <div className="fields">
            <label className="f">상호<input name="name" required /></label>
            <label className="f">사업자등록번호<input name="biz_no" /></label>
            <label className="f">대표자<input name="ceo" /></label>
            <label className="f">형태<select name="kind"><option value="corp">법인</option><option value="ind">개인</option></select></label>
            <label className="f">결산월<input name="fiscal_end" type="number" min={1} max={12} defaultValue={12} /></label>
            <label className="f">면허<select name="license">{LICENSES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
            <label className="f">면허 등록일<input name="reg_date" type="date" /></label>
          </div>
          <button className="btn pri" type="submit" style={{ marginTop: 12 }}>만들기</button>
        </ActionForm>

        <ActionForm action={addDocRequest} className="box">
          <div className="h">서류 요청 추가</div>
          <div className="fields">
            <label className="f">고객사<select name="company_id" required>{(companies ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="f">서류 이름<input name="title" required placeholder="2026년 결산 재무제표" /></label>
            <label className="f">용도<input name="purpose" placeholder="2027 시공능력평가" /></label>
            <label className="f">기한<input name="due_date" type="date" /></label>
            <label className="f">안내<input name="note" placeholder="법인세 신고 후 확정본" /></label>
          </div>
          <button className="btn pri" type="submit" style={{ marginTop: 12 }}>요청하기</button>
        </ActionForm>
      </div>
    </main>
  );
}
