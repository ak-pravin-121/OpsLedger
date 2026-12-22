const mongoose = require('mongoose');

const ENVIRONMENTS = ['dev', 'staging', 'production'];
const RESULTS = ['Success', 'Failed'];

const deploymentSchema = new mongoose.Schema(
  {
    service: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [50, 'Service name must be 50 characters or fewer'],
    },
    version: {
      type: String,
      required: [true, 'Version is required'],
      trim: true,
      match: [/^v?\d+\.\d+\.\d+$/, 'Version must look like 1.4.2 or v1.4.2'],
    },
    environment: {
      type: String,
      enum: { values: ENVIRONMENTS, message: 'Environment must be one of: ' + ENVIRONMENTS.join(', ') },
      default: 'dev',
    },
    result: {
      type: String,
      enum: { values: RESULTS, message: 'Result must be one of: ' + RESULTS.join(', ') },
      default: 'Success',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [500, 'Notes must be 500 characters or fewer'],
      default: '',
    },
    deployedBy: {
      type: String,
      required: [true, 'Deployer name is required'],
      trim: true,
      maxlength: [50, 'Deployer name must be 50 characters or fewer'],
    },
  },
  { timestamps: true }
);

const Deployment = mongoose.model('Deployment', deploymentSchema);
Deployment.ENVIRONMENTS = ENVIRONMENTS;
Deployment.RESULTS = RESULTS;

module.exports = Deployment;
