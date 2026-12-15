import { useEffect, useState } from 'react';
import { api } from '../api';

const STEPS = [['base', 'Choose a pizza base'], ['sauce', 'Choose a sauce'], ['cheese', 'Choose a cheese'], ['vegetable', 'Choose your vegetables']];
const STATUSES = ['Order Received', 'In Kitchen', 'Sent to Delivery'];
const EMPTY = { base: '', sauce: '', cheese: '', vegetables: [] };

export default function Dashboard() {
  const [menu, setMenu] = useState(null);
  const [orders, setOrders] = useState([]);
  const [pick, setPick] = useState(EMPTY);
  const [step, setStep] = useState(0);          // 0 = browsing, 1-4 = builder steps, 5 = order summary
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  const loadMenu = () => api('/menu').then(setMenu).catch(e => setMsg(e.message));
  const loadOrders = () => api('/orders/mine').then(d => setOrders(d.orders)).catch(() => {});
  useEffect(() => {
    loadMenu(); loadOrders();
    const timer = setInterval(loadOrders, 5000);   // live status via polling
    return () => clearInterval(timer);
  }, []);

  if (!menu) return <p className="muted">{msg || 'Loading menu…'}</p>;

  const find = id => menu.items.find(i => i._id === id);
  const byName = (category, name) => menu.items.find(i => i.category === category && i.name === name);
  const chosen = [pick.base, pick.sauce, pick.cheese, ...pick.vegetables].filter(Boolean).map(find);
  const total = chosen.reduce((sum, i) => sum + i.price, 0);

  function choosePreset(p) {
    setPick({
      base: byName('base', p.base)?._id || '', sauce: byName('sauce', p.sauce)?._id || '', cheese: byName('cheese', p.cheese)?._id || '',
      vegetables: p.vegetables.map(n => byName('vegetable', n)?._id).filter(Boolean),
    });
    setMsg(''); setStep(5);
  }
  const presetPrice = p => [byName('base', p.base), byName('sauce', p.sauce), byName('cheese', p.cheese), ...p.vegetables.map(n => byName('vegetable', n))]
    .filter(Boolean).reduce((s, i) => s + i.price, 0);

  async function pay() {
    setBusy(true); setMsg('');
    try {
      const c = await api('/orders/checkout', { method: 'POST', body: pick });
      const rz = new window.Razorpay({
        key: c.keyId, amount: c.amount, currency: c.currency, order_id: c.razorpayOrderId,
        name: 'Pizza Delivery', description: 'Your pizza order',
        handler: async response => {
          try {
            await api('/orders/verify', { method: 'POST', body: response });
            setMsg('Payment successful. Your order is confirmed.'); setStep(0); setPick(EMPTY);
            loadOrders(); loadMenu();
          } catch (e) { setMsg(e.message); }
          setBusy(false);
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rz.on('payment.failed', () => { setMsg('Payment failed. Please try again.'); setBusy(false); });
      rz.open();
    } catch (e) { setMsg(e.message); setBusy(false); }
  }

  const cat = step >= 1 && step <= 4 ? STEPS[step - 1][0] : null;
  const canNext = cat === 'vegetable' || (cat && pick[cat]);

  function toggleOption(item) {
    if (cat === 'vegetable') {
      const has = pick.vegetables.includes(item._id);
      setPick({ ...pick, vegetables: has ? pick.vegetables.filter(v => v !== item._id) : [...pick.vegetables, item._id] });
    } else setPick({ ...pick, [cat]: item._id });
  }

  return (
    <>
      {msg && <p className={msg.startsWith('Payment successful') ? 'ok banner' : 'error banner'} role="status">{msg}</p>}

      {step === 0 && (
        <section>
          <h2>Our pizzas</h2>
          <div className="grid">
            {menu.presets.map(p => (
              <div className="card" key={p.name}>
                <h3>{p.name}</h3>
                <p className="muted">{p.base} base, {p.sauce}, {p.cheese}, {p.vegetables.join(', ')}</p>
                <p className="price">₹{presetPrice(p)}</p>
                <button onClick={() => choosePreset(p)}>Order this pizza</button>
              </div>
            ))}
            <div className="card build">
              <h3>Build your own</h3>
              <p className="muted">Pick the base, sauce, cheese and vegetables yourself.</p>
              <button onClick={() => { setPick(EMPTY); setMsg(''); setStep(1); }}>Start building</button>
            </div>
          </div>
        </section>
      )}

      {cat && (
        <section className="card">
          <h2>Step {step} of 4: {STEPS[step - 1][1]}</h2>
          <div className="options">
            {menu.items.filter(i => i.category === cat).map(i => {
              const checked = cat === 'vegetable' ? pick.vegetables.includes(i._id) : pick[cat] === i._id;
              return (
                <label key={i._id} className={`option ${checked ? 'on' : ''} ${i.stock < 1 ? 'off' : ''}`}>
                  <input type={cat === 'vegetable' ? 'checkbox' : 'radio'} name={cat} checked={checked} disabled={i.stock < 1} onChange={() => toggleOption(i)} />
                  <span>{i.name}</span><span className="muted">{i.stock < 1 ? 'Out of stock' : `₹${i.price}`}</span>
                </label>
              );
            })}
          </div>
          <div className="actions">
            <button className="ghost" onClick={() => setStep(step === 1 ? 0 : step - 1)}>Back</button>
            <button disabled={!canNext} onClick={() => setStep(step + 1)}>{step === 4 ? 'Review order' : 'Next'}</button>
          </div>
        </section>
      )}

      {step === 5 && (
        <section className="card">
          <h2>Order summary</h2>
          <ul className="summary">
            {chosen.map(i => <li key={i._id}><span>{i.name} <small className="muted">({i.category})</small></span><span>₹{i.price}</span></li>)}
            <li className="total"><span>Total</span><span>₹{total}</span></li>
          </ul>
          <div className="actions">
            <button className="ghost" onClick={() => setStep(1)}>Change ingredients</button>
            <button className="ghost" onClick={() => { setStep(0); setPick(EMPTY); }}>Cancel</button>
            <button disabled={busy || !pick.base || !pick.sauce || !pick.cheese} onClick={pay}>{busy ? 'Opening payment…' : `Pay ₹${total} with Razorpay`}</button>
          </div>
        </section>
      )}

      <section>
        <h2>Your orders</h2>
        {orders.length === 0 && <p className="muted">No orders yet. Pick a pizza above to get started.</p>}
        {orders.map(o => {
          const at = STATUSES.indexOf(o.status);
          return (
            <div className="card order" key={o._id}>
              <div className="between"><strong>Order #{o._id.slice(-6)}</strong><span>₹{o.total}</span></div>
              <p className="muted">{o.items.map(i => i.name).join(', ')} · {new Date(o.createdAt).toLocaleString()}</p>
              <ol className="track">{STATUSES.map((s, i) => <li key={s} className={i <= at ? 'done' : ''}>{s}</li>)}</ol>
            </div>
          );
        })}
      </section>
    </>
  );
}
