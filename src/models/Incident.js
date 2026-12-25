import mongoose from 'mongoose';

const incidentSchema = new mongoose.Schema(
    {
        incidentId: { type: String, required: true, unique: true }, // e.g., PA-2026-00041
        reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true },
        category: {
            type: String,
            enum: [
                'water_shortage',
                'no_water_supply',
                'water_leakage',
                'pipe_damage',
                'low_water_pressure',
                'irregular_water_supply',
                'suspected_contaminated_water',
                'infrastructure_damage',
                'other',
            ],
            required: true,
        },
        severity: { type: String, enum: ['low', 'moderate', 'high', 'critical'], default: 'moderate' },
        status: {
            type: String,
            enum: [
                'Pending',
                'Under Review',
                'Verified',
                'Assigned',
                'In Progress',
                'Resolved',
                'Reopened',
                'Rejected',
            ],
            default: 'Pending',
        },
        address: { type: String, required: true },
        neighborhood: { type: mongoose.Schema.Types.ObjectId, ref: 'Neighborhood' },
        location: {
            type: { type: String, enum: ['Point'], default: 'Point' },
            coordinates: { type: [Number], required: true }, // [lng, lat]
        },
        leakEstimate: {
            rateLitersPerHour: Number,
            durationHours: Number,
            hourlyLossLiters: Number,
            dailyLossLiters: Number,
            monthlyLossLiters: Number,
            isEstimate: { type: Boolean, default: true },
        },
        communityStats: {
            positiveConfirmations: { type: Number, default: 0 },
            negativeConfirmations: { type: Number, default: 0 },
            agreementPercentage: { type: Number, default: 0 },
        },
        evidenceUrls: [{ url: String, mediaType: String, stage: { type: String, enum: ['before', 'after', 'update'] } }],
        duplicateOf: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', default: null },
        assignedTeam: { type: mongoose.Schema.Types.ObjectId, ref: 'RepairTeam', default: null },
    },
    { timestamps: true }
);

incidentSchema.index({ location: '2dsphere' });
incidentSchema.index({ status: 1, severity: 1, category: 1, createdAt: -1 });

// Immutable Water Black Box Timeline
const incidentTimelineSchema = new mongoose.Schema(
    {
        incident: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', required: true, index: true },
        action: { type: String, required: true }, // e.g., STATUS_CHANGED, TEAM_ASSIGNED, VERIFIED
        previousStatus: String,
        newStatus: String,
        note: String,
        performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        performedByRole: String,
    },
    { timestamps: true }
);

export const Incident = mongoose.model('Incident', incidentSchema);
export const IncidentTimeline = mongoose.model('IncidentTimeline', incidentTimelineSchema);