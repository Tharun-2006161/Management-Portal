const userService = require('../../services/user.service');
const prisma = require('../../config/db');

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

describe('User Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('assignRole', () => {
    it('should throw if role not found', async () => {
      prisma.roles.findUnique.mockResolvedValue(null);
      await expect(userService.assignRole('user1', 'INVALID'))
        .rejects.toThrow('Role not found');
    });

    it('should throw if user not found', async () => {
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'ADMIN' });
      prisma.users.findUnique.mockResolvedValue(null);
      await expect(userService.assignRole('user1', 'ADMIN'))
        .rejects.toThrow('User not found');
    });

    it('should assign role successfully', async () => {
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'ADMIN' });
      // findUnique for user existence
      prisma.users.findUnique
        .mockResolvedValueOnce({ id: 'user1' })
        // findUnique for returning updated user
        .mockResolvedValueOnce({ id: 'user1', name: 'Test' });

      prisma.user_roles.findUnique.mockResolvedValue(null);
      prisma.user_roles.create.mockResolvedValue({});

      const result = await userService.assignRole('user1', 'ADMIN');
      expect(result.id).toBe('user1');
      expect(prisma.user_roles.create).toHaveBeenCalled();
    });
  });
});
