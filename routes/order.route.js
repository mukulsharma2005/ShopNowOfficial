import express from "express"
import authenticated from "../config/authenticated.js";
import { getCompanyOrders, getMyOrders, placeOrder, setOrders } from "../controllers/order.controller.js";
const router = express.Router();
router.use(authenticated);
router.post("/placeorder/:id",placeOrder);
router.get("/setorder/:status/:id",setOrders);
router.get("/getmyorders",getMyOrders);
router.get("/getcompanyorders",getCompanyOrders);
export default router