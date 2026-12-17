import { z } from "zod";

export const FEEDBACK_MEDIA_BUCKET = "feedback-media";
export const MAX_FEEDBACK_MEDIA_BYTES = 15 * 1024 * 1024;

export const feedbackMediaMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
] as const;

export const feedbackMediaExtensions = ["jpg", "png", "webp", "gif", "mp4", "webm", "mov"] as const;

export type FeedbackMediaMimeType = (typeof feedbackMediaMimeTypes)[number];
export type FeedbackMediaExtension = (typeof feedbackMediaExtensions)[number];
export type FeedbackMediaKind = "image" | "video";

export function feedbackMediaDetailsForMime(mimeType: string) {
  switch (mimeType) {
    case "image/jpeg": return { mimeType, extension: "jpg", kind: "image" } as const;
    case "image/png": return { mimeType, extension: "png", kind: "image" } as const;
    case "image/webp": return { mimeType, extension: "webp", kind: "image" } as const;
    case "image/gif": return { mimeType, extension: "gif", kind: "image" } as const;
    case "video/mp4": return { mimeType, extension: "mp4", kind: "video" } as const;
    case "video/webm": return { mimeType, extension: "webm", kind: "video" } as const;
    case "video/quicktime": return { mimeType, extension: "mov", kind: "video" } as const;
    default: return null;
  }
}

export const publicFeedbackMediaPathSchema = z
  .string()
  .regex(/^feedback\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|mp4|webm|mov)$/i);

export const feedbackMediaUploadSchema = z
  .object({
    mimeType: z.enum(feedbackMediaMimeTypes),
    extension: z.enum(feedbackMediaExtensions),
    size: z.number().int().min(1).max(MAX_FEEDBACK_MEDIA_BYTES),
  })
  .strict()
  .refine((data) => feedbackMediaDetailsForMime(data.mimeType)?.extension === data.extension);

export type FeedbackMediaUploadInput = z.infer<typeof feedbackMediaUploadSchema>;

export const feedbackMediaLinksSchema = z.object({
  feedbackIds: z.array(z.string().uuid()).max(30),
}).strict();

export const removePendingFeedbackMediaSchema = z.object({
  path: publicFeedbackMediaPathSchema,
}).strict();

export const publicFeedbackSchema = z
  .object({
    message: z.string().trim().min(3).max(1500),
    rating: z.number().int().min(1).max(5).nullable(),
    mediaPaths: z.array(publicFeedbackMediaPathSchema).max(2),
    publicConsent: z.literal(true),
    website: z.string().max(200),
  })
  .strict();

export type PublicFeedbackInput = z.infer<typeof publicFeedbackSchema>;