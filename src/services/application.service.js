const prisma = require('../config/db');

const applyForGrant = async (grantId, data, granteeId) => {
  const grant = await prisma.grants.findUnique({ where: { id: grantId } });
  if (!grant) throw new Error('Grant not found');

  const existingApp = await prisma.applications.findFirst({
    where: { grant_id: grantId, grantee_id: granteeId }
  });

  if (existingApp) throw new Error('Already applied for this grant');

  const application = await prisma.applications.create({
    data: {
      grant_id: grantId,
      grantee_id: granteeId,
      proposal: data.proposal,
      status: 'submitted'
    }
  });

  return application;
};

const getApplicationsForGrant = async (grantId, userId) => {
  const grant = await prisma.grants.findUnique({ where: { id: grantId } });
  if (!grant) throw new Error('Grant not found');

  if (grant.grantor_id !== userId) {
    throw new Error('Forbidden: Only the grant owner can view these applications');
  }

  const applications = await prisma.applications.findMany({
    where: { grant_id: grantId },
    include: { grantee: { select: { name: true, email: true } } }
  });

  return applications;
};

const getApplicationById = async (id, userId) => {
  const application = await prisma.applications.findUnique({
    where: { id },
    include: {
      grant: { select: { grantor_id: true } }
    }
  });

  if (!application) throw new Error('Application not found');

  if (application.grantee_id !== userId && application.grant.grantor_id !== userId) {
    throw new Error('Forbidden: Not authorized to view this application');
  }

  return application;
};

module.exports = {
  applyForGrant,
  getApplicationsForGrant,
  getApplicationById
};
