import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config()
let db;
try {
    db = await mongoose.connect(process.env.URI)
}
catch (err) {
    console.log(err)
}
export default db;