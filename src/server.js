import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import { connectDB } from './config/db.js';
import { initSocket } from './config/socket.js';
import authRoutes from './routes/auth.routes.js';
import incidentRoutes from './routes/incident.routes.js';
import tankerRoutes from './routes/tanker.routes.js';
import communityRoutes from './routes/community.routes.js';
import aiRoutes from './routes/ai.routes.js';
import platformRoutes from './routes/platform.routes.js';
import passportRoutes from './routes/passport.routes.js';
import errorHandler from './middleware/errorHandler.js';
dotenv.config();
const app=express();
// Vercel runs behind a trusted proxy; honor its forwarded client IP for rate limiting.
app.set('trust proxy', 1);
const httpServer=http.createServer(app);
initSocket(httpServer);
app.use(helmet({crossOriginResourcePolicy:{policy:'cross-origin'}}));

// Allow the production frontend plus any explicitly configured preview/local origins.
const allowedOrigins = new Set([
  'https://paanialert.vercel.app',
  ...(process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean)
]);
const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.has(origin)) return callback(null, true);
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
};
app.use(cors(corsOptions));
app.use(express.json({limit:'2mb'}));
app.use('/api',rateLimit({windowMs:15*60*1000,max:300,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(_req,res)=>res.json({success:true,status:'ok',service:'Paani Alert API'}));
app.use('/api/auth',authRoutes);
app.use('/api/incidents',incidentRoutes);
app.use('/api/tankers',tankerRoutes);
app.use('/api/community',communityRoutes);
app.use('/api/ai',aiRoutes);
app.use('/api/platform',platformRoutes);
app.use('/api/passport',passportRoutes);
app.use(errorHandler);
const PORT=process.env.PORT||5000;
const start=async()=>{await connectDB();httpServer.listen(PORT,()=>console.log(`Paani Alert API running on port ${PORT}`));};
start().catch(e=>{console.error('Startup failed:',e);process.exit(1);});
