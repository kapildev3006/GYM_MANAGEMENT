import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.model';
import RevokedToken from '../models/RevokedToken.model';

import { getJwtSecret } from '../utils/jwt';

export interface AuthRequest extends Request {
  user?: any;
}

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Get token from header
      token = req.headers.authorization.split(' ')[1];

      if (!token) throw new Error('Token is undefined');

      const revoked = await RevokedToken.exists({ token });
      if (revoked) {
        res.status(401).json({ message: 'Not authorized, session logged out' });
        return;
      }

      // Verify token
      const decoded = jwt.verify(token, getJwtSecret()) as any;

      // Get user from the token
      req.user = await User.findById(decoded.id).select('-password');

      if (!req.user) {
        res.status(401).json({ message: 'Not authorized, user not found' });
        return;
      }

      if (req.user.status === 'suspended') {
        res.status(403).json({ message: 'Account Suspended', isSuspended: true, suspensionId: req.user.suspensionId });
        return;
      }

      next();
    } catch (error) {
      console.error(error);
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

/**
 * Ensures the authenticated user has the superadmin role.
 */
export const requireSuperadmin = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'superadmin') {
    res.status(403).json({ message: 'Forbidden. Superadmin only.' });
    return;
  }
  next();
};
