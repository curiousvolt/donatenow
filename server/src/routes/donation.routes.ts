import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import Donation, { DonationStatus } from '../models/Donation.model';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// Create a new donation
router.post(
    '/',
    authenticate,
    [
        body('amount').isNumeric().withMessage('Amount must be a number'),
        body('note').optional().trim(),
    ],
    async (req: AuthRequest, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { amount, note, transactionId } = req.body;

            const donation = new Donation({
                userId: req.user?._id,
                amount,
                currency: 'INR',
                status: DonationStatus.PENDING, // Start as pending, user will confirm payment
                note: note || '',
                transactionId,
            });

            await donation.save();

            // Populate user info
            await donation.populate('userId', 'fullName email');

            res.status(201).json({
                message: 'Donation created successfully',
                donation,
            });
        } catch (error: any) {
            console.error('Donation creation error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// Get recent donations for public display (no auth required)
router.get('/public/recent', async (req, res) => {
    try {
        const donations = await Donation.find({ status: DonationStatus.SUCCESS })
            .populate('userId', 'city')
            .sort({ timestamp: -1 })
            .limit(5);

        // Map to safe public format
        const publicDonations = donations.map(d => ({
            amount: d.amount,
            city: (d.userId as any)?.city || 'Unknown Location',
            note: d.note,
            timestamp: d.timestamp,
        }));

        res.json({ donations: publicDonations });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get all donations (Admin gets all, User gets their own)
router.get('/', authenticate, async (req: AuthRequest, res) => {
    try {
        let query: any = {};

        // If not admin, only show user's own donations
        if (req.user?.role !== 'ADMIN') {
            query.userId = req.user?._id;
        }

        const donations = await Donation.find(query)
            .populate('userId', 'fullName email city')
            .sort({ timestamp: -1 });

        res.json({ donations });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get donation by ID
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
    try {
        const donation = await Donation.findById(req.params.id).populate('userId', 'fullName email');

        if (!donation) {
            return res.status(404).json({ message: 'Donation not found' });
        }

        // Check if user owns this donation or is admin
        if (
            req.user?.role !== 'ADMIN' &&
            donation.userId._id.toString() !== req.user?._id.toString()
        ) {
            return res.status(403).json({ message: 'Access denied' });
        }

        res.json({ donation });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Update donation status (User can update their own, Admin can update any)
router.put('/:id/status', authenticate, async (req: AuthRequest, res) => {
    try {
        const { status, transactionId } = req.body;

        // Find the donation first to check ownership
        const donation = await Donation.findById(req.params.id);

        if (!donation) {
            return res.status(404).json({ message: 'Donation not found' });
        }

        // Check if user owns this donation or is admin
        if (
            req.user?.role !== 'ADMIN' &&
            donation.userId.toString() !== req.user?._id.toString()
        ) {
            return res.status(403).json({ message: 'Access denied' });
        }

        // Update the donation
        donation.status = status;
        if (transactionId) donation.transactionId = transactionId;
        await donation.save();

        // Populate user info for response
        await donation.populate('userId', 'fullName email');

        res.json({ message: 'Donation status updated', donation });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get donation statistics
router.get('/stats/summary', authenticate, async (req: AuthRequest, res) => {
    try {
        const query = req.user?.role === 'ADMIN' ? {} : { userId: req.user?._id };

        const totalDonations = await Donation.countDocuments(query);
        const successfulDonations = await Donation.countDocuments({ ...query, status: DonationStatus.SUCCESS });

        const amountResult = await Donation.aggregate([
            { $match: { ...query, status: DonationStatus.SUCCESS } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const totalAmount = amountResult.length > 0 ? amountResult[0].total : 0;

        res.json({
            totalDonations,
            successfulDonations,
            totalAmount,
            averageDonation: successfulDonations > 0 ? totalAmount / successfulDonations : 0,
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

export default router;
