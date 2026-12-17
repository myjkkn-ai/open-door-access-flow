import { describe, expect, it } from "vitest";
import { publicFeedbackSchema } from "@/lib/feedback-schema";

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
});