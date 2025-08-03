import jwt from "jsonwebtoken"
export default function authenticated (req, res, next) {

    const token = req.cookies.token
    if (!token) {
        return res.status(401).send({
            message: "No token provided",
            success: false
        })
    }
    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET)
        next()
    }
    catch (err) {
        res.send("User not authenticated.")
        console.log(err)
    }
}