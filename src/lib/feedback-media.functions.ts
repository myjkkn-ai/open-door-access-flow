import { createServerFn } from "@tanstack/react-start";
import {
  feedbackMediaLinksSchema,
  feedbackMediaUploadSchema,
  removePendingFeedbackMediaSchema,
} from "./feedback-schema";
import {
  getPublicFeedbackMediaLinks,
  prepareFeedbackMediaUpload,
  removePendingFeedbackMedia as removePendingFeedbackMediaServer,
} from "./feedback-media.server";

export const createFeedbackMediaUpload = createServerFn({ method: "POST" })
  .inputValidator((data) => feedbackMediaUploadSchema.parse(data))
  .handler(async ({ data }) => prepareFeedbackMediaUpload(data));

export const getFeedbackMediaLinks = createServerFn({ method: "POST" })
  .inputValidator((data) => feedbackMediaLinksSchema.parse(data))
  .handler(async ({ data }) => getPublicFeedbackMediaLinks(data.feedbackIds));

export const removePendingFeedbackMedia = createServerFn({ method: "POST" })
  .inputValidator((data) => removePendingFeedbackMediaSchema.parse(data))
  .handler(async ({ data }) => removePendingFeedbackMediaServer(data.path));