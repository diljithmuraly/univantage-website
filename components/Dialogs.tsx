'use client';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { useUi } from './ui';

type Props = {
  countryName: string;
  timezone: string;
  cities: string[];
  destinations: { slug: string; name: string }[];
  sessions: { title: string; when: string }[];
  callTimes: string[];
  enquiry: { eyebrow: string; title: string; thanks: string };
};

async function send(payload: Record<string, unknown>) {
  const res = await fetch('/api/enquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Something went wrong');
}

function Shell({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={label}>
        <button type="button" className="x" aria-label="Close" onClick={onClose}>×</button>
        {children}
      </div>
    </div>
  );
}

function useSubmit() {
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [error, setError] = useState('');
  const run = async (e: FormEvent<HTMLFormElement>, extra: Record<string, unknown>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget).entries());
    setState('sending');
    try {
      await send({ ...form, ...extra, page: window.location.pathname });
      setState('done');
    } catch (err) {
      setError((err as Error).message);
      setState('error');
    }
  };
  return { state, error, run };
}

export default function Dialogs(p: Props) {
  const { kind, close, extra } = useUi();
  if (!kind) return null;
  if (kind === 'enquiry') return <Enquiry {...p} onClose={close} interest={extra.interest} city={extra.city} />;
  if (kind === 'call') return <Call {...p} onClose={close} />;
  return <Session {...p} onClose={close} />;
}

function CityChips({ cities, value, onChange }: { cities: string[]; value: string; onChange: (v: string) => void }) {
  if (!cities.length) return null;
  return (
    <div style={{ margin: '18px 0' }}>
      <span className="field">Departure city</span>
      <div className="slots" role="radiogroup" aria-label="Departure city">
        {cities.concat(['Another city']).map((c) => (
          <button key={c} type="button" role="radio" aria-checked={value === c} className={`slot${value === c ? ' on' : ''}`} onClick={() => onChange(c)}>{c}</button>
        ))}
      </div>
    </div>
  );
}

function Enquiry(p: Props & { onClose: () => void; interest?: string; city?: string }) {
  const { state, error, run } = useSubmit();
  const [city, setCity] = useState(p.city || p.cities[0] || '');
  return (
    <Shell label="Plan your summer" onClose={p.onClose}>
      <p className="eyebrow">{p.enquiry.eyebrow}</p>
      <h2 className="serif" style={{ fontSize: 48, marginBottom: 25 }}>{p.enquiry.title}</h2>
      {state === 'done' ? (
        <p className="status" role="status">{p.enquiry.thanks}</p>
      ) : (
        <form onSubmit={(e) => run(e, { kind: 'enquiry', city })}>
          <div className="fields">
            <label className="field">Your name<input name="name" required autoComplete="name" /></label>
            <label className="field">WhatsApp number<input name="phone" type="tel" required autoComplete="tel" /></label>
            <label className="field full">Email<input name="email" type="email" required autoComplete="email" /></label>
            <label className="field">I am a<select name="role"><option>Parent</option><option>Student</option><option>School or counsellor</option></select></label>
            <label className="field">Interested in<select name="interest" defaultValue={p.interest || ''}><option value="">Not sure yet</option>{p.destinations.map((d) => <option key={d.slug} value={d.name}>{d.name}</option>)}</select></label>
            <label className="field">Grade<select name="grade"><option>Grade 9</option><option>Grade 10</option><option>Grade 11</option><option>Grade 12</option></select></label>
          </div>
          <CityChips cities={p.cities} value={city} onChange={setCity} />
          <label className="field full" style={{ marginBottom: 22 }}>Anything we should know? (optional)<textarea name="message" rows={3} /></label>
          {state === 'error' && <p className="error">{error}</p>}
          <button className="pill" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send to an adviser'}</button>
        </form>
      )}
    </Shell>
  );
}

