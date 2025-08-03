import bcrypt from "bcrypt"
import jwt from 'jsonwebtoken'
import { user as User, seller, buyer } from "../models/user.model.js";
import cloudinary from "../config/cloudinary.js";
import Product from "../models/product.model.js";
import db from "../config/db.connect.js"
import { phone } from "phone";
import crypto from "crypto"
import transporter from "../config/transporter.js"
await db
import "dotenv/config"
import OTP from "../models/otp.model.js";
export const registerbuyer = async (req, res) => {
    let { username, phoneno, email, password } = req.body;
    if (!username || !password || !email) {
        return res.status(400).send({
            message: "Something is missing.",
            success: false
        })
    }
    if (!email.endsWith("@gmail.com")) {
        return res.status(400).json({
            message: "Invalid email.",
            success: false
        })
    }
    try {
        if (await User.findOne({ email })) {
            return res.status(400).send({
                message: "Email is already associated with another account.",
                success: false
            })
        }
        if (phoneno && await buyer.findOne({ phone: phoneno })) {
            return res.status(400).send({
                message: "Account with this phone number already exists.",
                success: false
            })
        }
        if (phoneno && !phone(phoneno, { country: "IN" }).isValid) {
            return res.status(400).json({
                message: "Invalid phone number.",
                success: false
            })
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newBuyer = new buyer({
            username, phone: phoneno ? phoneno : undefined, password: hashedPassword, usertype: "buyer", email
        })
        const savedUser = await newBuyer.save();
        res.status(201).send({
            user: { _id: savedUser._id, username: savedUser.username, email: savedUser.email },
            message: "Registration successfull.",
            success: true
        })
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: savedUser.email,
            subject: "Your Acccount Has Been Created on Shop Now",
            text: `Hi ${savedUser.username},

Your account on Shop Now has been successfully created! We're excited to have you join our community.
You can now log in and start exploring.

Best regards,
The Shop Now Team`
        }
        await transporter.sendMail(mailOptions);

    } catch (err) {
        console.log(err)
    }

}
export const registerseller = async (req, res) => {
    let { password, email, companyname, companyaddress, companydescription } = req.body;
    if (!password || !companyaddress || !companyname || !email) {
        return res.status(400).send({
            message: "Something is missing.",
            success: false
        })
    }
    if (!email.includes("@")) {
        return res.status(400).json({
            message: "Invalid email.",
            success: false
        })
    }
    try {
        if (await User.findOne({ companyname: companyname })) {
            return res.status(400).send({
                message: "Company name already exists.",
                success: false
            })
        }
        if (await User.findOne({ email })) {
            return res.status(400).send({
                message: "Email already taken.",
                success: false
            })
        }
        const hashedPassword = await bcrypt.hash(password, 10);
        const newSeller = new seller({
            email, password: hashedPassword, usertype: "seller", companyaddress, companyname, companydescription: companydescription ? companydescription : undefined
        })
        const savedUser = await newSeller.save();
        res.status(201).send({
            message: "Registration successfull.",
            success: true,
            user: {
                _id: savedUser._id,
                companyname: savedUser.companyname,
                companyaddress: savedUser.companyaddress,
                email: savedUser.email
            }
        })
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: savedUser.email,
            subject: "Your Acccount Has Been Created on Shop Now",
            text:`Hi ${savedUser.companyname},

Your company on Shop Now has been successfully registered! We're excited to have you join our community.
You can now log in.

Best regards,
The Shop Now Team`
        }
        await transporter.sendMail(mailOptions)
    } catch (err) {
        console.log(err)
    }

}
export const login = async (req, res) => {
    let { email, password } = req.body
    if (!email || !password) {
        return res.status(400).json({
            message: "Something is missing",
            success: false
        })
    }
    if (!email.includes("@")) {
        return res.status(400).json({
            message: "Invalid email.",
            success: false
        })
    }
    try {
        let userexists = await User.findOne({ email })
        if (!userexists) {
            return res.status(400).json({
                message: "User does not exist.",
                success: false
            })
        }
        if (!await bcrypt.compare(password, userexists.password)) {
            return res.status(400).send({
                message: "Incorrect password",
                success: false
            })
        }
        const token = jwt.sign(
            { _id: userexists._id, email: userexists.email, usertype: userexists.usertype }, process.env.JWT_SECRET, { expiresIn: "1h" }
        )
        res.cookie("token", token, {
            httpOnly: true,

            // sameSite: 'Lax'
        }).send({
            message: "Login Successfully.",
            success: true,
            user: {
                _id: userexists._id, username: userexists.username, usertype: userexists.usertype, email: userexists.email, address: userexists.address, companyname: userexists.companyname, companylogo: userexists.companylogo, companyaddress: userexists.companyaddress, companydescription: userexists.companydescription, phoneno: userexists.phone, cart: userexists?.cart, profilePic: userexists.profilePic
            }
        })
    } catch (err) {
        console.log(err)
    }

}
export const updateBuyer = async (req, res) => {
    const user_id = req.user._id;
    const { username, phoneno, address, profilePic } = req.body;
    if (!username) {
        return res.status(400).json({
            message: "Something is missing.",
            success: false
        })
    }
    if (address && address.length <= 5) {
        return res.status(400).json({
            message: "Address is too short.",
            success: false
        })
    }
    if (phoneno && await buyer.findOne({ phone: phoneno, _id: { $nin: [user_id] } })) {
        return res.status(400).send({
            message: "Account with this phone number already exists.",
            success: false
        })
    }
    if (phoneno && !phone(phoneno, { country: "IN" }).isValid) {
        return res.status(400).json({
            message: "Invalid phone number.",
            success: false
        })
    }
    try {
        const parsedProfilePic = profilePic ? JSON.parse(profilePic) : "";
        let updatedProfilePic;
        if (!parsedProfilePic?.url && req.file) {
            const updatedProfilePicResult = await new Promise((res, rej) => {
                cloudinary.uploader.upload_stream({ folder: "users/buyers/profilePic", resource_type: "auto" }, (error, result) => {
                    if (error) rej(error);
                    res(result)
                }).end(req.file?.buffer)
            })
            updatedProfilePic = {
                url: updatedProfilePicResult.secure_url,
                public_id: updatedProfilePicResult.public_id
            }
        }
        const oldUser = await buyer.findById(user_id);
        const updatedUser = await buyer.findByIdAndUpdate(user_id, { $set: { username, phone: phoneno ? phoneno : undefined, address, profilePic: updatedProfilePic || parsedProfilePic || undefined } }, { new: true, runValidators: true, upsert: true });
        const token = jwt.sign(
            { _id: user_id, username: updatedUser.username, usertype: updatedUser.usertype }, process.env.JWT_SECRET, { expiresIn: "1h" }
        )
        if (updatedProfilePic) {
            try {
                await cloudinary.uploader.destroy(oldUser.profilePic?.public_id);
            }
            catch (error) {
                console.log(error)
            }
        }
        return res.status(200).cookie("token", token, {
            httpOnly: true,
            maxAge: 3600000,
            // sameSite: 'Lax'
        }).json({
            message: "User updated successfully.",
            success: true,
            updatedUser: {
                _id: updatedUser._id,
                profilePic: updatedUser.profilePic,
                username: updatedUser.username,
                email: updatedUser.email,
                phoneno: updatedUser.phone,
                address: updatedUser.address,
            }
        })
    } catch (error) {
        console.log(error)
    }
}
export const updateSeller = async (req, res) => {
    const user_id = req.user._id;
    const { companylogo, companyname, companyaddress, companydescription } = req.body;
    if (!companyname || !companyaddress) {
        return res.status(400).json({
            message: "Something is missing.",
            success: false
        })
    }

    try {
        const parsedCompanyLogo = companylogo ? JSON.parse(companylogo) : "";
        let updatedCompanyLogo;
        if (!parsedCompanyLogo?.url && req.file) {
            const oldUser = await seller.findById(user_id);
            const updatedProfilePicResult = await new Promise((res, rej) => {
                console.log(oldUser.companylogo?.public_id)
                cloudinary.uploader.upload_stream({ public_id: oldUser.companylogo?.public_id, overwrite: true, invalidate: true, folder: "users/sellers/companylogo", resource_type: "auto" }, (error, result) => {
                    if (error) rej(error);
                    res(result)
                }).end(req.file?.buffer)
            })
            updatedCompanyLogo = {
                url: updatedProfilePicResult.secure_url,
                public_id: updatedProfilePicResult.public_id
            }
        }
        const updatedUser = await seller.findByIdAndUpdate(user_id, { $set: { companyname, companyaddress, companydescription, companylogo: updatedCompanyLogo || parsedCompanyLogo || undefined } }, { new: true, runValidators: true, upsert: true });
        const token = jwt.sign(
            { _id: user_id, email: updatedUser.email, usertype: updatedUser.usertype }, process.env.JWT_SECRET, { expiresIn: "1h" }
        )
        return res.status(200).cookie("token", token, {
            httpOnly: true,
            // sameSite: 'Lax'
        }).json({
            message: "User updated successfully.",
            success: true,
            updatedUser: {
                _id: updatedUser._id,
                usertype: updatedUser.usertype,
                companyname: updatedUser.companyname,
                companyaddress: updatedUser.companyaddress,
                email: updatedUser.email,
                companydescription: updatedUser.companydescription,
                companylogo: updatedUser.companylogo,
            }
        })
    } catch (error) {
        console.log(error)
    }
}
export const updatePassword = async (req, res) => {
    const userId = req.user._id;
    const { password, newpassword } = req.body
    try {
        const userdata = await User.findById(userId);
        if (!await bcrypt.compare(password, userdata.password)) {
            return res.status(400).json({
                message: "Incorrect password.",
                success: false
            })
        }
        const hashedpassword = await bcrypt.hash(newpassword, 10)
        await User.findByIdAndUpdate(userId, { $set: { password: hashedpassword } })
        res.status(200).json({
            message: "Password updated.",
            success: true
        })
    }
    catch (err) {
        console.log(err)
    }

}
export const logout = (req, res) => {
    return res.status(200).cookie("token", "").send({ message: "Logout.", success: true })
}
