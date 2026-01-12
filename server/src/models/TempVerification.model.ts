import mongoose, { Document, Schema } from 'mongoose';

export interface ITempVerification extends Document {
    email: string;
    otp: string;
    otpExpires: Date;
    registrationData: {
        fullName: string;
        email: string;
        mobile: string;
        city: string;
        password: string;
        role: string;
    };
}

const TempVerificationSchema = new Schema<ITempVerification>({
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
    },
    otp: {
        type: String,
        required: true,
    },
    otpExpires: {
        type: Date,
        required: true,
        index: { expires: 0 }, // TTL index - automatically delete expired docs
    },
    registrationData: {
        fullName: {
            type: String,
            required: true,
        },
        email: {
            type: String,
            required: true,
        },
        mobile: {
            type: String,
            required: true,
        },
        city: {
            type: String,
            required: true,
        },
        password: {
            type: String,
            required: true,
        },
        role: {
            type: String,
            required: true,
        },
    },
});

export default mongoose.model<ITempVerification>('TempVerification', TempVerificationSchema);
