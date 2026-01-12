import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.model';
import Donation from './models/Donation.model';
import Campaign from './models/Campaign.model';

dotenv.config();

const resetDatabase = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/donatenow');
        console.log('✅ Connected to MongoDB');

        // Delete all donations (keeps users and admin)
        const donationResult = await Donation.deleteMany({});
        console.log(`🗑️  Deleted ${donationResult.deletedCount} donations`);

        // Reset campaign goal to default
        await Campaign.deleteMany({});
        const campaign = new Campaign({ goal: 100000 });
        await campaign.save();
        console.log('🎯 Campaign goal reset to ₹100,000');

        console.log('\n✅ Database cleaned!');
        console.log('📝 Kept: Users (admin and demo user)');
        console.log('🗑️  Removed: All donations (dummy data)');
        console.log('🎯 Reset: Campaign goal\n');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
};

resetDatabase();
