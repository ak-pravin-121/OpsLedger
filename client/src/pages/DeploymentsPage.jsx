import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { ENVIRONMENTS, RESULTS } from '../constants.js';
import DeploymentForm from '../components/DeploymentForm.jsx';
import Badge from '../components/Badge.jsx';

const formatDate = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function DeploymentsPage({ onChange }) {
  const [deployments, setDeployments] = useState([]);
  const [filters, setFilters] = useState({ q: '', environment: '', result: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDeployments(await api.listDeployments(filters));
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load]);

  const setFilter = (event) => setFilters({ ...filters, [event.target.name]: event.target.value });

  function afterSave() {
    load();
    onChange();
  }

  async function remove(deployment) {
    if (!window.confirm(`Delete the ${deployment.service} ${deployment.version} entry?`)) return;
    try {
      await api.deleteDeployment(deployment._id);
      afterSave();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <div>
      <DeploymentForm onSaved={afterSave} />

      <div className="toolbar">
        <input name="q" type="search" placeholder="Search by service" value={filters.q} onChange={setFilter} aria-label="Search deployments" />
        <select name="environment" value={filters.environment} onChange={setFilter} aria-label="Filter by environment">
          <option value="">All environments</option>
          {ENVIRONMENTS.map((e) => <option key={e}>{e}</option>)}
        </select>
        <select name="result" value={filters.result} onChange={setFilter} aria-label="Filter by result">
          <option value="">All results</option>
          {RESULTS.map((r) => <option key={r}>{r}</option>)}
        </select>
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}
      {loading && <p className="muted">Loading deployments…</p>}
      {!loading && !error && deployments.length === 0 && (
        <p className="empty">No deployments logged yet. Add the first one above.</p>
      )}

      <ul className="plain-list cards">
        {deployments.map((d) => (
          <li key={d._id} className={`rail ${d.result === 'Failed' ? 'sev-critical' : 'sev-ok'}`}>
            <div className="card-main">
              <div className="card-head">
                <strong>{d.service} {d.version}</strong>
                <Badge kind="env" value={d.environment} />
                <Badge kind="result" value={d.result} />
              </div>
              <div className="muted small">deployed by {d.deployedBy} on {formatDate(d.createdAt)}</div>
              {d.notes && <p className="desc">{d.notes}</p>}
            </div>
            <div className="card-actions">
              <button className="btn danger" onClick={() => remove(d)}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
