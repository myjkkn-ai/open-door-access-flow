export const PRACTICE_STORAGE_KEY = "abundant-mindset-momentum:practice:v1";

export type SavedPractice = {
  gratitudeEntries: string[];
  reflectionEntries: string[];
  helpEntries: string[];
  personalChallenges?: string[];
  completedDays: number[];
  worryRepliesCount?: number;
  challengeDay: number;
  affirmationIndex: number;
  favoriteAffirmations: string[];
  communityPosts: string[];
  savedName: string;
};

type LoadPracticeResult = {
  practice: SavedPractice | null;
  available: boolean;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isDayList(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.every((item) => Number.isInteger(item) && item >= 1 && item <= 30)
  );
}

function isSavedPractice(value: unknown): value is SavedPractice {
  return (
    isRecord(value) &&
    isStringList(value["gratitudeEntries"]) &&
    isStringList(value["reflectionEntries"]) &&
    isStringList(value["helpEntries"]) &&
    (value["personalChallenges"] === undefined || isStringList(value["personalChallenges"])) &&
    isDayList(value["completedDays"]) &&
    (value["worryRepliesCount"] === undefined ||
      (typeof value["worryRepliesCount"] === "number" &&
        Number.isInteger(value["worryRepliesCount"]) &&
        value["worryRepliesCount"] >= 0)) &&
    typeof value["challengeDay"] === "number" &&
    Number.isInteger(value["challengeDay"]) &&
    value["challengeDay"] >= 1 &&
    value["challengeDay"] <= 30 &&
    typeof value["affirmationIndex"] === "number" &&
    Number.isInteger(value["affirmationIndex"]) &&
    value["affirmationIndex"] >= 0 &&
    value["affirmationIndex"] < 6 &&
    isStringList(value["favoriteAffirmations"]) &&
    isStringList(value["communityPosts"]) &&
    typeof value["savedName"] === "string" &&
    value["savedName"].length <= 30
  );
}

export function loadPractice(
  storage: Pick<Storage, "getItem">,
): LoadPracticeResult {
  let serialized: string | null;
  try {
    serialized = storage.getItem(PRACTICE_STORAGE_KEY);
  } catch {
    return { practice: null, available: false };
  }

  if (!serialized) return { practice: null, available: true };

  try {
    const parsed: unknown = JSON.parse(serialized);
    return {
      practice: isSavedPractice(parsed) ? parsed : null,
      available: true,
    };
  } catch {
    return { practice: null, available: true };
  }
}

export function savePractice(
  storage: Pick<Storage, "setItem" | "removeItem">,
  practice: SavedPractice,
): boolean {
  const hasSavedContent =
    practice.gratitudeEntries.length > 0 ||
    practice.reflectionEntries.length > 0 ||
    practice.helpEntries.length > 0 ||
    (practice.personalChallenges?.length ?? 0) > 0 ||
    practice.completedDays.length > 0 ||
    (practice.worryRepliesCount ?? 0) > 0 ||
    practice.favoriteAffirmations.length > 0 ||
    practice.communityPosts.length > 0 ||
    practice.savedName !== "Friend" ||
    practice.challengeDay !== 1 ||
    practice.affirmationIndex !== 0;

  try {
    if (hasSavedContent) {
      storage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(practice));
    } else {
      storage.removeItem(PRACTICE_STORAGE_KEY);
    }
    return true;
  } catch {
    return false;
  }
}

export function nextWorryReplyCount(currentCount: number, replySucceeded: boolean): number {
  return replySucceeded ? currentCount + 1 : currentCount;
}