import jwt from "jsonwebtoken";

export const verifyTokenFromCookies = (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ message: "Unauthorized: No token provided" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded || !decoded.id) {
      return res.status(401).json({ message: "Invalid token" });
    }

    req.userId = decoded.id; 
    next();
  } catch (error) {
    return res.status(401).json({ message: "Error while verifying token", error });
  }
};
