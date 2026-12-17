import {
  FEEDBACK_MEDIA_BUCKET,
  feedbackMediaDetailsForMime,
  type FeedbackMediaUploadInput,
  type FeedbackMediaKind,
} from "./feedback-schema";

const MAX_SIGNED_URL_AGE_SECONDS = 60 * 60 * 24;

export async function prepareFeedbackMediaUpload(input: FeedbackMediaUploadInput) {
  const mediaDetails = feedbackMediaDetailsForMime(input.mimeType);
  if (!mediaDetails || mediaDetails.extension !== input.extension) {
    return { ok: false as const, message: "Choose a supported photo or video file." };
  }

  const path = `feedback/${crypto.randomUUID()}/${crypto.randomUUID()}.${input.extension}`;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.storage
    .from(FEEDBACK_MEDIA_BUCKET)
    .createSignedUploadUrl(path, { upsert: false });

  if (error || !data?.token) {
    return { ok: false as const, message: "A secure upload link could not be created. Please try again." };
  }

  return { ok: true as const, path, token: data.token };
}

function feedbackMediaLocation(path: string) {
  const match = path.match(/^feedback\/([0-9a-f-]{36})\/([0-9a-f-]{36}\.(jpg|jpeg|png|webp|gif|mp4|webm|mov))$/i);
  const folderId = match?.[1];
  const fileName = match?.[2];
  const extension = match?.[3]?.toLowerCase();
  if (!folderId || !fileName || !extension) return null;
  const kind: FeedbackMediaKind = ["mp4", "webm", "mov"].includes(extension) ? "video" : "image";
  return { folder: `feedback/${folderId}`, fileName, kind };
}

export async function verifyFeedbackMediaUploads(paths: string[]) {
  if (paths.length === 0) return true;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const storage = supabaseAdmin.storage.from(FEEDBACK_MEDIA_BUCKET);

  for (const path of paths) {
    const location = feedbackMediaLocation(path);
    if (!location) return false;
    const { data, error } = await storage.list(location.folder, { limit: 100, search: location.fileName });
    if (error || !data?.some((file) => file.name === location.fileName)) return false;
  }

  return true;
}

export type FeedbackMediaLink = {
  feedbackId: string;
  path: string;
  url: string;
  kind: FeedbackMediaKind;
};

export async function getPublicFeedbackMediaLinks(feedbackIds: string[]) {
  if (feedbackIds.length === 0) return [] as FeedbackMediaLink[];
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: rows, error } = await supabaseAdmin
    .from("feedback_submissions")
    .select("id, media_paths")
    .eq("is_public", true)
    .in("id", feedbackIds);

  if (error || !rows) return [] as FeedbackMediaLink[];
  const storage = supabaseAdmin.storage.from(FEEDBACK_MEDIA_BUCKET);
  const links = await Promise.all(
    rows.flatMap((row) =>
      row.media_paths.map(async (path) => {
        const location = feedbackMediaLocation(path);
        if (!location) return null;
        const { data, error: signError } = await storage.createSignedUrl(path, MAX_SIGNED_URL_AGE_SECONDS);
        if (signError || !data?.signedUrl) return null;
        return { feedbackId: row.id, path, url: data.signedUrl, kind: location.kind };
      }),
    ),
  );

  return links.filter((link): link is FeedbackMediaLink => link !== null);
}

export async function removePendingFeedbackMedia(path: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: attachedRows, error: queryError } = await supabaseAdmin
    .from("feedback_submissions")
    .select("id")
    .contains("media_paths", [path])
    .limit(1);

  if (queryError || (attachedRows && attachedRows.length > 0)) {
    return { ok: false as const, path, message: "This attachment can’t be removed here." };
  }

  const { error } = await supabaseAdmin.storage.from(FEEDBACK_MEDIA_BUCKET).remove([path]);
  if (error) return { ok: false as const, path, message: "The attachment could not be removed. Please try again." };
  return { ok: true as const, path };
}