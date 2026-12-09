import ActionForm from '@/components/ActionForm';
import { joinCompany } from '../actions';
import { requireUser } from '@/lib/data';

export default async function JoinPage() {
  await requireUser();
  return (
    <section className="login">
      <div className="lg">
        <div className="mark">
          <i />
          누리기업진단
        </div>
        <h1>회사 연결</h1>
        <p>담당 컨설턴트에게 받은 8자리 초대 코드를 입력하면 회사의 면허 정보가 연결됩니다.</p>
        <ActionForm action={joinCompany} className="card">
          <label className="f" htmlFor="code">
            초대 코드
            <input id="code" name="code" required maxLength={8} autoComplete="off" style={{ textTransform: 'uppercase', letterSpacing: '.15em' }} />
          </label>
          <button className="btn pri" type="submit">
            연결하기
          </button>
        </ActionForm>
        <form action="/auth/signout" method="post" style={{ marginTop: 16 }}>
          <button className="btn sm" type="submit">
            다른 계정으로 로그인
          </button>
        </form>
      </div>
    </section>
  );
}
