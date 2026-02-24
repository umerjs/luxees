/**
 * Secure Error Handling Utilities
 *
 * This module provides standardized error handling that prevents
 * information disclosure while maintaining useful logging.
 */

import { createLogger } from "./logger.ts";

const logger = createLogger("error-handler");

// Error codes that are safe to expose to clients
export type SafeErrorCode =
  | "INVALID_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "SESSION_EXPIRED"
  | "VALIDATION_ERROR"
  | "INTERNAL_ERROR"
  | "SERVICE_UNAVAILABLE";

// Map of internal errors to safe public messages
const SAFE_ERROR_MESSAGES: Record<SafeErrorCode, string> = {
  INVALID_REQUEST: "Invalid request. Please check your input and try again.",
  UNAUTHORIZED: "Authentication required.",
  FORBIDDEN: "You do not have permission to perform this action.",
  NOT_FOUND: "The requested resource was not found.",
  RATE_LIMITED: "Too many requests. Please try again later.",
  SESSION_EXPIRED: "Your session has expired. Please sign in again.",
  VALIDATION_ERROR: "Invalid input provided.",
  INTERNAL_ERROR: "An unexpected error occurred. Please try again.",
  SERVICE_UNAVAILABLE:
    "Service temporarily unavailable. Please try again later.",
};

/**
 * Application error with safe public message
 */
export class AppError extends Error {
  public readonly code: SafeErrorCode;
  public readonly statusCode: number;
  public readonly details?: Record<string, unknown>;
  public readonly isPublic: boolean;

  constructor(
    code: SafeErrorCode,
    options?: {
      message?: string;
      statusCode?: number;
      details?: Record<string, unknown>;
      isPublic?: boolean;
      cause?: Error;
    },
  ) {
    super(options?.message || SAFE_ERROR_MESSAGES[code], {
      cause: options?.cause,
    });
    this.code = code;
    this.statusCode = options?.statusCode || this.getDefaultStatusCode(code);
    this.details = options?.details;
    this.isPublic = options?.isPublic ?? false;
    this.name = "AppError";
  }

  private getDefaultStatusCode(code: SafeErrorCode): number {
    switch (code) {
      case "UNAUTHORIZED":
        return 401;
      case "FORBIDDEN":
        return 403;
      case "NOT_FOUND":
        return 404;
      case "RATE_LIMITED":
        return 429;
      case "SERVICE_UNAVAILABLE":
        return 503;
      case "VALIDATION_ERROR":
      case "INVALID_REQUEST":
        return 400;
      default:
        return 500;
    }
  }

  /**
   * Get safe public response
   */
  public toPublicResponse(): { error: string; code: SafeErrorCode } {
    return {
      error: this.isPublic ? this.message : SAFE_ERROR_MESSAGES[this.code],
      code: this.code,
    };
  }
}

/**
 * Create a standardized error response
 */
export function createErrorResponse(
  error: Error | AppError | unknown,
  corsHeaders: Record<string, string>,
): Response {
  // Handle known AppError
  if (error instanceof AppError) {
    // Log internally with details
    logger.error("Application error", {
      code: error.code,
      message: error.message,
      details: error.details,
      stack: error.stack,
    });

    return new Response(JSON.stringify(error.toPublicResponse()), {
      status: error.statusCode,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Handle unknown errors - never expose details
  const unknownError = error as Error;
  logger.error("Unhandled error", {
    message: unknownError?.message,
    stack: unknownError?.stack,
  });

  return new Response(
    JSON.stringify({
      error: SAFE_ERROR_MESSAGES.INTERNAL_ERROR,
      code: "INTERNAL_ERROR",
    }),
    {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    },
  );
}

/**
 * Wrap a handler function with standardized error handling
 */
export function withErrorHandling(
  handler: (req: Request) => Promise<Response>,
  corsHeaders: Record<string, string>,
): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    try {
      return await handler(req);
    } catch (error) {
      return createErrorResponse(error, corsHeaders);
    }
  };
}

/**
 * Sanitize error message for public display
 * Removes any potentially sensitive information
 */
export function sanitizeErrorMessage(message: string): string {
  // Remove file paths
  let sanitized = message.replace(/\/[\w\-./]+/g, "[path]");

  // Remove URLs
  sanitized = sanitized.replace(/https?:\/\/[^\s]+/g, "[url]");

  // Remove potential keys/tokens
  sanitized = sanitized.replace(/[a-zA-Z0-9]{20,}/g, "[redacted]");

  // Remove database-related terms
  sanitized = sanitized.replace(
    /(?:table|column|database|schema|query)\s*['"]?\w+['"]?/gi,
    "[database]",
  );

  // Remove SQL-related terms
  sanitized = sanitized.replace(
    /(?:SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\s+/gi,
    "[query]",
  );

  return sanitized;
}

/**
 * Check if an error is a known safe error type
 */
export function isKnownError(error: unknown): error is AppError {
  return error instanceof AppError;
}

/**
 * Create a validation error with field details
 */
export function createValidationError(
  field: string,
  message: string,
): AppError {
  return new AppError("VALIDATION_ERROR", {
    details: { field, message },
    isPublic: true,
  });
}

/**
 * Create a rate limit error with retry information
 */
export function createRateLimitError(retryAfter: number): AppError {
  return new AppError("RATE_LIMITED", {
    details: { retryAfter },
    statusCode: 429,
  });
}
