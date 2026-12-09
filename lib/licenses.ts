// 면허 등록기준과 일정 규칙. 누리 컨설턴트 콘솔의 기준표와 같은 값으로 시작합니다.
// 값은 기획용 근사치입니다. 최신 법령·고시와 대조해 고친 뒤 운영하세요.

export type LicenseType = 'pro' | 'arch' | 'civil' | 'cb' | 'elec' | 'ict' | 'fire';

export type LicenseStd = { id: LicenseType; name: string; capital: number; tech: number; doubleForIndividual: boolean };

export const LICENSES: LicenseStd[] = [
  { id: 'pro', name: '전문건설업', capital: 150_000_000, tech: 2, doubleForIndividual: false },
  { id: 'arch', name: '종합 건축공사업', capital: 350_000_000, tech: 5, doubleForIndividual: true },
  { id: 'civil', name: '종합 토목공사업', capital: 500_000_000, tech: 6, doubleForIndividual: true },
  { id: 'cb', name: '종합 토목건축공사업', capital: 850_000_000, tech: 11, doubleForIndividual: true },
  { id: 'elec', name: '전기공사업', capital: 150_000_000, tech: 3, doubleForIndividual: false },
  { id: 'ict', name: '정보통신공사업', capital: 150_000_000, tech: 3, doubleForIndividual: false },
  { id: 'fire', name: '전문소방시설공사업', capital: 100_000_000, tech: 2, doubleForIndividual: false },
];

export const licenseName = (t: string) => LICENSES.find((l) => l.id === t)?.name ?? t;

const CONSTRUCTION: LicenseType[] = ['pro', 'arch', 'civil', 'cb'];

type RuleBase = { id: string; name: string; licenses: LicenseType[] | 'all'; docs: string };
export type Rule =
  | (RuleBase & { kind: 'yearly'; month: number; day: number })
  | (RuleBase & { kind: 'fiscal'; monthsAfter: number })
  | (RuleBase & { kind: 'cycle'; years: number });

export const RULES: Rule[] = [
  { id: 'fin', name: '결산 확정·법인세 신고 (진단 자료 확보)', licenses: 'all', kind: 'fiscal', monthsAfter: 3, docs: '재무제표, 법인세 신고서, 계정별 보조원장' },
  { id: 'c-perf', name: '시공능력평가 신청 (공사실적)', licenses: CONSTRUCTION, kind: 'yearly', month: 2, day: 15, docs: '공사실적 증명, 기술인 현황' },
  { id: 'c-fin', name: '시공능력평가 재무제표 제출', licenses: CONSTRUCTION, kind: 'yearly', month: 4, day: 15, docs: '결산 재무제표, 기업진단보고서' },
  { id: 'e-perf', name: '전기공사업 시공능력평가 신청', licenses: ['elec'], kind: 'yearly', month: 2, day: 15, docs: '공사실적, 재무제표, 기술자 현황' },
  { id: 'e-reg', name: '전기공사업 등록기준 주기적 신고', licenses: ['elec'], kind: 'cycle', years: 3, docs: '기업진단보고서, 기술자 보유 증빙, 사무실 증빙' },
  { id: 'i-perf', name: '정보통신공사업 시공능력평가 신청', licenses: ['ict'], kind: 'yearly', month: 2, day: 15, docs: '공사실적, 재무제표, 기술자 현황' },
  { id: 'i-reg', name: '정보통신공사업 주기적 신고', licenses: ['ict'], kind: 'cycle', years: 3, docs: '기업진단보고서, 기술인 보유 증빙, 사무실 증빙' },
  { id: 'f-perf', name: '소방시설공사업 시공능력평가 신청', licenses: ['fire'], kind: 'yearly', month: 2, day: 15, docs: '공사실적, 재무제표, 기술인력 현황' },
];

/** 'YYYY-MM-DD' 형식의 날짜만 다룹니다. 시간대 문제를 피하려고 Date 대신 정수 일수로 계산합니다. */
export type Ymd = string;

const toDays = (s: Ymd) => {
  const [y, m, d] = s.split('-').map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 864e5);
};
const fromParts = (y: number, m: number, d: number): Ymd => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);
const lastDay = (y: number, m: number): Ymd => new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);

export const daysBetween = (a: Ymd, b: Ymd) => toDays(b) - toDays(a);

/** 한국 시간 기준 오늘 날짜 */
export function todayKST(now = new Date()): Ymd {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

export type CompanyForSchedule = { fiscalEnd: number; licenses: { type: string; regDate: Ymd | null }[] };
export type ScheduleEvent = { ruleId: string; name: string; date: Ymd; dday: number; docs: string; licenses: string[] };

/** today 기준 pastDays 전부터 aheadDays 후까지의 기한 목록 */
export function upcomingEvents(c: CompanyForSchedule, today: Ymd, aheadDays = 365, pastDays = 60, rules = RULES): ScheduleEvent[] {
  const ty = Number(today.slice(0, 4));
  const types = c.licenses.map((l) => l.type);
  const out: ScheduleEvent[] = [];
  for (const r of rules) {
    const hit = r.licenses === 'all' ? types : types.filter((t) => (r.licenses as string[]).includes(t));
    if (!hit.length) continue;
    const dates: Ymd[] = [];
    if (r.kind === 'yearly') for (let y = ty - 1; y <= ty + 1; y++) dates.push(fromParts(y, r.month, r.day));
    if (r.kind === 'fiscal') {
      for (let y = ty - 1; y <= ty + 1; y++) {
        const m0 = c.fiscalEnd + r.monthsAfter; // 결산월 + n 개월의 말일
        dates.push(lastDay(y + Math.floor((m0 - 1) / 12), ((m0 - 1) % 12) + 1));
      }
    }
    if (r.kind === 'cycle') {
      for (const l of c.licenses.filter((x) => (r.licenses as string[]).includes(x.type) && x.regDate)) {
        const [y, m, d] = (l.regDate as Ymd).split('-').map(Number);
        for (let k = 1; k <= 15; k++) dates.push(fromParts(y + k * r.years, m, d));
      }
    }
    for (const date of dates) {
      const dday = daysBetween(today, date);
      if (dday < -pastDays || dday > aheadDays) continue;
      out.push({ ruleId: r.id, name: r.name, date, dday, docs: r.docs, licenses: [...new Set(hit)].map(licenseName) });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** 회사의 면허 합산 자본금 기준 (겸업 감면은 반영하지 않음) */
export function requiredCapital(kind: 'corp' | 'ind', types: string[]): number {
  return types.reduce((sum, t) => {
    const l = LICENSES.find((x) => x.id === t);
    return l ? sum + l.capital * (kind === 'ind' && l.doubleForIndividual ? 2 : 1) : sum;
  }, 0);
}

/** 1억 3,450만원 형식 */
export function won(v: number): string {
  const neg = v < 0;
  const man = Math.round(Math.abs(v) / 10_000);
  const eok = Math.floor(man / 10_000);
  const rest = man % 10_000;
  const s = (eok ? `${eok}억` : '') + (rest ? `${eok ? ' ' : ''}${rest.toLocaleString('ko-KR')}만` : '');
  return `${neg ? '−' : ''}${s || '0'}원`;
}

export const ddayLabel = (d: number) => (d < 0 ? `${-d}일 지남` : d === 0 ? '오늘' : `D-${d}`);

export function koDate(s: Ymd): string {
  const [y, m, d] = s.split('-').map(Number);
  const wd = '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${y}년 ${m}월 ${d}일 (${wd})`;
}
