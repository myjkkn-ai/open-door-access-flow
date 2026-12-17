import { notifyOwner } from "@lovable.dev/email-js";
import type { PublicFeedbackInput } from "./feedback-schema";
import { FEEDBACK_MEDIA_BUCKET } from "./feedback-schema";
import { verifyFeedbackMediaUploads } from "./feedback-media.server";

export async function createPublicFeedback(input: PublicFeedbackInput) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const id = crypto.randomUUID();
  const isSpam = input.website.trim().length > 0;
  if (!(await verifyFeedbackMediaUploads(input.mediaPaths))) {
    return { ok: false as const, message: "One or more attachments could not be verified. Please attach them again." };
  }

  const { error } = await supabaseAdmin.from("feedback_submissions").insert({
    id,
    message: input.message,
    rating: input.rating,
    media_paths: input.mediaPaths,
    is_public: !isSpam,
  });

  if (error) {
    return { ok: false as const, message: "Your feedback could not be saved. Please try again." };
  }
  if (isSpam) {
    if (input.mediaPaths.length > 0) {
      await supabaseAdmin.storage.from(FEEDBACK_MEDIA_BUCKET).remove(input.mediaPaths);
    }
    return { ok: true as const, ownerNotified: false };
  }

  const notification = await notifyOwner(
    {
      subject: "New public feedback",
      text: `A visitor shared public feedback.\n\nRating: ${input.rating ?? "Not provided"} / 5\n\n${input.message}`,
    },
    {
      apiKey: process.env["LOVABLE_API_KEY"],
      idempotencyKey: `public-feedback-${id}`,
    },
  );

  return { ok: true as const, ownerNotified: notification.sent };
}