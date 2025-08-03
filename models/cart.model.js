import mongoose from "mongoose";
const cartSchema = new mongoose.Schema({
    user:{type:mongoose.Schema.Types.ObjectId,ref:"users"},
    product:{type:mongoose.Schema.Types.ObjectId,ref:"products"},
    qty:{type:Number,min:1,default:1,
        validate:{
            validator: (v)=>{
                return Number.isInteger(v);
            },
            message:"Invalid quantity."
        }
    }
},{timestamps:true});
const cartmodel = mongoose.model("carts",cartSchema);
export default cartmodel;