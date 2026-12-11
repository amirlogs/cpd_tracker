import { z } from "zod";

export const objectIdSchema = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const studentCreateSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  cfHandle: z.string().trim().max(64).optional().default(""),
  lcUsername: z.string().trim().max(64).optional().default(""),
  checkHandles: z.boolean().optional().default(true),
});

export const studentUpdateSchema = z
  .object({
    name: z.string().trim().min(1, "Name cannot be empty").max(100).optional(),
    cfHandle: z.string().trim().max(64).optional(),
    lcUsername: z.string().trim().max(64).optional(),
    active: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const bulkProblemsSchema = z.object({
  text: z.string().min(1, "Please paste at least one problem URL"),
  mode: z.enum(["preview", "save"]).default("preview"),
  titles: z.record(z.string(), z.string().trim().min(1).max(200)).optional(),
});

export const bulkStudentsSchema = z.object({
  text: z
    .string()
    .min(1, "Please paste at least one student")
    .max(100_000, "Pasted text is too large"),
  mode: z.enum(["preview", "import"]).default("preview"),
  checkHandles: z.boolean().optional().default(true),
});

export const assignmentCreateSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(150),
  problemIds: z.array(objectIdSchema).default([]),
  deadline: z
    .string()
    .datetime({ offset: true })
    .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
    .nullable()
    .optional(),
});

export const assignmentUpdateSchema = z
  .object({
    title: z.string().trim().min(1, "Title cannot be empty").max(150).optional(),
    problemIds: z.array(objectIdSchema).optional(),
    deadline: z
      .string()
      .datetime({ offset: true })
      .or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/))
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export const solveOverrideSchema = z.object({
  studentId: objectIdSchema,
  problemId: objectIdSchema,
  state: z.enum(["solved", "unsolved", "clear"]),
});

export const helpRequestCreateSchema = z.object({
  problemId: objectIdSchema,
});

export const helpRequestUpdateSchema = z.object({
  status: z.enum(["resolved", "open"]),
});

export const sessionCreateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  title: z.string().trim().max(150).optional().default(""),
});

export const sessionUpdateSchema = z.object({
  title: z.string().trim().max(150),
});

export const attendanceBulkSchema = z.object({
  sessionId: objectIdSchema,
  records: z
    .array(
      z.object({
        studentId: objectIdSchema,
        status: z.enum(["present", "absent", "late", "excused"]),
      })
    )
    .min(1, "At least one attendance record is required"),
});
