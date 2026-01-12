import React, { useState } from 'react';
import { Button, Input } from './ui';
import { Lock, Eye, EyeOff } from 'lucide-react';
import { apiService } from '../services/apiService';

export const ChangePasswordModal: React.FC<{ onClose: () => void; onSuccess: () => void }> = ({ onClose, onSuccess }) => {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showCurrent, setShowCurrent] = useState(false);
    const [showNew, setShowNew] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const getPasswordStrength = (pwd: string) => {
        let score = 0;
        if (!pwd) return 0;
        if (pwd.length >= 8) score += 1;
        if (pwd.length >= 12) score += 1;
        if (/[A-Z]/.test(pwd)) score += 1;
        if (/[0-9]/.test(pwd)) score += 1;
        if (/[^A-Za-z0-9]/.test(pwd)) score += 1;
        return score;
    };

    const strengthScore = getPasswordStrength(newPassword);

    const getStrengthColor = (score: number) => {
        if (score <= 2) return 'bg-red-500';
        if (score <= 3) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    const getStrengthLabel = (score: number) => {
        if (score === 0) return '';
        if (score <= 2) return 'Weak';
        if (score <= 3) return 'Moderate';
        return 'Strong';
    };

    const validateForm = (): boolean => {
        if (!currentPassword) {
            setError('Please enter your current password');
            return false;
        }

        if (newPassword.length < 12) {
            setError('New password must be at least 12 characters');
            return false;
        }

        if (!/[A-Z]/.test(newPassword)) {
            setError('Password must contain at least one uppercase letter');
            return false;
        }

        if (!/[a-z]/.test(newPassword)) {
            setError('Password must contain at least one lowercase letter');
            return false;
        }

        if (!/[^A-Za-z0-9]/.test(newPassword)) {
            setError('Password must contain at least one special character');
            return false;
        }

        if (newPassword !== confirmPassword) {
            setError('Passwords do not match');
            return false;
        }

        return true;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');

        if (!validateForm()) return;

        setIsLoading(true);

        try {
            await apiService.changePassword(currentPassword, newPassword);
            onSuccess();
        } catch (err: any) {
            setError(err.message || 'Failed to change password');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white dark:bg-slate-900 rounded-lg shadow-xl max-w-md w-full p-6">
                <div className="flex items-center gap-3 mb-6">
                    <div className="rounded-full bg-blue-100 p-2 dark:bg-blue-900/40">
                        <Lock className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">Change Password</h2>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Current Password */}
                    <div className="relative">
                        <Input
                            label="Current Password"
                            type={showCurrent ? 'text' : 'password'}
                            value={currentPassword}
                            onChange={(e) => setCurrentPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowCurrent(!showCurrent)}
                            className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>

                    {/* New Password */}
                    <div>
                        <div className="relative">
                            <Input
                                label="New Password"
                                type={showNew ? 'text' : 'password'}
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                required
                            />
                            <button
                                type="button"
                                onClick={() => setShowNew(!showNew)}
                                className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                            >
                                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        </div>

                        {/* Strength Indicator */}
                        {newPassword && (
                            <div className="space-y-1 mt-2">
                                <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden dark:bg-slate-800">
                                    <div
                                        className={`h-full transition-all duration-300 ${getStrengthColor(strengthScore)}`}
                                        style={{ width: `${(strengthScore / 5) * 100}%` }}
                                    />
                                </div>
                                <span className="text-xs text-slate-500 dark:text-slate-400">
                                    Strength: <span className="font-medium">{getStrengthLabel(strengthScore)}</span>
                                </span>
                            </div>
                        )}

                        <p className="text-xs text-slate-500 mt-1 dark:text-slate-400">
                            At least 12 characters, include uppercase, lowercase, and special character
                        </p>
                    </div>

                    {/* Confirm Password */}
                    <div className="relative">
                        <Input
                            label="Confirm New Password"
                            type={showConfirm ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowConfirm(!showConfirm)}
                            className="absolute right-3 top-9 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    </div>

                    {/* Error Message */}
                    {error && (
                        <div className="text-red-500 text-sm font-medium bg-red-50 p-3 rounded-md border border-red-200 dark:bg-red-900/20 dark:border-red-900">
                            {error}
                        </div>
                    )}

                    {/* Buttons */}
                    <div className="flex gap-3 pt-2">
                        <Button
                            type="button"
                            onClick={onClose}
                            className="flex-1 bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                        >
                            Cancel
                        </Button>
                        <Button type="submit" className="flex-1" isLoading={isLoading}>
                            Change Password
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};
