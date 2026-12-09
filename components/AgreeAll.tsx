'use client';
import { useEffect, useRef } from 'react';

/** 같은 폼 안의 동의 체크박스를 한 번에 켜고 끄는 "전체 동의". 개별 항목을 바꾸면 전체 동의 표시도 따라 바뀝니다. */
export default function AgreeAll() {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const all = ref.current;
    const form = all?.form;
    if (!all || !form) return;
    const items = () => [...form.querySelectorAll<HTMLInputElement>('input[data-consent]')];
    const sync = (e: Event) => {
      if (e.target !== all) all.checked = items().every((c) => c.checked);
    };
    form.addEventListener('change', sync);
    return () => form.removeEventListener('change', sync);
  }, []);

  return (
    <label className="agree all">
      <input
        ref={ref}
        type="checkbox"
        onChange={(e) => {
          e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[data-consent]').forEach((c) => (c.checked = e.currentTarget.checked));
        }}
      />
      <span>
        <b>전체 동의</b>
        <small>선택 항목을 포함한 모든 항목에 동의합니다.</small>
      </span>
    </label>
  );
}
