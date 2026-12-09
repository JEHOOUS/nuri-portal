import ActionForm from '@/components/ActionForm';
import { requestPlan } from '../../actions';
import { requireCompany } from '@/lib/data';

const PLANS = [
  { id: 'basic', name: '기본', items: ['신고·평가 기한 알림', '서류함과 체크리스트', '결산 후 실질자본 사전 점검 1회'] },
  { id: 'standard', name: '표준', rec: true, items: ['기본 플랜 전체', '기업진단 1회 포함', '시공능력평가 신청 대행', '담당 컨설턴트 지정'] },
  { id: 'premium', name: '종합', items: ['표준 플랜 전체', '주기적 신고·실태조사 대응', '부실자산 정리·증자 자문', '업종 추가·양도양수 우선 상담'] },
];
const NAME: Record<string, string> = { basic: '기본', standard: '표준', premium: '종합' };

export default async function PlanPage() {
  const { company } = await requireCompany();
  return (
    <>
      <h1>연간 관리 플랜</h1>
      <p className="sub">
        {company.plan ? `지금 ${NAME[company.plan]} 플랜을 이용 중입니다.` : '면허 유지에 필요한 진단과 신고를 1년 단위로 맡기세요.'} 가격은 면허 수에 따라 상담 후 안내합니다.
      </p>
      <div className="plans">
        {PLANS.map((p) => (
          <ActionForm key={p.id} action={requestPlan} className={`plan${p.rec ? ' rec' : ''}`}>
            {p.rec && (
              <span className="pill act" style={{ alignSelf: 'flex-start' }}>
                추천
              </span>
            )}
            <h3>{p.name}</h3>
            <ul>
              {p.items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
            <div style={{ fontWeight: 700 }}>상담 후 안내</div>
            <input type="hidden" name="plan" value={p.id} />
            <button className={`btn${p.rec ? ' pri' : ''}`} type="submit" disabled={company.plan === p.id}>
              {company.plan === p.id ? '이용 중' : '신청하기'}
            </button>
          </ActionForm>
        ))}
      </div>
    </>
  );
}
