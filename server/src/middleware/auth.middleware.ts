import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User, { IUser, UserRole } from '../models/User.model';

export interface AuthRequest extends Request {
    user?: IUser;
}

// Verify JWT token and attach user to request
export const authenticate = async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const token = req.header('Authorization')?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({ message: 'Authentication required' });
        }

        const decoded: any = jwt.verify(token, process.env.JWT_SECRET || 'secret');
        const user = await User.findById(decoded.id);

        if (!user) {
            return res.status(401).json({ message: 'User not found' });
        }

        req.user = user;
        next();
    } catch (error) {
        res.status(401).json({ message: 'Invalid token' });
    }
};

// Check if user is admin
export const requireAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== UserRole.ADMIN) {
        return res.status(403).json({ message: 'Admin access required' });
    }
    next();
};

// Check if user is accessing their own data or is admin
export const requireOwnerOrAdmin = (req: AuthRequest, res: Response, next: NextFunction) => {
    const userId = req.params.id || req.params.userId;

    if (req.user?.role === UserRole.ADMIN || req.user?._id.toString() === userId) {
        return next();
    }

    res.status(403).json({ message: 'Access denied' });
};
