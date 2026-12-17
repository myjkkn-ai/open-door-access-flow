import { describe, expect, it } from "vitest";
import {
  feedbackMediaUploadSchema,
  MAX_FEEDBACK_MEDIA_BYTES,
  publicFeedbackSchema,
} from "@/lib/feedback-schema";

const validFeedback = {
  message: "This space helped me pause and notice a small win.",
  rating: 5,
  mediaPaths: [],
  publicConsent: true,
  website: "",
};

describe("public feedback validation", () => {
  it("accepts a public feedback message with optional rating and no attachments", () => {
    expect(publicFeedbackSchema.safeParse(validFeedback).success).toBe(true);
  });

  it("requires explicit consent before feedback can be posted publicly", () => {
    expect(publicFeedbackSchema.safeParse({ ...validFeedback, publicConsent: false }).success).toBe(false);
  });

  it("rejects messages outside the supported length", () => {
    expect(publicFeedbackSchema.safeParse({ ...validFeedback, message: "ok" }).success).toBe(false);
    expect(publicFeedbackSchema.safeParse({ ...validFeedback, message: "x".repeat(1501) }).success).toBe(false);
  });

  it("limits attachments to two safe public feedback paths", () => {
    const paths = [
      "feedback/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174001.jpg",
      "feedback/123e4567-e89b-12d3-a456-426614174000/123e4567-e89b-12d3-a456-426614174002.mp4",
    ];
    expect(publicFeedbackSchema.safeParse({ ...validFeedback, mediaPaths: paths }).success).toBe(true);
    expect(publicFeedbackSchema.safeParse({ ...validFeedback, mediaPaths: [...paths, paths[0]] }).success).toBe(false);
    expect(publicFeedbackSchema.safeParse({ ...validFeedback, mediaPaths: ["elsewhere/private.pdf"] }).success).toBe(false);
  });

  it("accepts supported photo and video upload details within the file limit", () => {
    expect(feedbackMediaUploadSchema.safeParse({ mimeType: "image/jpeg", extension: "jpg", size: 1024 }).success).toBe(true);
    expect(feedbackMediaUploadSchema.safeParse({ mimeType: "video/mp4", extension: "mp4", size: MAX_FEEDBACK_MEDIA_BYTES }).success).toBe(true);
  });

  it("rejects unsupported types, mismatched extensions, and files over 15 MB", () => {
    expect(feedbackMediaUploadSchema.safeParse({ mimeType: "image/svg+xml", extension: "svg", size: 100 }).success).toBe(false);
    expect(feedbackMediaUploadSchema.safeParse({ mimeType: "image/jpeg", extension: "png", size: 100 }).success).toBe(false);
    expect(feedbackMediaUploadSchema.safeParse({ mimeType: "video/mp4", extension: "mp4", size: MAX_FEEDBACK_MEDIA_BYTES + 1 }).success).toBe(false);
  });
});