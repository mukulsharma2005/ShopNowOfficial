import express from "express";
import dotenv from "dotenv";
import authenticated from "../config/authenticated.js";
import multer from "multer"
import { AddProduct, AddProducts, DeleteProduct, GetCompanyProducts, GetProductByID, GetProducts, GetReviews, ReviewProduct, UpdateInStock, UpdateProduct } from "../controllers/product.controller.js";
import storage from "../config/multerStorage.js";
dotenv.config()
const upload = multer({ storage : multer.memoryStorage() });
const router = express.Router();
router.get("/get",GetProducts)
router.get("/get/:id",GetProductByID)
router.post("/add",upload.single("image"),authenticated,AddProduct)
router.post("/add/products",authenticated,AddProducts)
router.post("/update/:id",upload.single("image"),authenticated,UpdateProduct)
router.get("/instock/:status/:id",authenticated,UpdateInStock)
router.post("/delete/:id",authenticated,DeleteProduct)
router.post("/review/:id",authenticated,ReviewProduct)
router.get("/review/get/:id",GetReviews)
router.get("/getcompanyproducts",authenticated,GetCompanyProducts)
export default router;