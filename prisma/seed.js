const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const roles = ['ADMIN', 'GRANTOR', 'GRANTEE'];

  for (const roleName of roles) {
    await prisma.roles.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName },
    });
  }
  console.log('Roles seeded.');

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@example.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123';
  const passwordHash = await bcrypt.hash(adminPassword, 10);

  let adminUser = await prisma.users.findUnique({
    where: { email: adminEmail },
  });

  if (!adminUser) {
    adminUser = await prisma.users.create({
      data: {
        name: 'Admin',
        email: adminEmail,
        password_hash: passwordHash,
      },
    });
  }

  const adminRole = await prisma.roles.findUnique({
    where: { name: 'ADMIN' },
  });

  if (adminRole) {
    const userRole = await prisma.user_roles.findUnique({
      where: {
        user_id_role_id: {
          user_id: adminUser.id,
          role_id: adminRole.id,
        },
      },
    });

    if (!userRole) {
      await prisma.user_roles.create({
        data: {
          user_id: adminUser.id,
          role_id: adminRole.id,
        },
      });
    }
  }

  console.log('Admin user seeded.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
