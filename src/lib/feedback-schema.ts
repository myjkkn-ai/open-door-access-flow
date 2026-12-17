import { z } from "zod";

const publicMediaPath = /^feedback\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|mp4|webm|mov)$/i;

export const publicFeedbackSchema = z
  .object({
    message: z.string().trim().min(3).max(1500),
    rating: z.number().int().min(1).max(5).nullable(),
    mediaPaths: z.array(z.string().regex(publicMediaPath)).max(2),
    publicConsent: z.literal(true),
    website: z.string().max(200),
  })
  .strict();

export type PublicFeedbackInput = z.infer<typeof publicFeedbackSchema>;