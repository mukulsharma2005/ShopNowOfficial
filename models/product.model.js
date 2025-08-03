import mongoose from "mongoose"
const productSchema = new mongoose.Schema({
    image:{
        url:{type:String},
        public_id:{type:String}
    },
    name:{type:String,required:true},
    category:[{type:String,required:true,trim:true}],
    description:{type:String,required:true},
    price:{type:Number,required:true,min:0},
    mrp:{type:Number,required:true,min:0}
    ,
    currency:{type:String,required:true,enum:["USD","INR"],default:"INR"},
    inStock:{type:Boolean,required:true,default:false},
    ratings:{
        average:{type:Number},
        count:{type:Number,default:0},
    }
    ,
    createdBy:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"users"
    },
    orderCount:{
        type:Number,
        default:0,
        min:0,
        validate:{
            validator: (v)=>{
                return Number.isInteger(v);
            },
            message:"Invalid order count"
        }
    }
})
const product = mongoose.model("products",productSchema)
export default product