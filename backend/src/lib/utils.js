import jwt from "jsonwebtoken";
import { ENV } from "./env.js";

const isProduction = ENV.NODE_ENV === "production";

export const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
});

export const clearAuthCookie = (res) => {
  const options = getAuthCookieOptions();
  res.clearCookie("jwt", options);

  // Also clear cookies set under the other mode (e.g. after NODE_ENV change)
  if (isProduction) {
    res.clearCookie("jwt", { httpOnly: true, secure: false, sameSite: "lax" });
  } else {
    res.clearCookie("jwt", { httpOnly: true, secure: true, sameSite: "none" });
  }
};

export const generateToken = (userId, res) => {
  if (!ENV.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign({ userId }, ENV.JWT_SECRET, {
    expiresIn: "7d",
  });

  res.cookie("jwt", token, {
    ...getAuthCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  return token;
};
