import express from 'express';
import { protect } from '../middleware/auth.js';
import { Incident } from '../models/Incident.js';
import { CommunityConfirmation } from '../models/Community.js';
import Booking from '../models/Booking.js';
const router=express.Router();
router.get('/me',protect,async(req,res,next)=>{
 try{
  const [reports,confirmed,bookings,resolved]=await Promise.all([
   Incident.countDocuments({reporter:req.user._id}),
   CommunityConfirmation.countDocuments({user:req.user._id,vote:'confirm'}),
   Booking.countDocuments({resident:req.user._id}),
   Incident.countDocuments({reporter:req.user._id,status:'Resolved'})
  ]);
  const points=reports*10+confirmed*2+bookings*3+resolved*5;
  const level=points>=100?'Water Guardian':points>=40?'Community Champion':points>=10?'Water Contributor':'Newcomer';
  res.json({success:true,data:{name:req.user.name,points,level,stats:{reports,communityVerifications:confirmed,tankerBookings:bookings,resolvedReports:resolved}}});
 }catch(e){next(e);}
});
export default router;
