import { z } from "zod";

/** Zod 3-compatible UUID string (z.uuid() is Zod 4-only and crashes at module load). */
export const uuidSchema = (message = "Invalid ID format") =>
  z.string().uuid({ message });

export const userIdSchema = uuidSchema("Invalid user ID format");
