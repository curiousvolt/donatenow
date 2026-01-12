import { Router } from 'express';
import User from '../models/User.model';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// Get all users (Admin only)
router.get('/', authenticate, requireAdmin, async (req, res) => {
    try {
        const users = await User.find().select('-password').sort({ registrationDate: -1 });
        res.json({ users });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get user by ID
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
    try {
        const user = await User.findById(req.params.id).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({ user });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Update user
router.put('/:id', authenticate, async (req: AuthRequest, res) => {
    try {
        // Only allow user to update their own data or admin to update anyone
        if (req.user?._id.toString() !== req.params.id && req.user?.role !== 'ADMIN') {
            return res.status(403).json({ message: 'Access denied' });
        }

        const { fullName, mobile, city } = req.body;

        const user = await User.findByIdAndUpdate(
            req.params.id,
            { fullName, mobile, city },
            { new: true, runValidators: true }
        ).select('-password');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json({ message: 'User updated successfully', user });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

export default router;
