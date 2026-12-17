import jwt from "jsonwebtoken";
import User from "../models/User.js";

//check for token if it exist
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      const error = new Error("Not authorized. Please log in.");
      error.statusCode = 401;
      throw error;
    }

    //verify token

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      const error = new Error("User not found");
      error.statusCode = 401;
      throw error;
    }

    req.user = user;
    next();
  } catch (error) {
    if (
      error.name === "JsonWebTokenError" ||
      error.name === "TokenExpiredError"
    ) {
      error.message = "Not authorized. Invalid or expired token.";
    }

    error.statusCode = error.statusCode || 401;
    next(error);
  }
};

export default protect;
