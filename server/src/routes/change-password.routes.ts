import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// Change password for authenticated user
router.post(
    '/change-password',
    authenticate,
    [
        body('currentPassword').notEmpty().withMessage('Current password is required'),
        body('newPassword')
            .isLength({ min: 12 }).withMessage('Password must be at least 12 characters')
            .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter')
            .matches(/[a-z]/).withMessage('Password must contain at least one lowercase letter')
            .matches(/[^A-Za-z0-9]/).withMessage('Password must contain at least one special character'),
    ],
    async (req: AuthRequest, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            if (!req.user) {
                return res.status(401).json({ message: 'Not authenticated' });
            }

            const { currentPassword, newPassword } = req.body;

            // Get user with password
            const User = require('../models/User.model').default;
            const user = await User.findById(req.user._id).select('+password');

            if (!user) {
                return res.status(404).json({ message: 'User not found' });
            }

            // Verify current password
            const isMatch = await user.comparePassword(currentPassword);
            if (!isMatch) {
                return res.status(400).json({ message: 'Current password is incorrect' });
            }

            // Check new password is different from current
            const isSame = await user.comparePassword(newPassword);
            if (isSame) {
                return res.status(400).json({ message: 'New password must be different from current password' });
            }

            // Update password
            user.password = newPassword;
            await user.save();

            res.json({
                message: 'Password changed successfully',
            });
        } catch (error: any) {
            console.error('Change password error:', error);
            res.status(500).json({ message: 'Failed to change password', error: error.message });
        }
    }
);

export default router;
