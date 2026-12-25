import express from 'express';
import { protect } from '../middleware/auth.js';
import { calculateLeakImpact } from '../services/leakCalculator.js';
import { calculateFairnessScore } from '../services/fairnessEngine.js';
const router=express.Router();
router.use(protect);

router.post('/assistant', async (req, res) => {
  const question = String(req.body?.message || '').trim().slice(0, 2000);
  if (!question) return res.status(400).json({ success: false, message: 'message is required.' });
  if (!process.env.AI_API_KEY) return res.status(503).json({ success: false, message: 'AI assistant is not configured yet. Add AI_API_KEY, AI_BASE_URL and AI_MODEL to backend/.env.' });
  try {
    const base = (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '');
    const response = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.AI_API_KEY}` },
      body: JSON.stringify({
        model: process.env.AI_MODEL || 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: 'You are PAANI ALERT water-safety support. Give concise, practical water conservation, water-supply reporting and public-safety guidance. Never claim to see live sensors, diagnose water contamination, dispatch tankers, or verify municipal reports. For suspected contamination, advise avoiding consumption until local authorities confirm safety and using official emergency channels.' },
          { role: 'user', content: question }
        ]
      })
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ success: false, message: data.error?.message || 'AI provider request failed.' });
    res.json({ success: true, answer: data.choices?.[0]?.message?.content || 'No response was returned by the AI provider.' });
  } catch (e) {
    res.status(502).json({ success: false, message: 'Could not reach the configured AI provider.' });
  }
});

router.post('/leak-impact',(req,res)=>{
 const {rateLitersPerHour,durationHours}=req.body||{};
 if(!(Number(rateLitersPerHour)>0)||!(Number(durationHours)>0)) return res.status(400).json({success:false,message:'Positive rateLitersPerHour and durationHours are required.'});
 res.json({success:true,data:calculateLeakImpact(rateLitersPerHour,durationHours)});
});
router.post('/fairness-score',(req,res)=>{
 const data=calculateFairnessScore(req.body||{});
 res.json({success:true,data});
});
router.get('/stress-radar',async(req,res,next)=>{
 try{
  const {Incident}=await import('../models/Incident.js');
  const rows=await Incident.aggregate([
   {$match:{status:{$nin:['Resolved','Rejected']}}},
   {$group:{_id:'$address',reports:{$sum:1},critical:{$sum:{$cond:[{$in:['$severity',['high','critical']]},1,0]}},latest:{$max:'$createdAt'},avgAgreement:{$avg:'$communityStats.agreementPercentage'}}},
   {$sort:{critical:-1,reports:-1}},{$limit:30}
  ]);
  res.json({success:true,data:rows.map(x=>({...x,stressScore:Math.min(100,x.critical*20+x.reports*8)}))});
 }catch(e){next(e);}
});
export default router;
