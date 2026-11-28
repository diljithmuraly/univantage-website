'use client';
import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase-browser';

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<'password' | 'link'>('password');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email'));
    setBusy(true); setMsg('');
    const db = browserClient();
    if (mode === 'password') {
      const { error } = await db.auth.signInWithPassword({ email, password: String(f.get('password')) });
      if (error) setMsg(error.message); else { router.replace('/admin'); router.refresh(); }
    } else {
      const { error } = await db.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/admin/auth/callback` } });
      setMsg(error ? error.message : 'Check your inbox for a sign-in link.');
    }
    setBusy(false);
  };

  return (
    <main className="login">
      <form className="login-box" onSubmit={submit}>
        <img src="/media/logo-ink.png" alt="Univantage" style={{ height: 22, width: 'auto', justifySelf: 'start' }} />
        <h1>Website editor</h1>
        {!configured && <p className="a-note">Supabase is not connected yet. Add the environment variables described in the README.</p>}
        <label className="ed-field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
        {mode === 'password' && <label className="ed-field"><span>Password</span><input name="password" type="password" required autoComplete="current-password" /></label>}
        <button className="a-btn" disabled={busy || !configured}>{busy ? 'Please wait…' : mode === 'password' ? 'Sign in' : 'Email me a sign-in link'}</button>
        <button type="button" className="a-link" onClick={() => setMode(mode === 'password' ? 'link' : 'password')}>
          {mode === 'password' ? 'Forgot your password? Email me a sign-in link instead' : 'Sign in with a password'}
        </button>
        {msg && <p role="status" style={{ margin: 0, fontSize: 14 }}>{msg}</p>}
      </form>
    </main>
  );
}
