export class ApiError extends Error {
  public statusCode: number;
  public details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }

  static badRequest(message: string, details?: unknown) {
    return new ApiError(400, message, details);
  }

  static unauthorized(message = 'אין הרשאה') {
    return new ApiError(401, message);
  }

  static forbidden(message = 'אין לך הרשאות מספיקות') {
    return new ApiError(403, message);
  }

  static notFound(message = 'לא נמצא') {
    return new ApiError(404, message);
  }

  static conflict(message: string) {
    return new ApiError(409, message);
  }

  static internal(message = 'שגיאת שרת פנימית') {
    return new ApiError(500, message);
  }
}
