import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { SEVERITIES } from '../constants.js';
import Badge from '../components/Badge.jsx';

const formatDate = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function Dashboard({ refreshKey }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    api.getStats().then(setStats).catch((e) => setError(e.message));
  }, [refreshKey]);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!stats) return <p className="muted">Loading summary…</p>;

  const maxOpen = Math.max(1, ...Object.values(stats.openBySeverity));

  return (
    <div className="dashboard">
      <section className="figures">
        <div className="figure"><strong>{stats.openIncidents}</strong><span>Open incidents</span></div>
        <div className={`figure ${stats.criticalOpen ? 'alert' : ''}`}><strong>{stats.criticalOpen}</strong><span>Critical and unresolved</span></div>
        <div className="figure"><strong>{stats.deploymentsThisWeek}</strong><span>Deployments in the last 7 days</span></div>
        <div className={`figure ${stats.failedThisWeek ? 'alert' : ''}`}><strong>{stats.failedThisWeek}</strong><span>Failed deployments this week</span></div>
      </section>

      <div className="two-col">
        <section className="panel">
          <h2>Open incidents by severity</h2>
          {SEVERITIES.slice().reverse().map((severity) => (
            <div className="bar-row" key={severity}>
              <span className="bar-label">{severity}</span>
              <div className="bar-track">
                <div className={`bar sev-${severity.toLowerCase()}`} style={{ width: `${(stats.openBySeverity[severity] / maxOpen) * 100}%` }} />
              </div>
              <span className="bar-count">{stats.openBySeverity[severity]}</span>
            </div>
          ))}
          <p className="muted small">{stats.resolvedIncidents} incidents resolved so far.</p>
        </section>

        <section className="panel">
          <h2>Latest open incidents</h2>
          {stats.recentIncidents.length === 0 ? (
            <p className="muted">Nothing is open right now.</p>
          ) : (
            <ul className="plain-list">
              {stats.recentIncidents.map((incident) => (
                <li key={incident._id} className={`rail sev-${incident.severity.toLowerCase()}`}>
                  <div>
                    <strong>{incident.title}</strong>
                    <div className="muted small">{incident.service} · {formatDate(incident.createdAt)}</div>
                  </div>
                  <Badge kind="status" value={incident.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
