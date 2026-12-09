'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [
  { href: '/portal', label: '홈', d: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z' },
  { href: '/portal/documents', label: '서류함', d: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7' },
  { href: '/portal/diagnosis', label: '진단', d: 'M4 20V10M10 20V4M16 20v-7M22 20H2' },
  { href: '/portal/plan', label: '관리 플랜', d: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z' },
];

export default function Nav({ company }: { company: string }) {
  const path = usePathname();
  return (
    <nav className="rail" aria-label="메뉴">
      <div className="brand">
        <i />
        누리 고객 포털
      </div>
      {TABS.map((t) => (
        <Link key={t.href} className="tab" href={t.href} aria-current={path === t.href ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d={t.d} />
          </svg>
          {t.label}
        </Link>
      ))}
      <div className="who">
        {company}
        <form action="/auth/signout" method="post">
          <button className="btn sm" type="submit">
            로그아웃
          </button>
        </form>
      </div>
    </nav>
  );
}
