require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('../src/config/db');
const User = require('../src/models/User');
const { Incident } = require('../src/models/Incident');
const { ROLES } = require('../src/utils/constants');

async function ensureUser({ name, email, password, role }) {
  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    return { user: existing, created: false };
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role,
  });
  return { user, created: true };
}

function buildSeedIncidents({ admin, alice, bob, priya }) {
  const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);

  const specs = [
    {
      incidentNumber: 'INC-2026-SEED01',
      title: 'Core VPN gateway dropping remote sessions intermittently',
      description: 'Multiple engineers report TLS VPN tunnel disconnects every 15 minutes on the primary gateway.',
      category: 'Network',
      priority: 'Critical',
      status: 'In Progress',
      reportedBy: alice._id,
      assignedTo: bob._id,
      hoursOld: 18,
    },
    {
      incidentNumber: 'INC-2026-SEED02',
      title: 'Production PostgreSQL read replica lag exceeding 45 seconds',
      description: 'Analytics queries on replica-02 are causing replication delay alerts in monitoring.',
      category: 'Database',
      priority: 'Critical',
      status: 'Open',
      reportedBy: bob._id,
      assignedTo: null,
      hoursOld: 4,
    },
    {
      incidentNumber: 'INC-2026-SEED03',
      title: 'Suspicious brute-force SSH attempts on bastion host',
      description: 'Fail2ban triggered 400+ blocked IPs against bastion-eu-01 overnight; firewall review requested.',
      category: 'Security',
      priority: 'Critical',
      status: 'Resolved',
      reportedBy: priya._id,
      assignedTo: admin._id,
      resolutionNotes: 'Blocked offending ASN ranges in security group, rotated bastion keys, and enabled strict MFA enforcement.',
      hoursOld: 36,
    },
    {
      incidentNumber: 'INC-2026-SEED04',
      title: 'Kubernetes staging node reporting disk pressure',
      description: 'Worker node k8s-stg-03 crossed 88% root volume utilization due to unpruned container images.',
      category: 'Cloud Infrastructure',
      priority: 'High',
      status: 'Closed',
      reportedBy: alice._id,
      assignedTo: bob._id,
      resolutionNotes: 'Pruned dangling container images, configured kubelet garbage collection thresholds, and verified node Ready status.',
      hoursOld: 72,
    },
    {
      incidentNumber: 'INC-2026-SEED05',
      title: 'SSO SAML login throwing 502 error for finance portal',
      description: 'Users attempting IdP-initiated login to the internal finance portal receive an HTTP 502 gateway error.',
      category: 'Software',
      priority: 'High',
      status: 'In Progress',
      reportedBy: priya._id,
      assignedTo: alice._id,
      hoursOld: 10,
    },
    {
      incidentNumber: 'INC-2026-SEED06',
      title: 'Rack 4 PDU B showing voltage fluctuation warnings',
      description: 'Data center PDU telemetry logged two under-voltage spikes on Rack 4 secondary feed.',
      category: 'Hardware',
      priority: 'High',
      status: 'Open',
      reportedBy: bob._id,
      assignedTo: admin._id,
      hoursOld: 6,
    },
    {
      incidentNumber: 'INC-2026-SEED07',
      title: 'CI/CD artifact bucket returning 403 on build uploads',
      description: 'GitHub Actions runner IAM role lacks s3:PutObject permission on the new release prefix.',
      category: 'Cloud Infrastructure',
      priority: 'High',
      status: 'Resolved',
      reportedBy: alice._id,
      assignedTo: bob._id,
      resolutionNotes: 'Updated IAM policy statement to include release-artifacts/* prefix and re-ran pipeline successfully.',
      hoursOld: 28,
    },
    {
      incidentNumber: 'INC-2026-SEED08',
      title: 'Internal DNS failing to resolve newly provisioned staging hosts',
      description: 'Split-horizon DNS zone transfer did not propagate A records for *.stg.internal.',
      category: 'Network',
      priority: 'Medium',
      status: 'Open',
      reportedBy: priya._id,
      assignedTo: null,
      hoursOld: 9,
    },
    {
      incidentNumber: 'INC-2026-SEED09',
      title: 'Workstation docking station firmware causing dual-monitor flicker',
      description: 'Three engineering laptops on Floor 2 lose external DisplayPort signal after sleep wake.',
      category: 'Hardware',
      priority: 'Low',
      status: 'Closed',
      reportedBy: alice._id,
      assignedTo: priya._id,
      resolutionNotes: 'Deployed dock firmware v3.14 across affected laptops and verified dual-display stability.',
      hoursOld: 96,
    },
    {
      incidentNumber: 'INC-2026-SEED10',
      title: 'MongoDB Atlas backup snapshot verification warning',
      description: 'Nightly automated restore verification reported missing index metadata on audit archive.',
      category: 'Database',
      priority: 'High',
      status: 'In Progress',
      reportedBy: bob._id,
      assignedTo: admin._id,
      hoursOld: 14,
    },
    {
      incidentNumber: 'INC-2026-SEED11',
      title: 'TLS certificate renewal alert for status.internal.local',
      description: 'Internal certificate expires in 6 days; ACME DNS-01 challenge failed on secondary TXT check.',
      category: 'Security',
      priority: 'High',
      status: 'Resolved',
      reportedBy: alice._id,
      assignedTo: admin._id,
      resolutionNotes: 'Fixed DNS propagation delay in ACME client config and renewed wildcard certificate for 90 days.',
      hoursOld: 44,
    },
    {
      incidentNumber: 'INC-2026-SEED12',
      title: 'Email notification service queuing transactional alerts slowly',
      description: 'SMTP relay queue depth reached 1,200 messages during morning deployment notifications.',
      category: 'Software',
      priority: 'Medium',
      status: 'In Progress',
      reportedBy: priya._id,
      assignedTo: bob._id,
      hoursOld: 12,
    },
    {
      incidentNumber: 'INC-2026-SEED13',
      title: 'Office guest Wi-Fi VLAN DHCP pool reaching 95% capacity',
      description: 'Visitor subnet 10.42.0.0/24 has only 11 free leases remaining during campus recruitment.',
      category: 'Network',
      priority: 'Medium',
      status: 'Resolved',
      reportedBy: bob._id,
      assignedTo: priya._id,
      resolutionNotes: 'Reduced DHCP lease duration from 24h to 4h and expanded subnet to /23.',
      hoursOld: 52,
    },
    {
      incidentNumber: 'INC-2026-SEED14',
      title: 'Shared conference room AV controller unresponsive',
      description: 'Touch panel in Room B-204 fails to connect to the HDMI matrix switch.',
      category: 'Hardware',
      priority: 'Low',
      status: 'Open',
      reportedBy: priya._id,
      assignedTo: null,
      hoursOld: 5,
    },
    {
      incidentNumber: 'INC-2026-SEED15',
      title: 'Cloud NAT gateway egress packet drops during peak backups',
      description: 'Port allocation exhaustion observed on NAT gateway nat-04a9f during nightly snapshot sync.',
      category: 'Cloud Infrastructure',
      priority: 'Medium',
      status: 'Closed',
      reportedBy: alice._id,
      assignedTo: admin._id,
      resolutionNotes: 'Attached secondary Elastic IP to NAT gateway and staggered backup cron schedules.',
      hoursOld: 120,
    },
    {
      incidentNumber: 'INC-2026-SEED16',
      title: 'Legacy reporting macro crashing after Windows security patch',
      description: 'Operations Excel export plugin throws COM exception after KB50412 update.',
      category: 'Software',
      priority: 'Low',
      status: 'Open',
      reportedBy: alice._id,
      assignedTo: null,
      hoursOld: 3,
    },
    {
      incidentNumber: 'INC-2026-SEED17',
      title: 'Database connection pool exhaustion in customer support API',
      description: 'Idle connections are not closing after timeout, hitting maxPoolSize=50 under moderate traffic.',
      category: 'Database',
      priority: 'Critical',
      status: 'Resolved',
      reportedBy: bob._id,
      assignedTo: alice._id,
      resolutionNotes: 'Configured socketTimeoutMS and maxIdleTimeMS in driver options and restarted API pods.',
      hoursOld: 30,
    },
    {
      incidentNumber: 'INC-2026-SEED18',
      title: 'Unrecognized service account token flagged in audit log',
      description: 'Deprecated CI token was used from an old build agent scheduled for decommissioning.',
      category: 'Security',
      priority: 'Medium',
      status: 'Closed',
      reportedBy: priya._id,
      assignedTo: admin._id,
      resolutionNotes: 'Revoked legacy service account token, retired stale runner VM, and updated token rotation runbook.',
      hoursOld: 84,
    },
    {
      incidentNumber: 'INC-2026-SEED19',
      title: 'IT onboarding checklist link returning 404 in intranet',
      description: 'New-hire hardware request wiki link points to an archived SharePoint path.',
      category: 'Other',
      priority: 'Low',
      status: 'Closed',
      reportedBy: alice._id,
      assignedTo: priya._id,
      resolutionNotes: 'Updated intranet navigation link to the current IT Service Portal request form.',
      hoursOld: 110,
    },
    {
      incidentNumber: 'INC-2026-SEED20',
      title: 'After-hours on-call pager escalation schedule out of sync',
      description: 'Primary and secondary on-call rotation calendar did not roll over cleanly for week 51.',
      category: 'Other',
      priority: 'Medium',
      status: 'In Progress',
      reportedBy: bob._id,
      assignedTo: priya._id,
      hoursOld: 7,
    },
  ];

  return specs.map((spec) => {
    const createdAt = hoursAgo(spec.hoursOld);
    const activityLog = [
      {
        action: 'Incident Created',
        previousValue: null,
        newValue: `Status: Open | Priority: ${spec.priority}`,
        performedBy: spec.reportedBy,
        timestamp: createdAt,
      },
    ];

    if (spec.assignedTo) {
      activityLog.push({
        action: 'Incident Assigned',
        previousValue: 'Unassigned',
        newValue: 'Assigned to engineer',
        performedBy: admin._id,
        timestamp: new Date(createdAt.getTime() + 20 * 60 * 1000),
      });
    }

    if (['In Progress', 'Resolved', 'Closed'].includes(spec.status)) {
      activityLog.push({
        action: 'Status Updated',
        previousValue: 'Open',
        newValue: 'In Progress',
        performedBy: spec.assignedTo || admin._id,
        timestamp: new Date(createdAt.getTime() + 45 * 60 * 1000),
      });
    }

    let resolvedAt = null;
    if (['Resolved', 'Closed'].includes(spec.status)) {
      resolvedAt = new Date(createdAt.getTime() + 2 * 60 * 60 * 1000);
      activityLog.push({
        action: 'Incident Resolved',
        previousValue: 'In Progress',
        newValue: 'Resolved',
        performedBy: spec.assignedTo || admin._id,
        timestamp: resolvedAt,
      });
    }

    if (spec.status === 'Closed') {
      activityLog.push({
        action: 'Incident Closed',
        previousValue: 'Resolved',
        newValue: 'Closed',
        performedBy: admin._id,
        timestamp: new Date(createdAt.getTime() + 3 * 60 * 60 * 1000),
      });
    }

    return {
      incidentNumber: spec.incidentNumber,
      title: spec.title,
      description: spec.description,
      category: spec.category,
      priority: spec.priority,
      status: spec.status,
      reportedBy: spec.reportedBy,
      assignedTo: spec.assignedTo,
      resolutionNotes: spec.resolutionNotes || '',
      resolvedAt,
      activityLog,
      createdAt,
      updatedAt: activityLog[activityLog.length - 1].timestamp,
    };
  });
}

