import { Router } from 'express';
import Campaign from '../models/Campaign.model';
import Donation, { DonationStatus } from '../models/Donation.model';
import User from '../models/User.model';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';

const router = Router();

// Get campaign goal
router.get('/goal', async (req, res) => {
    try {
        let campaign = await Campaign.findOne();

        if (!campaign) {
            // Create default campaign if not exists
            campaign = new Campaign({ goal: 100000 });
            await campaign.save();
        }

        res.json({ goal: campaign.goal });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Update campaign goal (Admin only)
router.put('/goal', authenticate, requireAdmin, async (req, res) => {
    try {
        const { goal } = req.body;

        let campaign = await Campaign.findOne();

        if (!campaign) {
            campaign = new Campaign({ goal });
        } else {
            campaign.goal = goal;
            campaign.updatedAt = new Date();
        }

        await campaign.save();

        res.json({ message: 'Campaign goal updated', goal: campaign.goal });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

// Get campaign statistics
router.get('/stats', async (req, res) => {
    try {
        // Count only regular users (donors), exclude admins
        const totalUsers = await User.countDocuments({ role: 'USER' });
        const totalDonations = await Donation.countDocuments({ status: DonationStatus.SUCCESS });

        const amountResult = await Donation.aggregate([
            { $match: { status: DonationStatus.SUCCESS } },
            { $group: { _id: null, total: { $sum: '$amount' } } }
        ]);

        const totalAmount = amountResult.length > 0 ? amountResult[0].total : 0;

        let campaign = await Campaign.findOne();
        const goal = campaign?.goal || 100000;

        res.json({
            totalUsers,
            totalDonations,
            totalAmount,
            goal,
            progress: goal > 0 ? (totalAmount / goal) * 100 : 0,
            averageDonation: totalDonations > 0 ? totalAmount / totalDonations : 0,
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

export default router;
