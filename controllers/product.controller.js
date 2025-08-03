import cloudinary from "../config/cloudinary.js";
import order from "../models/order.model.js";
import product from "../models/product.model.js";
import Product from "../models/product.model.js";
import review from "../models/review.model.js";
import { user as User, seller, buyer } from "../models/user.model.js";
export async function AddProduct(req, res) {
    const { name, category, price, mrp, currency, inStock, description } = req.body;
    if (!name || !category || !price || !currency || !description || !req.file) {
        return res.status(400).json({
            message: "Something is missing.",
            success: false
        })
    }
    if (!req.file) {
        return res.status(400).json({
            message: "No image is provided.",
            success: false
        })
    }
    if (description.length < 20) {
        return res.status(400).json({
            message: "Description is too short.",
            success: false
        })
    }
    const createdBy = req.user._id;
    const usertype = req.user.usertype;
    if (usertype != "seller") {
        return res.status(400).json({
            message: "Your account type can't add products.",
            success: false
        })
    }
    if (!createdBy) {
        return res.status(400)({
            message: "No user ID is provided.",
            success: false
        })
    }
    try {
        const uploadResult = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_stream({
                folder: "products/images", // <-- Specify your desired folder here
                resource_type: "auto"      // It's good practice to include this
            }, (error, result) => {
                if (error) return reject(error);
                resolve(result);
            }).end(req.file.buffer);
        });
        const image = {
            url: uploadResult.secure_url,
            public_id: uploadResult.public_id
        }
        const parsedCategory = JSON.parse(category);
        const newProduct = new Product({
            image, name, category: parsedCategory, price, mrp, currency, inStock: inStock || true, createdBy, description
        })
        const product = await newProduct.save();
        res.status(200).json({
            message: "Product saved.",
            success: true,
            product
        })
    } catch (err) {
        res.status(500).json({
            message: "Working on problem.",
            success: false
        })
        console.log(err)
    }
}
export async function AddProducts(req, res) {
    const products = req.body;
    const createdBy = req.user._id;
    const usertype = req.user.usertype;
    if (usertype != "seller") {
        return res.status(400).json({
            message: "Your account type can't add products.",
            success: false
        })
    }
    if (!createdBy) {
        return res.status(400)({
            message: "No user ID is provided.",
            success: false
        })
    }
    if (products.length == 0) {
        return res.status(400).json({
            message: "No product received.",
            success: false
        })
    }
    let savedProducts = [];
    for (const product of products) {
        const { name, category, price, currency, inStock, description } = product;
        if (!name || !category || !price || !currency || !description) {
            return res.status(400).json({
                message: "Something is missing.",
                success: false
            })
        }
        if (description.length < 20) {
            return res.status(400).json({
                message: "Description is too short.",
                success: false
            })
        }
        try {
            const newProduct = new Product({
                name, category, price, currency, inStock, createdBy, description
            })
            const product = await newProduct.save();
            savedProducts.push(product)
        } catch (err) {
            console.log(err)
        }
    }
    return res.status(200).json({
        message: `Products saved:${savedProducts.length}`,
        success: true,
        savedProducts
    })
}
export async function GetProducts(req, res) {
    try {
        const { keyword, minPrice, maxPrice, company, discount } = req.query;
        const query = {
            $and: [
                {
                    $or: [
                        { name: { $regex: keyword || "", $options: "i" } },
                        { description: { $regex: keyword || "", $options: "i" } },
                    ]
                },
                { price: { $gte: minPrice || 0, ...(maxPrice && { $lte: maxPrice }) } },
            ]
        }
        const products = await Product.find(query).populate({ path: "createdBy", select: "companyname -_id" }).lean();
        const filteredProducts = products.filter(product => {

            if (company && product.createdBy.companyname?.toLowerCase() != company?.toLowerCase()) {
                return false
            }
            else if (discount) {
                const productDiscount = 100 - Math.round((product.price / product.mrp) * 100);
                if (productDiscount > discount) {
                    return false
                }
            }
            return true
        })
        res.status(200).json(filteredProducts);
    } catch (error) {
        console.log(error)
    }
}
export async function GetProductByID(req, res) {
    const productId = req.params.id;
    try {
        const product = await Product.findById(productId).populate({ path: "createdBy", select: "companyname -_id companylogo" });
        if (!product) {
            return res.status(400).json({
                message: "Product with the given ID does not exist.",
                success: "false"
            })
        }
        res.status(200).json(product)
    } catch (error) {
        console.log(error)
    }
}
export async function UpdateProduct(req, res) {
    const userID = req.user._id;
    const productID = req.params.id;
    const { image, price, currency, inStock, description } = req.body;
    if (!price || !currency || !description || (!image && !req.file)) {
        return res.status(400).json({
            message: "Something is missing.",
            success: false
        })
    }
    const usertype = req.user.usertype;
    try {
        const product = await Product.findById(productID);
        if (usertype !== "seller") {
            return res.status(403).json({
                message: "Your account type can't update products.",
                success: false
            })
        }
        if (!product) {
            return res.status(401).json({
                message: "Product with the given ID does not exist.",
                success: false
            })
        }
        const productSeller = product.createdBy;
        if (userID != productSeller) {
            return res.status(400).json({
                message: "Can't get your product.",
                success: false
            })
        }
        let updatedImage;
        if (req.file) {
            const uploadResult = await new Promise((resolve, reject) => {
                cloudinary.uploader.upload_stream({ folder: "products/images", resource_type: "auto" }, (error, result) => {
                    if (error) reject(error);
                    resolve(result);
                }).end(req.file.buffer)
            })
            updatedImage = {
                url: uploadResult.secure_url,
                public_id: uploadResult.public_id
            }

        }
        const updatedProduct = await Product.findByIdAndUpdate(productID, { $set: { price, currency, inStock, description, image: updatedImage || JSON.parse(image) } }, { new: true, runValidators: true })
        if (updatedImage) {
            try {
                await cloudinary.uploader.destroy(product?.image?.public_id)
            } catch (error) {
                console.log(error)
            }
        }
        res.status(200).json({
            message: "Product updated.",
            success: true,
            product: updatedProduct
        })
    } catch (error) {
        res.status(500).json({
            message: "Working on server.",
            success: false
        })
        console.log(error)
    }
}
export async function UpdateInStock(req, res) {
    const userID = req.user._id;
    const productID = req.params.id;
    const usertype = req.user.usertype;
    let status;
    try {
        status = JSON.parse(req.params.status);

    } catch (error) {
        return res.status(400).json({
            message: "Invalid status",
            success: false
        })
    }

    try {
        const product = await Product.findById(productID);
        if (usertype !== "seller") {
            return res.status(400).json({
                message: "Your account type can't update products.",
                success: false
            })
        }
        if (!product) {
            return res.status(400).json({
                message: "Product with the given ID does not exist.",
                success: false
            })
        }
        const productSeller = product.createdBy;
        if (userID != productSeller) {
            return res.status(400).json({
                message: "Can't get your product.",
                success: false
            })
        }
        const updatedProduct = await Product.findByIdAndUpdate(productID, { inStock: status }, { new: true, runValidators: true, select: "_id inStock" })
        res.status(200).json({
            message: "Product updated.",
            success: true,
            product: updatedProduct
        })
    } catch (error) {
        console.log(error)
    }
}
export async function DeleteProduct(req, res) {
    const userID = req.user._id;
    const productID = req.params.id;
    const usertype = req.user.usertype
    try {
        const product = await Product.findById(productID);
        if (usertype !== "seller") {
            return res.status(400).json({
                message: "Your account type can't delete products.",
                success: false
            })
        }
        if (!product) {
            return res.status(400).json({
                message: "Product with the given ID does not exist.",
                success: false
            })
        }
        const productSeller = product.createdBy;
        if (userID != productSeller) {
            return res.status(400).json({
                message: "Can't get your product.",
                success: false
            })
        }
        let obj = await Product.deleteOne({ _id: productID })
        res.status(200).json({
            message: "Product deleted.",
            success: true,
            product: obj
        })
    } catch (error) {
        console.log(error)
    }
}
export async function ReviewProduct(req, res) {
    const { rating, description } = req.body;
    const userid = req.user._id;
    const usertype = req.user.usertype;
    const productid = req.params.id;
    if (usertype != "buyer") {
        return res.status(400).json({
            message: "Your account type can't review products.",
            success: false
        })
    }
    if (!rating || !description || !userid || !productid) {
        return res.status(400).json({
            message: "Something is missing.",
            success: false
        })
    }

    try {
        const productexists = await product.findById(productid);
        if (!productexists) {
            return res.status(400).json({
                message: "Product with the given id does not exist.",
                success: false
            })
        }
        const orderExists = await order.findOne({ orderBy: userid, product: productid })
        if (!orderExists) {
            return res.status(400).json({
                message: "You must order the product to add a review",
                success: false
            })
        }
        console.log(orderExists);
        if (orderExists.status != "Delivered") {
            return res.status(400).json({
                message: "Order must be delivered for adding a review",
                success: false
            })
        }
        const reviewexists = await review.findOne({ user: userid, product: productid })
        const updateaverage = async () => {
            const reviews = await review.find({ product: productid });
            let sum = 0;
            for (const element of reviews) {
                sum += element.rating
            }
            const average = sum / reviews.length;
            const count = reviews.length;
            await product.findByIdAndUpdate(productid, { ratings: { average, count } })
        }
        if (!reviewexists) {
            const newReview = new review({
                rating, description, user: userid, product: productid
            })
            await newReview.save()
            await updateaverage()
            return res.status(201).json({
                message: "Review published.",
                success: true,
                review: newReview
            })
        }
        else {
            const updatedreview = await review.findByIdAndUpdate(reviewexists._id, { rating, description }, { new: true });
            await updateaverage()
            return res.status(200).json({
                message: "Review updated successfully.",
                success: true,
                review: updatedreview
            })
        }


    } catch (err) {
        res.status(500).json({
            message: "Wokring on issue",
            success: false
        })
        console.log(err)
    }
}
export async function GetReviews(req, res) {
    const productid = req.params.id;
    if (!productid) {
        return res.status(400).json({
            message: "Product id is not provided.",
            success: false
        })
    }
    try {
        const productexists = await product.findById(productid);
        if (!productexists) {
            return res.status(400).json({
                message: "Product with the given id does not exist.",
                success: false
            })
        }
        const reviews = await review.find({ product: productid }).populate({ path: "user", select: "username profilePic" });
        res.status(200).json(reviews)


    } catch (err) {
        console.log(err)
    }
}
export async function GetCompanyProducts(req, res) {
    const user_id = req.user._id;
    if (req.user.usertype != "seller") {
        return res.status(400).json({
            message: "Invalid user type.",
            success: false
        })
    }
    try {
        const user_exists = await seller.findById(user_id);
        if (!user_exists) {
            return res.status(400).json({
                message: "Invalid credentials",
                success: false
            });

        }
        if (req.user.usertype != "seller") {
            return res.status(400).json({
                message: "Invalid user type",
                success: false
            })
        }
        const products = await product.find({ createdBy: user_id }).lean();

        return res.status(200).json(products);
    } catch (error) {
        console.log(error);
    }
}
