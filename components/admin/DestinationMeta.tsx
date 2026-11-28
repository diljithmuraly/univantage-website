'use client';
import { useState, useTransition } from 'react';
import { setDestinationMeta, deleteDestination } from '@/app/admin/actions';

export default function DestinationMeta({ slug, published, sort }: { slug: string; published: boolean; sort: number }) {
  const [live, setLive] = useState(published);
  const [order, setOrder] = useState(sort);
  const [pending, start] = useTransition();
  return (
    <div className="a-filters" style={{ background: '#fff', border: '1px solid rgba(23,42,58,.1)', borderRadius: 14, padding: '12px 16px' }}>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input type="checkbox" checked={live} disabled={pending} onChange={(e) => { setLive(e.target.checked); start(() => { setDestinationMeta(slug, { published: e.target.checked }); }); }} />
        Live on the website
      </label>
      <label style={{ display: 'flex', gap: 8, alignItems: 'center', marginLeft: 16 }}>
        Order
        <input type="number" value={order} style={{ width: 70 }} onChange={(e) => setOrder(Number(e.target.value))} onBlur={() => start(() => { setDestinationMeta(slug, { sort: order }); })} />
      </label>
      <span style={{ flex: 1 }} />
      <button type="button" className="a-link" style={{ color: '#8a2c2c' }} onClick={() => confirm(`Delete this destination permanently? Its page will disappear from the website.`) && start(() => { deleteDestination(slug); })}>Delete destination</button>
    </div>
  );
}
