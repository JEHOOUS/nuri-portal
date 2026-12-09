import Nav from '@/components/Nav';
import { requireCompany } from '@/lib/data';

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { company } = await requireCompany();
  return (
    <div className="app">
      <Nav company={company.name} />
      <main>
        <div className="mobhead">
          <span>{company.name}</span>
          <form action="/auth/signout" method="post">
            <button className="btn sm" type="submit">
              로그아웃
            </button>
          </form>
        </div>
        {children}
      </main>
    </div>
  );
}
