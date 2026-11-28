export default function Loading() {
  return <div className="page-loading" style={{ minHeight: '80vh' }} aria-busy="true" aria-live="polite"><div style={{ display: 'grid', justifyItems: 'center' }}><span className="spin" />Loading your account…</div></div>;
}
