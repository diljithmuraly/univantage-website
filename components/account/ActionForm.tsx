'use client';
import { useActionState, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

type Result = { ok: boolean; error?: string; message?: string } | null;

export default function ActionForm({
  action, children, submit, className, style, resetOnOk, pendingText
}: {
  action: (prev: Result, form: FormData) => Promise<Result>;
  children: ReactNode;
  submit: string;
  className?: string;
  style?: CSSProperties;
  resetOnOk?: boolean;
  pendingText?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state?.ok && resetOnOk) ref.current?.reset(); }, [state, resetOnOk]);
  return (
    <form ref={ref} action={formAction} className={className || 'form'} style={style}>
      {children}
      {state?.error && <p className="note full" role="alert" style={{ margin: 0 }}>{state.error}</p>}
      {state?.ok && state.message && <p className="ok full" role="status" style={{ margin: 0 }}>{state.message}</p>}
      <div className="full"><button className="pill" disabled={pending}>{pending ? pendingText || 'Saving…' : submit}</button></div>
    </form>
  );
}
