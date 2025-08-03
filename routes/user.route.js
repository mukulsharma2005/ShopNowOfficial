import express from "express";
import authenticated from "../config/authenticated.js";
import multer from "multer";
const upload = multer({ storage : multer.memoryStorage() });
import {  login, logout, registerbuyer, registerseller, updatePassword, updateBuyer, updateSeller} from "../controllers/user.controller.js";
const router = express.Router();
// router.use(authenticated)
router.post("/login",login)
router.post("/register/buyer",registerbuyer)
router.post("/register/seller",registerseller)
router.post("/logout",authenticated,logout)
router.post("/updatepassword",authenticated,updatePassword)
router.post("/updatebuyer",upload.single("profilePic"),authenticated,updateBuyer)
router.post("/updateseller",upload.single("companylogo"),authenticated,updateSeller)
export default router

