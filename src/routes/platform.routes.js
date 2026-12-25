import express from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getIO } from '../config/socket.js';
import { Incident } from '../models/Incident.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import Alert from '../models/Alert.js';

const router = express.Router();

router.get('/dashboard', protect, async (req, res, next) => {
  try {
    const [incidents, openIncidents, resolved, bookings, users] = await Promise.all([
      Incident.countDocuments(),
      Incident.countDocuments({ status: { $nin: ['Resolved', 'Rejected'] } }),
      Incident.countDocuments({ status: 'Resolved' }),
      Booking.countDocuments(),
      User.countDocuments({ isActive: true })
    ]);
    res.json({ success: true, data: { incidents, openIncidents, resolved, bookings, users } });
  } catch (e) { next(e); }
});

router.get('/alerts', protect, async (req, res, next) => {
  try {
    const data = await Alert.find().sort({ createdAt: -1 }).limit(50).populate('createdBy', 'name role');
    res.json({ success: true, data });
  } catch (e) { next(e); }
});

router.post('/alerts/emergency', protect, authorize('water_authority', 'super_admin'), async (req, res, next) => {
  try {
    const active = Boolean(req.body?.active);
    const zone = String(req.body?.zone || 'Karachi').slice(0, 120);
    const message = active ? `Emergency Alert Activated — ${zone}` : `Alert Cleared — ${zone}`;
    const alertItem = await Alert.create({ active, zone, message, createdBy: req.user._id });
    getIO().emit('alert:new', alertItem);
    res.status(201).json({ success: true, data: alertItem });
  } catch (e) { next(e); }
});

export default router;
