const applicationService = require('../../services/application.service');
const prisma = require('../../config/db');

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

describe('Application Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('applyForGrant', () => {
    it('should throw if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);
      await expect(applicationService.applyForGrant('grant1', { proposal: 'prop' }, 'user1'))
        .rejects.toThrow('Grant not found');
    });

    it('should throw if already applied', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1' });
      prisma.applications.findFirst.mockResolvedValue({ id: 'app1' });
      await expect(applicationService.applyForGrant('grant1', { proposal: 'prop' }, 'user1'))
        .rejects.toThrow('Already applied for this grant');
    });

    it('should create an application successfully', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1' });
      prisma.applications.findFirst.mockResolvedValue(null);
      prisma.applications.create.mockResolvedValue({ id: 'app1', status: 'submitted' });

      const result = await applicationService.applyForGrant('grant1', { proposal: 'prop' }, 'user1');
      expect(result.id).toBe('app1');
    });
  });

  describe('getApplicationsForGrant', () => {
    it('should throw if not grant owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });
      await expect(applicationService.getApplicationsForGrant('grant1', 'wrongUser'))
        .rejects.toThrow('Forbidden: Only the grant owner can view these applications');
    });

    it('should return applications if owner', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: 'grant1', grantor_id: 'grantor1' });
      prisma.applications.findMany.mockResolvedValue([{ id: 'app1' }]);
      const result = await applicationService.getApplicationsForGrant('grant1', 'grantor1');
      expect(result).toEqual([{ id: 'app1' }]);
    });
  });

  describe('getApplicationById', () => {
    it('should throw if application not found', async () => {
      prisma.applications.findUnique.mockResolvedValue(null);
      await expect(applicationService.getApplicationById('app1', 'user1'))
        .rejects.toThrow('Application not found');
    });

    it('should throw if not authorized', async () => {
      prisma.applications.findUnique.mockResolvedValue({ grantee_id: 'user2', grant: { grantor_id: 'user3' } });
      await expect(applicationService.getApplicationById('app1', 'user1'))
        .rejects.toThrow('Forbidden: Not authorized to view this application');
    });

    it('should return application if authorized', async () => {
      const mockApp = { grantee_id: 'user1', grant: { grantor_id: 'user3' } };
      prisma.applications.findUnique.mockResolvedValue(mockApp);
      const result = await applicationService.getApplicationById('app1', 'user1');
      expect(result).toEqual(mockApp);
    });
  });
});
