import { Request, Response, NextFunction } from 'express';
import { ApiError } from '../utils/apiError.js';
import { logger } from '../utils/logger.js';

export const errorHandler = (err: Error, _req: Request, res: Response, _next: NextFunction): void => {
  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      error: err.message,
      message: err.message,
      details: err.details,
    });
    return;
  }

  // Handle mongoose CastError (invalid ObjectId)
  if (err.name === 'CastError') {
    res.status(400).json({
      success: false,
      error: 'מזהה לא תקין',
      message: 'מזהה לא תקין',
    });
    return;
  }

  // Handle mongoose ValidationError
  if (err.name === 'ValidationError') {
    res.status(400).json({
      success: false,
      error: 'שגיאת ולידציה',
      message: 'שגיאת ולידציה',
      details: err.message,
    });
    return;
  }

  logger.error('Unhandled error:', err);

  res.status(500).json({
    success: false,
    error: 'שגיאת שרת פנימית',
    message: 'שגיאת שרת פנימית',
  });
};
