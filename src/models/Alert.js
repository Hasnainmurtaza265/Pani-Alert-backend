import mongoose from 'mongoose';
const alertSchema=new mongoose.Schema({
  active:{type:Boolean,required:true},
  zone:{type:String,required:true,trim:true},
  message:{type:String,required:true},
  createdBy:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true}
},{timestamps:true});
export default mongoose.model('Alert',alertSchema);
