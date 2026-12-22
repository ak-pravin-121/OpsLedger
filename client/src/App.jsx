import { useEffect, useState } from 'react';
import Dashboard from './pages/Dashboard.jsx';
import IncidentsPage from './pages/IncidentsPage.jsx';
import DeploymentsPage from './pages/DeploymentsPage.jsx';

import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import { api, auth } from './api.js';

const TABS = ['Dashboard', 'Incidents', 'Deployments'];

export default function App() {
  const [tab, setTab] = useState('Dashboard');
  // Bumped whenever data changes so the dashboard reloads its numbers.
  const [refreshKey, setRefreshKey] = useState(0);
  const dataChanged = () => setRefreshKey((n) => n + 1);

  // undefined = still checking the saved token, null = logged out
  const [user, setUser] = useState(() => (auth.getToken() ? undefined : null));
  const [registering, setRegistering] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    if (!auth.getToken()) return;
    api.me().then(setUser).catch((error) => {
      // api.js handles expired tokens only outside /auth, so check the saved session here.
      if (error.message === 'Please log in again') {
        auth.clear();
        setUser(null);
      } else setLoadError(error.message);
    });
  }, []);

  function logout() {
    auth.clear();
    setTab('Dashboard');
    setRegistering(false);
    setUser(null);
  }

  if (loadError) return <p className="app form-error" role="alert">{loadError}</p>;
  if (user === undefined) return <p className="app muted">Loading…</p>;
  if (!user) {
    const Page = registering ? RegisterPage : LoginPage;
    return <Page onAuth={setUser} onSwitch={() => setRegistering(!registering)} />;
  }

  return (
    <div className="app">
      <header className="topbar">
        <h1>DeployLog</h1>
        <p className="muted">What shipped, what broke, what is still open.</p>
        <p className="small">
          Signed in as {user.name} <button className="btn" onClick={logout}>Log out</button>
        </p>
        <nav aria-label="Sections">
          {TABS.map((name) => (
            <button key={name} className={`tab ${tab === name ? 'active' : ''}`} aria-current={tab === name ? 'page' : undefined} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </nav>
      </header>
      <main>
        {tab === 'Dashboard' && <Dashboard refreshKey={refreshKey} />}
        {tab === 'Incidents' && <IncidentsPage onChange={dataChanged} />}
        {tab === 'Deployments' && <DeploymentsPage onChange={dataChanged} />}
      </main>
    </div>
  );
}
