import Link from 'next/link';
import ActionForm from '@/components/ActionForm';
import { sendInquiry } from '../actions';
import { requireCompany, type DocRequest, type Diagnosis, type License } from '@/lib/data';
import { upcomingEvents, todayKST, koDate, ddayLabel, licenseName, won } from '@/lib/licenses';

export default async function PortalHome() {
  const { supabase, company } = await requireCompany();
  const today = todayKST();
  const [{ data: lics }, { data: docs }, { data: diags }, { data: cons }, { data: inq }] = await Promise.all([
    supabase.from('licenses').select('id, company_id, type, reg_no, reg_date').eq('company_id', company.id).returns<License[]>(),
    supabase.from('document_requests').select('*').eq('company_id', company.id).in('status', ['needed', 'rejected']).order('due_date', { ascending: true, nullsFirst: false }).returns<DocRequest[]>(),
    supabase.from('diagnoses').select('*').eq('company_id', company.id).eq('published', true).order('base_date', { ascending: false }).limit(1).returns<Diagnosis[]>(),
    company.consultant_id
      ? supabase.from('profiles').select('display_name, consultant_code').eq('id', company.consultant_id).maybeSingle()
      : Promise.resolve({ data: null }),
    supabase.from('inquiries').select('id, body, answer, status, created_at').eq('company_id', company.id).order('created_at', { ascending: false }).limit(3),
  ]);

  const events = upcomingEvents({ fiscalEnd: company.fiscal_end, licenses: (lics ?? []).map((l) => ({ type: l.type, regDate: l.reg_date })) }, today).filter((e) => e.dday >= 0);
  const next = events[0];
  const diag = diags?.[0];
  const short = diag ? diag.required_capital - diag.real_capital : 0;
  const todo = docs ?? [];

  return (
    <>
      <h1>대표님, 안녕하세요</h1>
      <p className="sub">
        {koDate(today)} 기준 · {company.name}
      </p>

      {next ? (
        <div className="next">
          <div className="d">{ddayLabel(next.dday)}</div>
          <div className="k">다음 기한 · {koDate(next.date)}</div>
          <div className="t">{next.name}</div>
          <div className="m">
            준비 서류: {next.docs}
            {todo.length > 0 && (
              <>
                {' '}
                <Link href="/portal/documents" style={{ color: '#111', fontWeight: 700 }}>
                  서류 {todo.length}건 남음 →
                </Link>
              </>
            )}
          </div>
        </div>
      ) : (
        <p className="empty">등록된 면허가 없어 기한을 계산할 수 없습니다. 담당 컨설턴트가 면허 정보를 입력하면 여기에 표시됩니다.</p>
      )}

      <div className="grid2">
        <div className="box">
          <div className="h">보유 면허</div>
          {(lics ?? []).map((l) => (
            <div className="plate" key={l.id}>
              <div>
                <b>{licenseName(l.type)}</b>
                <div style={{ fontSize: 13, color: 'var(--mute)' }}>{l.reg_date ? `${koDate(l.reg_date)} 등록` : '등록일 미입력'}</div>
              </div>
              <span className="pill ok">유지 중</span>
            </div>
          ))}
          {events.slice(1, 3).map((e) => (
            <p key={e.ruleId + e.date} style={{ fontSize: 14, margin: '6px 0 0' }}>
              {e.name}: {koDate(e.date)} ({ddayLabel(e.dday)})
            </p>
          ))}
        </div>
        <div className="box">
          <div className="h">최근 실질자본 진단{diag ? ` · ${koDate(diag.base_date)} 기준` : ''}</div>
          {diag ? (
            <>
              <p className={`big${short > 0 ? ' no' : ''}`}>{short > 0 ? `${won(short)} 부족` : '기준 충족'}</p>
              <p style={{ fontSize: 14, margin: 0 }}>
                실질자본 {won(diag.real_capital)} / 기준 {won(diag.required_capital)}
              </p>
              <Link className="btn sm" href="/portal/diagnosis" style={{ marginTop: 10 }}>
                진단 내용 보기
              </Link>
            </>
          ) : (
            <p style={{ fontSize: 14, margin: 0 }}>아직 공개된 진단이 없습니다. 결산 후 담당 컨설턴트가 진단 결과를 올려 드립니다.</p>
          )}
        </div>
      </div>

      <h2>할 일</h2>
      {todo.length ? (
        <ul className="todo">
          {todo.slice(0, 5).map((d, i) => (
            <li key={d.id} className={d.status === 'rejected' ? 'rej' : 'need'}>
              <span className="n">{i + 1}</span>
              <div>
                {d.status === 'rejected' ? `${d.title} 다시 올리기` : `${d.title} 올리기`}
                <small>{d.status === 'rejected' ? `반려: ${d.reject_reason ?? ''}` : d.due_date ? `${koDate(d.due_date)}까지` : d.purpose ?? ''}</small>
              </div>
              <Link className={`btn sm${d.status === 'rejected' ? '' : ' pri'}`} href="/portal/documents">
                올리기
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">지금 올려야 할 서류가 없습니다.</p>
      )}

      <h2>담당 컨설턴트</h2>
      <div className="box cons">
        <div className="av">{cons?.consultant_code?.replace('누리', '') ?? '—'}</div>
        <div style={{ flex: 1 }}>
          <b>{cons ? `${cons.consultant_code ?? ''} ${cons.display_name ?? ''}`.trim() : '배정 중'}</b>
          <div style={{ fontSize: 14, color: 'var(--mute)' }}>평일 9시~18시에 답변합니다</div>
        </div>
      </div>
      <ActionForm action={sendInquiry}>
        <label className="f" htmlFor="body" style={{ marginTop: 14 }}>
          문의하기
          <textarea id="body" name="body" rows={3} maxLength={2000} placeholder="궁금한 점을 적어 주세요" required />
        </label>
        <button className="btn pri" type="submit" style={{ marginTop: 10 }}>
          보내기
        </button>
      </ActionForm>
      {(inq ?? []).length > 0 && (
        <ul className="todo" style={{ marginTop: 16 }}>
          {(inq ?? []).map((q) => (
            <li key={q.id} className={q.answer ? 'done' : ''}>
              <span className="n">{q.answer ? '✓' : '?'}</span>
              <div>
                {q.body}
                <small>{q.answer ? `답변: ${q.answer}` : '답변 대기 중'}</small>
              </div>
              <span />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
