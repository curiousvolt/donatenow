import nodemailer from 'nodemailer';

// Lazy-load transporter to ensure env vars are loaded
let transporter: any = null;

const getTransporter = () => {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }
    return transporter;
};

// Generate random 6-digit OTP
export const generateOTP = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

// Send OTP email
export const sendOTPEmail = async (email: string, otp: string, fullName: string): Promise<void> => {
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Email Verification - DonateNow</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
                            
                            <!-- Header -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%); padding: 40px 30px; text-align: center;">
                                    <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">DonateNow</h1>
                                    <p style="margin: 10px 0 0 0; color: #bfdbfe; font-size: 14px;">Email Verification</p>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px 30px;">
                                    <h2 style="margin: 0 0 20px 0; color: #1e293b; font-size: 24px;">Hello ${fullName}! 👋</h2>
                                    <p style="margin: 0 0 20px 0; color: #475569; font-size: 16px; line-height: 1.6;">
                                        Thank you for registering with DonateNow! To complete your registration and start making a difference, please verify your email address using the code below.
                                    </p>
                                    
                                    <!-- OTP Box -->
                                    <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                                        <tr>
                                            <td align="center" style="background-color: #f1f5f9; border-radius: 8px; padding: 30px;">
                                                <p style="margin: 0 0 10px 0; color: #64748b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Your Verification Code</p>
                                                <div style="background-color: #ffffff; border: 2px dashed #3b82f6; border-radius: 8px; padding: 20px; display: inline-block;">
                                                    <span style="font-size: 36px; font-weight: bold; color: #1e3a8a; letter-spacing: 8px; font-family: 'Courier New', monospace;">${otp}</span>
                                                </div>
                                                <p style="margin: 15px 0 0 0; color: #64748b; font-size: 13px;">
                                                    ⏱️ This code will expire in <strong>10 minutes</strong>
                                                </p>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                    <p style="margin: 20px 0 0 0; color: #475569; font-size: 14px; line-height: 1.6;">
                                        If you didn't request this verification, please ignore this email or contact our support team if you have concerns.
                                    </p>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="background-color: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                                    <p style="margin: 0 0 10px 0; color: #64748b; font-size: 13px;">
                                        © 2026 DonateNow. Making a difference together.
                                    </p>
                                    <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                                        This is an automated message, please do not reply to this email.
                                    </p>
                                </td>
                            </tr>
                            
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || 'DonateNow <noreply@outlook.com>',
        to: email,
        subject: 'Verify Your Email - DonateNow',
        html: htmlContent,
    };

    try {
        await getTransporter().sendMail(mailOptions);
        console.log(`OTP email sent successfully to ${email}`);
    } catch (error) {
        console.error('Error sending OTP email:', error);
        throw new Error('Failed to send verification email');
    }
};

// Send welcome email after successful verification
export const sendWelcomeEmail = async (email: string, fullName: string): Promise<void> => {
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Welcome to DonateNow</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
                            
                            <!-- Header -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #16a34a 0%, #22c55e 100%); padding: 40px 30px; text-align: center;">
                                    <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">🎉 Welcome to DonateNow!</h1>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px 30px;">
                                    <h2 style="margin: 0 0 20px 0; color: #1e293b; font-size: 24px;">Hello ${fullName}! ✨</h2>
                                    <p style="margin: 0 0 20px 0; color: #475569; font-size: 16px; line-height: 1.6;">
                                        Your email has been successfully verified! You're now part of our community dedicated to making a positive impact in the world.
                                    </p>
                                    
                                    <div style="background-color: #f0fdf4; border-left: 4px solid #22c55e; padding: 20px; margin: 20px 0; border-radius: 4px;">
                                        <p style="margin: 0; color: #166534; font-size: 14px; line-height: 1.6;">
                                            <strong>✓ Account Verified</strong><br>
                                            You can now login and start contributing to causes that matter to you.
                                        </p>
                                    </div>
                                    
                                    <p style="margin: 20px 0; color: #475569; font-size: 16px; line-height: 1.6;">
                                        Thank you for joining us in our mission to create positive change. Every contribution makes a difference!
                                    </p>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="background-color: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                                    <p style="margin: 0 0 10px 0; color: #64748b; font-size: 13px;">
                                        © 2026 DonateNow. Making a difference together.
                                    </p>
                                </td>
                            </tr>
                            
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || 'DonateNow <noreply@outlook.com>',
        to: email,
        subject: 'Welcome to DonateNow! 🎉',
        html: htmlContent,
    };

    try {
        await getTransporter().sendMail(mailOptions);
        console.log(`Welcome email sent successfully to ${email}`);
    } catch (error) {
        console.error('Error sending welcome email:', error);
        // Don't throw error for welcome email - it's not critical
    }
};

