'use client';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { storageName } from '@/lib/storageName';

const MAX = 20 * 1024 * 1024;

/** 파일을 저장소의 회사 폴더에 올리고, 서류 요청을 '제출됨'으로 바꿉니다. */
export default function UploadButton({ companyId, requestId, primary }: { companyId: string; requestId: string; primary: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX) {
      setErr('20MB 이하 파일만 올릴 수 있습니다.');
      return;
    }
    setBusy(true);
    setErr('');
    const supabase = createClient();
    const path = `${companyId}/${requestId}/${storageName(file.name)}`;
    const up = await supabase.storage.from('documents').upload(path, file, { upsert: false, contentType: file.type || undefined });
    if (up.error) {
      setBusy(false);
      setErr('파일을 올리지 못했습니다. 잠시 후 다시 시도해 주세요.');
      return;
    }
    const { error } = await supabase.rpc('submit_document', { req: requestId, path, fname: file.name });
    setBusy(false);
    if (error) {
      setErr('제출 처리에 실패했습니다. 담당 컨설턴트에게 알려 주세요.');
      return;
    }
    router.refresh();
  }

  return (
    <span style={{ display: 'grid', justifyItems: 'end', gap: 4 }}>
      <button type="button" className={`btn sm${primary ? ' pri' : ''}`} onClick={() => input.current?.click()} disabled={busy}>
        {busy ? '올리는 중…' : '올리기'}
      </button>
      <input ref={input} type="file" hidden accept="image/*,.pdf,.xlsx,.xls,.csv,.hwp,.hwpx,.doc,.docx" onChange={onPick} />
      {err && (
        <small role="alert" style={{ color: 'var(--red)' }}>
          {err}
        </small>
      )}
    </span>
  );
}
