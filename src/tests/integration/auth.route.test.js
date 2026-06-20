const request = require('supertest');
const app = require('../../app');
const prisma = require('../../config/db');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

jest.mock('../../config/db', () => ({
  users: {
    findUnique: jest.fn(),
    create: jest.fn(),
  },
  roles: {
    findUnique: jest.fn(),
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

jest.mock('bcrypt');

describe('Auth Routes', () => {
  beforeAll(() => {
    process.env.JWT_SECRET = 'testsecret';
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should return 400 if validation fails (no name)', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'invalid', password: 'short'
      });
      expect(res.status).toBe(400);
    });

    it('should return 400 if email is invalid', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test', email: 'notanemail', password: 'ValidPass123'
      });
      expect(res.status).toBe(400);
    });

    it('should return 400 if password is too short', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Test', email: 'test@example.com', password: '12345'
      });
      expect(res.status).toBe(400);
    });

    it('should return 201 on successful registration', async () => {
      prisma.users.findUnique.mockResolvedValue(null);
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'GRANTEE' });
      bcrypt.hash.mockResolvedValue('hash');
      prisma.users.create.mockResolvedValue({ id: '1', name: 'Test', email: 'test@example.com' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Test', email: 'test@example.com', password: 'ValidPassword123!'
      });
      expect(res.status).toBe(201);
      expect(res.body.email).toBe('test@example.com');
      expect(res.body).not.toHaveProperty('password');
      expect(res.body).not.toHaveProperty('password_hash');
    });

    it('should return 400 if email already in use', async () => {
      prisma.users.findUnique.mockResolvedValue({ id: '1', email: 'test@example.com' });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Test', email: 'test@example.com', password: 'ValidPassword123!'
      });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Email already in use');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should return 401 on invalid credentials (user not found)', async () => {
      prisma.users.findUnique.mockResolvedValue(null);
      const res = await request(app).post('/api/auth/login').send({
        email: 'test@example.com', password: 'ValidPassword123!'
      });
      expect(res.status).toBe(401);
    });

    it('should return 401 on wrong password', async () => {
      prisma.users.findUnique.mockResolvedValue({
        id: '1', email: 'test@example.com', password_hash: 'hash', roles: [{ role: { name: 'GRANTEE' } }]
      });
      bcrypt.compare.mockResolvedValue(false);

      const res = await request(app).post('/api/auth/login').send({
        email: 'test@example.com', password: 'WrongPassword'
      });
      expect(res.status).toBe(401);
    });

    it('should return 200 with token on successful login', async () => {
      prisma.users.findUnique.mockResolvedValue({
        id: '1', email: 'test@example.com', password_hash: 'hash', roles: [{ role: { name: 'GRANTEE' } }]
      });
      bcrypt.compare.mockResolvedValue(true);

      const res = await request(app).post('/api/auth/login').send({
        email: 'test@example.com', password: 'ValidPassword123!'
      });
      expect(res.status).toBe(200);
      expect(res.body.accessToken).toBeDefined();

      // Verify JWT payload structure
      const decoded = jwt.decode(res.body.accessToken);
      expect(decoded).toHaveProperty('userId');
      expect(decoded).toHaveProperty('roles');
      expect(decoded.roles).toContain('GRANTEE');
    });

    it('should return 400 if email is missing in login', async () => {
      const res = await request(app).post('/api/auth/login').send({
        password: 'ValidPassword123!'
      });
      expect(res.status).toBe(400);
    });
  });
});
