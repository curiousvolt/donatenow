import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User.model';
import { generateOTP, sendPasswordResetEmail } from '../services/email.service';

const router = Router();

// Request password reset
router.post(
    '/request',
    [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email } = req.body;

            // Find user
            const user = await User.findOne({ email }).select('+password');
            if (!user) {
                // Don't reveal if email exists for security
                return res.json({ message: 'If the email exists, a new password has been sent.' });
            }

            // Generate new random password (8 characters: letters + numbers)
            const newPassword = Math.random().toString(36).slice(-8) + Math.random().toString(36).slice(-8).toUpperCase();

            // Update password (will be hashed by pre-save hook)
            user.password = newPassword;
            await user.save();

            // Send email with new password
            await sendPasswordResetEmail(email, newPassword, user.fullName);

            res.json({
                message: 'If the email exists, a new password has been sent.',
            });
        } catch (error: any) {
            console.error('Password reset error:', error);
            res.status(500).json({ message: 'Failed to process password reset', error: error.message });
        }
    }
);

export default router;
