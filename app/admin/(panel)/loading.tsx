export default function Loading() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="skeleton" style={{ height: 44, width: '40%', marginBottom: 16 }} />
      <div className="skeleton" style={{ height: 18, width: '60%', marginBottom: 34 }} />
      <div className="page-loading" style={{ minHeight: 200 }}><div style={{ display: 'grid', justifyItems: 'center' }}><span className="spin" />Loading…</div></div>
    </div>
  );
}
