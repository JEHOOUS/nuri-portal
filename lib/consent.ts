// 개인정보 동의 항목과 현재 문서 버전.
// 처리방침·약관 문안을 고치면 CONSENT_VERSION 을 올리세요. 다음 로그인 때 고객에게 다시 동의를 받습니다.

export const CONSENT_VERSION = '2026-12-10';

export type ConsentItem = {
  id: 'privacy_collect' | 'privacy_outsource' | 'privacy_overseas' | 'terms' | 'marketing';
  required: boolean;
  title: string;
  summary: string;
  link?: string;
};

export const CONSENT_ITEMS: ConsentItem[] = [
  {
    id: 'terms',
    required: true,
    title: '서비스 이용약관 동의',
    summary: '누리 고객 포털 이용 조건에 동의합니다.',
    link: '/terms',
  },
  {
    id: 'privacy_collect',
    required: true,
    title: '개인정보 수집·이용 동의',
    summary: '이름, 이메일, 회사 정보, 제출 서류를 면허 관리와 기업진단 업무에 이용합니다. 보유 기간은 처리방침을 따릅니다.',
    link: '/privacy#collect',
  },
  {
    id: 'privacy_outsource',
    required: true,
    title: '개인정보 처리 위탁 동의',
    summary: '자료 저장(Supabase, 서울), 웹 서비스 운영(Vercel, 서울), 메일 발송(Resend)을 외부 업체에 맡깁니다.',
    link: '/privacy#outsource',
  },
  {
    id: 'privacy_overseas',
    required: false,
    title: '개인정보 국외 이전 동의',
    summary: '이메일 로그인과 안내 메일 발송을 위해 이메일 주소가 메일 발송 업체(Resend, 미국 회사·일본 서버)로 전송되고 30일간 보관됩니다. 동의하지 않으면 카카오 로그인으로 이용할 수 있고, 메일 안내는 받지 않습니다.',
    link: '/privacy#overseas',
  },
  {
    id: 'marketing',
    required: false,
    title: '면허 관리 소식 수신 동의',
    summary: '법령 개정, 신고 기한 안내 등 소식을 이메일·카카오톡으로 받습니다. 동의하지 않아도 포털을 이용할 수 있습니다.',
  },
];

export type ConsentRow = { item: string; version: string; agreed: boolean };

/** 현재 버전에서 아직 동의하지 않은 필수 항목 */
export function missingRequired(rows: ConsentRow[], version = CONSENT_VERSION): ConsentItem[] {
  const agreed = new Set(rows.filter((r) => r.version === version && r.agreed).map((r) => r.item));
  return CONSENT_ITEMS.filter((i) => i.required && !agreed.has(i.id));
}
