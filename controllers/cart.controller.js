import { phone } from "phone";
import cart from "../models/cart.model.js";
import product from "../models/product.model.js";
import order from "../models/order.model.js";

export async function addToCart(req, res) {
    const user_id = req.user._id;
    const product_id = req.params.id;
    try {
        if (await cart.findOne({ user: user_id, product: product_id })) {
            return res.status(400).json({
                message: "Item already added to cart.",
                success: false
            })
        }

        const newCartitem = new cart({ product: product_id, user: user_id });
        const savedCartitem = await newCartitem.save();
        const fullCartitem = await cart.findById(savedCartitem._id, { user: 0, _id: 0 }).populate("product").lean();
        return res.status(200).json({
            message: "Product added to Cart.",
            success: true,
            cartitem: { ...fullCartitem.product, qty: fullCartitem.qty }
        })
    } catch (error) {
        console.log(error)
    }
}
export async function increment(req, res) {
    const user_id = req.user._id;
    const product_id = req.params.id;
    try {
        const updatedCartitem = await cart.findOneAndUpdate({ user: user_id, product: product_id }, { $inc: { qty: 1 } }, { new: true, runValidators: true });
        if (!updatedCartitem) {
            return res.status(400).json({
                message: "Item not present in cart"
            })
        }
        return res.status(200).json({
            message: "Product added to Cart.",
            success: true,
            cartitem: updatedCartitem
        })
    } catch (error) {
        console.log(error)
    }
}
export async function decrement(req, res) {
    const user_id = req.user._id;
    const product_id = req.params.id;
    try {
        const oldCartitem = await cart.findOne({ user: user_id, product: product_id });
        if (!oldCartitem) {
            return res.status(400).json({
                message: "Item not present in cart",
                success: false
            })
        }
        if (oldCartitem.qty == 1) {
            return res.status(400).json({
                message: "Can't decrement product qty",
                success: false
            })
        }
        const updatedCartitem = await cart.findOneAndUpdate({ user: user_id, product: product_id }, { $inc: { qty: -1 } }, { new: true, runValidators: true });

        return res.status(200).json({
            message: "Product added to Cart.",
            success: true,
            cart: updatedCartitem
        })
    } catch (error) {
        console.log(error)
    }
}
export async function getCart(req, res) {
    const user_id = req.user._id;
    try {
        const cartitems = await cart.find({ user: user_id }, { _id: 0, user: 0 }).populate("product").lean();
        if (cartitems.length == 0) {
            return res.status(400).json({
                message: "Cart is empty",
                success: false
            })
        }
        const cartwithqty = cartitems.map(item => {
            return { ...item.product, qty: item.qty };
        })
        res.status(200).json({
            message: "Cart sent.",
            success: true,
            cart: cartwithqty
        })
    } catch (error) {
        console.log(error)
    }
}
export async function removeCart(req, res) {
    const user_id = req.user._id;
    const product_id = req.params.id;
    try {
        if (!await cart.findOne({ user: user_id, product: product_id })) {
            return res.status(400).json({
                message: "Product does not exist.",
                success: false
            })
        }
        const deletedItem = await cart.findOneAndDelete({ user: user_id, product: product_id });
        return res.status(200).json({
            message: "Item removed from cart.",
            success: true,
            item: deletedItem
        })
    } catch (error) {
        console.log(error)
    }
}
export async function orderCart(req, res) {
    const { address, phoneno } = req.body;
    if (!address || !phoneno) {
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
        const cartItems = await cart.find({ user: userid }).lean();
        if (!cartItems.length>0){
            return res.status(400).json({
                message:"Cart is empty.",
                success:false
            })
        }
        let bulkOrder = [];
        for (const cartItem of cartItems) {
            const productexists = await product.findById(cartItem.product);
            if (!productexists) {
                return res.status(400).json({
                    message: "One or more products does not exist in cart.",
                    success: false
                })
            }
            if (!productexists.inStock) {
                return res.status(400).json({
                    message: "One or more products in cart are out of stock.",
                    success: false
                })
            }
            bulkOrder.push({
                quantity:cartItem.qty, address, product: cartItem.product, orderBy: userid, phone: phoneno, amountpaid: {
                value: cartItem.qty * productexists.price,
                currency: productexists.currency
            }
            })
        }
        await order.insertMany(bulkOrder)
        await cart.deleteMany({user:userid});
        return res.status(200).json({
            message: "Cart ordered successfully",
            success: true,
        })
    } catch (err) {
        console.log(err)
    }
}