const Incident = require('../models/Incident');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const pick = require('../utils/pick');

const FIELDS = ['title', 'service', 'severity', 'status', 'description', 'reportedBy'];
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/incidents?severity=&status=&q=
exports.list = asyncHandler(async (req, res) => {
  const { severity, status, q } = req.query;
  const filter = {};

  // Only accept known string values; this also blocks query-operator injection like ?status[$ne]=x
  if (severity !== undefined && severity !== '') {
    if (typeof severity !== 'string' || !Incident.SEVERITIES.includes(severity)) {
      throw new AppError('Invalid severity filter', 400);
    }
    filter.severity = severity;
  }
  if (status !== undefined && status !== '') {
    if (typeof status !== 'string' || !Incident.STATUSES.includes(status)) {
      throw new AppError('Invalid status filter', 400);
    }
    filter.status = status;
  }
  if (q !== undefined && q !== '') {
    if (typeof q !== 'string') throw new AppError('Invalid search text', 400);
    const pattern = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ title: pattern }, { service: pattern }];
  }

  const incidents = await Incident.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ data: incidents });
});

// GET /api/incidents/:id
exports.getOne = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found', 404);
  res.json({ data: incident });
});

// POST /api/incidents
exports.create = asyncHandler(async (req, res) => {
  const incident = await Incident.create(pick(req.body, FIELDS));
  res.status(201).json({ data: incident });
});

// PUT /api/incidents/:id
// Load, change, then save() so schema validation and the resolvedAt hook both run.
exports.update = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) throw new AppError('Incident not found', 404);
  incident.set(pick(req.body, FIELDS));
  await incident.save();
  res.json({ data: incident });
});

// DELETE /api/incidents/:id
exports.remove = asyncHandler(async (req, res) => {
  const incident = await Incident.findByIdAndDelete(req.params.id);
  if (!incident) throw new AppError('Incident not found', 404);
  res.status(204).end();
});
