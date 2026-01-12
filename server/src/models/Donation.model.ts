import mongoose, { Document, Schema } from 'mongoose';

export enum DonationStatus {
    SUCCESS = 'SUCCESS',
    PENDING = 'PENDING',
    FAILED = 'FAILED',
}

export interface IDonation extends Document {
    userId: mongoose.Types.ObjectId;
    amount: number;
    currency: string;
    status: DonationStatus;
    note: string;
    timestamp: Date;
    transactionId?: string;
}

const DonationSchema = new Schema<IDonation>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    amount: {
        type: Number,
        required: true,
        min: 0,
    },
    currency: {
        type: String,
        default: 'INR',
    },
    status: {
        type: String,
        enum: Object.values(DonationStatus),
        default: DonationStatus.PENDING,
    },
    note: {
        type: String,
        default: '',
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
    transactionId: {
        type: String,
    },
});

// Index for efficient queries
DonationSchema.index({ userId: 1, timestamp: -1 });
DonationSchema.index({ status: 1 });

export default mongoose.model<IDonation>('Donation', DonationSchema);
