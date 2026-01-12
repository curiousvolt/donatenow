import mongoose, { Document, Schema } from 'mongoose';

export interface ICampaign extends Document {
    goal: number;
    updatedAt: Date;
}

const CampaignSchema = new Schema<ICampaign>({
    goal: {
        type: Number,
        required: true,
        default: 100000,
    },
    updatedAt: {
        type: Date,
        default: Date.now,
    },
});

export default mongoose.model<ICampaign>('Campaign', CampaignSchema);
