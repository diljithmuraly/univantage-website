'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useUi } from './ui';

type Dest = { slug: string; name: string; subject: string; tagline: string; image: string; tags: string[]; university: string };

const INTERESTS = [
  { k: 'technology', label: 'Technology & AI' },
  { k: 'business', label: 'Business & leadership' },
  { k: 'design', label: 'Design & creativity' },
  { k: 'biology', label: 'Biology & life sciences' },
  { k: 'medicine', label: 'Medicine & health' },
  { k: 'chemistry', label: 'Chemistry' },
  { k: 'physics', label: 'Physics' },
  { k: 'space', label: 'Space & astronomy' },
  { k: 'environment', label: 'Environment & sustainability' },
  { k: 'engineering', label: 'Engineering' },
  { k: 'culture', label: 'History & culture' }
];
const PLACES = [
  { k: 'city', label: 'A big, modern city' },
  { k: 'culture', label: 'Ancient traditions and history' },
  { k: 'nature', label: 'Nature, islands and the outdoors' },
  { k: 'any', label: 'Surprise me' }
];
const GOALS = [
  { k: 'university', label: 'A real taste of university', boost: ['science', 'medicine', 'chemistry', 'biology'] },
  { k: 'portfolio', label: 'A project for my university applications', boost: [] as string[] },
  { k: 'industry', label: 'Seeing how companies work', boost: ['business', 'technology', 'engineering'] },
  { k: 'friends', label: 'Friends and a new culture', boost: ['culture'] }
];

