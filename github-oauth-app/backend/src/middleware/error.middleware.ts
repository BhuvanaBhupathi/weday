import { NextFunction, Request, Response } from 'express';
import { Prisma } from '@prisma/client';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';
import { env } from '../config/env';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} not found`,
  });
}

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(err.message, { code: err.code, path: req.path });
    }
    res.status(err.statusCode).json({
      error: err.code,
      message: err.message,
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    logger.error('Database request error', { code: err.code, path: req.path });
    if (err.code === 'P2002') {
      res.status(409).json({
        error: 'CONFLICT',
        message: 'A conflicting user record already exists',
      });
      return;
    }
    res.status(503).json({
      error: 'DATABASE_ERROR',
      message: 'A database operation failed. Please try again.',
    });
    return;
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    logger.error('Database connection failed', { path: req.path });
    res.status(503).json({
      error: 'DATABASE_UNAVAILABLE',
      message: 'Database connection is currently unavailable.',
    });
    return;
  }

  logger.error('Unhandled application error', {
    name: err.name,
    message: err.message,
    path: req.path,
  });

  res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
  });
}
