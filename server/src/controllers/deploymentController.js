const Deployment = require('../models/Deployment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const pick = require('../utils/pick');

const FIELDS = ['service', 'version', 'environment', 'result', 'notes', 'deployedBy'];
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/deployments?environment=&result=&q=
exports.list = asyncHandler(async (req, res) => {
  const { environment, result, q } = req.query;
  const filter = {};

  if (environment !== undefined && environment !== '') {
    if (typeof environment !== 'string' || !Deployment.ENVIRONMENTS.includes(environment)) {
      throw new AppError('Invalid environment filter', 400);
    }
    filter.environment = environment;
  }
  if (result !== undefined && result !== '') {
    if (typeof result !== 'string' || !Deployment.RESULTS.includes(result)) {
      throw new AppError('Invalid result filter', 400);
    }
    filter.result = result;
  }
  if (q !== undefined && q !== '') {
    if (typeof q !== 'string') throw new AppError('Invalid search text', 400);
    filter.service = new RegExp(escapeRegex(q.trim()), 'i');
  }

  const deployments = await Deployment.find(filter).sort({ createdAt: -1 }).limit(200);
  res.json({ data: deployments });
});

// POST /api/deployments
exports.create = asyncHandler(async (req, res) => {
  const deployment = await Deployment.create(pick(req.body, FIELDS));
  res.status(201).json({ data: deployment });
});

// DELETE /api/deployments/:id
exports.remove = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findByIdAndDelete(req.params.id);
  if (!deployment) throw new AppError('Deployment not found', 404);
  res.status(204).end();
});
