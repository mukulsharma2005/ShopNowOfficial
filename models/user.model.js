import mongoose from "mongoose"
let user, buyer, seller;
import { phone } from "phone";
const userSchema = new mongoose.Schema({
    email: {
        type: String, trim: true, unique: true,required:true, validate: {
            validator: function (v) {
                if (v.includes("@")) {
                    return true
                }
                else {
                    return false
                }
            },
            message: "Invalid email address."
        }
    },
    password: { type: String, required: true },
    usertype: { type: String, default: "buyer", enum: ["seller", "buyer"] }
}, { timestamps: true, discriminatorKey: "usertype" })
const buyerSchema = new mongoose.Schema({
    profilePic: {
        url:{type:String},
        public_id:{type:String}
    },
    username: { type: String,required: true },
    phone: {
        type: String, trim: true, validate: {
            validator: function (v) {
                if (!v){return true}
                const validationResult = phone(v, { country: "IN" });
                return validationResult.isValid;
            },
            message: "Invalid phone number"
        }
    },
    address: {
        type:String,trim:true,validate: {
            validator: function (v){
                if (v && v.length<=5){
                    return false
                }
                return true
            },
            message:"Address is too short."
        }
    },
})
const sellerSchema = new mongoose.Schema({
    companylogo: {
        url:{type:String},
        public_id : {type:String}
    },
    companyname: { type: String, required: true, trim: true },
    companydescription: { type: String, trim: true },
    companyaddress: { type: String, required: true, trim: true }
})
try {
    user = mongoose.model("users", userSchema);
    buyer = user.discriminator("buyer", buyerSchema);
    seller = user.discriminator("seller", sellerSchema);
} catch (err) {
    console.log(err)
}
export { user, buyer, seller };