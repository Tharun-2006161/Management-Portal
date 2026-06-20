const authService = require('../../services/auth.service');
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

jest.mock('bcrypt');
jest.mock('jsonwebtoken');

describe('Auth Service', () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('should throw if email already in use', async () => {
      prisma.users.findUnique.mockResolvedValue({ id: '1' });
      await expect(authService.register({ name: 'Test', email: 'test@example.com', password: 'password' }))
        .rejects.toThrow('Email already in use');
    });

    it('should successfully register a user', async () => {
      prisma.users.findUnique.mockResolvedValue(null);
      bcrypt.hash.mockResolvedValue('hashedPassword');
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'GRANTEE' });
      prisma.users.create.mockResolvedValue({ id: '1', name: 'Test', email: 'test@example.com' });

      const result = await authService.register({ name: 'Test', email: 'test@example.com', password: 'password' });
      expect(result).toEqual({ id: '1', name: 'Test', email: 'test@example.com' });
    });
  });

  describe('login', () => {
    it('should throw if user not found', async () => {
      prisma.users.findUnique.mockResolvedValue(null);
      await expect(authService.login({ email: 'test@example.com', password: 'password' }))
        .rejects.toThrow('Invalid email or password');
    });

    it('should return token if credentials are valid', async () => {
      const mockUser = {
        id: '1',
        email: 'test@example.com',
        password_hash: 'hashedPassword',
        roles: [{ role: { name: 'GRANTEE' } }]
      };
      prisma.users.findUnique.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(true);
      jwt.sign.mockReturnValue('mockToken');

      const result = await authService.login({ email: 'test@example.com', password: 'password' });
      expect(result).toEqual({ accessToken: 'mockToken' });
    });
  });

  describe('handleGoogleLogin', () => {
    it('should create new user if not exists', async () => {
      const profile = { id: 'googleId', displayName: 'Google User', emails: [{ value: 'google@example.com' }] };
      prisma.users.findUnique.mockResolvedValue(null);
      prisma.roles.findUnique.mockResolvedValue({ id: 'role1', name: 'GRANTEE' });
      prisma.users.create.mockResolvedValue({ id: '1', name: 'Google User', email: 'google@example.com', roles: [] });

      const result = await authService.handleGoogleLogin(profile);
      expect(result.email).toBe('google@example.com');
    });
  });

  describe('generateTokenForGoogleUser', () => {
    it('should generate token for google user', () => {
      const mockUser = { id: '1', roles: [{ role: { name: 'GRANTEE' } }] };
      jwt.sign.mockReturnValue('mockGoogleToken');
      const result = authService.generateTokenForGoogleUser(mockUser);
      expect(result).toEqual({ accessToken: 'mockGoogleToken' });
    });
  });
});
