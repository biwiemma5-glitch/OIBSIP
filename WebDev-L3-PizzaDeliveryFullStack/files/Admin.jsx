import { useEffect, useState } from 'react';
import { api } from '../api';

const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const GROUPS = { base: 'Pizza bases', sauce: 'Sauces', cheese: 'Cheeses', vegetable: 'Vegetables' };

function Row({ item, onSaved }) {
  const [stock, setStock] = useState(item.stock);
  const [threshold, setThreshold] = useState(item.threshold);
  const [note, setNote] = useState('');
  const dirty = Number(stock) !== item.stock || Number(threshold) !== item.threshold;

  async function save() {
    try {
      await api(`/admin/inventory/${item._id}`, { method: 'PATCH', body: { stock: Number(stock), threshold: Number(threshold) } });
      setNote('Saved'); onSaved();
    } catch (e) { setNote(e.message); }
  }
  return (
    <tr className={item.stock < item.threshold ? 'low' : ''}>
      <td>{item.name}{item.stock < item.threshold && <small> (low)</small>}</td>
      <td><input type="number" min="0" value={stock} onChange={e => setStock(e.target.value)} /></td>
      <td><input type="number" min="0" value={threshold} onChange={e => setThreshold(e.target.value)} /></td>
      <td><button disabled={!dirty} onClick={save}>Save</button> <small className="muted">{note}</small></td>
    </tr>
  );
}

function Inventory() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/admin/inventory').then(d => setItems(d.items)).catch(e => setError(e.message));
  useEffect(() => { load(); }, []);
  return (
    <>
      <p className="muted">Stock drops by 1 for each paid pizza. The admin gets an email when an item falls below its alert level.</p>
      {error && <p className="error">{error}</p>}
      {Object.entries(GROUPS).map(([cat, label]) => (
        <div className="card" key={cat}>
          <h3>{label}</h3>
          <table><thead><tr><th>Item</th><th>Stock</th><th>Alert below</th><th></th></tr></thead>
            <tbody>{items.filter(i => i.category === cat).map(i => <Row key={`${i._id}:${i.stock}:${i.threshold}`} item={i} onSaved={load} />)}</tbody></table>
        </div>
      ))}
    </>
  );
}

function Orders() {
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState('');
  const load = () => api('/admin/orders').then(d => setOrders(d.orders)).catch(e => setError(e.message));
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);

  async function setStatus(id, status) {
    try { await api(`/admin/orders/${id}/status`, { method: 'PATCH', body: { status } }); load(); } catch (e) { setError(e.message); }
  }
  return (
    <>
      {error && <p className="error">{error}</p>}
      {orders.length === 0 && <p className="muted">No paid orders yet.</p>}
      {orders.map(o => (
        <div className="card order" key={o._id}>
          <div className="between"><strong>#{o._id.slice(-6)} · {o.user?.name || 'Customer'}</strong><span>₹{o.total}</span></div>
          <p className="muted">{o.items.map(i => i.name).join(', ')} · {new Date(o.createdAt).toLocaleString()}</p>
          <label>Status
            <select value={o.status} onChange={e => setStatus(o._id, e.target.value)}>{STATUSES.map(s => <option key={s}>{s}</option>)}</select>
          </label>
        </div>
      ))}
    </>
  );
}

export default function Admin() {
  const [tab, setTab] = useState('orders');
  return (
    <>
      <div className="tabs">
        <button className={tab === 'orders' ? '' : 'ghost'} onClick={() => setTab('orders')}>Orders</button>
        <button className={tab === 'inventory' ? '' : 'ghost'} onClick={() => setTab('inventory')}>Inventory</button>
      </div>
      {tab === 'orders' ? <Orders /> : <Inventory />}
    </>
  );
}
