import {Op} from 'sequelize';
import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import crypto from "crypto";

import { generateToken } from "../utils/jwtTokenOperations.js";
import { clearCookies, setCookies } from "../utils/cookieOperations.js";
import { generateOtp } from "../utils/otpGeneration.js";
import {
  otpVerificationMail,
  passwordResetEmail,
  passwordResetSuccessEmail,
  welcomeEmail,
} from "../resend/mailConfig.js";

export const signupController = async (req, res) => {
  const { name, email, password } = req.body;
  try {
    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (password.length < 8) {
      return res
        .status(400)
        .json({ message: "Password must be at least 8 characters long" });
    }

    let roll;
    if (email.endsWith("@nith.ac.in")) {
      roll = email.trim().split("@")[0].toUpperCase();
    } else {
      return res.status(400).json({ message: "Use your college email" });
    }

    const isUserExists = await User.findOne({ where: { email } });

    if (isUserExists) {
      if (isUserExists.isVerified) {
        return res.status(400).json({ message: "User already exists" });
      } else {
        const otp = await generateOtp();
        const hashedPassword = await bcrypt.hash(password, 10);

        isUserExists.name = name;
        isUserExists.password = hashedPassword;
        isUserExists.verificationToken = otp;
        isUserExists.verificationTokenExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 min
        await isUserExists.save();

        await otpVerificationMail(email, otp);

        const userData = isUserExists.get({ plain: true });
        delete userData.password;

        return res.status(201).json({
          message: "User registered successfully",
          user: userData,
        });
      }
    }

    const otp = await generateOtp();
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name,
      email,
      password: hashedPassword,
      roll,
      verificationToken: otp,
      verificationTokenExpiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    await otpVerificationMail(email, otp);

    const userData = newUser.get({ plain: true });
    delete userData.password;

    return res.status(201).json({
      message: "User registered successfully",
      user: userData,
    });
  } catch (error) {
    res.status(500).json({ message: "Error registering user", error });
  }
};

export const loginController = async (req, res) => {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }
    if (!email.startsWith("24") && !email.endsWith("@nith.ac.in")) {
      return res.status(400).json({ message: "Use your college email" });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isVerified) {
      return res.status(403).json({ message: "User not verified" });
    }

    const token = generateToken(user);
    if (!token) {
      return res.status(500).json({ message: "Error generating token" });
    }

    setCookies(res, token);

    const userData = user.get({ plain: true });
    delete userData.password;

    res.status(200).json({ message: "Login successful", user: userData });
  } catch (error) {
    res.status(500).json({ message: "Error logging in", error });
  }
};

export const logoutController = (req, res) => {
  clearCookies(res);
  res.status(200).json({ message: "Logout successful" });
};

export const otpVerificationController = async (req, res) => {
  const { otp } = req.body;
  try {
    if (!otp) {
      return res.status(400).json({ message: "OTP is required" });
    }

    const user = await User.findOne({
      where: {
        verificationToken: otp,
        verificationTokenExpiresAt: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Invalid OTP or OTP expired" });
    }

    user.isVerified = true;
    user.verificationToken = null;
    user.verificationTokenExpiresAt = null;
    await user.save();

    const token = generateToken(user);
    if (!token) {
      return res.status(500).json({ message: "Error generating token" });
    }

    setCookies(res, token);

    await welcomeEmail(
      user.email,
      user.name,
      "HBH NITH",
      "http://yourapp.com/dashboard",
      "support@yourapp.com",
      "http://yourapp.com/help"
    );

    const userData = user.get({ plain: true });
    delete userData.password;

    return res.status(200).json({
      message: "Email verified successfully",
      user: userData,
    });
  } catch (error) {
    return res.status(500).json({ message: "Error verifying email", error });
  }
};

export const passwordForgotController = async (req, res) => {
  const { email } = req.body;
  try {
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }
    if (!email.endsWith("@nith.ac.in")) {
      return res.status(400).json({ message: "Use your college email" });
    }

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(404).json({ message: "Email not found" });
    }

    user.resetPasswordToken = crypto.randomBytes(16).toString("hex");
    user.resetPasswordTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    await passwordResetEmail(email, user.resetPasswordToken);
    return res.status(200).json({ message: "Password reset email sent" });
  } catch (error) {
    return res.status(500).json({ message: "Error resetting password", error });
  }
};

export const passwordResetController = async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    if (!token || !newPassword) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const user = await User.findOne({
      where: {
        resetPasswordToken: token,
        resetPasswordTokenExpiresAt: { [Op.gt]: new Date() },
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Invalid or expired token" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.resetPasswordToken = null;
    user.resetPasswordTokenExpiresAt = null;
    await user.save();

    await passwordResetSuccessEmail(user.email);
    return res.status(200).json({ message: "Password reset successful" });
  } catch (error) {
    return res.status(500).json({ message: "Error resetting password", error });
  }
};

export const checkAuthController = async (req, res) => {
  if (!req.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  try {
    const user = await User.findByPk(req.userId, {
      attributes: { exclude: ["password"] },
    });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({ message: "User is authenticated", user });
  } catch (error) {
    res.status(500).json({ message: "Error fetching user", error });
  }
};
