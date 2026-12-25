import express from 'express';
import { protect } from '../middleware/auth.js';
import { Incident } from '../models/Incident.js';
import { CommunityConfirmation } from '../models/Community.js';
import User from '../models/User.js';
const router=express.Router();
router.use(protect);
router.post('/incidents/:id/confirm', async(req,res,next)=>{
 try{
  const {vote,note}=req.body||{};
  if(!['confirm','dispute'].includes(vote)) return res.status(400).json({success:false,message:'vote must be confirm or dispute'});
  const incident=await Incident.findById(req.params.id); if(!incident) return res.status(404).json({success:false,message:'Incident not found'});
  if(String(incident.reporter)===String(req.user._id)) return res.status(400).json({success:false,message:'You cannot verify your own report.'});
  const confirmation=await CommunityConfirmation.findOneAndUpdate(
   {incident:incident._id,user:req.user._id},{vote,note},{upsert:true,new:true,setDefaultsOnInsert:true}
  );
  const [positive,negative]=await Promise.all([
   CommunityConfirmation.countDocuments({incident:incident._id,vote:'confirm'}),
   CommunityConfirmation.countDocuments({incident:incident._id,vote:'dispute'})
  ]);
  const total=positive+negative;
  incident.communityStats={positiveConfirmations:positive,negativeConfirmations:negative,agreementPercentage:total?Math.round(positive/total*100):0};
  await incident.save();
  await User.updateOne({_id:req.user._id},{$inc:{contributionPoints:2}});
  res.json({success:true,data:{confirmation,communityStats:incident.communityStats}});
 }catch(e){next(e);}
});
router.get('/incidents/:id',async(req,res,next)=>{
 try{
  const data=await CommunityConfirmation.find({incident:req.params.id}).populate('user','name reputationLevel').sort({createdAt:-1});
  res.json({success:true,data});
 }catch(e){next(e);}
});
export default router;
