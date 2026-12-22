import jwt, { JwtPayload } from "jsonwebtoken";

function getJWTSecret(): string {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing");
  }

  return secret;
}

export function createToken(userId: string, role: "user" | "admin", sid: string): string {
  return jwt.sign({ userId, role, jti: sid }, getJWTSecret(), {
    expiresIn: role === "admin" ? "4h" : "7d",
    algorithm: "HS256",
  });
}

export function verifyToken(token: string): (JwtPayload & { userId: string }) | null {
  try {
    const decoded = jwt.verify(token, getJWTSecret(), {
      algorithms: ["HS256"],
    });

    if (typeof decoded === "string" || typeof decoded.userId !== "string") {
      return null;
    }

    return {
      ...decoded,
      userId: decoded.userId,
    };
  } catch {
    return null;
  }
}
