import express from "express";
import authenticated from "../config/authenticated.js";
import { addToCart, decrement, getCart, increment, orderCart, removeCart } from "../controllers/cart.controller.js";
const router = express.Router();
router.post("/addtocart/:id",authenticated,addToCart)
router.post("/removecart/:id",authenticated,removeCart)
router.get("/getcart",authenticated,getCart)
router.post("/orderCart",authenticated,orderCart)
router.post("/increment/:id",authenticated,increment)
router.post("/decrement/:id",authenticated,decrement)
export default router;