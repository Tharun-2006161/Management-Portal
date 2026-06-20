const { authenticate, authorize } = require('../../middlewares/auth.middleware');
const jwt = require('jsonwebtoken');

jest.mock('jsonwebtoken');

describe('RBAC Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { headers: {} };
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    next = jest.fn();
    process.env.JWT_SECRET = 'testsecret';
  });

  describe('authenticate', () => {
    it('should return 401 if no auth header', () => {
      authenticate()(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ error: 'Unauthorized: Missing or invalid token' });
    });

    it('should return 401 if invalid token', () => {
      req.headers.authorization = 'Bearer invalidtoken';
      jwt.verify.mockImplementation(() => { throw new Error('Invalid'); });
      authenticate()(req, res, next);
      expect(res.status).toHaveBeenCalledWith(401);
    });

    it('should call next if token is valid', () => {
      req.headers.authorization = 'Bearer validtoken';
      const decoded = { userId: '1', roles: ['GRANTEE'] };
      jwt.verify.mockReturnValue(decoded);
      authenticate()(req, res, next);
      expect(req.user).toEqual(decoded);
      expect(next).toHaveBeenCalled();
    });
  });

  describe('authorize', () => {
    it('should return 403 if user has no roles', () => {
      req.user = {};
      authorize('ADMIN')(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should return 403 if user lacks required role', () => {
      req.user = { roles: ['GRANTEE'] };
      authorize('ADMIN')(req, res, next);
      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should call next if user has required role', () => {
      req.user = { roles: ['ADMIN', 'GRANTEE'] };
      authorize('ADMIN')(req, res, next);
      expect(next).toHaveBeenCalled();
    });
  });
});
