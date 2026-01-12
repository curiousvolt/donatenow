import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User, { UserRole } from './models/User.model';
import Donation, { DonationStatus } from './models/Donation.model';
import Campaign from './models/Campaign.model';
import connectDB from './config/database';

dotenv.config();

const seedDatabase = async () => {
    try {
        await connectDB();

        // Clear existing data
        console.log('🗑️  Clearing existing data...');
        await User.deleteMany({});
        await Donation.deleteMany({});
        await Campaign.deleteMany({});

        // Create admin user
        console.log('👤 Creating admin user...');
        const adminUser = new User({
            fullName: 'System Admin',
            email: 'admin@example.com',
            mobile: '+91 9999999999',
            city: 'Headquarters',
            role: UserRole.ADMIN,
            password: 'admin',
        });
        await adminUser.save();

        // Create demo user
        console.log('👤 Creating demo user...');
        const demoUser = new User({
            fullName: 'John Doe',
            email: 'user@example.com',
            mobile: '+91 8888888888',
            city: 'Mumbai',
            role: UserRole.USER,
            password: 'user',
        });
        await demoUser.save();

        // Create sample donations
        console.log('💰 Creating sample donations...');
        const donation1 = new Donation({
            userId: demoUser._id,
            amount: 500,
            currency: 'INR',
            status: DonationStatus.SUCCESS,
            note: 'For education',
            transactionId: 'TXN_12345',
        });
        await donation1.save();

        const donation2 = new Donation({
            userId: demoUser._id,
            amount: 1500,
            currency: 'INR',
            status: DonationStatus.FAILED,
            note: 'Healthcare support',
        });
        await donation2.save();

        // Create campaign goal
        console.log('🎯 Setting campaign goal...');
        const campaign = new Campaign({
            goal: 100000,
        });
        await campaign.save();

        console.log('✅ Database seeded successfully!');
        console.log('\n📝 Test credentials:');
        console.log('   Admin: admin@example.com / admin');
        console.log('   User:  user@example.com / user');

        process.exit(0);
    } catch (error) {
        console.error('❌ Seeding error:', error);
        process.exit(1);
    }
};

seedDatabase();
