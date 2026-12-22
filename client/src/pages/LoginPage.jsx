import { useState } from 'react';
import { api, auth } from '../api.js';
import Field from '../components/Field.jsx';

export default function LoginPage({ onAuth, onSwitch }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setErrors({});
    setSubmitError('');
    setSaving(true);
    try {
      const { token, user } = await api.login(form);
      auth.setToken(token);
      onAuth(user);
    } catch (error) {
      setErrors(error.fieldErrors || {});
      setSubmitError(error.message);
      setSaving(false);
    }
  }

  return (
    <div className="auth">
      <h1>DeployLog</h1>
      <p className="muted">What shipped, what broke, what is still open.</p>
      <form className="panel" onSubmit={submit}>
        <h2>Log in</h2>
        <Field label="Email" error={errors.email}>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={change} required />
        </Field>
        <Field label="Password" error={errors.password}>
          <input name="password" type="password" autoComplete="current-password" value={form.password} onChange={change} required />
        </Field>
        {submitError && <p className="form-error" role="alert">{submitError}</p>}
        <button className="btn primary" disabled={saving}>{saving ? 'Please wait…' : 'Log in'}</button>
      </form>
      <p>
        New here?{' '}
        <button type="button" className="btn" onClick={onSwitch}>Create an account</button>
      </p>
    </div>
  );
}
