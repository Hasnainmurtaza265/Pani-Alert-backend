import mongoose from 'mongoose';
const bookingSchema = new mongoose.Schema({
  bookingId: { type: String, unique: true, required: true },
  resident: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  capacityLiters: { type: Number, required: true, min: 500 },
  address: { type: String, required: true, trim: true },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } },
  preferredDate: { type: Date },
  preferredSlot: { type: String },
  pricePkr: { type: Number, default: null },
  status: { type: String, enum: ['Requested','Accepted','Dispatched','Delivered','Cancelled'], default: 'Requested' },
  operator: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  notes: String
}, { timestamps: true });
bookingSchema.index({ location: '2dsphere' });
export default mongoose.model('Booking', bookingSchema);
