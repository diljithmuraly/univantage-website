'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase-browser';

export default function SetPassword() {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get('password'));
    if (password.length < 8) return setMsg('Use at least 8 characters.');
    if (password !== String(f.get('confirm'))) return setMsg('The two passwords do not match.');
    setBusy(true); setMsg('');
    const { error } = await browserClient().auth.updateUser({ password });
    setBusy(false);
    if (error) setMsg(error.message);
    else { setMsg('Password saved.'); router.replace('/admin'); router.refresh(); }
  };

  return (
    <main className="login">
      <form className="login-box" onSubmit={submit}>
        <img src="/media/logo-ink.png" alt="Univantage" style={{ height: 22, width: 'auto', justifySelf: 'start' }} />
        <h1>Set your password</h1>
        <p style={{ margin: 0, color: 'var(--muted)', fontSize: 14 }}>You will use this with your email to sign in to the website editor.</p>
        <label className="ed-field"><span>New password</span><input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="ed-field"><span>Type it again</span><input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></label>
        <button className="a-btn" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
        {msg && <p role="status" style={{ margin: 0, fontSize: 14 }}>{msg}</p>}
      </form>
    </main>
  );
}
