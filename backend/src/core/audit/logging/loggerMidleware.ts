import { Request, Response, NextFunction } from "express";
import logger from "./logger.js";

export function requestLogger(req: Request, res: Response, next: NextFunction) {
  logger.info("Incoming request", {
    method: req.method,
    url: req.url,
    body: req.body,
  });
  next();
}