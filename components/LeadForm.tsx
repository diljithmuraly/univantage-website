'use client';
import { useState, type FormEvent } from 'react';
import { sendLead } from '@/lib/lead-client';

/** Inline enquiry form for ad landing pages. */
export default function LeadForm({ interest, cities, thanks, page }: { interest: string; cities: string[]; thanks: string; page: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const [city, setCity] = useState(cities[0] || '');

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState('sending');
    try { await sendLead({ ...f, kind: 'enquiry', interest, city, page }); setState('done'); }
    catch (err) { setError((err as Error).message); setState('error'); }
  };

  if (state === 'done') {
    return <div className="acc-card" role="status"><span className="serif" style={{ fontSize: 40 }}>Thank you.</span><span className="muted">{thanks}</span></div>;
  }
  return (
    <form id="lead" onSubmit={submit} className="acc-card" style={{ gap: 14, background: 'var(--paper)' }}>
      <span className="serif" style={{ fontSize: 34, lineHeight: 1.05 }}>Get the program guide and fees</span>
      <span className="muted small">An adviser will WhatsApp you within one working day.</span>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{ position: 'absolute', left: -9999 }} aria-hidden="true" />
      <label className="field">Parent’s name<input name="name" required autoComplete="name" /></label>
      <label className="field">WhatsApp number<input name="phone" type="tel" required autoComplete="tel" /></label>
      <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
      <label className="field">Child’s grade<select name="grade"><option>Grade 9</option><option>Grade 10</option><option>Grade 11</option><option>Grade 12</option></select></label>
      {cities.length > 1 && (
        <div><span className="field">Departure city</span>
          <div className="slots">{cities.map((c) => <button key={c} type="button" className={`slot${c === city ? ' on' : ''}`} onClick={() => setCity(c)}>{c}</button>)}</div>
        </div>
      )}
      {state === 'error' && <p className="error" style={{ margin: 0 }}>{error}</p>}
      <button className="pill" disabled={state === 'sending'} style={{ justifySelf: 'start' }}>{state === 'sending' ? 'Sending…' : 'Send me the details'}</button>
    </form>
  );
}
