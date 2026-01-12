import { Router, Request, Response } from 'express';
import { createOrder, capturePayment } from '../services/paypal.service';
import Donation, { DonationStatus } from '../models/Donation.model';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';

const router = Router();

// Create PayPal Order
router.post('/create-order', authenticate, async (req: AuthRequest, res: Response) => {
    try {
        const { donationId, amount } = req.body;

        if (!donationId || !amount) {
            return res.status(400).json({ message: 'Donation ID and amount are required' });
        }

        // Verify donation exists and belongs to user
        const donation = await Donation.findById(donationId);
        if (!donation) {
            return res.status(404).json({ message: 'Donation not found' });
        }

        if (donation.userId.toString() !== req.user?._id.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        // Convert INR to USD (rate: 1 USD = 83 INR)
        const INR_TO_USD_RATE = 83;
        const amountInUSD = (amount / INR_TO_USD_RATE).toFixed(2);
        const description = `Donation ₹${amount} (USD $${amountInUSD}) - ${donation.note || 'General Fund'}`;

        // Create PayPal order using REST API
        const orderId = await createOrder(amountInUSD, description);

        res.json({ orderId });
    } catch (error: any) {
        console.error('PayPal order creation error:', error);
        res.status(500).json({
            message: 'Failed to create PayPal order',
            error: error.message
        });
    }
});

// Capture PayPal Payment
router.post('/capture-payment', authenticate, async (req: AuthRequest, res: Response) => {
    try {
        const { orderId, donationId } = req.body;

        if (!orderId || !donationId) {
            return res.status(400).json({ message: 'Order ID and Donation ID are required' });
        }

        // Verify donation exists and belongs to user
        const donation = await Donation.findById(donationId);
        if (!donation) {
            return res.status(404).json({ message: 'Donation not found' });
        }

        if (donation.userId.toString() !== req.user?._id.toString()) {
            return res.status(403).json({ message: 'Unauthorized' });
        }

        // Capture payment using REST API
        const captureData = await capturePayment(orderId);

        // Verify capture status
        const capture = captureData.purchase_units[0]?.payments?.captures?.[0];

        if (capture && capture.status === 'COMPLETED') {
            // Payment successful
            donation.status = DonationStatus.SUCCESS;
            donation.transactionId = capture.id;
            await donation.save();

            res.json({
                message: 'Payment captured successfully',
                transactionId: capture.id,
                donation
            });
        } else {
            // Payment not completed
            donation.status = DonationStatus.FAILED;
            await donation.save();

            res.status(400).json({
                message: 'Payment not completed',
                status: capture?.status
            });
        }
    } catch (error: any) {
        console.error('PayPal capture error:', error);

        // Mark donation as FAILED on error
        try {
            const { donationId } = req.body;
            if (donationId) {
                const donation = await Donation.findById(donationId);
                if (donation && donation.status === DonationStatus.PENDING) {
                    donation.status = DonationStatus.FAILED;
                    await donation.save();
                }
            }
        } catch (updateError) {
            console.error('Failed to update donation status:', updateError);
        }

        res.status(500).json({
            message: 'Failed to capture payment',
            error: error.message
        });
    }
});

export default router;
