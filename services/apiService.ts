import { User, Donation, UserRole, DonationStatus } from '../types';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Helper to get token from localStorage
const getToken = (): string | null => {
    return localStorage.getItem('dm_auth_token');
};

// Helper to set token
const setToken = (token: string): void => {
    localStorage.setItem('dm_auth_token', token);
};

// Helper to remove token
const removeToken = (): void => {
    localStorage.removeItem('dm_auth_token');
    localStorage.removeItem('dm_current_user');
};

// Helper to make authenticated requests
const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = getToken();
    const headers: HeadersInit = {
        'Content-Type': 'application/json',
        ...options.headers,
    };

    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${API_URL}${url}`, {
        ...options,
        headers,
    });

    if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message || 'Request failed');
    }

    return response.json();
};

export const apiService = {
    // Authentication
    register: async (userData: {
        fullName: string;
        email: string;
        mobile: string;
        city: string;
        password: string;
        adminCode?: string;
    }): Promise<{ user: User; token: string }> => {
        const data = await authFetch('/auth/register', {
            method: 'POST',
            body: JSON.stringify(userData),
        });

        setToken(data.token);
        localStorage.setItem('dm_current_user', JSON.stringify(data.user));
        return data;
    },

    login: async (email: string, password: string): Promise<User> => {
        const data = await authFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });

        setToken(data.token);
        localStorage.setItem('dm_current_user', JSON.stringify(data.user));
        return data.user;
    },

    logout: (): void => {
        removeToken();
    },

    getCurrentUser: (): User | null => {
        const stored = localStorage.getItem('dm_current_user');
        return stored ? JSON.parse(stored) : null;
    },

    // Verify current user with backend
    verifyCurrentUser: async (): Promise<User | null> => {
        try {
            const data = await authFetch('/auth/me');
            localStorage.setItem('dm_current_user', JSON.stringify(data.user));
            return data.user;
        } catch (error) {
            removeToken();
            return null;
        }
    },

    // Email Verification
    sendOTP: async (email: string): Promise<void> => {
        await authFetch('/verification/send-otp', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    },

    verifyOTP: async (email: string, otp: string): Promise<void> => {
        await authFetch('/verification/verify-otp', {
            method: 'POST',
            body: JSON.stringify({ email, otp }),
        });
    },

    resendOTP: async (email: string): Promise<void> => {
        await authFetch('/verification/resend-otp', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    },

    // Password Reset
    requestPasswordReset: async (email: string): Promise<void> => {
        await authFetch('/password-reset/request', {
            method: 'POST',
            body: JSON.stringify({ email }),
        });
    },

    // Change Password
    changePassword: async (currentPassword: string, newPassword: string): Promise<void> => {
        await authFetch('/change-password/change-password', {
            method: 'POST',
            body: JSON.stringify({ currentPassword, newPassword }),
        });
    },

    // User management
    getUsers: async (): Promise<User[]> => {
        const data = await authFetch('/users');
        return data.users.map((u: any) => ({
            id: u._id,
            fullName: u.fullName,
            email: u.email,
            mobile: u.mobile,
            city: u.city,
            role: u.role,
            registrationDate: u.registrationDate,
        }));
    },

    updateUser: async (userId: string, updates: Partial<User>): Promise<User> => {
        const data = await authFetch(`/users/${userId}`, {
            method: 'PUT',
            body: JSON.stringify(updates),
        });

        // Update local storage if it's the current user
        const currentUser = apiService.getCurrentUser();
        if (currentUser && currentUser.id === userId) {
            localStorage.setItem('dm_current_user', JSON.stringify(data.user));
        }

        return data.user;
    },

    userExists: async (email: string): Promise<boolean> => {
        try {
            const users = await apiService.getUsers();
            return users.some(u => u.email.toLowerCase() === email.toLowerCase());
        } catch {
            // If can't fetch users (not admin), just return false
            return false;
        }
    },

    mobileExists: async (mobile: string): Promise<boolean> => {
        try {
            const users = await apiService.getUsers();
            return users.some(u => u.mobile === mobile);
        } catch {
            return false;
        }
    },

    // Donations
    getDonations: async (): Promise<Donation[]> => {
        const data = await authFetch('/donations');
        return data.donations.map((d: any) => ({
            id: d._id,
            userId: typeof d.userId === 'object' ? d.userId._id : d.userId,
            amount: d.amount,
            currency: d.currency,
            status: d.status,
            note: d.note,
            timestamp: d.timestamp,
            transactionId: d.transactionId,
            // Store user info if populated for display purposes
            userInfo: typeof d.userId === 'object' ? {
                fullName: d.userId.fullName,
                email: d.userId.email,
                city: d.userId.city
            } : undefined
        }));
    },

    addDonation: async (donation: {
        amount: number;
        note: string;
        transactionId?: string;
    }): Promise<Donation> => {
        const data = await authFetch('/donations', {
            method: 'POST',
            body: JSON.stringify(donation),
        });

        return {
            id: data.donation._id,
            userId: typeof data.donation.userId === 'object' ? data.donation.userId._id : data.donation.userId,
            amount: data.donation.amount,
            currency: data.donation.currency,
            status: data.donation.status,
            note: data.donation.note,
            timestamp: data.donation.timestamp,
            transactionId: data.donation.transactionId,
        };
    },

    updateDonationStatus: async (
        id: string,
        status: DonationStatus,
        transactionId?: string
    ): Promise<void> => {
        await authFetch(`/donations/${id}/status`, {
            method: 'PUT',
            body: JSON.stringify({ status, transactionId }),
        });
    },

    // Campaign
    getCampaignGoal: async (): Promise<number> => {
        const data = await authFetch('/campaign/goal');
        return data.goal;
    },

    setCampaignGoal: async (amount: number): Promise<void> => {
        await authFetch('/campaign/goal', {
            method: 'PUT',
            body: JSON.stringify({ goal: amount }),
        });
    },

    getCampaignStats: async (): Promise<{
        totalUsers: number;
        totalDonations: number;
        totalAmount: number;
        goal: number;
        progress: number;
        averageDonation: number;
    }> => {
        const data = await authFetch('/campaign/stats');
        return data;
    },

    // Public endpoints (no authentication required)
    getPublicRecentDonations: async (): Promise<Array<{
        amount: number;
        city: string;
        note: string;
        timestamp: string;
    }>> => {
        const response = await fetch(`${API_URL}/donations/public/recent`);
        if (!response.ok) {
            throw new Error('Failed to fetch recent donations');
        }
        const data = await response.json();
        return data.donations;
    },

    getPublicStats: async (): Promise<{
        totalUsers: number;
        totalDonations: number;
        totalAmount: number;
        goal: number;
        progress: number;
        averageDonation: number;
    }> => {
        const response = await fetch(`${API_URL}/campaign/stats`);
        if (!response.ok) {
            throw new Error('Failed to fetch campaign stats');
        }
        return response.json();
    },

    getPublicGoal: async (): Promise<number> => {
        const response = await fetch(`${API_URL}/campaign/goal`);
        if (!response.ok) {
            throw new Error('Failed to fetch campaign goal');
        }
        const data = await response.json();
        return data.goal;
    },

    // PayPal Integration
    createPayPalOrder: async (donationId: string, amount: number): Promise<{ orderId: string }> => {
        const data = await authFetch('/paypal/create-order', {
            method: 'POST',
            body: JSON.stringify({ donationId, amount }),
        });
        return data;
    },

    capturePayPalPayment: async (orderId: string, donationId: string): Promise<any> => {
        const data = await authFetch('/paypal/capture-payment', {
            method: 'POST',
            body: JSON.stringify({ orderId, donationId }),
        });
        return data;
    },
};
