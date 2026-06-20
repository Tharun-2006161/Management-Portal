const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const prisma = require('../config/db');

const register = async ({ name, email, password }) => {
  const existingUser = await prisma.users.findUnique({ where: { email } });
  if (existingUser) {
    throw new Error('Email already in use');
  }

  const password_hash = await bcrypt.hash(password, 10);

  const granteeRole = await prisma.roles.findUnique({ where: { name: 'GRANTEE' } });
  if (!granteeRole) {
    throw new Error('Role GRANTEE not found in DB. Did you run the seed?');
  }

  const user = await prisma.users.create({
    data: {
      name,
      email,
      password_hash,
      roles: {
        create: {
          role_id: granteeRole.id
        }
      }
    }
  });

  return { id: user.id, name: user.name, email: user.email };
};

const login = async ({ email, password }) => {
  const user = await prisma.users.findUnique({
    where: { email },
    include: { roles: { include: { role: true } } }
  });

  if (!user || !user.password_hash) {
    throw new Error('Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw new Error('Invalid email or password');
  }

  const roles = user.roles.map(ur => ur.role.name);

  const payload = {
    userId: user.id,
    roles
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  });

  return { accessToken };
};

const handleGoogleLogin = async (profile) => {
  const email = profile.emails[0].value;
  let user = await prisma.users.findUnique({
    where: { email },
    include: { roles: { include: { role: true } } }
  });

  if (!user) {
    const granteeRole = await prisma.roles.findUnique({ where: { name: 'GRANTEE' } });
    user = await prisma.users.create({
      data: {
        name: profile.displayName,
        email: email,
        oauth_provider: 'google',
        oauth_id: profile.id,
        roles: {
          create: {
            role_id: granteeRole.id
          }
        }
      },
      include: { roles: { include: { role: true } } }
    });
  }

  return user;
};

const generateTokenForGoogleUser = (user) => {
  const roles = user.roles.map(ur => ur.role.name);

  const payload = {
    userId: user.id,
    roles
  };

  const accessToken = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1h'
  });

  return { accessToken };
};

module.exports = {
  register,
  login,
  handleGoogleLogin,
  generateTokenForGoogleUser
};
