import { useState } from 'react';
import { api, auth } from '../api.js';
import Field from '../components/Field.jsx';

export default function RegisterPage({ onAuth, onSwitch }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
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
      const { token, user } = await api.register(form);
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
        <h2>Create your account</h2>
        <Field label="Name" error={errors.name}>
          <input name="name" type="text" autoComplete="name" value={form.name} onChange={change} required />
        </Field>
        <Field label="Email" error={errors.email}>
          <input name="email" type="email" autoComplete="email" value={form.email} onChange={change} required />
        </Field>
        <Field label="Password (at least 8 characters)" error={errors.password}>
          <input name="password" type="password" autoComplete="new-password" value={form.password} onChange={change} required minLength={8} />
        </Field>
        {submitError && <p className="form-error" role="alert">{submitError}</p>}
        <button className="btn primary" disabled={saving}>{saving ? 'Please wait…' : 'Create account'}</button>
      </form>
      <p>
        Already have an account?{' '}
        <button type="button" className="btn" onClick={onSwitch}>Log in</button>
      </p>
    </div>
  );
}
