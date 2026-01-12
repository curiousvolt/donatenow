import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User.model';
import TempVerification from '../models/TempVerification.model';
import { generateOTP, sendOTPEmail, sendWelcomeEmail } from '../services/email.service';

const router = Router();

// Resend OTP
router.post(
    '/resend-otp',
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

            // Find temp verification
            const tempVerification = await TempVerification.findOne({ email: email.toLowerCase() });
            if (!tempVerification) {
                return res.status(404).json({ message: 'No pending registration found for this email' });
            }

            // Generate new OTP
            const otp = generateOTP();
            const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

            // Update temp verification
            tempVerification.otp = otp;
            tempVerification.otpExpires = otpExpires;
            await tempVerification.save();

            // Send OTP email
            await sendOTPEmail(email, otp, tempVerification.registrationData.fullName);

            res.json({
                message: 'New verification code sent to your email',
                expiresIn: '10 minutes',
            });
        } catch (error: any) {
            console.error('Resend OTP error:', error);
            res.status(500).json({ message: 'Failed to resend verification code', error: error.message });
        }
    }
);

// Verify OTP and create account
router.post(
    '/verify-otp',
    [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('otp').isLength({ min: 6, max: 6 }).withMessage('OTP must be 6 digits'),
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, otp } = req.body;

            // Find temp verification
            const tempVerification = await TempVerification.findOne({ email: email.toLowerCase() });
            if (!tempVerification) {
                return res.status(404).json({ message: 'No pending registration found. Please register again.' });
            }

            // Check if OTP has expired
            if (tempVerification.otpExpires < new Date()) {
                await TempVerification.findByIdAndDelete(tempVerification._id);
                return res.status(400).json({ message: 'Verification code has expired. Please register again.' });
            }

            // Verify OTP
            if (tempVerification.otp !== otp) {
                return res.status(400).json({ message: 'Invalid verification code' });
            }

            // Check email doesn't exist (safety check)
            const existingUser = await User.findOne({ email: email.toLowerCase() });
            if (existingUser) {
                await TempVerification.findByIdAndDelete(tempVerification._id);
                return res.status(400).json({ message: 'Email already registered' });
            }

            // Create actual user account
            const user = new User({
                fullName: tempVerification.registrationData.fullName,
                email: tempVerification.registrationData.email,
                mobile: tempVerification.registrationData.mobile,
                city: tempVerification.registrationData.city,
                password: tempVerification.registrationData.password, // Already hashed
                role: tempVerification.registrationData.role,
            });

            // Temporarily mark password as not modified to skip hashing
            user.isModified = () => false;
            await user.save();

            // Delete temp verification
            await TempVerification.findByIdAndDelete(tempVerification._id);

            // Send welcome email
            try {
                await sendWelcomeEmail(email, user.fullName);
            } catch (emailError) {
                console.error('Failed to send welcome email:', emailError);
                // Don't fail if welcome email doesn't send
            }

            res.json({
                message: 'Email verified successfully! Your account has been created. You can now login.',
                success: true,
            });
        } catch (error: any) {
            console.error('Verify OTP error:', error);
            res.status(500).json({ message: 'Verification failed', error: error.message });
        }
    }
);

export default router;