function Call(p: Props & { onClose: () => void }) {
  const { state, error, run } = useSubmit();
  const days = useMemo(() => Array.from({ length: 6 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i + 1); return d; }), []);
  const [day, setDay] = useState(0);
  const [time, setTime] = useState(p.callTimes[1] || p.callTimes[0]);
  const when = `${days[day].toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })} at ${time} ${p.timezone}`;
  return (
    <Shell label="Book a free counselling call" onClose={p.onClose}>
      <p className="eyebrow">FREE COUNSELLING CALL · 20 MINUTES</p>
      <h2 className="serif" style={{ fontSize: 46, marginBottom: 26 }}>Choose a time.</h2>
      {state === 'done' ? (
        <p className="status" role="status">Your call is booked for {when}. A counsellor will confirm on WhatsApp.</p>
      ) : (
        <form onSubmit={(e) => run(e, { kind: 'call', slot: when })}>
          <span className="field">Day</span>
          <div className="slots">{days.map((d, i) => <button key={i} type="button" className={`slot${i === day ? ' on' : ''}`} onClick={() => setDay(i)}>{d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</button>)}</div>
          <span className="field">Time ({p.timezone})</span>
          <div className="slots">{p.callTimes.map((t) => <button key={t} type="button" className={`slot${t === time ? ' on' : ''}`} onClick={() => setTime(t)}>{t}</button>)}</div>
          <div className="fields">
            <label className="field">Your name<input name="name" required autoComplete="name" /></label>
            <label className="field">WhatsApp number<input name="phone" type="tel" required autoComplete="tel" /></label>
            <label className="field">I am a<select name="role"><option>Parent</option><option>Student</option><option>School or counsellor</option></select></label>
            <label className="field">Call by<select name="channel"><option>WhatsApp video</option><option>Phone</option><option>Zoom</option></select></label>
          </div>
          {state === 'error' && <p className="error">{error}</p>}
          <div className="row" style={{ marginTop: 26, justifyContent: 'flex-start', alignItems: 'center', gap: 18 }}>
            <button className="pill" disabled={state === 'sending'}>{state === 'sending' ? 'Booking…' : 'Confirm my call'}</button>
            <span className="small muted">{when}</span>
          </div>
        </form>
      )}
    </Shell>
  );
}

function Session(p: Props & { onClose: () => void }) {
  const { state, error, run } = useSubmit();
  const [pick, setPick] = useState(0);
  const s = p.sessions[pick];
  return (
    <Shell label="Join a free online information session" onClose={p.onClose}>
      <p className="eyebrow">FREE ONLINE INFO SESSION</p>
      <h2 className="serif" style={{ fontSize: 46, marginBottom: 26 }}>Join us live.</h2>
      {state === 'done' ? (
        <p className="status" role="status">You are registered for the {s?.title}. We will send the link by email and WhatsApp.</p>
      ) : (
        <form onSubmit={(e) => run(e, { kind: 'session', slot: s ? `${s.title} · ${s.when} ${p.timezone}` : '' })}>
          <div role="radiogroup" aria-label="Session" style={{ display: 'grid', gap: 10, marginBottom: 22 }}>
            {p.sessions.map((x, i) => (
              <button key={i} type="button" role="radio" aria-checked={i === pick} className={`option${i === pick ? ' on' : ''}`} onClick={() => setPick(i)}>
                <span>{x.title}</span><span className="small" style={{ color: 'var(--bronze)' }}>{x.when} {p.timezone}</span>
              </button>
            ))}
          </div>
          <div className="fields">
            <label className="field">Your name<input name="name" required autoComplete="name" /></label>
            <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
            <label className="field full">WhatsApp number (optional)<input name="phone" type="tel" autoComplete="tel" /></label>
          </div>
          {state === 'error' && <p className="error">{error}</p>}
          <div className="row" style={{ marginTop: 26, justifyContent: 'flex-start', alignItems: 'center', gap: 18 }}>
            <button className="pill" disabled={state === 'sending'}>{state === 'sending' ? 'Saving…' : 'Reserve my seat'}</button>
            <span className="small muted">Online · about 45 minutes</span>
          </div>
        </form>
      )}
    </Shell>
  );
}
