const Incident = require('../models/Incident');
const Deployment = require('../models/Deployment');
const asyncHandler = require('../utils/asyncHandler');

// GET /api/stats - numbers for the dashboard
exports.getStats = asyncHandler(async (req, res) => {
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const unresolved = { status: { $ne: 'Resolved' } };

  const [openIncidents, criticalOpen, resolvedIncidents, deploymentsThisWeek, failedThisWeek, severityRows, recentIncidents] =
    await Promise.all([
      Incident.countDocuments(unresolved),
      Incident.countDocuments({ ...unresolved, severity: 'Critical' }),
      Incident.countDocuments({ status: 'Resolved' }),
      Deployment.countDocuments({ createdAt: { $gte: weekAgo } }),
      Deployment.countDocuments({ createdAt: { $gte: weekAgo }, result: 'Failed' }),
      Incident.aggregate([{ $match: unresolved }, { $group: { _id: '$severity', count: { $sum: 1 } } }]),
      Incident.find(unresolved).sort({ createdAt: -1 }).limit(5),
    ]);

  // Make sure every severity appears, even with a count of 0.
  const openBySeverity = Object.fromEntries(Incident.SEVERITIES.map((s) => [s, 0]));
  for (const row of severityRows) openBySeverity[row._id] = row.count;

  res.json({
    data: {
      openIncidents,
      criticalOpen,
      resolvedIncidents,
      deploymentsThisWeek,
      failedThisWeek,
      openBySeverity,
      recentIncidents,
    },
  });
});
