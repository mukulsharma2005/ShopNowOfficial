import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors"
import dotenv from "dotenv"
import product from "./routes/product.route.js";
import user from "./routes/user.route.js"
import order from "./routes/order.route.js"
import cart from "./routes/cart.route.js"
import path from "path"
import { fileURLToPath } from 'url'

// Derive __dirname equivalent for ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config()
const app = express()
app.use(express.urlencoded({ extended: true }))
app.use(express.json())
app.use(cors({
    origin: ["http://localhost:5173","http://127.0.0.1:3000","https://xhb4csg6-5173.inc1.devtunnels.ms"],
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true, // Allow cookies, authorization headers to be sent
    optionsSuccessStatus: 204
}))
app.use(cookieParser(process.env.JWT_SECRET || "lol"))
app.use("/api/v1/product",product)
app.use("/api/v1/user",user)
app.use("/api/v1/order",order)
app.use("/api/v1/cart",cart)
app.use(express.static(path.join(__dirname, 'dist')))
app.get(/.*/, (req, res) => {
    // --- REVERT TO USING path.resolve for res.sendFile ---
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
})
app.listen(process.env.PORT || 3000, () => {
    console.log("listening at port 3000")
})