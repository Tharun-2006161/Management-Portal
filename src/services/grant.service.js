const prisma = require('../config/db');
const { redisClient } = require('../config/redis');

const createGrant = async (data, grantorId) => {
  const grant = await prisma.grants.create({
    data: {
      ...data,
      grantor_id: grantorId
    }
  });
  await redisClient.del('grants_list');
  return grant;
};

const getGrants = async () => {
  const cached = await redisClient.get('grants_list');
  if (cached) {
    return JSON.parse(cached);
  }

  const grants = await prisma.grants.findMany({
    include: { grantor: { select: { name: true, email: true } } }
  });

  await redisClient.setEx('grants_list', 60, JSON.stringify(grants));
  return grants;
};

const getGrantById = async (id) => {
  const grant = await prisma.grants.findUnique({
    where: { id },
    include: { grantor: { select: { id: true, name: true, email: true } } }
  });
  if (!grant) throw new Error('Grant not found');
  return grant;
};

const updateGrant = async (id, data, userId, roles) => {
  const grant = await prisma.grants.findUnique({ where: { id } });
  if (!grant) throw new Error('Grant not found');

  // Only creator can update (GRANTOR)
  if (grant.grantor_id !== userId) {
    throw new Error('Forbidden: Only the grant creator can update it');
  }

  const updatedGrant = await prisma.grants.update({
    where: { id },
    data
  });
  await redisClient.del('grants_list');
  return updatedGrant;
};

const deleteGrant = async (id, userId, roles) => {
  const grant = await prisma.grants.findUnique({ where: { id } });
  if (!grant) throw new Error('Grant not found');

  const isAdmin = roles.includes('ADMIN');
  if (grant.grantor_id !== userId && !isAdmin) {
    throw new Error('Forbidden: Not authorized to delete this grant');
  }

  await prisma.grants.delete({ where: { id } });
  await redisClient.del('grants_list');
  return { message: 'Grant deleted successfully' };
};

module.exports = {
  createGrant,
  getGrants,
  getGrantById,
  updateGrant,
  deleteGrant
};
