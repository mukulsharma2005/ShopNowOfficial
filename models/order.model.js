import mongoose from "mongoose"
import { phone } from "phone";
import product from "./product.model.js";
const orderSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "products",
        required: true
    },
    orderBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "users",
        required: true
    },
    quantity: {
        type: Number,
        min: 0,
        default: 1,
    },
    amountpaid: {
        value: { type: Number, required: true },
        currency: { type: String, enum: ["USD", "INR"], default: "INR" },
    },
    address: {
        type: String,
        required: true
    },
    phone: {
        type: String,
        required: true,
        phone: {
            type: String, trim: true, validate: {
                validator: function (v) {
                    if (!v) { return true }
                    const validationResult = phone(v, { country: "IN" });
                    return validationResult.isValid;
                },
                message: "Invalid phone number"
            }
        }
    },
    status: {
        type: String,
        enum: ["Pending", "Delivered"],
        default: "Pending"
    }
}, { timestamps: true })
orderSchema.post("save", async function (){
    try {
        const product_id = this.product;
        const qty = this.quantity;
        const updatedProduct = await product.findByIdAndUpdate(product_id, { $inc: { orderCount: qty } },{runValidators:true,new:true,upsert:true});
    } catch (error) {
        console.log(error);
    }

})
const order = mongoose.model("orders", orderSchema);
export default order;