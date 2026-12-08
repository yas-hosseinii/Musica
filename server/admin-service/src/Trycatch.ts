import type { NextFunction, RequestHandler, Request, Response } from "express";


const getMessage = (error: unknown): string => {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;

  if (error && typeof error === "object") {
    const e = error as { message?: unknown; error?: { message?: unknown } };
    if (typeof e.message === "string") return e.message;
    if (e.error && typeof e.error.message === "string") return e.error.message;
  }

  return "Unknown error";
};

export const Trycatch = <T extends Request = Request>(
  handler: (req: T, res: Response, next: NextFunction) => Promise<any>
): RequestHandler => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      await handler(req as T, res, next);
    } catch (error: unknown) {
      console.error("Admin API error:", error);

      const message = getMessage(error);

      if (!res.headersSent) {
        res.status(500).json({ message });
      }
    }
  };
};