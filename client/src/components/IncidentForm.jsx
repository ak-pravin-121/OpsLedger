import { useState } from 'react';
import { api } from '../api.js';
import { SEVERITIES, STATUSES } from '../constants.js';
import Field from './Field.jsx';

const EMPTY = { title: '', service: '', severity: 'Medium', status: 'Open', description: '', reportedBy: '' };

// Same rules as the server model, so people get instant feedback.
// The server still validates everything again.
function validate(form) {
  const errors = {};
  const title = form.title.trim();
  if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  else if (title.length > 100) errors.title = 'Title must be 100 characters or fewer';
  if (!form.service.trim()) errors.service = 'Service name is required';
  if (!form.reportedBy.trim()) errors.reportedBy = 'Reporter name is required';
  if (form.description.length > 1000) errors.description = 'Description must be 1000 characters or fewer';
  return errors;
}

export default function IncidentForm({ incident, onSaved, onCancel }) {
  const editing = Boolean(incident);
  const [form, setForm] = useState(editing ? { ...EMPTY, ...incident } : EMPTY);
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
      const payload = {
        title: form.title, service: form.service, severity: form.severity, status: form.status,
        description: form.description, reportedBy: form.reportedBy,
      };
      if (editing) await api.updateIncident(incident._id, payload);
      else await api.createIncident(payload);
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
      <h2>{editing ? 'Edit incident' : 'Report an incident'}</h2>
      <div className="form-grid">
        <Field label="Title" error={errors.title}>
          <input name="title" value={form.title} onChange={change} placeholder="Checkout API returning 500 errors" />
        </Field>
        <Field label="Service" error={errors.service}>
          <input name="service" value={form.service} onChange={change} placeholder="payments-api" />
        </Field>
        <Field label="Severity" error={errors.severity}>
          <select name="severity" value={form.severity} onChange={change}>
            {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Status" error={errors.status}>
          <select name="status" value={form.status} onChange={change}>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
        </Field>
        <Field label="Reported by" error={errors.reportedBy}>
          <input name="reportedBy" value={form.reportedBy} onChange={change} placeholder="Your name" />
        </Field>
      </div>
      <Field label="What happened?" error={errors.description}>
        <textarea name="description" rows="3" value={form.description} onChange={change} />
      </Field>
      {submitError && <p className="form-error" role="alert">{submitError}</p>}
      <div className="actions">
        <button className="btn primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save changes' : 'Report incident'}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
