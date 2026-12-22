const express = require('express');
const cors = require('cors');
const incidentRoutes = require('./routes/incidentRoutes');
const deploymentRoutes = require('./routes/deploymentRoutes');
const statsRoutes = require('./routes/statsRoutes');
const authRoutes = require('./routes/authRoutes');
const requireAuth = require('./middleware/requireAuth');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The app is built separately from server.js so tests can import it without opening a port.
const app = express();

app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '10kb' }));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', authRoutes);
app.use('/api/incidents', requireAuth, incidentRoutes);
app.use('/api/deployments', requireAuth, deploymentRoutes);
app.use('/api/stats', requireAuth, statsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
