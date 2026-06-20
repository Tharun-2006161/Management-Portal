const request = require('supertest');
const app = require('../../app');
const prisma = require('../../config/db');
const jwt = require('jsonwebtoken');

jest.mock('../../config/db', () => ({
  grants: {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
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

describe('Grant Routes', () => {
  let grantorToken;
  let grantorToken2;
  let granteeToken;
  let adminToken;

  beforeAll(() => {
    process.env.JWT_SECRET = 'testsecret';
    grantorToken = jwt.sign({ userId: 'grantor1', roles: ['GRANTOR'] }, process.env.JWT_SECRET);
    grantorToken2 = jwt.sign({ userId: 'grantor2', roles: ['GRANTOR'] }, process.env.JWT_SECRET);
    granteeToken = jwt.sign({ userId: 'grantee1', roles: ['GRANTEE'] }, process.env.JWT_SECRET);
    adminToken = jwt.sign({ userId: 'admin1', roles: ['ADMIN'] }, process.env.JWT_SECRET);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /api/grants', () => {
    it('should return 401 without token', async () => {
      const res = await request(app).get('/api/grants');
      expect(res.status).toBe(401);
    });

    it('should return grants for authenticated user', async () => {
      prisma.grants.findMany.mockResolvedValue([{ id: '1', title: 'Test' }]);
      const res = await request(app)
        .get('/api/grants')
        .set('Authorization', `Bearer ${granteeToken}`);
      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
    });
  });

  describe('POST /api/grants', () => {
    it('should return 403 if not GRANTOR', async () => {
      const res = await request(app)
        .post('/api/grants')
        .set('Authorization', `Bearer ${granteeToken}`)
        .send({ title: 'Grant', description: 'Desc', amount: 1000 });
      expect(res.status).toBe(403);
    });

    it('should create a grant as GRANTOR', async () => {
      prisma.grants.create.mockResolvedValue({
        id: 'grant1', title: 'Grant', description: 'Desc', amount: 1000, grantor_id: 'grantor1'
      });

      const res = await request(app)
        .post('/api/grants')
        .set('Authorization', `Bearer ${grantorToken}`)
        .send({ title: 'Grant', description: 'Desc', amount: 1000 });
      expect(res.status).toBe(201);
      expect(res.body.id).toBe('grant1');
    });

    it('should return 400 if validation fails (missing title)', async () => {
      const res = await request(app)
        .post('/api/grants')
        .set('Authorization', `Bearer ${grantorToken}`)
        .send({ description: 'Desc', amount: 1000 });
      expect(res.status).toBe(400);
    });
  });

  describe('GET /api/grants/:id', () => {
    it('should return a grant by id', async () => {
      prisma.grants.findUnique.mockResolvedValue({
        id: 'grant1', title: 'Grant', grantor: { id: 'g1', name: 'G', email: 'g@e.com' }
      });

      const res = await request(app)
        .get('/api/grants/grant1')
        .set('Authorization', `Bearer ${granteeToken}`);
      expect(res.status).toBe(200);
      expect(res.body.id).toBe('grant1');
    });

    it('should return 404 if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/grants/nonexistent')
        .set('Authorization', `Bearer ${granteeToken}`);
      expect(res.status).toBe(404);
    });
  });

  describe('PUT /api/grants/:id', () => {
    it('should update a grant by owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });
      prisma.grants.update.mockResolvedValue({ id: 'grant1', title: 'Updated' });

      const res = await request(app)
        .put('/api/grants/grant1')
        .set('Authorization', `Bearer ${grantorToken}`)
        .send({ title: 'Updated' });
      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated');
    });

    it('should return 403 if not owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });

      const res = await request(app)
        .put('/api/grants/grant1')
        .set('Authorization', `Bearer ${grantorToken2}`)
        .send({ title: 'Updated' });
      expect(res.status).toBe(403);
    });

    it('should return 404 if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put('/api/grants/nonexistent')
        .set('Authorization', `Bearer ${grantorToken}`)
        .send({ title: 'Updated' });
      expect(res.status).toBe(404);
    });
  });

  describe('DELETE /api/grants/:id', () => {
    it('should delete a grant by owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });
      prisma.grants.delete.mockResolvedValue({});

      const res = await request(app)
        .delete('/api/grants/grant1')
        .set('Authorization', `Bearer ${grantorToken}`);
      expect(res.status).toBe(200);
    });

    it('should allow ADMIN to delete any grant', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });
      prisma.grants.delete.mockResolvedValue({});

      const res = await request(app)
        .delete('/api/grants/grant1')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.status).toBe(200);
    });

    it('should return 403 if not owner or admin', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });

      const res = await request(app)
        .delete('/api/grants/grant1')
        .set('Authorization', `Bearer ${grantorToken2}`);
      expect(res.status).toBe(403);
    });

    it('should return 404 if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete('/api/grants/nonexistent')
        .set('Authorization', `Bearer ${grantorToken}`);
      expect(res.status).toBe(404);
    });

    it('should return 403 if GRANTEE tries to delete', async () => {
      const res = await request(app)
        .delete('/api/grants/grant1')
        .set('Authorization', `Bearer ${granteeToken}`);
      expect(res.status).toBe(403);
    });
  });
});
