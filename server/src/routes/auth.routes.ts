import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import User, { UserRole } from '../models/User.model';
import TempVerification from '../models/TempVerification.model';
import { authenticate, AuthRequest } from '../middleware/auth.middleware';
import { generateOTP, sendOTPEmail } from '../services/email.service';

const router = Router();

// Register new user (sends OTP, doesn't create account yet)
router.post(
    '/register',
    [
        body('fullName').trim().notEmpty().withMessage('Full name is required'),
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('mobile').trim().notEmpty().withMessage('Mobile number is required'),
        body('city').trim().notEmpty().withMessage('City is required'),
        body('password').isLength({ min: 4 }).withMessage('Password must be at least 4 characters'),
        body('adminCode').optional().trim(),
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { fullName, email, mobile, city, password, adminCode } = req.body;

            // Check if user already exists
            const existingUser = await User.findOne({ email: email.toLowerCase() });
            if (existingUser) {
                return res.status(400).json({ message: 'Email already registered' });
            }

            const existingMobile = await User.findOne({ mobile });
            if (existingMobile) {
                return res.status(400).json({ message: 'Mobile number already registered' });
            }

            // Determine role
            let userRole = UserRole.USER;
            if (adminCode && adminCode === process.env.ADMIN_SECRET_CODE) {
                userRole = UserRole.ADMIN;
            }

            // Hash password
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);

            // Generate OTP
            const otp = generateOTP();
            const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

            // Save to temporary collection (delete existing if any)
            await TempVerification.findOneAndDelete({ email: email.toLowerCase() });

            const tempVerification = new TempVerification({
                email: email.toLowerCase(),
                otp,
                otpExpires,
                registrationData: {
                    fullName,
                    email: email.toLowerCase(),
                    mobile,
                    city,
                    password: hashedPassword, // Store hashed password
                    role: userRole,
                },
            });

            await tempVerification.save();

            // Send OTP email
            try {
                await sendOTPEmail(email, otp, fullName);
            } catch (emailError) {
                console.error('Failed to send verification email:', emailError);
                // Delete temp verification if email fails
                await TempVerification.findByIdAndDelete(tempVerification._id);
                return res.status(500).json({ message: 'Failed to send verification email. Please try again.' });
            }

            res.status(200).json({
                message: 'Verification code sent to your email. Please verify to complete registration.',
                email: email.toLowerCase(),
            });
        } catch (error: any) {
            console.error('Registration error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// Login user (simple email + password, no verification check)
router.post(
    '/login',
    [
        body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
        body('password').notEmpty().withMessage('Password is required'),
    ],
    async (req, res) => {
        try {
            const errors = validationResult(req);
            if (!errors.isEmpty()) {
                return res.status(400).json({ errors: errors.array() });
            }

            const { email, password } = req.body;

            // Find user and include password
            const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

            if (!user) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            // Check password
            const isMatch = await user.comparePassword(password);
            if (!isMatch) {
                return res.status(401).json({ message: 'Invalid credentials' });
            }

            // Generate JWT token
            const token = jwt.sign(
                { id: user._id, role: user.role },
                process.env.JWT_SECRET || 'secret',
                { expiresIn: '30d' }
            );

            res.json({
                message: 'Login successful',
                token,
                user: {
                    id: user._id,
                    fullName: user.fullName,
                    email: user.email,
                    mobile: user.mobile,
                    city: user.city,
                    role: user.role,
                    registrationDate: user.registrationDate,
                },
            });
        } catch (error: any) {
            console.error('Login error:', error);
            res.status(500).json({ message: 'Server error', error: error.message });
        }
    }
);

// Get current user
router.get('/me', authenticate, async (req: AuthRequest, res) => {
    try {
        if (!req.user) {
            return res.status(401).json({ message: 'Not authenticated' });
        }

        res.json({
            user: {
                id: req.user._id,
                fullName: req.user.fullName,
                email: req.user.email,
                mobile: req.user.mobile,
                city: req.user.city,
                role: req.user.role,
                registrationDate: req.user.registrationDate,
            },
        });
    } catch (error: any) {
        res.status(500).json({ message: 'Server error', error: error.message });
    }
});

export default router;
