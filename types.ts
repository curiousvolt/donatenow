export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export enum DonationStatus {
  SUCCESS = 'SUCCESS',
  PENDING = 'PENDING',
  FAILED = 'FAILED',
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  mobile: string;
  city: string;
  role: UserRole;
  registrationDate: string; // ISO String
  password?: string; // In a real app, this would be hashed. Storing plain/mock for this demo.
}

export interface Donation {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: DonationStatus;
  note: string;
  timestamp: string; // ISO String
  transactionId?: string;
  userInfo?: {
    fullName: string;
    email: string;
    city: string;
  };
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
}