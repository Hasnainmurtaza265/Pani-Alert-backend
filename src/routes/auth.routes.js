import express from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { protect } from '../middleware/auth.js';
const router = express.Router();
const tokenFor = (user) => jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const publicUser = (u) => ({ id: u._id, name: u.name, email: u.email, role: u.role, contributionPoints: u.contributionPoints, reputationLevel: u.reputationLevel });
router.post('/register', async (req,res,next) => {
  try {
    const { name, email, password } = req.body || {};
    if (!name?.trim() || !email || !/^\S+@\S+\.\S+$/.test(email) || !password || password.length < 8)
      return res.status(400).json({ success:false, message:'Name, valid email and password (8+ characters) are required.' });
    if (await User.findOne({ email: email.toLowerCase().trim() })) return res.status(409).json({ success:false, message:'Email is already registered.' });
    const user = await User.create({ name, email, password, role:'resident' });
    res.status(201).json({ success:true, token:tokenFor(user), user:publicUser(user) });
  } catch(e){ next(e); }
});
router.post('/login', async (req,res,next) => {
  try {
    const { email, password } = req.body || {};
    const user = await User.findOne({ email: String(email || '').toLowerCase().trim() }).select('+password');
    if (!user || !user.isActive || !(await user.comparePassword(password || ''))) return res.status(401).json({ success:false, message:'Invalid email or password.' });
    res.json({ success:true, token:tokenFor(user), user:publicUser(user) });
  } catch(e){ next(e); }
});
router.get('/me', protect, (req,res) => res.json({ success:true, user:publicUser(req.user) }));
export default router;
