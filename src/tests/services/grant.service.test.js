const grantService = require('../../services/grant.service');
const prisma = require('../../config/db');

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
  redisClient: {
    del: jest.fn().mockResolvedValue(),
    get: jest.fn().mockResolvedValue(null),
    setEx: jest.fn().mockResolvedValue(),
  }
}));

describe('Grant Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createGrant', () => {
    it('should create a grant and invalidate cache', async () => {
      const mockGrant = { id: '1', title: 'Test Grant', amount: 1000, grantor_id: '123' };
      prisma.grants.create.mockResolvedValue(mockGrant);

      const result = await grantService.createGrant({ title: 'Test Grant', amount: 1000 }, '123');
      expect(result).toEqual(mockGrant);
      expect(prisma.grants.create).toHaveBeenCalled();
    });
  });

  describe('getGrants', () => {
    it('should return grants from database when cache is empty', async () => {
      const mockGrants = [{ id: '1', title: 'Grant 1' }];
      prisma.grants.findMany.mockResolvedValue(mockGrants);

      const result = await grantService.getGrants();
      expect(result).toEqual(mockGrants);
      expect(prisma.grants.findMany).toHaveBeenCalled();
    });

    it('should return cached grants when cache is populated', async () => {
      const { redisClient } = require('../../config/redis');
      const cachedGrants = [{ id: '1', title: 'Cached Grant' }];
      redisClient.get.mockResolvedValue(JSON.stringify(cachedGrants));

      const result = await grantService.getGrants();
      expect(result).toEqual(cachedGrants);
      expect(prisma.grants.findMany).not.toHaveBeenCalled();
    });
  });

  describe('getGrantById', () => {
    it('should return a grant by id', async () => {
      const mockGrant = { id: '1', title: 'Test', grantor: { id: 'g1', name: 'G', email: 'g@e.com' } };
      prisma.grants.findUnique.mockResolvedValue(mockGrant);

      const result = await grantService.getGrantById('1');
      expect(result).toEqual(mockGrant);
    });

    it('should throw if grant not found', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);
      await expect(grantService.getGrantById('999')).rejects.toThrow('Grant not found');
    });
  });

  describe('updateGrant', () => {
    it('should update a grant by the creator', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: '123' });
      prisma.grants.update.mockResolvedValue({ id: '1', title: 'Updated' });

      const result = await grantService.updateGrant('1', { title: 'Updated' }, '123', ['GRANTOR']);
      expect(result.title).toBe('Updated');
    });

    it('should throw if grant not found for update', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);
      await expect(grantService.updateGrant('999', { title: 'New' }, '123', ['GRANTOR']))
        .rejects.toThrow('Grant not found');
    });

    it('should throw error if update by non-creator', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: '123' });
      await expect(grantService.updateGrant('1', { title: 'New' }, '456', ['GRANTOR']))
        .rejects.toThrow('Forbidden: Only the grant creator can update it');
    });
  });

  describe('deleteGrant', () => {
    it('should delete a grant by the creator', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: '123' });
      prisma.grants.delete.mockResolvedValue({});

      const result = await grantService.deleteGrant('1', '123', ['GRANTOR']);
      expect(result.message).toBe('Grant deleted successfully');
    });

    it('should allow ADMIN to delete any grant', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: '123' });
      prisma.grants.delete.mockResolvedValue({});

      const result = await grantService.deleteGrant('1', '999', ['ADMIN']);
      expect(result.message).toBe('Grant deleted successfully');
    });

    it('should throw if not owner and not admin', async () => {
      prisma.grants.findUnique.mockResolvedValue({ id: '1', grantor_id: '123' });
      await expect(grantService.deleteGrant('1', '456', ['GRANTOR']))
        .rejects.toThrow('Forbidden: Not authorized to delete this grant');
    });

    it('should throw if grant not found for delete', async () => {
      prisma.grants.findUnique.mockResolvedValue(null);
      await expect(grantService.deleteGrant('999', '123', ['GRANTOR']))
        .rejects.toThrow('Grant not found');
    });
  });
});
