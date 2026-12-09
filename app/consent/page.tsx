import { redirect } from 'next/navigation';
import ActionForm from '@/components/ActionForm';
import AgreeAll from '@/components/AgreeAll';
import { saveConsent } from '../actions';
import { requireUser } from '@/lib/data';
import { CONSENT_ITEMS, CONSENT_VERSION, missingRequired } from '@/lib/consent';

export default async function ConsentPage() {
  const { supabase, user, profile } = await requireUser({ skipConsent: true });
  if (profile?.role !== 'customer') redirect('/staff');
  const { data: rows } = await supabase.from('consents').select('item, version, agreed').eq('user_id', user.id).eq('version', CONSENT_VERSION);
  if (!missingRequired(rows ?? []).length) redirect('/portal');

  return (
    <section className="login">
      <div className="lg">
        <div className="mark">
          <i />
          누리기업진단
        </div>
        <h1>이용 동의</h1>
        <p>포털을 쓰기 전에 아래 내용을 확인해 주세요. 자세한 내용은 각 항목의 &lsquo;보기&rsquo;에서 볼 수 있습니다.</p>
        <ActionForm action={saveConsent} className="card">
          <AgreeAll />
          {CONSENT_ITEMS.map((i) => (
            <label className="agree" key={i.id}>
              <input type="checkbox" name={i.id} data-consent required={i.required} />
              <span>
                <b>
                  {i.required ? '(필수) ' : '(선택) '}
                  {i.title}
                </b>
                <small>{i.summary}</small>
              </span>
              {i.link && (
                <a href={i.link} target="_blank" rel="noopener">
                  보기
                </a>
              )}
            </label>
          ))}
          <button className="btn pri" type="submit">
            동의하고 계속하기
          </button>
        </ActionForm>
        <form action="/auth/signout" method="post" style={{ marginTop: 16 }}>
          <button className="btn sm" type="submit">
            동의하지 않고 나가기
          </button>
        </form>
      </div>
    </section>
  );
}
