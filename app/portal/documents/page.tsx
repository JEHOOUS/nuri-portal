import UploadButton from '@/components/UploadButton';
import { requireCompany, type DocRequest } from '@/lib/data';
import { koDate } from '@/lib/licenses';

const LABEL: Record<DocRequest['status'], string> = { needed: '필요', submitted: '검토 중', approved: '완료', rejected: '다시 올리기' };

export default async function DocumentsPage() {
  const { supabase, company } = await requireCompany();
  const { data } = await supabase.from('document_requests').select('*').eq('company_id', company.id).order('created_at', { ascending: true }).returns<DocRequest[]>();
  const docs = data ?? [];
  const order = { rejected: 0, needed: 1, submitted: 2, approved: 3 } as const;
  docs.sort((a, b) => order[a.status] - order[b.status]);
  const done = docs.filter((d) => d.status === 'approved' || d.status === 'submitted').length;
  const purposes = [...new Set(docs.map((d) => d.purpose).filter(Boolean))];

  return (
    <>
      <h1>서류함</h1>
      <p className="sub">{purposes.length ? purposes.join(', ') : '담당 컨설턴트가 요청한 서류'}</p>
      {docs.length === 0 ? (
        <p className="empty">요청된 서류가 없습니다. 필요한 서류가 생기면 담당 컨설턴트가 여기에 추가합니다.</p>
      ) : (
        <>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700 }}>
            <span>제출 진행</span>
            <span>
              {done} / {docs.length}
            </span>
          </div>
          <div className="prog">
            <i style={{ width: `${(done / docs.length) * 100}%` }} />
          </div>
          <ul className="todo">
            {docs.map((d, i) => (
              <li key={d.id} className={d.status === 'needed' ? 'need' : d.status === 'rejected' ? 'rej' : d.status === 'approved' ? 'done' : ''}>
                <span className="n">{d.status === 'approved' ? '✓' : i + 1}</span>
                <div>
                  {d.title}
                  <small>
                    {d.status === 'rejected'
                      ? `반려: ${d.reject_reason ?? ''}`
                      : d.status === 'needed'
                        ? [d.due_date && `${koDate(d.due_date)}까지`, d.note].filter(Boolean).join(' · ')
                        : `${d.file_name ?? ''}${d.submitted_at ? ` · ${d.submitted_at.slice(0, 10)} 제출` : ''}`}
                  </small>
                </div>
                {d.status === 'needed' || d.status === 'rejected' ? (
                  <UploadButton companyId={company.id} requestId={d.id} primary={d.status === 'needed'} />
                ) : (
                  <span className={`pill${d.status === 'approved' ? ' ok' : ''}`}>{LABEL[d.status]}</span>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="notice">사진, PDF, 엑셀, 한글 파일을 20MB까지 올릴 수 있습니다. 올린 파일은 회사와 담당 컨설턴트만 볼 수 있습니다.</p>
    </>
  );
}
