// Fills the database with sample data (handy for screenshots). Run: npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Incident = require('./models/Incident');
const Deployment = require('./models/Deployment');

const incidents = [
  { title: 'Checkout API returning 500 errors', service: 'payments-api', severity: 'Critical', status: 'Investigating', description: 'Spike in 500s after the 2.4.0 release. Rolling back is being considered.', reportedBy: 'Asha' },
  { title: 'Slow image uploads', service: 'media-service', severity: 'Medium', status: 'Open', description: 'Uploads over 5 MB take more than 20 seconds.', reportedBy: 'Rohan' },
  { title: 'Login emails delayed', service: 'auth-service', severity: 'High', status: 'Open', description: 'Verification emails arrive 10+ minutes late.', reportedBy: 'Meera' },
  { title: 'Dashboard chart not loading', service: 'web-frontend', severity: 'Low', status: 'Resolved', description: 'Caused by a missing env variable in staging.', reportedBy: 'Kabir' },
];

const deployments = [
  { service: 'payments-api', version: 'v2.4.0', environment: 'production', result: 'Failed', notes: 'Rolled back after error spike.', deployedBy: 'Asha' },
  { service: 'payments-api', version: 'v2.3.9', environment: 'production', result: 'Success', notes: 'Stable release.', deployedBy: 'Asha' },
  { service: 'web-frontend', version: 'v1.12.1', environment: 'staging', result: 'Success', notes: 'Fixed chart env variable.', deployedBy: 'Kabir' },
  { service: 'auth-service', version: 'v0.9.4', environment: 'dev', result: 'Success', notes: '', deployedBy: 'Meera' },
];

(async () => {
  try {
    await connectDB(process.env.MONGODB_URI);
    await Promise.all([Incident.deleteMany({}), Deployment.deleteMany({})]);
    for (const item of incidents) await Incident.create(item); // create() so the resolvedAt hook runs
    await Deployment.insertMany(deployments);
    console.log(`Seeded ${incidents.length} incidents and ${deployments.length} deployments.`);
  } catch (error) {
    console.error('Seeding failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
