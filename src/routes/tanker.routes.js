import express from 'express';
import Booking from '../models/Booking.js';
import { protect, authorize } from '../middleware/auth.js';
import { getIO } from '../config/socket.js';
const router = express.Router();
router.use(protect);
router.post('/', authorize('resident','water_authority','super_admin'), async (req,res,next) => {
  try {
    const { capacityLiters, address, coordinates, preferredDate, preferredSlot, notes } = req.body || {};
    if (!Number.isFinite(Number(capacityLiters)) || Number(capacityLiters) < 500 || !address?.trim() || !Array.isArray(coordinates) || coordinates.length !== 2 || !coordinates.every(Number.isFinite))
      return res.status(400).json({ success:false, message:'capacityLiters (500+), address and [longitude, latitude] coordinates are required.' });
    const count = await Booking.countDocuments();
    const booking = await Booking.create({
      bookingId:`PT-${new Date().getFullYear()}-${String(count+1).padStart(5,'0')}`,
      resident:req.user._id, capacityLiters:Number(capacityLiters), address,
      location:{ type:'Point', coordinates }, preferredDate, preferredSlot, notes
    });
    getIO().to('role:tanker_operator').emit('booking:new', booking);
    res.status(201).json({ success:true, data:booking });
  } catch(e){ next(e); }
});
router.get('/mine', async (req,res,next) => {
  try { const data = await Booking.find({ resident:req.user._id }).sort({createdAt:-1}); res.json({success:true,data}); }
  catch(e){next(e);}
});
router.get('/', authorize('tanker_operator','water_authority','super_admin'), async (req,res,next) => {
  try { const filter = req.user.role === 'tanker_operator' ? { status:{$in:['Requested','Accepted','Dispatched']} } : {}; const data=await Booking.find(filter).populate('resident','name email').sort({createdAt:-1}); res.json({success:true,data}); }
  catch(e){next(e);}
});
router.patch('/:id/status', authorize('tanker_operator','water_authority','super_admin'), async (req,res,next) => {
  try {
    const allowed=['Accepted','Dispatched','Delivered','Cancelled'];
    if(!allowed.includes(req.body.status)) return res.status(400).json({success:false,message:'Invalid booking status.'});
    const booking=await Booking.findById(req.params.id);
    if(!booking) return res.status(404).json({success:false,message:'Booking not found.'});
    booking.status=req.body.status; if(req.user.role==='tanker_operator') booking.operator=req.user._id;
    await booking.save();
    getIO().to(`user:${booking.resident}`).emit('booking:updated',booking);
    res.json({success:true,data:booking});
  } catch(e){next(e);}
});
export default router;
