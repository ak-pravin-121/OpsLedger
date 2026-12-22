import { useState } from 'react';
import { api } from '../api.js';
import { ENVIRONMENTS, RESULTS } from '../constants.js';
import Field from './Field.jsx';

const EMPTY = { service: '', version: '', environment: 'dev', result: 'Success', notes: '', deployedBy: '' };

function validate(form) {
  const errors = {};
  if (!form.service.trim()) errors.service = 'Service name is required';
  if (!/^v?\d+\.\d+\.\d+$/.test(form.version.trim())) errors.version = 'Version must look like 1.4.2 or v1.4.2';
  if (!form.deployedBy.trim()) errors.deployedBy = 'Deployer name is required';
  if (form.notes.length > 500) errors.notes = 'Notes must be 500 characters or fewer';
  return errors;
}

export default function DeploymentForm({ onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);

  const change = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    const found = validate(form);
    setErrors(found);
    setSubmitError('');
    if (Object.keys(found).length) return;

    setSaving(true);
    try {
      await api.createDeployment(form);
      setForm(EMPTY);
      onSaved();
    } catch (error) {
      setErrors(error.fieldErrors || {});
      setSubmitError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="panel form" onSubmit={submit} noValidate>
      <h2>Log a deployment</h2>
      <div className="form-grid">
        <Field label="Service" error={errors.service}>
          <input name="service" value={form.service} onChange={change} placeholder="web-frontend" />
        </Field>
        <Field label="Version" error={errors.version}>
          <input name="version" value={form.version} onChange={change} placeholder="v1.4.2" />
        </Field>
        <Field label="Environment" error={errors.environment}>
          <select name="environment" value={form.environment} onChange={change}>
            {ENVIRONMENTS.map((e) => <option key={e}>{e}</option>)}
          </select>
        </Field>
        <Field label="Result" error={errors.result}>
          <select name="result" value={form.result} onChange={change}>
            {RESULTS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </Field>
        <Field label="Deployed by" error={errors.deployedBy}>
          <input name="deployedBy" value={form.deployedBy} onChange={change} placeholder="Your name" />
        </Field>
      </div>
      <Field label="Notes" error={errors.notes}>
        <textarea name="notes" rows="2" value={form.notes} onChange={change} />
      </Field>
      {submitError && <p className="form-error" role="alert">{submitError}</p>}
      <div className="actions">
        <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : 'Log deployment'}</button>
      </div>
    </form>
  );
}
