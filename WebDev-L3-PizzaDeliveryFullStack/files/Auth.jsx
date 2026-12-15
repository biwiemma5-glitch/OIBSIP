import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { api } from '../api';
import { useAuth } from '../auth.jsx';

function AuthForm({ title, fields, button, onSubmit, footer }) {
  const [values, setValues] = useState({});
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(''); setOk(''); setBusy(true);
    try { const message = await onSubmit(values); if (message) setOk(message); }
    catch (err) { setError(err.message); }
    setBusy(false);
  }

  return (
    <form className="card auth" onSubmit={submit}>
      <h1>{title}</h1>
      {fields.map(f => (
        <label key={f.name}>{f.label}
          <input type={f.type || 'text'} value={values[f.name] || ''} required
            onChange={e => setValues({ ...values, [f.name]: e.target.value })} />
        </label>
      ))}
      {error && <p className="error" role="alert">{error}</p>}
      {ok && <p className="ok">{ok}</p>}
      <button disabled={busy}>{busy ? 'Please wait…' : button}</button>
      {footer}
    </form>
  );
}

const EMAIL = { name: 'email', label: 'Email', type: 'email' };
const PASSWORD = { name: 'password', label: 'Password', type: 'password' };

function LoginBase({ admin }) {
  const { user, login } = useAuth();
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/'} replace />;
  return (
    <AuthForm title={admin ? 'Admin login' : 'Log in'} button="Log in" fields={[EMAIL, PASSWORD]}
      onSubmit={async v => { const d = await api(admin ? '/auth/admin/login' : '/auth/login', { method: 'POST', body: v }); login(d.token, d.user); }}
      footer={!admin && <p className="links"><Link to="/register">Create an account</Link> · <Link to="/forgot-password">Forgot password?</Link></p>} />
  );
}
export const Login = () => <LoginBase />;
export const AdminLogin = () => <LoginBase admin />;

export function Register() {
  return (
    <AuthForm title="Create your account" button="Register"
      fields={[{ name: 'name', label: 'Name' }, EMAIL, { ...PASSWORD, label: 'Password (8+ characters, with a number)' }]}
      onSubmit={async v => (await api('/auth/register', { method: 'POST', body: v })).message}
      footer={<p className="links">Already registered? <Link to="/login">Log in</Link></p>} />
  );
}

export function VerifyEmail() {
  const { token } = useParams();
  const [state, setState] = useState({ text: 'Verifying your email…', ok: false });
  useEffect(() => {
    api('/auth/verify-email', { method: 'POST', body: { token } })
      .then(d => setState({ text: d.message, ok: true }))
      .catch(e => setState({ text: e.message, ok: false }));
  }, [token]);
  return (
    <div className="card auth"><h1>Email verification</h1>
      <p className={state.ok ? 'ok' : ''}>{state.text}</p>
      <Link to="/login">Go to login</Link></div>
  );
}

export function Forgot() {
  return (
    <AuthForm title="Forgot your password?" button="Send reset link" fields={[EMAIL]}
      onSubmit={async v => (await api('/auth/forgot-password', { method: 'POST', body: v })).message}
      footer={<p className="links"><Link to="/login">Back to login</Link></p>} />
  );
}

export function Reset() {
  const { token } = useParams();
  return (
    <AuthForm title="Choose a new password" button="Update password"
      fields={[{ ...PASSWORD, label: 'New password (8+ characters, with a number)' }]}
      onSubmit={async v => (await api('/auth/reset-password', { method: 'POST', body: { token, password: v.password } })).message}
      footer={<p className="links"><Link to="/login">Go to login</Link></p>} />
  );
}