// Send password reset email with new password
export const sendPasswordResetEmail = async (email: string, newPassword: string, fullName: string): Promise<void> => {
    const htmlContent = `
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Password Reset - DonateNow</title>
        </head>
        <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; background-color: #f8fafc;">
            <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f8fafc; padding: 40px 20px;">
                <tr>
                    <td align="center">
                        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1); overflow: hidden;">
                            
                            <!-- Header -->
                            <tr>
                                <td style="background: linear-gradient(135deg, #dc2626 0%, #ef4444 100%); padding: 40px 30px; text-align: center;">
                                    <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: bold;">🔒 Password Reset</h1>
                                </td>
                            </tr>
                            
                            <!-- Content -->
                            <tr>
                                <td style="padding: 40px 30px;">
                                    <h2 style="margin: 0 0 20px 0; color: #1e293b; font-size: 24px;">Hello ${fullName}!</h2>
                                    <p style="margin: 0 0 20px 0; color: #475569; font-size: 16px; line-height: 1.6;">
                                        We received a request to reset your password. Your new temporary password is:
                                    </p>
                                    
                                    <!-- Password Box -->
                                    <table width="100%" cellpadding="0" cellspacing="0" style="margin: 30px 0;">
                                        <tr>
                                            <td align="center" style="background-color: #fef2f2; border-radius: 8px; padding: 30px; border: 2px solid #dc2626;">
                                                <p style="margin: 0 0 10px 0; color: #64748b; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">Your New Password</p>
                                                <div style="background-color: #ffffff; border-radius: 8px; padding: 20px; display: inline-block;">
                                                    <span style="font-size: 28px; font-weight: bold; color: #dc2626; letter-spacing: 2px; font-family: 'Courier New', monospace;">${newPassword}</span>
                                                </div>
                                            </td>
                                        </tr>
                                    </table>
                                    
                                    <div style="background-color: #fef3c7; border-left: 4px solid #f59e0b; padding: 20px; margin: 20px 0; border-radius: 4px;">
                                        <p style="margin: 0; color: #92400e; font-size: 14px; line-height: 1.6;">
                                            <strong>⚠️ Important Security Notice</strong><br>
                                            Please login and change this password immediately. Keep your password safe and don't share it with anyone.
                                        </p>
                                    </div>
                                    
                                    <p style="margin: 20px 0 0 0; color: #475569; font-size: 14px; line-height: 1.6;">
                                        If you didn't request this password reset, please contact our support team immediately.
                                    </p>
                                </td>
                            </tr>
                            
                            <!-- Footer -->
                            <tr>
                                <td style="background-color: #f8fafc; padding: 30px; text-align: center; border-top: 1px solid #e2e8f0;">
                                    <p style="margin: 0 0 10px 0; color: #64748b; font-size: 13px;">
                                        © 2026 DonateNow. Making a difference together.
                                    </p>
                                    <p style="margin: 0; color: #94a3b8; font-size: 12px;">
                                        This is an automated message, please do not reply to this email.
                                    </p>
                                </td>
                            </tr>
                            
                        </table>
                    </td>
                </tr>
            </table>
        </body>
        </html>
    `;

    const mailOptions = {
        from: process.env.EMAIL_FROM || 'DonateNow <noreply@gmail.com>',
        to: email,
        subject: 'Password Reset - DonateNow',
        html: htmlContent,
    };

    try {
        await getTransporter().sendMail(mailOptions);
        console.log(`Password reset email sent successfully to ${email}`);
    } catch (error) {
        console.error('Error sending password reset email:', error);
        throw new Error('Failed to send password reset email');
    }
};
