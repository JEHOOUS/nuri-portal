import { requireCompany, type Diagnosis } from '@/lib/data';
import { koDate, won } from '@/lib/licenses';

export default async function DiagnosisPage() {
  const { supabase, company } = await requireCompany();
  const { data } = await supabase.from('diagnoses').select('*').eq('company_id', company.id).eq('published', true).order('base_date', { ascending: true }).returns<Diagnosis[]>();
  const list = data ?? [];
  const latest = list[list.length - 1];
  const max = Math.max(1, ...list.map((d) => Math.max(d.real_capital, d.required_capital) * 1.15));

  return (
    <>
      <h1>실질자본 진단</h1>
      <p className="sub">{latest ? `등록기준 자본금 ${won(latest.required_capital)}과 비교합니다` : '담당 컨설턴트가 확정한 진단 결과가 여기에 쌓입니다'}</p>
      {!latest ? (
        <p className="empty">아직 공개된 진단이 없습니다.</p>
      ) : (
        <>
          <div className="box">
            <div className="h">기준일별 실질자본</div>
            <div className="hist">
              {list.map((d) => (
                <div className="hrow" key={d.id}>
                  <span>{d.base_date.slice(0, 7).replace('-', '.')}</span>
                  <div className="tr" role="img" aria-label={`${d.base_date} 실질자본 ${won(d.real_capital)}, 기준 ${won(d.required_capital)}`}>
                    <i className={d.real_capital < d.required_capital ? 'no' : ''} style={{ width: `${(Math.max(0, d.real_capital) / max) * 100}%` }} />
                    <s style={{ left: `${(d.required_capital / max) * 100}%` }} />
                  </div>
                  <span>{won(d.real_capital)}</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 13, color: 'var(--mute)', marginBottom: 0 }}>노란 선이 등록기준입니다. 빨간 막대는 기준에 못 미친 진단입니다.</p>
          </div>

          <h2>{koDate(latest.base_date)} 진단 내용</h2>
          <div className="box">
            <div className="sum">
              <span>자산 합계</span>
              <span>{won(latest.assets)}</span>
              <span>− 부채 합계</span>
              <span>{won(latest.liabilities)}</span>
              <span>− 부실자산</span>
              <span>{won(latest.bad_assets)}</span>
              <span className="tot">= 실질자본</span>
              <span className="tot">{won(latest.real_capital)}</span>
            </div>
            {latest.items.some((i) => i.deducted) && (
              <>
                <h3 style={{ fontSize: 15, margin: '18px 0 6px' }}>빠진 부실자산</h3>
                <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>
                  {latest.items
                    .filter((i) => i.deducted)
                    .map((i) => (
                      <li key={i.name}>
                        {i.name} {won(i.amount)}
                      </li>
                    ))}
                </ul>
              </>
            )}
            {latest.summary && <p className="notice">{latest.summary}</p>}
          </div>
        </>
      )}
    </>
  );
}
