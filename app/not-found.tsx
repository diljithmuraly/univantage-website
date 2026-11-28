import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="sec center" style={{ minHeight: '70vh', display: 'grid', placeItems: 'center' }}>
      <div>
        <p className="eyebrow">PAGE NOT FOUND</p>
        <h1 className="serif h2" style={{ marginBottom: 30 }}>This journey<br /><em>does not exist.</em></h1>
        <Link className="pill" href="/">Back to Summer Abroad</Link>
      </div>
    </main>
  );
}
