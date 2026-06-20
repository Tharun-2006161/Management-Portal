const request = require('supertest');
const app = require('../../app');
const prisma = require('../../config/db');
const jwt = require('jsonwebtoken');

jest.mock('../../config/db', () => ({
  roles: {
    findUnique: jest.fn(),
  },
  users: {
    findUnique: jest.fn(),
  },
  user_roles: {
    findUnique: jest.fn(),
    create: jest.fn(),
  }
}));

jest.mock('../../config/redis', () => ({
  connectRedis: jest.fn().mockResolvedValue(),
  redisClient: {
    get: jest.fn().mockResolvedValue(null),
    setEx: jest.fn().mockResolvedValue(),
    del: jest.fn().mockResolvedValue()
  }
}));

describe('User Routes', () => {
  let adminToken;
  let nonAdminToken;

  beforeAll(() => {
    process.env.JWT_SECRET = 'testsecret';
    adminToken = jwt.sign({ userId: 'admin1', roles: ['ADMIN'] }, process.env.JWT_SECRET);
    nonAdminToken = jwt.sign({ userId: 'user1', roles: ['GRANTEE'] }, process.env.JWT_SECRET);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/users/:userId/roles', () => {
    it('should return 401 without token', async () => {
      const res = await request(app)
        .post('/api/users/user2/roles')
        .send({ roleName: 'GRANTOR' });
      expect(res.status).toBe(401);
    });

    it('should return 403 if not ADMIN', async () => {
      const res = await request(app)
        .post('/api/users/user2/roles')
        .set('Authorization', `Bearer ${nonAdminToken}`)
        .send({ roleName: 'GRANTOR' });
      expect(res.status).toBe(403);
    });

    it('should return 400 if invalid roleName', async () => {
      const res = await request(app)
        .post('/api/users/user2/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleName: 'INVALID_ROLE' });
      expect(res.status).toBe(400);
    });

    it('should return 200 on successful role assignment', async () => {
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'GRANTOR' });
      prisma.users.findUnique
        .mockResolvedValueOnce({ id: 'user2' })
        .mockResolvedValueOnce({ id: 'user2', name: 'User', email: 'user2@e.com', roles: [{ role: { name: 'GRANTOR' } }] });
      prisma.user_roles.findUnique.mockResolvedValue(null);
      prisma.user_roles.create.mockResolvedValue({});

      const res = await request(app)
        .post('/api/users/user2/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleName: 'GRANTOR' });

      expect(res.status).toBe(200);
      expect(res.body.id).toBe('user2');
    });

    it('should return 404 if role not found', async () => {
      prisma.roles.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/users/user2/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleName: 'GRANTOR' });

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Role not found');
    });

    it('should return 404 if user not found', async () => {
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'GRANTOR' });
      prisma.users.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/users/nonexistent/roles')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ roleName: 'GRANTOR' });

      expect(res.status).toBe(404);
      expect(res.body.error).toBe('User not found');
    });
  });
});
