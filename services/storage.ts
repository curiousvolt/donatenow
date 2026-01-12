import { User, Donation, UserRole, DonationStatus } from '../types';

const USERS_KEY = 'dm_users';
const DONATIONS_KEY = 'dm_donations';
const CURRENT_USER_KEY = 'dm_current_user';
const GOAL_KEY = 'dm_campaign_goal';

// Seed initial data if empty
const seedData = () => {
  if (!localStorage.getItem(USERS_KEY)) {
    const adminUser: User = {
      id: 'admin-1',
      fullName: 'System Admin',
      email: 'admin@example.com',
      mobile: '+91 9999999999',
      city: 'Headquarters',
      role: UserRole.ADMIN,
      registrationDate: new Date().toISOString(),
      password: 'admin'
    };
    const demoUser: User = {
      id: 'user-1',
      fullName: 'John Doe',
      email: 'user@example.com',
      mobile: '+91 8888888888',
      city: 'Mumbai',
      role: UserRole.USER,
      registrationDate: new Date(Date.now() - 86400000).toISOString(),
      password: 'user'
    };
    localStorage.setItem(USERS_KEY, JSON.stringify([adminUser, demoUser]));
  }
  if (!localStorage.getItem(DONATIONS_KEY)) {
    const demoDonations: Donation[] = [
      {
        id: 'don-1',
        userId: 'user-1',
        amount: 500,
        currency: 'INR',
        status: DonationStatus.SUCCESS,
        note: 'For education',
        timestamp: new Date(Date.now() - 40000000).toISOString(),
        transactionId: 'TXN_12345'
      },
      {
        id: 'don-2',
        userId: 'user-1',
        amount: 1500,
        currency: 'INR',
        status: DonationStatus.FAILED,
        note: 'Healthcare support',
        timestamp: new Date(Date.now() - 20000000).toISOString(),
      }
    ];
    localStorage.setItem(DONATIONS_KEY, JSON.stringify(demoDonations));
  }
  if (!localStorage.getItem(GOAL_KEY)) {
    localStorage.setItem(GOAL_KEY, '100000');
  }
};

seedData();

export const storageService = {
  getUsers: (): User[] => {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  },

  addUser: (user: User): void => {
    const users = storageService.getUsers();
    // Ensure email is stored in lowercase
    user.email = user.email.toLowerCase();
    users.push(user);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  },

  updateUser: (updatedUser: User): void => {
    const users = storageService.getUsers();
    const index = users.findIndex(u => u.id === updatedUser.id);
    if (index !== -1) {
      users[index] = updatedUser;
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
      
      // Update session if it's the logged-in user
      const currentUser = JSON.parse(localStorage.getItem(CURRENT_USER_KEY) || 'null');
      if (currentUser && currentUser.id === updatedUser.id) {
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(updatedUser));
      }
    }
  },

  getDonations: (): Donation[] => {
    return JSON.parse(localStorage.getItem(DONATIONS_KEY) || '[]');
  },

  addDonation: (donation: Donation): void => {
    const donations = storageService.getDonations();
    donations.push(donation);
    localStorage.setItem(DONATIONS_KEY, JSON.stringify(donations));
  },

  updateDonationStatus: (id: string, status: DonationStatus, transactionId?: string): void => {
    const donations = storageService.getDonations();
    const index = donations.findIndex(d => d.id === id);
    if (index !== -1) {
      donations[index].status = status;
      if (transactionId) donations[index].transactionId = transactionId;
      localStorage.setItem(DONATIONS_KEY, JSON.stringify(donations));
    }
  },

  login: (email: string, password: string): User | null => {
    const users = storageService.getUsers();
    // Case insensitive email check
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (user) {
      localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
      return user;
    }
    return null;
  },

  // Check if user exists (case insensitive)
  userExists: (email: string): boolean => {
    const users = storageService.getUsers();
    return users.some(u => u.email.toLowerCase() === email.toLowerCase());
  },

  // Check if mobile exists (exact match)
  mobileExists: (mobile: string): boolean => {
    const users = storageService.getUsers();
    return users.some(u => u.mobile === mobile);
  },

  logout: (): void => {
    localStorage.removeItem(CURRENT_USER_KEY);
  },

  getCurrentUser: (): User | null => {
    const stored = localStorage.getItem(CURRENT_USER_KEY);
    return stored ? JSON.parse(stored) : null;
  },

  resetPassword: (email: string): boolean => {
    const users = storageService.getUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    return !!user;
  },

  getCampaignGoal: (): number => {
    return Number(localStorage.getItem(GOAL_KEY) || '100000');
  },

  setCampaignGoal: (amount: number): void => {
    localStorage.setItem(GOAL_KEY, amount.toString());
  }
};