'use client';
import type { CSSProperties, ReactNode } from 'react';
import { useEffect } from 'react';
import { useFormStatus } from 'react-dom';

/** Submit button that shows it is working while the form is being saved. */
export default function SubmitButton({ children, className = 'a-btn', style, pendingText = 'Saving…' }: { children: ReactNode; className?: string; style?: CSSProperties; pendingText?: string }) {
  const { pending } = useFormStatus();
  useEffect(() => { if (!pending) window.dispatchEvent(new Event('uv:done')); }, [pending]);
  return (
    <button type="submit" className={className} style={style} disabled={pending} aria-busy={pending}>
      {pending ? <><span className="spin" aria-hidden="true" />{pendingText}</> : children}
    </button>
  );
}
