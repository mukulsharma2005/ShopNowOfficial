import mongoose from "mongoose";
const reviewSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "products",
        required:true,
        trim:true
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required:true,
        trim:true
    },
    rating: {
        type: Number,
        required:true,
        min: 1,
        max: 5,
        validate: {
            validator: Number.isInteger,
            message: '{VALUE} is not an integer rating.'
        }
    },
    description: {
        type:String
    }
},{timestamps:true})
const review = mongoose.model("reviews",reviewSchema);
export default review;