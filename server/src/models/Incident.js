const mongoose = require('mongoose');

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Investigating', 'Resolved'];

const incidentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title must be 100 characters or fewer'],
    },
    service: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
      maxlength: [50, 'Service name must be 50 characters or fewer'],
    },
    severity: {
      type: String,
      enum: { values: SEVERITIES, message: 'Severity must be one of: ' + SEVERITIES.join(', ') },
      default: 'Medium',
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: 'Status must be one of: ' + STATUSES.join(', ') },
      default: 'Open',
    },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, 'Description must be 1000 characters or fewer'],
      default: '',
    },
    reportedBy: {
      type: String,
      required: [true, 'Reporter name is required'],
      trim: true,
      maxlength: [50, 'Reporter name must be 50 characters or fewer'],
    },
    resolvedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Keep resolvedAt in sync with status so the data cannot contradict itself.
incidentSchema.pre('save', function () {
  if (this.status === 'Resolved') {
    if (!this.resolvedAt) this.resolvedAt = new Date();
  } else {
    this.resolvedAt = null;
  }
});

const Incident = mongoose.model('Incident', incidentSchema);
Incident.SEVERITIES = SEVERITIES;
Incident.STATUSES = STATUSES;

module.exports = Incident;
