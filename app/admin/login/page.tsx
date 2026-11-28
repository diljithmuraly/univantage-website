'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase-browser';

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<'password' | 'reset'>('password');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const configured = !!process.env.NEXT_PUBLIC_SUPABASE_URL;

  // Invitation and reset emails can arrive with the session in the address (#access_token=…).
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const access_token = hash.get('access_token');
    const refresh_token = hash.get('refresh_token');
    if (new URLSearchParams(window.location.search).get('error') === 'link') setMsg('That link has expired or was already used. Request a new one below.');
    if (access_token && refresh_token) {
      browserClient().auth.setSession({ access_token, refresh_token }).then(({ error }) => {
        if (error) return setMsg(error.message);
        const type = hash.get('type');
        router.replace(type === 'invite' || type === 'recovery' || type === 'signup' ? '/admin/password' : '/admin');
        router.refresh();
      });
    }
  }, [router]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email'));
    setBusy(true); setMsg('');
    const db = browserClient();
    if (mode === 'password') {
      const { error } = await db.auth.signInWithPassword({ email, password: String(f.get('password')) });
      if (error) setMsg(error.message === 'Invalid login credentials' ? 'Email or password is not right. If you have not set a password yet, use “Set or reset my password”.' : error.message);
      else { router.replace('/admin'); router.refresh(); }
    } else {
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/admin/auth/callback?next=/admin/password` });
      setMsg(error ? error.message : 'Check your inbox. The link opens a page where you choose your password.');
    }
    setBusy(false);
  };

  return (
    <main className="login">
      <form className="login-box" onSubmit={submit}>
        <img src="/media/logo-ink.png" alt="Univantage" style={{ height: 22, width: 'auto', justifySelf: 'start' }} />
        <h1>{mode === 'password' ? 'Website editor' : 'Set or reset password'}</h1>
        {!configured && <p className="a-note">Supabase is not connected yet. Add the environment variables described in the README.</p>}
        <label className="ed-field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
        {mode === 'password' && <label className="ed-field"><span>Password</span><input name="password" type="password" required autoComplete="current-password" /></label>}
        <button className="a-btn" disabled={busy || !configured}>{busy ? 'Please wait…' : mode === 'password' ? 'Sign in' : 'Email me a link'}</button>
        <button type="button" className="a-link" onClick={() => { setMode(mode === 'password' ? 'reset' : 'password'); setMsg(''); }}>
          {mode === 'password' ? 'Set or reset my password' : 'Back to sign in'}
        </button>
        {msg && <p role="status" style={{ margin: 0, fontSize: 14 }}>{msg}</p>}
      </form>
    </main>
  );
}