export default function Finder({ destinations }: { destinations: Dest[] }) {
  const [step, setStep] = useState(0);
  const [interests, setInterests] = useState<string[]>([]);
  const [place, setPlace] = useState('');
  const [goal, setGoal] = useState('');
  const [grade, setGrade] = useState('');
  const { open } = useUi();

  const results = useMemo(() => {
    const g = GOALS.find((x) => x.k === goal);
    return destinations
      .map((d) => {
        const tags = d.tags.map((t) => t.toLowerCase());
        const hits = interests.filter((i) => tags.includes(i));
        let score = hits.length * 3 + (place && place !== 'any' && tags.includes(place) ? 2 : 0) + (g ? g.boost.filter((b) => tags.includes(b)).length : 0);
        if (place === 'any') score += 0.5;
        const reasons = [
          ...hits.map((h) => `You chose ${INTERESTS.find((i) => i.k === h)?.label.toLowerCase()}: ${d.name} is built around ${d.subject.toLowerCase()}.`).slice(0, 2),
          place && place !== 'any' && tags.includes(place) ? `${d.name} gives you ${PLACES.find((p) => p.k === place)?.label.toLowerCase()}.` : '',
          g?.k === 'portfolio' ? 'Every program ends with a capstone project you present: ideal for your applications.' : '',
          g?.k === 'university' ? `Sessions on campus with faculty from ${d.university}.` : ''
        ].filter(Boolean);
        return { d, score, reasons };
      })
      .sort((a, b) => b.score - a.score);
  }, [destinations, interests, place, goal]);

  const max = Math.max(1, results[0]?.score || 1);
  const pct = (s: number) => Math.round(62 + (s / max) * 34);
  const toggle = (k: string) => setInterests((x) => (x.includes(k) ? x.filter((y) => y !== k) : x.length >= 3 ? x : [...x, k]));
  const chip = (on: boolean) => `chip${on ? ' on' : ''}`;
  const steps = ['Interests', 'Place', 'Goal', 'Grade'];

  if (step === 4) {
    const [top, second] = results;
    return (
      <div>
        <p className="eyebrow">YOUR MATCH</p>
        <h2 className="serif h2" style={{ marginBottom: 40 }}>We think you’d love<br /><em>{top.d.name}.</em></h2>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
          {[top, second].filter(Boolean).map((r, i) => (
            <div key={r.d.slug} className="acc-card" style={{ padding: 0, overflow: 'hidden', background: i ? '#fbf8f1' : 'var(--ink)', color: i ? 'var(--ink)' : 'var(--paper)' }}>
              <div style={{ position: 'relative', height: 220 }}>
                <img src={r.d.image} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                <span style={{ position: 'absolute', top: 16, left: 16, background: 'var(--gold)', color: 'var(--ink)', borderRadius: 30, padding: '6px 14px', fontSize: 13 }}>{pct(r.score)}% match{i === 0 ? ' · best fit' : ''}</span>
              </div>
              <div style={{ padding: 28, display: 'grid', gap: 10 }}>
                <span className="serif" style={{ fontSize: 44, lineHeight: 1 }}>{r.d.name}</span>
                <span className="small" style={{ letterSpacing: '.12em', color: i ? 'var(--bronze)' : 'var(--gold)' }}>{r.d.subject.toUpperCase()}</span>
                <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 15, lineHeight: 1.6, opacity: 0.9 }}>{r.reasons.slice(0, 3).map((x, j) => <li key={j}>{x}</li>)}</ul>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10 }}>
                  <Link href={`/destinations/${r.d.slug}`} className={i ? 'pill' : 'pill gold'}>Explore {r.d.name}</Link>
                  <button type="button" className="textlink" onClick={() => open('enquiry', { interest: r.d.name })} style={{ color: 'inherit' }}>Ask about it</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="row" style={{ marginTop: 40, alignItems: 'center' }}>
          <button type="button" className="textlink" onClick={() => setStep(0)}>Start again</button>
          <button type="button" className="pill" onClick={() => open('call')}>Talk it through with a counsellor</button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <ol className="steps" style={{ marginTop: 0, marginBottom: 50 }} aria-label="Quiz progress">
        {steps.map((s, i) => <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''}><span className="bar" /><span>{s}</span></li>)}
      </ol>
      {step === 0 && (
        <>
          <h2 className="serif h3" style={{ marginBottom: 16 }}>What lights you up?</h2>
          <p className="muted" style={{ margin: '0 0 30px' }}>Choose up to three.</p>
          <div className="tabs">{INTERESTS.map((x) => <button key={x.k} type="button" aria-pressed={interests.includes(x.k)} className={chip(interests.includes(x.k))} onClick={() => toggle(x.k)}>{x.label}</button>)}</div>
        </>
      )}
      {step === 1 && (
        <>
          <h2 className="serif h3" style={{ marginBottom: 30 }}>Where would you feel most alive?</h2>
          <div className="tabs">{PLACES.map((x) => <button key={x.k} type="button" aria-pressed={place === x.k} className={chip(place === x.k)} onClick={() => setPlace(x.k)}>{x.label}</button>)}</div>
        </>
      )}
      {step === 2 && (
        <>
          <h2 className="serif h3" style={{ marginBottom: 30 }}>What do you most want to take home?</h2>
          <div className="tabs">{GOALS.map((x) => <button key={x.k} type="button" aria-pressed={goal === x.k} className={chip(goal === x.k)} onClick={() => setGoal(x.k)}>{x.label}</button>)}</div>
        </>
      )}
      {step === 3 && (
        <>
          <h2 className="serif h3" style={{ marginBottom: 30 }}>Which grade will you be in?</h2>
          <div className="tabs">{['Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'].map((x) => <button key={x} type="button" aria-pressed={grade === x} className={chip(grade === x)} onClick={() => setGrade(x)}>{x}</button>)}</div>
        </>
      )}
      <div className="row" style={{ marginTop: 40, alignItems: 'center', justifyContent: 'flex-start', gap: 22 }}>
        {step > 0 && <button type="button" className="textlink" onClick={() => setStep(step - 1)}>Back</button>}
        <button type="button" className="pill" disabled={(step === 0 && !interests.length) || (step === 1 && !place) || (step === 2 && !goal) || (step === 3 && !grade)} onClick={() => setStep(step + 1)}>
          {step === 3 ? 'See my match' : 'Next'}
        </button>
      </div>
    </div>
  );
}
