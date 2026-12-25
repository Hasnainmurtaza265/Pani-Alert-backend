import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
let io;
export const initSocket=(httpServer)=>{
 const allowedOrigins=new Set(['https://paanialert.vercel.app',...(process.env.CLIENT_URL||'http://localhost:5173').split(',').map(x=>x.trim()).filter(Boolean)]);
 io=new Server(httpServer,{cors:{origin:(origin,callback)=>{if(!origin||allowedOrigins.has(origin))return callback(null,true);return callback(new Error(`Socket CORS blocked for origin: ${origin}`));},methods:['GET','POST','PATCH','PUT','DELETE'],credentials:true}});
 io.use(async(socket,next)=>{
  try{
   const token=socket.handshake.auth?.token;
   if(!token)return next(new Error('Authentication required'));
   const decoded=jwt.verify(token,process.env.JWT_SECRET);
   const user=await User.findById(decoded.id).select('_id role isActive preferredNeighborhood');
   if(!user||!user.isActive)return next(new Error('Account unavailable'));
   socket.user=user;next();
  }catch(e){next(new Error('Invalid socket token'));}
 });
 io.on('connection',socket=>{
  socket.join(`user:${socket.user._id}`);
  socket.join(`role:${socket.user.role}`);
  socket.on('join:neighborhood',id=>{
   if(socket.user.preferredNeighborhood && String(socket.user.preferredNeighborhood)===String(id))socket.join(`neighborhood:${id}`);
  });
 });
 return io;
};
export const getIO=()=>{if(!io)throw new Error('Socket.IO not initialized');return io;};
