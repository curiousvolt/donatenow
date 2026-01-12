import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Button, Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui';
import { apiService } from '../services/apiService';
import { Mail, CheckCircle2, AlertCircle, Clock } from 'lucide-react';

export const VerifyEmail: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const [otp, setOtp] = useState(['', '', '', '', '', '']);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [timeRemaining, setTimeRemaining] = useState(600); // 10 minutes in seconds
    const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

    // Get email from location state or localStorage
    const email = (location.state as any)?.email || apiService.getCurrentUser()?.email || '';

    useEffect(() => {
        // Redirect if no email
        if (!email) {
            navigate('/register');
            return;
        }

        // Focus first input
        inputRefs.current[0]?.focus();
    }, [email, navigate]);

    // Countdown timer for OTP expiration
    useEffect(() => {
        if (timeRemaining <= 0) return;

        const timer = setInterval(() => {
            setTimeRemaining(prev => {
                if (prev <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [timeRemaining]);

    // Resend cooldown timer
    useEffect(() => {
        if (resendCooldown <= 0) return;

        const timer = setInterval(() => {
            setResendCooldown(prev => prev - 1);
        }, 1000);

        return () => clearInterval(timer);
    }, [resendCooldown]);

    const formatTime = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const handleChange = (index: number, value: string) => {
        // Only allow numbers
        if (value && !/^\d$/.test(value)) return;

        const newOtp = [...otp];
        newOtp[index] = value;
        setOtp(newOtp);
        setError('');

        // Auto-focus next input
        if (value && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }

        // Auto-submit when all 6 digits are entered
        if (value && index === 5 && newOtp.every(digit => digit !== '')) {
            handleVerify(newOtp.join(''));
        }
    };

    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
        // Backspace: clear current and move to previous
        if (e.key === 'Backspace') {
            e.preventDefault();
            const newOtp = [...otp];

            if (otp[index]) {
                newOtp[index] = '';
                setOtp(newOtp);
            } else if (index > 0) {
                newOtp[index - 1] = '';
                setOtp(newOtp);
                inputRefs.current[index - 1]?.focus();
            }
        }
        // Arrow keys navigation
        else if (e.key === 'ArrowLeft' && index > 0) {
            inputRefs.current[index - 1]?.focus();
        } else if (e.key === 'ArrowRight' && index < 5) {
            inputRefs.current[index + 1]?.focus();
        }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
        e.preventDefault();
        const pastedData = e.clipboardData.getData('text').trim();

        // Only accept 6 digits
        if (/^\d{6}$/.test(pastedData)) {
            const newOtp = pastedData.split('');
            setOtp(newOtp);
            inputRefs.current[5]?.focus();

            // Auto-submit on paste
            handleVerify(pastedData);
        }
    };

    const handleVerify = async (otpCode: string = otp.join('')) => {
        if (otpCode.length !== 6) {
            setError('Please enter the complete 6-digit code');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            await apiService.verifyOTP(email, otpCode);
            setSuccess(true);

            // Redirect to login after success
            setTimeout(() => {
                navigate('/login', {
                    state: { message: 'Email verified successfully! You can now login.' }
                });
            }, 2000);
        } catch (error: any) {
            setError(error.message || 'Invalid verification code');
            setOtp(['', '', '', '', '', '']);
            inputRefs.current[0]?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    const handleResend = async () => {
        if (resendCooldown > 0) return;

        setIsLoading(true);
        setError('');

        try {
            await apiService.resendOTP(email);
            setResendCooldown(60); // 60 seconds cooldown
            setTimeRemaining(600); // Reset to 10 minutes
            setOtp(['', '', '', '', '', '']);
            inputRefs.current[0]?.focus();
            alert('New verification code sent to your email!');
        } catch (error: any) {
            setError(error.message || 'Failed to resend code');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4 py-8 font-sans dark:bg-slate-950 transition-colors duration-300">
            <Card className="w-full max-w-md">
                <CardHeader className="space-y-1">
                    <div className="flex justify-center mb-4">
                        <div className={`rounded-full p-3 ${success ? 'bg-green-100 dark:bg-green-900/40' : 'bg-blue-100 dark:bg-blue-900/40'}`}>
                            {success ? (
                                <CheckCircle2 className="h-6 w-6 text-green-600 dark:text-green-500" />
                            ) : (
                                <Mail className="h-6 w-6 text-blue-600 dark:text-blue-500" />
                            )}
                        </div>
                    </div>
                    <CardTitle className="text-2xl text-center">
                        {success ? 'Email Verified!' : 'Verify Your Email'}
                    </CardTitle>
                    <CardDescription className="text-center">
                        {success ? (
                            'Your email has been successfully verified. Redirecting to login...'
                        ) : (
                            <>
                                We've sent a verification code to
                                <br />
                                <span className="font-semibold text-slate-700 dark:text-slate-300">{email}</span>
                            </>
                        )}
                    </CardDescription>
                </CardHeader>

                {!success && (
                    <CardContent className="space-y-6">
                        {/* OTP expiration timer */}
                        <div className="flex items-center justify-center gap-2 text-sm text-slate-600 bg-slate-50 py-2 px-4 rounded-lg border border-slate-200 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
                            <Clock className="h-4 w-4" />
                            <span>Code expires in: <span className="font-bold">{formatTime(timeRemaining)}</span></span>
                        </div>

                        {/* OTP Input Boxes */}
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-3 text-center dark:text-slate-300">
                                Enter 6-digit code
                            </label>
                            <div className="flex gap-2 justify-center" onPaste={handlePaste}>
                                {otp.map((digit, index) => (
                                    <input
                                        key={index}
                                        ref={el => inputRefs.current[index] = el}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(e) => handleChange(index, e.target.value)}
                                        onKeyDown={(e) => handleKeyDown(index, e)}
                                        className={`
                                            w-12 h-14 text-center text-xl font-bold rounded-lg
                                            border-2 transition-all duration-200
                                            ${error
                                                ? 'border-red-500 bg-red-50 dark:border-red-900 dark:bg-red-900/20'
                                                : digit
                                                    ? 'border-blue-600 bg-blue-50 dark:border-blue-500 dark:bg-blue-900/30'
                                                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950'
                                            }
                                            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
                                            text-slate-900 dark:text-slate-100
                                            disabled:opacity-50 disabled:cursor-not-allowed
                                        `}
                                        disabled={isLoading || success}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Error Message */}
                        {error && (
                            <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 dark:bg-red-900/20 dark:border-red-900 animate-in fade-in slide-in-from-top-2 duration-200">
                                <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 shrink-0 dark:text-red-400" />
                                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
                            </div>
                        )}

                        {/* Verify Button */}
                        <Button
                            onClick={() => handleVerify()}
                            className="w-full"
                            isLoading={isLoading}
                            disabled={otp.some(digit => !digit) || success}
                        >
                            Verify Email
                        </Button>

                        {/* Resend Code */}
                        <div className="text-center space-y-2">
                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                Didn't receive the code?
                            </p>
                            <button
                                onClick={handleResend}
                                disabled={resendCooldown > 0 || isLoading}
                                className={`text-sm font-medium transition-colors ${resendCooldown > 0 || isLoading
                                        ? 'text-slate-400 cursor-not-allowed dark:text-slate-600'
                                        : 'text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300'
                                    }`}
                            >
                                {resendCooldown > 0
                                    ? `Resend code in ${resendCooldown}s`
                                    : 'Resend verification code'
                                }
                            </button>
                        </div>

                        {/* Wrong Email Link */}
                        <div className="pt-4 border-t text-center dark:border-slate-800">
                            <button
                                onClick={() => navigate('/register')}
                                className="text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                            >
                                Wrong email? Register again
                            </button>
                        </div>
                    </CardContent>
                )}

                {success && (
                    <CardContent className="text-center pb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/40 mb-4">
                            <CheckCircle2 className="h-8 w-8 text-green-600 dark:text-green-500" />
                        </div>
                        <p className="text-slate-600 dark:text-slate-400">
                            Taking you to the login page...
                        </p>
                    </CardContent>
                )}
            </Card>
        </div>
    );
};
