import { beforeEach, describe, expect, it } from "vitest";

import {
  loadPractice,
  nextWorryReplyCount,
  PRACTICE_STORAGE_KEY,
  savePractice,
  type SavedPractice,
} from "@/lib/practice-storage";

const emptyPractice: SavedPractice = {
  gratitudeEntries: [],
  reflectionEntries: [],
  helpEntries: [],
  personalChallenges: [],
  completedDays: [],
  challengeDay: 1,
  affirmationIndex: 0,
  favoriteAffirmations: [],
  communityPosts: [],
  savedName: "Friend",
};

const samplePractice: SavedPractice = {
  ...emptyPractice,
  gratitudeEntries: ["A quiet morning"],
  completedDays: [1, 2],
  worryRepliesCount: 2,
  personalChallenges: ["A new challenge, with one next step"],
  savedName: "Sam",
};

describe("device-only practice storage", () => {
  beforeEach(() => window.localStorage.clear());

  it("saves and restores practice from the current browser", () => {
    expect(savePractice(window.localStorage, samplePractice)).toBe(true);
    expect(loadPractice(window.localStorage)).toEqual({
      practice: samplePractice,
      available: true,
    });
  });

  it("saves all three gratitude items separately for the next visit", () => {
    const gratitudeItems = ["A sunny walk", "A thoughtful friend", "A chance to learn"];
    const practice = { ...emptyPractice, gratitudeEntries: gratitudeItems };

    expect(savePractice(window.localStorage, practice)).toBe(true);
    expect(loadPractice(window.localStorage).practice?.gratitudeEntries).toEqual(gratitudeItems);
  });

  it("counts a worry only after the coach successfully answers it", () => {
    expect(nextWorryReplyCount(2, true)).toBe(3);
    expect(nextWorryReplyCount(2, false)).toBe(2);
  });

  it("rejects invalid worry reply totals in saved practice", () => {
    window.localStorage.setItem(
      PRACTICE_STORAGE_KEY,
      JSON.stringify({ ...samplePractice, worryRepliesCount: -1 }),
    );
    expect(loadPractice(window.localStorage).practice).toBeNull();
  });

  it("keeps existing records that predate private challenge notes", () => {
    const { personalChallenges: _personalChallenges, worryRepliesCount: _worryRepliesCount, ...olderPractice } = samplePractice;
    window.localStorage.setItem(PRACTICE_STORAGE_KEY, JSON.stringify(olderPractice));
    expect(loadPractice(window.localStorage)).toEqual({
      practice: olderPractice,
      available: true,
    });
  });

  it("removes the saved record when the practice is cleared", () => {
    savePractice(window.localStorage, samplePractice);
    expect(savePractice(window.localStorage, emptyPractice)).toBe(true);
    expect(window.localStorage.getItem(PRACTICE_STORAGE_KEY)).toBeNull();
    expect(loadPractice(window.localStorage)).toEqual({
      practice: null,
      available: true,
    });
  });

  it("ignores malformed records instead of restoring unchecked values", () => {
    window.localStorage.setItem(PRACTICE_STORAGE_KEY, "{not valid json");
    expect(loadPractice(window.localStorage)).toEqual({
      practice: null,
      available: true,
    });
  });
});