import { z } from "zod";

export const chatRequestSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  language: z.enum(["auto", "en", "am", "om", "ar"]).default("auto"),
  history: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().max(5000),
  })).max(12).default([]),
  visitorId: z.string().uuid().optional(),
});

export const contactRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(2).max(150),
  message: z.string().trim().min(10).max(5000),
  language: z.enum(["en", "am", "om", "ar"]).default("en"),
  website: z.string().max(0).optional().or(z.literal("")),
});

export const knowledgeFilterSchema = z.object({
  query: z.string().trim().max(200).optional(),
  status: z.enum(["all", "uploaded", "extracting", "chunking", "embedding", "indexed", "failed"]).default("all"),
});
