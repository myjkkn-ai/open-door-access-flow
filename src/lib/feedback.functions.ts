import { createServerFn } from "@tanstack/react-start";
import { publicFeedbackSchema } from "./feedback-schema";
import { createPublicFeedback } from "./feedback.server";

export const submitPublicFeedback = createServerFn({ method: "POST" })
  .inputValidator((data) => publicFeedbackSchema.parse(data))
  .handler(async ({ data }) => createPublicFeedback(data));