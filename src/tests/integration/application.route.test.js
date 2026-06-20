const request = require('supertest');
const app = require('../../app');
const prisma = require('../../config/db');
const jwt = require('jsonwebtoken');

jest.mock('../../config/db', () => ({
  grants: {
    findUnique: jest.fn(),
  },
  applications: {
    findFirst: jest.fn(),
    create: jest.fn(),
    findMany: jest.fn(),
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

describe('Application Routes', () => {
  let granteeToken;
  let grantorToken;
  let adminToken;

  beforeAll(() => {
    process.env.JWT_SECRET = 'testsecret';
    granteeToken = jwt.sign({ userId: 'grantee1', roles: ['GRANTEE'] }, process.env.JWT_SECRET);
    grantorToken = jwt.sign({ userId: 'grantor1', roles: ['GRANTOR'] }, process.env.JWT_SECRET);
    adminToken = jwt.sign({ userId: 'admin1', roles: ['ADMIN'] }, process.env.JWT_SECRET);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/grants/:grantId/apply', () => {
    it('should return 403 if not GRANTEE', async () => {
      const res = await request(app)
        .post('/api/grants/1/apply')
        .set('Authorization', `Bearer ${grantorToken}`)
        .send({ proposal: 'test proposal' });
      expect(res.status).toBe(403);
    });

    it('should return 401 without token', async () => {
      const res = await request(app)
        .post('/api/grants/1/apply')
        .send({ proposal: 'test proposal' });
      expect(res.status).toBe(401);
    });

    it('should apply for grant as GRANTEE', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1' });
      prisma.applications.findFirst.mockResolvedValue(null);
      prisma.applications.create.mockResolvedValue({
        id: 'app1', proposal: 'test proposal', status: 'submitted',
        grant_id: '1', grantee_id: 'grantee1'
      });

      const res = await request(app)
        .post('/api/grants/1/apply')
        .set('Authorization', `Bearer ${granteeToken}`)
        .send({ proposal: 'test proposal' });

      expect(res.status).toBe(201);
      expect(res.body.id).toBe('app1');
      expect(res.body.status).toBe('submitted');
    });

    it('should return 400 if validation fails (no proposal)', async () => {
      const res = await request(app)
        .post('/api/grants/1/apply')
        .set('Authorization', `Bearer ${granteeToken}`)
        .send({});
      expect(res.status).toBe(400);
    });

    it('should return 404 if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .post('/api/grants/999/apply')
        .set('Authorization', `Bearer ${granteeToken}`)
        .send({ proposal: 'test proposal' });
      expect(res.status).toBe(404);
    });

    it('should return 400 if already applied', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1' });
      prisma.applications.findFirst.mockResolvedValue({ id: 'existing' });

      const res = await request(app)
        .post('/api/grants/1/apply')
        .set('Authorization', `Bearer ${granteeToken}`)
        .send({ proposal: 'test proposal' });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe('Already applied for this grant');
    });
  });

  describe('GET /api/grants/:grantId/applications', () => {
    it('should return 200 with applications for grant owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: 'grantor1' });
      prisma.applications.findMany.mockResolvedValue([{ id: 'app1' }]);

      const res = await request(app)
        .get('/api/grants/1/applications')
        .set('Authorization', `Bearer ${grantorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.length).toBe(1);
    });

    it('should return 403 if not grant owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: 'other_grantor' });

      const res = await request(app)
        .get('/api/grants/1/applications')
        .set('Authorization', `Bearer ${grantorToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 404 if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/grants/999/applications')
        .set('Authorization', `Bearer ${grantorToken}`);

      expect(res.status).toBe(404);
    });

    it('should return 403 if GRANTEE tries to view applications', async () => {
      const res = await request(app)
        .get('/api/grants/1/applications')
        .set('Authorization', `Bearer ${granteeToken}`);

      expect(res.status).toBe(403);
    });
  });

  describe('GET /api/applications/:id', () => {
    it('should return 200 for the grantee who submitted it', async () => {
      prisma.applications.findUnique.mockResolvedValue({
        id: 'app1', grantee_id: 'grantee1', grant: { grantor_id: 'grantor2' }
      });

      const res = await request(app)
        .get('/api/applications/app1')
        .set('Authorization', `Bearer ${granteeToken}`);

      expect(res.status).toBe(200);
      expect(res.body.id).toBe('app1');
    });

    it('should return 200 for the grantor of the parent grant', async () => {
      prisma.applications.findUnique.mockResolvedValue({
        id: 'app1', grantee_id: 'grantee2', grant: { grantor_id: 'grantor1' }
      });

      const res = await request(app)
        .get('/api/applications/app1')
        .set('Authorization', `Bearer ${grantorToken}`);

      expect(res.status).toBe(200);
    });

    it('should return 403 for unauthorized user', async () => {
      prisma.applications.findUnique.mockResolvedValue({
        id: 'app1', grantee_id: 'other_grantee', grant: { grantor_id: 'other_grantor' }
      });

      const res = await request(app)
        .get('/api/applications/app1')
        .set('Authorization', `Bearer ${granteeToken}`);

      expect(res.status).toBe(403);
    });

    it('should return 404 if application not found', async () => {
      prisma.applications.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get('/api/applications/nonexistent')
        .set('Authorization', `Bearer ${granteeToken}`);

      expect(res.status).toBe(404);
    });
  });
});
