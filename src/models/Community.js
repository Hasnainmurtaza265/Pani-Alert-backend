import mongoose from 'mongoose';
const confirmationSchema = new mongoose.Schema({
  incident: { type: mongoose.Schema.Types.ObjectId, ref: 'Incident', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vote: { type: String, enum: ['confirm','dispute'], required: true },
  note: { type: String, maxlength: 500 }
}, { timestamps: true });
confirmationSchema.index({ incident: 1, user: 1 }, { unique: true });
export const CommunityConfirmation = mongoose.model('CommunityConfirmation', confirmationSchema);
