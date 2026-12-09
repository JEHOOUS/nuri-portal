'use client';
import { useActionState } from 'react';

export type ActionResult = { ok?: string; error?: string } | null;

/** 서버 액션을 실행하고 결과 메시지를 폼 아래에 보여 주는 폼 */
export default function ActionForm({
  action,
  children,
  className,
}: {
  action: (prev: ActionResult, form: FormData) => Promise<ActionResult>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      <fieldset disabled={pending} style={{ border: 0, padding: 0, margin: 0, display: 'contents' }}>
        {children}
      </fieldset>
      {state?.ok && (
        <p className="notice" role="status">
          {state.ok}
        </p>
      )}
      {state?.error && (
        <p className="error" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
