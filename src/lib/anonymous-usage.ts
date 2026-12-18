import { supabase } from "@/integrations/supabase/client";

const VISIT_MARKER_KEY = "abundant-mindset-momentum:usage-visit:v1";
const PUBLISHED_HOST = "open-door-access-flow.lovable.app";

export async function recordAnonymousPageView(): Promise<void> {
  if (window.location.hostname !== PUBLISHED_HOST) return;

  let isNewVisit = false;

  try {
    isNewVisit = window.sessionStorage.getItem(VISIT_MARKER_KEY) !== "recorded";
    if (isNewVisit) window.sessionStorage.setItem(VISIT_MARKER_KEY, "recorded");
  } catch {
    // Count the page view without identifying a visit when session storage is unavailable.
  }

  try {
    await supabase.rpc("record_public_page_view", { p_new_visit: isNewVisit });
  } catch {
    // Usage tracking is optional and must not interrupt the practice app.
  }
}