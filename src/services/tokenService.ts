import jwt from "jsonwebtoken";

const getSecrets = () => {
  const access = process.env.JWT_SECRET;
  const refresh = process.env.JWT_REFRESH_SECRET;

  if (!access || !refresh) {
    throw new Error("JWT secrets are missing in environment variables");
  }

  return { access, refresh };
};

export class TokenService {

  static generateAccessToken(payload: object) {
    const { access } = getSecrets();
    return jwt.sign(payload, access, { expiresIn: "15m" });
  }

  static generateRefreshToken(payload: object) {
    const { refresh } = getSecrets();
    return jwt.sign(payload, refresh, { expiresIn: "7d" });
  }

  static verifyAccessToken(token: string) {
    const { access } = getSecrets();
    return jwt.verify(token, access);
  }

  static verifyRefreshToken(token: string) {
    const { refresh } = getSecrets();
    return jwt.verify(token, refresh);
  }
}