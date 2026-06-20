const prisma = require('../config/db');

const assignRole = async (userId, roleName) => {
  const role = await prisma.roles.findUnique({ where: { name: roleName } });
  if (!role) {
    throw new Error('Role not found');
  }

  const user = await prisma.users.findUnique({ where: { id: userId } });
  if (!user) {
    throw new Error('User not found');
  }

  const existing = await prisma.user_roles.findUnique({
    where: {
      user_id_role_id: {
        user_id: userId,
        role_id: role.id
      }
    }
  });

  if (!existing) {
    await prisma.user_roles.create({
      data: {
        user_id: userId,
        role_id: role.id
      }
    });
  }

  const updatedUser = await prisma.users.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      roles: {
        select: {
          role: { select: { name: true } }
        }
      }
    }
  });

  return updatedUser;
};

module.exports = {
  assignRole
};
