'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { browserClient } from '@/lib/supabase-browser';

const friendly = (m: string) =>
  m === 'Invalid login credentials' ? 'Email or password is not right.' :
  m.includes('Email not confirmed') ? 'Please confirm your email first: open the link we sent you.' :
  m.includes('already registered') ? 'There is already an account with this email. Sign in instead.' : m;

export function LoginForm() {
  const router = useRouter();
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('error') === 'link') setMsg('That link has expired or was already used. Please request a new one.');
    const hash = new URLSearchParams(window.location.hash.slice(1));
    const access_token = hash.get('access_token');
    const refresh_token = hash.get('refresh_token');
    if (access_token && refresh_token) {
      browserClient().auth.setSession({ access_token, refresh_token }).then(({ error }) => {
        if (error) return setMsg(error.message);
        const t = hash.get('type');
        router.replace(t === 'recovery' || t === 'invite' ? '/account/password' : '/account');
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
    if (mode === 'login') {
      const { error } = await db.auth.signInWithPassword({ email, password: String(f.get('password')) });
      if (error) setMsg(friendly(error.message)); else { router.replace('/account'); router.refresh(); }
    } else {
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/account/auth/callback?next=/account/password` });
      setMsg(error ? friendly(error.message) : 'Check your inbox for a link to choose a new password.');
    }
    setBusy(false);
  };

  return (
    <form className="form" onSubmit={submit} style={{ maxWidth: 460 }}>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
      {mode === 'login' && <label className="field">Password<input name="password" type="password" required autoComplete="current-password" /></label>}
      <div className="row" style={{ alignItems: 'center', justifyContent: 'flex-start', gap: 22 }}>
        <button className="pill" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Email me a link'}</button>
        <button type="button" className="textlink" onClick={() => { setMode(mode === 'login' ? 'reset' : 'login'); setMsg(''); }}>{mode === 'login' ? 'Forgotten your password?' : 'Back to sign in'}</button>
      </div>
      {msg && <p role="status" className="note">{msg}</p>}
      <p className="muted small" style={{ margin: 0 }}>New here? <Link href="/account/register" className="textlink">Create an account</Link></p>
    </form>
  );
}

export function PasswordForm({ after = '/account' }: { after?: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get('password'));
    if (password.length < 8) return setMsg('Use at least 8 characters.');
    if (password !== String(f.get('confirm'))) return setMsg('The two passwords do not match.');
    setBusy(true);
    const { error } = await browserClient().auth.updateUser({ password });
    setBusy(false);
    if (error) setMsg(error.message); else { router.replace(after); router.refresh(); }
  };
  return (
    <form className="form" onSubmit={submit} style={{ maxWidth: 460 }}>
      <label className="field">New password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
      <label className="field">Type it again<input name="confirm" type="password" required minLength={8} autoComplete="new-password" /></label>
      <button className="pill" disabled={busy} style={{ justifySelf: 'start' }}>{busy ? 'Saving…' : 'Save password'}</button>
      {msg && <p role="status" className="note">{msg}</p>}
    </form>
  );
}

type Role = 'parent' | 'student' | 'school';
const ROLES: { k: Role; label: string }[] = [{ k: 'parent', label: 'Parent' }, { k: 'student', label: 'Student' }, { k: 'school', label: 'School or counsellor' }];

export function RegisterForm({ country, schoolCode, onRole }: { country: string; schoolCode?: string; onRole?: (r: Role) => void }) {
  const [role, setRole] = useState<Role>('parent');
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const pick = (r: Role) => { setRole(r); onRole?.(r); setMsg(''); };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    if ((f.password || '').length < 8) return setMsg('Use a password of at least 8 characters.');
    setBusy(true); setMsg('');
    const { data, error } = await browserClient().auth.signUp({
      email: f.email,
      password: f.password,
      options: {
        emailRedirectTo: `${window.location.origin}/account/auth/callback`,
        data: {
          role, country, full_name: f.full_name, phone: f.phone || null,
          school_name: f.school_name || null, school_city: f.school_city || null, curriculum: f.curriculum || null,
          job_title: f.job_title || null, estimate: f.estimate || null, partner_id: f.partner_id || null, school_code: schoolCode?.toUpperCase() || null
        }
      }
    });
    setBusy(false);
    if (error) return setMsg(friendly(error.message));
    if (data.session) { router.replace('/account'); router.refresh(); } else setDone(true);
  };

  if (done) {
    return <p className="note" role="status">Almost there. We have sent you an email: open the link in it to confirm your address, then sign in.</p>;
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label="Account type">
        {ROLES.map((r) => <button key={r.k} type="button" role="tab" aria-selected={role === r.k} className={`chip${role === r.k ? ' on' : ''}`} onClick={() => pick(r.k)}>{r.label}</button>)}
      </div>
      <form className="form fields" onSubmit={submit} style={{ maxWidth: 680 }}>
        <label className="field">{role === 'school' ? 'Your name (coordinator)' : 'Your name'}<input name="full_name" required autoComplete="name" /></label>
        <label className="field">WhatsApp number<input name="phone" type="tel" required={role !== 'student'} autoComplete="tel" /></label>
        {role === 'school' && (
          <>
            <label className="field full">School name<input name="school_name" required /></label>
            <label className="field">City<input name="school_city" required /></label>
            <label className="field">Curriculum<select name="curriculum"><option>CBSE</option><option>ICSE</option><option>IB</option><option>British</option><option>American</option><option>Other</option></select></label>
            <label className="field">Your role<input name="job_title" placeholder="e.g. Head of Grade 11" /></label>
            <label className="field">Students for 2027 (estimate)<select name="estimate"><option>10–20</option><option>21–40</option><option>41–80</option><option>80+</option></select></label>
            <label className="field full">Olympiad partner ID (optional)<input name="partner_id" placeholder="IOF / Meccademia school code" /></label>
          </>
        )}
        <label className="field full">{role === 'school' ? 'Work email' : 'Email'}<input name="email" type="email" required autoComplete="email" /></label>
        <label className="field full">Choose a password<input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        {role === 'student' && <p className="muted small full" style={{ margin: 0 }}>Use the email your parent added for you, so your trip appears automatically. Bookings and payments are made by a parent.</p>}
        {role === 'school' && <p className="muted small full" style={{ margin: 0 }}>Our team approves school accounts, usually within one working day. You will then get your school code and invite link.</p>}
        {msg && <p role="status" className="note full">{msg}</p>}
        <div className="full row" style={{ alignItems: 'center', justifyContent: 'flex-start', gap: 22 }}>
          <button className="pill" disabled={busy}>{busy ? 'Creating…' : role === 'school' ? 'Register school' : 'Create account'}</button>
          <Link href="/account/login" className="textlink">I already have an account</Link>
        </div>
      </form>
    </>
  );
}
