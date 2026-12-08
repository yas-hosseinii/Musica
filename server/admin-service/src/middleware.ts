import type { NextFunction, Request, Response } from "express";
import axios from "axios";




interface IUser {
  _id: string;
  name: string;
  email: string;
  password: string;
  role: string;
  playlist: string[];
}

export interface AuthenticatedRequest extends Request {
  user?: IUser | null;
}


export const isAuth = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const token = req.headers.token as string | undefined;

  if (!token) {
    res.status(401).json({
      message: "ابتدا وارد حساب کاربری شوید (توکن ارسال نشده است).",
    });
    return;
  }

  const userServiceUrl = (process.env.User_URL || "http://localhost:3000").replace(/\/+$/, "");

  try {
    const { data } = await axios.get(`${userServiceUrl}/api/v1/user/me`, {
      headers: { token },
      timeout: 8000,
    });

    req.user = data;
    next();
  } catch (error: any) {

    if (error.response) {
      res.status(401).json({
        message:
          error.response.data?.message ||
          "نشست شما معتبر نیست. یک بار خارج و دوباره وارد شوید.",
      });
      return;
    }


    console.error(
      `Cannot reach user-service at ${userServiceUrl}:`,
      error.code || error.message
    );
    res.status(502).json({
      message: `ارتباط با سرویس کاربران (${userServiceUrl}) برقرار نشد. مقدار User_URL را در .env سرویس admin بررسی کن و user-service را اجرا کن.`,
    });
  }
};

export const isAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'شما دسترسی لازم را ندارید' })
    return
  }
  next()
}

export const validateId = (req: Request, res: Response, next: NextFunction): void => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: 'شناسه نامعتبر است' })
    return
  }
  next()
}
