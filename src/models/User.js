import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        email: { type: String, required: true, unique: true, lowercase: true, trim: true },
        password: { type: String, required: true, minlength: 8, select: false },
        role: {
            type: String,
            enum: ['resident', 'tanker_operator', 'water_authority', 'super_admin'],
            default: 'resident',
        },
        isEmailVerified: { type: Boolean, default: false },
        isActive: { type: Boolean, default: true },
        preferredNeighborhood: { type: mongoose.Schema.Types.ObjectId, ref: 'Neighborhood' },
        savedAddresses: [
            {
                label: String,
                address: String,
                location: {
                    type: { type: String, enum: ['Point'], default: 'Point' },
                    coordinates: { type: [Number], default: [67.0011, 24.8607] }, // [lng, lat] Karachi default
                },
            },
        ],
        contributionPoints: { type: Number, default: 0 },
        reputationLevel: { type: String, default: 'Newcomer' },
        notificationPreferences: {
            inApp: { type: Boolean, default: true },
            email: { type: Boolean, default: false },
            push: { type: Boolean, default: false },
        },
    },
    { timestamps: true }
);

userSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();
    this.password = await bcrypt.hash(this.password, 12);
    next();
});

userSchema.methods.comparePassword = function (candidate) {
    return bcrypt.compare(candidate, this.password);
};

export default mongoose.model('User', userSchema);