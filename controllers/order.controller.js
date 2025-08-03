import order from "../models/order.model.js";
import product from "../models/product.model.js";
import { buyer, seller } from "../models/user.model.js";
import { phone } from "phone";
import "dotenv/config"
import transporter from "../config/transporter.js";
export async function placeOrder(req, res) {
    const productid = req.params.id;
    const { quantity, address, phoneno } = req.body;
    if (!quantity || !address || !phoneno) {
        return res.status(400).json({
            message: "Something is missing.",
            success: false
        })
    }
    if (!phone(phoneno, { country: "IN" }).isValid) {
        return res.status(400).json({
            message: "Invalid phone number.",
            success: false
        })
    }
    const userid = req.user._id;
    try {
        const productexists = await product.findById(productid);
        if (!productexists) {
            return res.status(400).json({
                message: "Product does not exist.",
                success: false
            })
        }
        if (!productexists.inStock) {
            return res.status(400).json({
                message: "Product is out of stock.",
                success: false
            })
        }
        const mockamountpaid = quantity * productexists.price;
        const neworder = new order({
            quantity, address, product: productid, orderBy: userid, phone: phoneno, amountpaid: {
                value: mockamountpaid,
                currency: productexists.currency
            }
        })
        const savedOrder = await neworder.save()
        res.status(200).json({
            message: "Ordered successfully",
            success: true,
        })
        const userExists = await buyer.findById(req.user._id);
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userExists.email,
            subject: `Your Order has been placed successfully with ID ${savedOrder._id}`,
            text: `Dear customer,

Thank you for your recent purchase from Shop Now! We're excited to confirm that your order ${savedOrder.user_id} has been successfully placed.

Here's a summary of your order:

Order Number: ${savedOrder._id}
Order Date: ${new Date().toDateString()}
Total Amount: ${savedOrder.amountpaid.value} (${savedOrder.amountpaid.currency})

Item Ordered:
    ${productexists.name} - ${quantity} x ${productexists.price}

Shipping Address:
    ${address}

Thank you for shopping with us!

Best regards,

The Shop Now Team
`
        }
        await transporter.sendMail(mailOptions);
    } catch (err) {
        console.log(err)
    }
}
export async function getMyOrders(req, res) {
    const user = req.user._id;
    try {
        const orders = await order.find({ orderBy: user }).populate({
            path: "product", populate: {
                path: "createdBy", select: "companyname"
            }
        }).sort({ updatedAt: -1, createdAt: -1 });
        return res.status(200).json(orders)
    } catch (err) {
        console.log(err)
    }
}
export async function setOrders(req, res) {
    const order_id = req.params.id;
    const user_id = req.user._id;
    const raw_status = req.params.status;
    const status = raw_status[0].toUpperCase() + raw_status.slice(1,);
    if (status != "Delivered") {
        return res.status(400).json({
            message: "Invalid status",
            success: false
        })
    }
    if (req?.user?.usertype != "seller") {
        return res.status(400).json({
            message: "Your account type can't change order status.",
            success: "false"
        })
    }
    try {
        const userexists = await seller.findById(user_id);
        if (!userexists) {
            return res.status(400).json({
                message: "Your account does not exist.",
                success: false
            })
        }
        const orderexists = await order.findById(order_id);
        if (!orderexists) {
            return res.status(400).json({
                message: "Order does not exist.",
                success: false
            })
        }
        const productExists = await product.findOne({ _id: orderexists.product, createdBy: user_id })
        if (!productExists) {
            return res.status(400).json({
                message: "Product does not belong to your company.",
                success: false
            })
        }
        const updatedOrder = await order.findByIdAndUpdate(order_id, { status: "Delivered" }, { new: true, runValidators: true })
        res.status(200).json({ message: "Status updated successfully", success: true, updatedOrder });
        const buyerExists = await buyer.findById(updatedOrder.orderBy);
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: buyerExists.email,
            subject: `Your Order with ID ${updatedOrder._id} Has Been Delivered!`,
            text: `
Dear ${buyerExists.username},

Great news! Your recent order ${updatedOrder._id} from Shop Now has been successfully delivered to your address.

We hope you love your new item(s)!

Delivered Item(s):

    ${productExists.name} - ${updatedOrder.quantity}

We appreciate your business and look forward to serving you again soon!

Best regards,

The Shop Now Team
            `
        }
        await transporter.sendMail(mailOptions)

    } catch (error) {
        console.log(error)
    }
}
export async function getCompanyOrders(req, res) {
    const user_id = req.user._id;
    if (req?.user?.usertype != "seller") {
        return res.status(400).json({
            message: "Action not supported for the account type",
            success: "false"
        })
    }
    try {
        const userexists = await seller.findById(user_id);
        if (!userexists) {
            return res.status(400).json({
                message: "Your account does not exist.",
                success: false
            })
        }
        const companyProducts = await product.find({ createdBy: user_id }, { _id: 1 }).lean();
        const orders = await order.find({ product: { $in: companyProducts } }).populate({
            path: "product",
        }).populate({
            path: "orderBy", select: "username"
        }).sort({ updatedAt: -1, createdAt: -1 }).lean()
        return res.status(200).json({
            message: `${orders.length} order${orders.length > 1 ? "s" : ""} sent`,
            success: true,
            orders
        })
    } catch (err) {
        console.log(err)
    }
}
