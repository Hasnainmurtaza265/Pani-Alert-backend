import express from 'express';
import { Incident, IncidentTimeline } from '../models/Incident.js';
import { protect, authorize } from '../middleware/auth.js';
import { getIO } from '../config/socket.js';
import { calculateLeakImpact } from '../services/leakCalculator.js';
import { calculateFairnessScore } from '../services/fairnessEngine.js';
const router=express.Router();
router.use(protect);
router.post('/',authorize('resident','water_authority','super_admin'),async(req,res,next)=>{
 try{
  const {title,description,category,severity,address,coordinates,evidenceUrls}=req.body||{};
  const allowed=['water_shortage','no_water_supply','water_leakage','pipe_damage','low_water_pressure','irregular_water_supply','suspected_contaminated_water','infrastructure_damage','other'];
  if(!title?.trim()||!description?.trim()||!allowed.includes(category)||!address?.trim()||!Array.isArray(coordinates)||coordinates.length!==2||!coordinates.every(Number.isFinite))
   return res.status(400).json({success:false,message:'title, description, valid category, address and [longitude, latitude] coordinates are required.'});
  const count=await Incident.countDocuments();
  const incident=await Incident.create({
   incidentId:`PA-${new Date().getFullYear()}-${String(count+1).padStart(5,'0')}`,
   title,description,category,severity:['low','moderate','high','critical'].includes(severity)?severity:'moderate',
   address,location:{type:'Point',coordinates},reporter:req.user._id,
   evidenceUrls:Array.isArray(evidenceUrls)?evidenceUrls.slice(0,5):[]
  });
  await IncidentTimeline.create({incident:incident._id,action:'INCIDENT_CREATED',newStatus:incident.status,note:'Initial report submitted',performedBy:req.user._id,performedByRole:req.user.role});
  getIO().to('role:water_authority').emit('incident:new',incident);
  // Push newly reported water issues to every connected authenticated map client.
  getIO().emit('incident:new',incident);
  res.status(201).json({success:true,data:incident});
 }catch(e){next(e);}
});
router.get('/',async(req,res,next)=>{
 try{
  const {status,severity,category,q,page=1,limit=20,mine}=req.query; const filter={};
  if(status)filter.status=status;if(severity)filter.severity=severity;if(category)filter.category=category;
  if(mine==='true')filter.reporter=req.user._id;
  if(q){const safe=String(q).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');filter.$or=[{incidentId:new RegExp(safe,'i')},{title:new RegExp(safe,'i')},{address:new RegExp(safe,'i')}];}
  const p=Math.max(1,Number(page)||1),l=Math.min(100,Math.max(1,Number(limit)||20));
  const [items,total]=await Promise.all([Incident.find(filter).sort({createdAt:-1}).skip((p-1)*l).limit(l).populate('reporter','name'),Incident.countDocuments(filter)]);
  res.json({success:true,data:items,pagination:{total,page:p,limit:l}});
 }catch(e){next(e);}
});
router.get('/:id/timeline',async(req,res,next)=>{
 try{const data=await IncidentTimeline.find({incident:req.params.id}).sort({createdAt:1}).populate('performedBy','name role');res.json({success:true,data});}
 catch(e){next(e);}
});
router.patch('/:id/status',authorize('water_authority','super_admin'),async(req,res,next)=>{
 try{
  const {status,note}=req.body||{};const allowed=['Pending','Under Review','Verified','Assigned','In Progress','Resolved','Reopened','Rejected'];
  if(!allowed.includes(status))return res.status(400).json({success:false,message:'Invalid status'});
  const incident=await Incident.findById(req.params.id);if(!incident)return res.status(404).json({success:false,message:'Incident not found'});
  const previousStatus=incident.status;incident.status=status;await incident.save();
  await IncidentTimeline.create({incident:incident._id,action:'STATUS_CHANGED',previousStatus,newStatus:status,note,performedBy:req.user._id,performedByRole:req.user.role});
  getIO().to(`user:${incident.reporter}`).emit('incident:status_updated',{incidentId:incident.incidentId,previousStatus,newStatus:status});
  getIO().emit('incident:updated',incident);
  res.json({success:true,data:incident});
 }catch(e){next(e);}
});
router.get('/:id/fairness',authorize('water_authority','super_admin'),async(req,res,next)=>{
 try{const i=await Incident.findById(req.params.id);if(!i)return res.status(404).json({success:false,message:'Incident not found'});
  const data=calculateFairnessScore({severityScore:{low:5,moderate:12,high:22,critical:30}[i.severity],shortageHours:0,affectedResidents:0,communityAgreementPct:i.communityStats.agreementPercentage});
  res.json({success:true,data});}catch(e){next(e);}
});
export default router;
