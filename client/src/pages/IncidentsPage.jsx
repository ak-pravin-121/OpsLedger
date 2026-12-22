import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { SEVERITIES, STATUSES } from '../constants.js';
import IncidentForm from '../components/IncidentForm.jsx';
import Badge from '../components/Badge.jsx';

const formatDate = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function IncidentsPage({ onChange }) {
  const [incidents, setIncidents] = useState([]);
  const [filters, setFilters] = useState({ q: '', severity: '', status: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setIncidents(await api.listIncidents(filters));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  // Wait a moment after typing so we do not call the API on every keystroke.
  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const setFilter = (event) => setFilters({ ...filters, [event.target.name]: event.target.value });

  function afterSave() {
    setShowForm(false);
    setEditing(null);
    load();
    onChange();
  }

  async function changeStatus(incident, status) {
    try {
      await api.updateIncident(incident._id, { status });
      load();
      onChange();
    } catch (e) {
      setError(e.message);
    }
  }

  async function remove(incident) {
    if (!window.confirm(`Delete "${incident.title}"? This cannot be undone.`)) return;
    try {
      await api.deleteIncident(incident._id);
      load();
      onChange();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div>
      <div className="toolbar">
        <input name="q" type="search" placeholder="Search title or service" value={filters.q} onChange={setFilter} aria-label="Search incidents" />
        <select name="severity" value={filters.severity} onChange={setFilter} aria-label="Filter by severity">
          <option value="">All severities</option>
          {SEVERITIES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <select name="status" value={filters.status} onChange={setFilter} aria-label="Filter by status">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button className="btn primary" onClick={() => { setEditing(null); setShowForm(true); }}>Report incident</button>
      </div>

      {(showForm || editing) && (
        <IncidentForm key={editing?._id || 'new'} incident={editing} onSaved={afterSave} onCancel={() => { setShowForm(false); setEditing(null); }} />
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <p className="muted">Loading incidents…</p>}
      {!loading && !error && incidents.length === 0 && (
        <p className="empty">No incidents match. Report one, or clear the filters.</p>
      )}

      <ul className="plain-list cards">
        {incidents.map((incident) => (
          <li key={incident._id} className={`rail sev-${incident.severity.toLowerCase()}`}>
            <div className="card-main">
              <div className="card-head">
                <strong>{incident.title}</strong>
                <Badge kind="sev" value={incident.severity} />
              </div>
              <div className="muted small">
                {incident.service} · reported by {incident.reportedBy} on {formatDate(incident.createdAt)}
                {incident.resolvedAt && ` · resolved ${formatDate(incident.resolvedAt)}`}
              </div>
              {incident.description && <p className="desc">{incident.description}</p>}
            </div>
            <div className="card-actions">
              <select value={incident.status} onChange={(e) => changeStatus(incident, e.target.value)} aria-label={`Status of ${incident.title}`}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
              <button className="btn" onClick={() => { setShowForm(false); setEditing(incident); }}>Edit</button>
              <button className="btn danger" onClick={() => remove(incident)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
