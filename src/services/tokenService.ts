import jwt from "jsonwebtoken";

const ACCESS_SECRET = process.env.JWT_SECRET!;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export class TokenService {

  static generateAccessToken(payload: object) {
    return jwt.sign(payload, ACCESS_SECRET, {
      expiresIn: "15m"
    });
  }


  static generateRefreshToken(payload: object) {
    return jwt.sign(payload, REFRESH_SECRET, {
      expiresIn: "7d"
    });
  }

  static verifyAccessToken(token: string) {
    return jwt.verify(token, ACCESS_SECRET);
  }


  static verifyRefreshToken(token: string) {
    return jwt.verify(token, REFRESH_SECRET);
  }
}