async function runSeed() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Refusing to run seed script in production environment.');
    process.exit(1);
  }

  const adminName = process.env.SEED_ADMIN_NAME || 'OpsTrack Admin';
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@opstrack.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (!adminPassword || !userPassword) {
    console.error('SEED_ADMIN_PASSWORD and SEED_USER_PASSWORD must be configured in server/.env before seeding.');
    process.exit(1);
  }

  await connectDB(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for seeding...');

  const { user: admin, created: adminCreated } = await ensureUser({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: ROLES.ADMIN,
  });
  const { user: alice, created: aliceCreated } = await ensureUser({
    name: 'Alice Nair',
    email: 'alice@opstrack.local',
    password: userPassword,
    role: ROLES.USER,
  });
  const { user: bob, created: bobCreated } = await ensureUser({
    name: 'Bob Kulkarni',
    email: 'bob@opstrack.local',
    password: userPassword,
    role: ROLES.USER,
  });
  const { user: priya, created: priyaCreated } = await ensureUser({
    name: 'Priya Menon',
    email: 'priya@opstrack.local',
    password: userPassword,
    role: ROLES.USER,
  });

  const createdUsers = [adminCreated, aliceCreated, bobCreated, priyaCreated].filter(Boolean).length;
  console.log(`Users ready (newly created: ${createdUsers}, total demo accounts: 4)`);

  const seedIncidents = buildSeedIncidents({ admin, alice, bob, priya });
  let createdIncidents = 0;

  for (const incidentData of seedIncidents) {
    const exists = await Incident.exists({ incidentNumber: incidentData.incidentNumber });
    if (!exists) {
      await Incident.create(incidentData);
      createdIncidents += 1;
    }
  }

  console.log(`Incidents ready (newly created: ${createdIncidents}, skipped existing: ${seedIncidents.length - createdIncidents})`);
  await mongoose.disconnect();
  console.log('Seeding completed cleanly.');
}

runSeed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
