import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ChangeEvent,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  BookHeart,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Compass,
  Flame,
  Heart,
  HeartHandshake,
  Image as ImageIcon,
  Lightbulb,
  Menu,
  MessageCircleHeart,
  MoreHorizontal,
  Plus,
  Paperclip,
  Quote,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Target,
  TrendingUp,
  UsersRound,
  WandSparkles,
  X,
} from "lucide-react";
import { loadPractice, nextWorryReplyCount, savePractice, type SavedPractice } from "@/lib/practice-storage";
import { recordAnonymousPageView } from "@/lib/anonymous-usage";
import { getAbundanceThought } from "@/lib/abundance-coach.functions";
import { submitPublicFeedback } from "@/lib/feedback.functions";
import { createFeedbackMediaUpload, getFeedbackMediaLinks, removePendingFeedbackMedia } from "@/lib/feedback-media.functions";
import {
  FEEDBACK_MEDIA_BUCKET,
  MAX_FEEDBACK_MEDIA_BYTES,
  feedbackMediaDetailsForMime,
  type FeedbackMediaKind,
} from "@/lib/feedback-schema";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Abundant Mindset Momentum — Grow more, share more" },
      {
        name: "description",
        content:
          "A calmer daily practice for gratitude, positive action, and personal growth.",
      },
      { property: "og:title", content: "Abundant Mindset Momentum" },
      {
        property: "og:description",
        content: "Think abundantly. Act positively. Grow together.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AbundantMindsetApp,
});

type Page =
  | "home"
  | "gratitude"
  | "reflection"
  | "challenge"
  | "help"
  | "opportunities"
  | "community"
  | "feedback"
  | "progress"
  | "settings";

type PendingFeedbackMedia = { path: string; fileName: string; kind: FeedbackMediaKind; size: number };

const navigation: { id: Page; label: string; icon: typeof Sprout; group: string }[] = [
  { id: "home", label: "Home", icon: Sprout, group: "Your practice" },
  { id: "gratitude", label: "Gratitude journal", icon: BookHeart, group: "Your practice" },
  { id: "reflection", label: "Daily reflection", icon: MessageCircleHeart, group: "Your practice" },
  { id: "challenge", label: "30-day challenge", icon: Target, group: "Your practice" },
  { id: "help", label: "Help & share", icon: HeartHandshake, group: "Grow together" },
  { id: "opportunities", label: "Turn a challenge", icon: Compass, group: "Grow together" },
  { id: "community", label: "Community", icon: UsersRound, group: "Grow together" },
  { id: "feedback", label: "Feedback & usage", icon: BarChart3, group: "Grow together" },
  { id: "progress", label: "My progress", icon: BarChart3, group: "Your journey" },
];

const challengeTasks = [
  "Write down three things you’re grateful for",
  "Send a sincere note of appreciation",
  "Help someone without expecting anything back",
  "Replace one unhelpful thought with a kinder one",
  "Celebrate someone else’s success out loud",
  "Share something useful you’ve learned",
  "Reflect on the good you noticed this week",
  "Make space for someone else’s idea",
  "Write about a small win you usually overlook",
  "Offer encouragement to someone who needs it",
  "Notice one opportunity in a difficult moment",
  "Ask someone what support would help them",
  "Try a new approach to a familiar challenge",
  "Share a resource that helped you grow",
  "Name a strength you bring to your community",
  "Practice saying ‘there is room for all of us’",
  "Make a plan for one goal that matters to you",
  "Give your full attention to someone today",
  "Learn from a person with a different perspective",
  "Do one small thing for your future self",
  "Recognize someone’s effort, not just the result",
  "Write down a lesson from a recent setback",
  "Choose progress over comparison in one moment",
  "Take one step toward a goal you’ve been postponing",
  "Share your knowledge generously",
  "Make a positive contribution to a shared space",
  "Thank someone who has supported your growth",
  "Imagine what could go right, then take one step",
  "Write a note to your future, growing self",
  "Celebrate your 30 days of choosing abundance",
];

const affirmations = [
  "There is room for me to grow, and room for others to shine.",
  "I can meet uncertainty with curiosity and courage.",
  "I choose gratitude over comparison, one moment at a time.",
  "My progress matters, even when it happens quietly.",
  "I grow by learning, sharing, and showing up again.",
  "I have the ability to create positive change around me.",
];

const thoughtSwaps = [
  {
    scarcity: "There is no opportunity for me.",
    abundance: "I can explore new paths and build skills along the way.",
  },
  {
    scarcity: "Their success means there is less for me.",
    abundance: "Someone else’s success can inspire and teach me.",
  },
  {
    scarcity: "I have to get everything right before I begin.",
    abundance: "I can start small, learn from it, and keep improving.",
  },
];

function AbundantMindsetApp() {
  const [hydrated, setHydrated] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [page, setPage] = useState<Page>("home");
  const lastTrackedPage = useRef<Page | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [gratitudeEntries, setGratitudeEntries] = useState<string[]>([]);
  const [reflectionEntries, setReflectionEntries] = useState<string[]>([]);
  const [helpEntries, setHelpEntries] = useState<string[]>([]);
  const [personalChallenges, setPersonalChallenges] = useState<string[]>([]);
  const [completedDays, setCompletedDays] = useState<number[]>([]);
  const [worryRepliesCount, setWorryRepliesCount] = useState(0);
  const [challengeDay, setChallengeDay] = useState(1);
  const [affirmationIndex, setAffirmationIndex] = useState(0);
  const [favoriteAffirmations, setFavoriteAffirmations] = useState<string[]>([]);
  const [newAffirmation, setNewAffirmation] = useState("");
  const [communityPosts, setCommunityPosts] = useState<string[]>([]);
  const [rating, setRating] = useState(0);
  const [feedbackNotice, setFeedbackNotice] = useState("");
  const [feedbackMedia, setFeedbackMedia] = useState<PendingFeedbackMedia[]>([]);
  const [feedbackMediaNotice, setFeedbackMediaNotice] = useState("");
  const [uploadingFeedbackMedia, setUploadingFeedbackMedia] = useState(false);
  const [rhythmMenuOpen, setRhythmMenuOpen] = useState(false);
  const [supportCategory, setSupportCategory] = useState("Emotional support");
  const [savedName, setSavedName] = useState("Friend");
  const [toast, setToast] = useState("");
  const requestAbundanceThought = useServerFn(getAbundanceThought);
  const coachMutation = useMutation({
    mutationFn: requestAbundanceThought,
    onSuccess: (result) => {
      setWorryRepliesCount((count) => nextWorryReplyCount(count, result.ok));
    },
  });
  const queryClient = useQueryClient();
  const savePublicFeedback = useServerFn(submitPublicFeedback);
  const prepareFeedbackMediaUpload = useServerFn(createFeedbackMediaUpload);
  const removeFeedbackMedia = useServerFn(removePendingFeedbackMedia);
  const requestFeedbackMediaLinks = useServerFn(getFeedbackMediaLinks);
  const feedbackMediaUploadMutation = useMutation({ mutationFn: prepareFeedbackMediaUpload });
  const feedbackMediaRemovalMutation = useMutation({
    mutationFn: removeFeedbackMedia,
    onSuccess: (result) => {
      if (!result.ok) {
        setFeedbackMediaNotice(result.message);
        return;
      }
      setFeedbackMedia((current) => current.filter((item) => item.path !== result.path));
      setFeedbackMediaNotice("Attachment removed.");
    },
  });
  const feedbackMutation = useMutation({
    mutationFn: savePublicFeedback,
    onSuccess: async (result) => {
      if (!result.ok) return;
      setFeedbackNotice(
        result.ownerNotified
          ? "Your feedback is public. An email notice was sent to the project owner."
          : "Your feedback is public and saved; an owner email notice was not confirmed.",
      );
      setFeedbackMedia([]);
      setFeedbackMediaNotice("");
      await queryClient.invalidateQueries({ queryKey: ["public-feedback"] });
    },
  });
  const publicFeedbackQuery = useQuery({
    queryKey: ["public-feedback"],
    enabled: page === "feedback",
    queryFn: async () => {
      const { data, count, error } = await supabase
        .from("feedback_submissions")
        .select("id, rating, message, media_paths, created_at", { count: "exact" })
        .eq("is_public", true)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw new Error("Public feedback could not be loaded.");
      const items = data ?? [];
      const mediaLinks = items.length
        ? await requestFeedbackMediaLinks({ data: { feedbackIds: items.map((item) => item.id) } })
        : [];
      return { items, mediaLinks, totalCount: count ?? 0 };
    },
  });
  const publicUsageQuery = useQuery({
    queryKey: ["public-usage"],
    enabled: page === "feedback",
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_public_usage_summary");
      if (error) throw new Error("Usage totals could not be loaded.");
      return data[0] ?? { visits: 0, page_views: 0 };
    },
    staleTime: 30_000,
    refetchInterval: 60_000,
  });

  const gratitudeCount = gratitudeEntries.length;
  const completedCount = completedDays.length;
  const growthPercent = Math.min(100, gratitudeCount * 8 + completedCount * 2 + helpEntries.length * 6);
  const currentAffirmation = affirmations[affirmationIndex] ?? affirmations[0] ?? "I am growing at my own pace.";

  useEffect(() => {
    const result = loadPractice(window.localStorage);
    if (!result.available) setStorageAvailable(false);
    if (result.practice) {
      setGratitudeEntries(result.practice.gratitudeEntries);
      setReflectionEntries(result.practice.reflectionEntries);
      setHelpEntries(result.practice.helpEntries);
      setPersonalChallenges(result.practice.personalChallenges ?? []);
      setCompletedDays(result.practice.completedDays);
      setWorryRepliesCount(result.practice.worryRepliesCount ?? 0);
      setChallengeDay(result.practice.challengeDay);
      setAffirmationIndex(result.practice.affirmationIndex);
      setFavoriteAffirmations(result.practice.favoriteAffirmations);
      setCommunityPosts(result.practice.communityPosts);
      setSavedName(result.practice.savedName);
    }
    setStorageReady(true);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || lastTrackedPage.current === page) return;
    lastTrackedPage.current = page;
    void recordAnonymousPageView().then(() => {
      if (page === "feedback") {
        void queryClient.invalidateQueries({ queryKey: ["public-usage"] });
      }
    });
  }, [hydrated, page, queryClient]);

  useEffect(() => {
    if (!storageReady || !storageAvailable) return;
    const practice: SavedPractice = {
      gratitudeEntries,
      reflectionEntries,
      helpEntries,
      personalChallenges,
      completedDays,
      worryRepliesCount,
      challengeDay,
      affirmationIndex,
      favoriteAffirmations,
      communityPosts,
      savedName,
    };
    if (!savePractice(window.localStorage, practice)) setStorageAvailable(false);
  }, [
    affirmationIndex,
    challengeDay,
    communityPosts,
    completedDays,
    worryRepliesCount,
    favoriteAffirmations,
    gratitudeEntries,
    helpEntries,
    reflectionEntries,
    personalChallenges,
    savedName,
    storageAvailable,
    storageReady,
  ]);

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 2500);
  }

  function navigateTo(nextPage: Page) {
    setPage(nextPage);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submitText(event: FormEvent<HTMLFormElement>, callback: (value: string) => void) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = Array.from(form.values())
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean)
      .join(" · ");
    if (!value) return;
    callback(value);
    event.currentTarget.reset();
  }

  function submitGratitude(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const entries = ["first", "second", "third"].map((name) => {
      const value = formData.get(name);
      return typeof value === "string" ? value.trim() : "";
    });
    if (entries.some((entry) => !entry)) return;
    setGratitudeEntries((current) => [...entries, ...current]);
    notify("Your three gratitude items are saved on this device.");
    form.reset();
  }

  function submitFeedback(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const message = formData.get("message");
    const website = formData.get("website");
    const publicConsent = formData.get("publicConsent") === "on";
    if (typeof message !== "string" || !publicConsent) return;
    setFeedbackNotice("");
    feedbackMutation.reset();
    feedbackMutation.mutate(
      {
        data: {
          message: message.trim(),
          rating: rating > 0 ? rating : null,
          mediaPaths: feedbackMedia.map((item) => item.path),
          publicConsent: true,
          website: typeof website === "string" ? website : "",
        },
      },
      {
        onSuccess: (result) => {
          if (result.ok) setRating(0);
          if (result.ok) form.reset();
        },
      },
    );
  }

  async function addFeedbackMedia(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    setFeedbackMediaNotice("");
    const availableSlots = 2 - feedbackMedia.length;
    if (availableSlots <= 0) {
      setFeedbackMediaNotice("You can attach up to two photos or videos.");
      return;
    }
    if (files.length > availableSlots) setFeedbackMediaNotice("Only two attachments can be added. The extra files were skipped.");
    setUploadingFeedbackMedia(true);
    try {
      for (const file of files.slice(0, availableSlots)) {
        const mediaDetails = feedbackMediaDetailsForMime(file.type);
        if (!mediaDetails) {
          setFeedbackMediaNotice(`${file.name} isn’t a supported photo or video type.`);
          continue;
        }
        if (file.size < 1 || file.size > MAX_FEEDBACK_MEDIA_BYTES) {
          setFeedbackMediaNotice(`${file.name} must be 15 MB or smaller.`);
          continue;
        }
        try {
          const prepared = await feedbackMediaUploadMutation.mutateAsync({
            data: { mimeType: mediaDetails.mimeType, extension: mediaDetails.extension, size: file.size },
          });
          if (!prepared.ok) {
            setFeedbackMediaNotice(prepared.message);
            continue;
          }
          const { error } = await supabase.storage
            .from(FEEDBACK_MEDIA_BUCKET)
            .uploadToSignedUrl(prepared.path, prepared.token, file, { contentType: mediaDetails.mimeType });
          if (error) {
            setFeedbackMediaNotice(`${file.name} could not be uploaded. Please try again.`);
            continue;
          }
          setFeedbackMedia((current) => [
            ...current,
            { path: prepared.path, fileName: file.name, kind: mediaDetails.kind, size: file.size },
          ]);
          setFeedbackMediaNotice(`${file.name} is attached and will be public with your feedback.`);
        } catch {
          setFeedbackMediaNotice(`${file.name} could not be uploaded. Please try again.`);
        }
      }
    } finally {
      setUploadingFeedbackMedia(false);
    }
  }

  function removeFeedbackAttachment(path: string) {
    setFeedbackMediaNotice("");
    feedbackMediaRemovalMutation.mutate({ data: { path } });
  }

  function submitCoach(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("worry");
    if (typeof value !== "string" || value.trim().length < 3) return;
    coachMutation.mutate({ data: { worry: value.trim() } });
  }

  function toggleDay(day: number) {
    setCompletedDays((current) =>
      current.includes(day) ? current.filter((item) => item !== day) : [...current, day],
    );
  }

  function toggleFavorite(value: string) {
    setFavoriteAffirmations((current) =>
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value],
    );
  }

  function clearSavedPractice() {
    if (!window.confirm("Clear all of your saved practice from this browser?")) return;
    setGratitudeEntries([]);
    setReflectionEntries([]);
    setHelpEntries([]);
    setPersonalChallenges([]);
    setCompletedDays([]);
    setWorryRepliesCount(0);
    setChallengeDay(1);
    setAffirmationIndex(0);
    setFavoriteAffirmations([]);
    setCommunityPosts([]);
    setSavedName("Friend");
    notify("Your saved practice has been cleared from this browser.");
  }

  const navGroups = ["Your practice", "Grow together", "Your journey"];

  function sidebarContent() {
    return (
      <>
        <div className="brand-lockup">
          <div className="brand-name">abundant<span>.</span></div>
          <div className="brand-caption">MINDSET MOMENTUM</div>
        </div>
        <div className="sidebar-note">
          <div className="sidebar-note-icon"><Sparkles size={16} /></div>
          <p>A little more good,<br />every day.</p>
          <div className="note-decoration" aria-hidden="true">✳</div>
        </div>
        <nav className="side-nav" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div className="nav-group" key={group}>
              <div className="nav-group-label">{group}</div>
              {navigation.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    className={`nav-link ${page === item.id ? "active" : ""}`}
                    key={item.id}
                    onClick={() => navigateTo(item.id)}
                    aria-current={page === item.id ? "page" : undefined}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.id === "challenge" && <span className="nav-count">30</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-pill"><ShieldCheck size={15} /> No account needed</div>
          <Link to="/faq" className="nav-link settings-link"><CircleHelp size={18} strokeWidth={1.8} /><span>FAQs</span></Link>
          <button className="nav-link settings-link" onClick={() => navigateTo("settings")}>
            <Settings2 size={18} strokeWidth={1.8} /><span>Preferences</span>
          </button>
          <div className="sidebar-footnote">Small steps. Real growth.</div>
        </div>
      </>
    );
  }

  function field(label: string, name: string, placeholder: string, multiline = false) {
    const common = { name, placeholder, required: true, "aria-label": label };
    return (
      <label className="field-wrap">
        <span>{label}</span>
        {multiline ? <textarea {...common} rows={3} /> : <input {...common} />}
      </label>
    );
  }

  function saveForm(
    value: string,
    setter: Dispatch<SetStateAction<string[]>>,
    message: string,
  ) {
    setter((current) => [value, ...current]);
    notify(message);
  }

  function sectionTitle(eyebrow: string, title: string, description: string) {
    return (
      <div className="section-title">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
    );
  }

  function abundanceCoachBox() {
    const result = coachMutation.data;
    return (
      <section className="panel coach-card" aria-labelledby="coach-title">
        <div className="coach-intro">
          <span className="coach-icon"><MessageCircleHeart size={19} /></span>
          <div>
            <div className="eyebrow">A gentle AI coach</div>
            <h2 id="coach-title">A kinder thought for what’s on your mind</h2>
            <p>Share a worry and get one kind abundance thought, plus one small action for today.</p>
          </div>
        </div>
        <form className="coach-form" onSubmit={submitCoach}>
          <label className="field-wrap" htmlFor="coach-worry">
            <span>What’s worrying you?</span>
            <textarea id="coach-worry" name="worry" rows={3} minLength={3} maxLength={500} required placeholder="For example, I feel jealous of my friend…" />
          </label>
          <div className="coach-form-footer">
            <span><ShieldCheck size={14} /> Sent to AI for a reply; not saved in this app or your journal.</span>
            <button className="primary-button" type="submit" disabled={coachMutation.isPending}>
              {coachMutation.isPending ? "Finding a kind thought…" : "Find a kinder perspective"}
              <WandSparkles size={15} />
            </button>
          </div>
        </form>
        {(coachMutation.isPending || result || coachMutation.error) && (
          <div className="coach-result" aria-live="polite" aria-busy={coachMutation.isPending}>
            {coachMutation.isPending && <p role="status">Thinking of a gentle, practical response…</p>}
            {result?.ok && <><div><div className="eyebrow">A kind abundance thought</div><p>{result.thought}</p></div><div><div className="eyebrow">One small action for today</div><p>{result.action}</p></div></>}
            {result && !result.ok && <p role="alert">{result.message}</p>}
            {coachMutation.error && <p role="alert">I couldn’t finish that thought just now. Your worry wasn’t saved in this app; please try again later.</p>}
          </div>
        )}
      </section>
    );
  }

  function homePage() {
    const today = new Intl.DateTimeFormat("en", { weekday: "long", month: "long", day: "numeric" }).format(new Date());
    return (
      <>
        <div className="welcome-row">
          <div>
            <div className="eyebrow">{today}</div>
            <h1>Good morning, {savedName}<span className="wave"> ✨</span></h1>
            <p className="welcome-subtitle">Make room for the good that’s already here.</p>
          </div>
          <button className="soft-button date-button" onClick={() => navigateTo("gratitude")}><CalendarDays size={16} /> Today <ChevronDown size={15} /></button>
        </div>

        <div className="hero-card">
          <div className="hero-copy">
            <div className="hero-kicker"><span className="sparkle-dot"><Sparkles size={13} /></span> A gentle reminder</div>
            <h2>There is enough<br /><em>room to grow.</em></h2>
            <p>Progress isn’t a race. It’s the small, generous choices you make along the way.</p>
            <button className="hero-link" onClick={() => navigateTo("opportunities")}>Find a new perspective <ArrowRight size={16} /></button>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="sun-disc" />
            <div className="hill hill-back" />
            <div className="hill hill-front" />
            <div className="plant plant-one"><i /><b /><span /></div>
            <div className="plant plant-two"><i /><b /><span /></div>
            <div className="hero-star star-one">✳</div><div className="hero-star star-two">✳</div>
          </div>
        </div>

        <div className="stats-grid">
          <button type="button" className="stat-card stat-card-button" aria-label="Open Gratitude journal" onClick={() => navigateTo("gratitude")}>
            <div className="stat-top"><div className="stat-icon icon-sage"><BookHeart size={18} /></div><span className="stat-trend"><ArrowUpRight size={14} /> today</span></div>
            <div className="stat-value">{gratitudeCount}<span> saved</span></div>
            <div className="stat-label">Gratitude entries</div>
            <div className="mini-progress"><span style={{ width: gratitudeCount > 0 ? "100%" : "0%" }} /></div>
          </button>
          <button type="button" className="stat-card stat-card-button" aria-label="Open 30-day challenge" onClick={() => navigateTo("challenge")}>
            <div className="stat-top"><div className="stat-icon icon-peach"><Flame size={18} /></div><span className="stat-trend quiet">keep showing up <ArrowRight size={12} /></span></div>
            <div className="stat-value">{completedCount}<span> day{completedCount === 1 ? "" : "s"}</span></div>
            <div className="stat-label">Challenge momentum</div>
            <div className="mini-progress peach"><span style={{ width: `${Math.round((completedCount / 30) * 100)}%` }} /></div>
          </button>
          <button type="button" className="stat-card stat-card-button" aria-label="Open Help and share" onClick={() => navigateTo("help")}>
            <div className="stat-top"><div className="stat-icon icon-lilac"><HeartHandshake size={18} /></div><span className="stat-trend quiet">small acts count <ArrowRight size={12} /></span></div>
            <div className="stat-value">{helpEntries.length}<span> logged</span></div>
            <div className="stat-label">People supported</div>
            <div className="mini-progress lilac"><span style={{ width: helpEntries.length > 0 ? "100%" : "0%" }} /></div>
          </button>
          <button type="button" className="stat-card stat-card-button growth-card" aria-label="Open My progress" onClick={() => navigateTo("progress")}>
            <div className="stat-top"><div className="stat-icon icon-yellow"><TrendingUp size={18} /></div><span className="stat-trend quiet">your own pace <ArrowRight size={12} /></span></div>
            <div className="stat-value">{growthPercent}<span>%</span></div>
            <div className="stat-label">Personal growth rhythm</div>
            <div className="mini-progress yellow"><span style={{ width: `${growthPercent}%` }} /></div>
          </button>
        </div>

        <div className="home-columns">
          <section className="panel today-panel">
            <div className="panel-heading"><div><div className="eyebrow">Your daily rhythm</div><h2>Make today count</h2></div><button className="icon-button" aria-label="More daily rhythm options" aria-expanded={rhythmMenuOpen} aria-controls="daily-rhythm-quick-actions" onClick={() => setRhythmMenuOpen((open) => !open)}><MoreHorizontal size={20} /></button></div>
            {rhythmMenuOpen && <div className="rhythm-quick-actions" id="daily-rhythm-quick-actions" role="group" aria-label="Daily practice shortcuts"><button onClick={() => navigateTo("gratitude")}>Open gratitude</button><button onClick={() => navigateTo("challenge")}>Open challenge</button><button onClick={() => navigateTo("reflection")}>Open reflection</button></div>}
            <button className={`routine-row ${gratitudeCount ? "done" : ""}`} onClick={() => navigateTo("gratitude")}>
              <span className="routine-check">{gratitudeCount ? <Check size={15} /> : <BookHeart size={16} />}</span><span className="routine-copy"><b>Gratitude practice</b><small>{gratitudeCount ? "You showed up for yourself today" : "Name three good things in your day"}</small></span><ChevronRight size={17} />
            </button>
            <button className={`routine-row ${completedDays.includes(challengeDay) ? "done" : ""}`} onClick={() => navigateTo("challenge")}>
              <span className="routine-check">{completedDays.includes(challengeDay) ? <Check size={15} /> : <Target size={16} />}</span><span className="routine-copy"><b>30-day abundance challenge</b><small>Day {challengeDay} · {challengeTasks[challengeDay - 1]}</small></span><ChevronRight size={17} />
            </button>
            <button className="routine-row" onClick={() => navigateTo("reflection")}>
              <span className="routine-check"><MessageCircleHeart size={16} /></span><span className="routine-copy"><b>Evening reflection</b><small>Notice what you learned today</small></span><ChevronRight size={17} />
            </button>
            <div className="routine-footer"><span><span className="tiny-spark">✳</span> Your rhythm, your way.</span><button className="text-button" onClick={() => navigateTo("challenge")}>See all <ArrowRight size={14} /></button></div>
          </section>
          <section className="panel quote-panel">
            <div className="quote-mark"><Quote size={21} /></div>
            <div className="eyebrow">A thought to carry</div>
            <blockquote>“The more you celebrate your life, the more there is in life to celebrate.”</blockquote>
            <div className="quote-credit"><span /> Oprah Winfrey</div>
            <div className="quote-bottom"><span>Let this meet you where you are.</span><button onClick={() => navigateTo("opportunities")} aria-label="Explore positive thoughts"><ArrowRight size={16} /></button></div>
            <div className="quote-leaf" aria-hidden="true">✳</div>
          </section>
        </div>

        <div className="lower-grid">
          <section className="panel challenge-preview">
            <div className="panel-heading"><div><div className="eyebrow">A month of small shifts</div><h2>30-day challenge</h2></div><span className="challenge-icon"><Target size={19} /></span></div>
            <div className="challenge-summary"><div className="challenge-ring" style={{ "--progress": `${Math.round((completedCount / 30) * 100)}%` } as React.CSSProperties}><div><b>{completedCount}</b><small>of 30</small></div></div><div><b>One mindful action a day.</b><p>Build a habit that makes more space for possibility.</p><button className="text-button" onClick={() => navigateTo("challenge")}>Continue your journey <ArrowRight size={14} /></button></div></div>
          </section>
          <section className="panel affirmation-preview">
            <div className="panel-heading"><div><div className="eyebrow">A kind word for you</div><h2>Today’s affirmation</h2></div><button className="round-icon-button" aria-label="Next affirmation" onClick={() => setAffirmationIndex((affirmationIndex + 1) % affirmations.length)}><WandSparkles size={17} /></button></div>
            <p className="affirmation-line">“{currentAffirmation}”</p>
            <div className="affirmation-actions"><button className="text-button" onClick={() => toggleFavorite(currentAffirmation)}><Heart size={15} fill={favoriteAffirmations.includes(currentAffirmation) ? "currentColor" : "none"} /> {favoriteAffirmations.includes(currentAffirmation) ? "Saved to favorites" : "Save this one"}</button><button className="tiny-arrow" onClick={() => navigateTo("opportunities")} aria-label="More affirmations"><ArrowRight size={15} /></button></div>
          </section>
        </div>

        {abundanceCoachBox()}

        <div className="gentle-banner"><div className="gentle-icon"><Sprout size={19} /></div><div><b>You don’t have to do it all today.</b><span>One small act of care is a beautiful place to begin.</span></div><button onClick={() => navigateTo("gratitude")}>Start small <ArrowRight size={15} /></button></div>
      </>
    );
  }

  function gratitudePage() {
    return (
      <>
        {sectionTitle("A practice of noticing", "Gratitude, in your own words", "A few thoughtful minutes can shift how the whole day feels. Keep it simple and honest.")}
        <div className="journal-layout">
          <section className="panel journal-form-panel">
            <div className="panel-heading"><div><div className="eyebrow">Today’s entry</div><h2>What feels good right now?</h2></div><span className="date-chip"><CalendarDays size={14} /> Today</span></div>
            <form onSubmit={submitGratitude}>
              <div className="three-gratitude-grid">{field("First thing I’m grateful for", "first", "A warm cup of tea…", true)}{field("Second thing I’m grateful for", "second", "A kind message…", true)}{field("Third thing I’m grateful for", "third", "A small moment of joy…", true)}</div>
              <div className="form-footer"><span><ShieldCheck size={15} /> Saved only in this browser</span><button className="primary-button" type="submit">Save all three <ArrowRight size={15} /></button></div>
            </form>
          </section>
          <aside className="panel journal-side-panel"><div className="eyebrow">A gentle prompt</div><div className="prompt-illustration"><div className="prompt-sun" /><Sprout size={38} strokeWidth={1.4} /></div><h3>Look for the little things.</h3><p>Gratitude doesn’t ask you to ignore what’s hard. It simply invites you to notice what else is true.</p><div className="prompt-divider" /><div className="prompt-stat"><span className="prompt-stat-icon"><Sparkles size={15} /></span><span><b>{gratitudeCount} entries</b><small>collected at your pace</small></span></div></aside>
        </div>
        <section className="panel history-panel"><div className="panel-heading"><div><div className="eyebrow">Your moments</div><h2>Recent gratitude</h2></div><span className="soft-count"><CalendarDays size={14} /> All saved items</span></div>
          {gratitudeEntries.length ? <div className="entry-list">{gratitudeEntries.map((entry, index) => <article className="entry-row" key={`${entry}-${index}`}><span className="entry-date">{index === 0 ? "LATEST" : `ENTRY ${index + 1}`}</span><p>{entry}</p><button className="icon-button" aria-label={`Delete gratitude entry ${index + 1}`} onClick={() => setGratitudeEntries((items) => items.filter((_, itemIndex) => itemIndex !== index))}><X size={16} /></button></article>)}</div> : <div className="empty-state"><div className="empty-icon"><BookHeart size={22} /></div><b>Your first entry is waiting.</b><span>There’s no perfect way to begin. Just write what’s true for you today.</span></div>}
        </section>
      </>
    );
  }

  function reflectionPage() {
    const groups = [
      { title: "Everyday", icon: Sparkles, questions: ["What positive thing happened today?", "What opportunity did I recognize?", "What did I learn today?", "How did I make my day better?"] },
      { title: "People", icon: UsersRound, questions: ["Whom did I help today?", "Whom did I appreciate?", "Did I celebrate someone’s success?", "Did I share something useful?"] },
      { title: "Myself", icon: Heart, questions: ["What did I achieve today?", "What thought did I move through?", "What new skill did I develop?", "How can I care for tomorrow-me?"] },
    ];
    return <>
      {sectionTitle("A moment to check in", "Make meaning of your day", "Reflection isn’t about getting it right. It’s a chance to notice, learn, and choose what comes next.")}
      <div className="reflection-grid">{groups.map((group) => { const Icon = group.icon; return <section className="panel reflection-card" key={group.title}><div className="reflection-card-head"><div className="reflection-icon"><Icon size={18} /></div><div><div className="eyebrow">Reflect on</div><h2>{group.title}</h2></div></div><form onSubmit={(event) => submitText(event, (value) => saveForm(value, setReflectionEntries, "Your reflection has been saved."))}>{group.questions.map((question, index) => <label className="reflection-question" key={question}><span>{String(index + 1).padStart(2, "0")}</span><div>{question}<textarea aria-label={question} name={`reflection-${group.title}-${index}`} rows={2} placeholder="Take a moment to think…" /></div></label>)}<button className="outline-button full-button" type="submit">Save {group.title.toLowerCase()} reflection <ArrowRight size={14} /></button></form></section>; })}</div>
      <section className="panel history-panel"><div className="panel-heading"><div><div className="eyebrow">A trail of learning</div><h2>Saved reflections</h2></div><span className="soft-count">{reflectionEntries.length} saved</span></div>{reflectionEntries.length ? <div className="entry-list">{reflectionEntries.map((entry, index) => <article className="entry-row" key={`${entry}-${index}`}><span className="entry-date">REFLECTION {index + 1}</span><p>{entry}</p><button className="icon-button" aria-label={`Delete reflection ${index + 1}`} onClick={() => setReflectionEntries((items) => items.filter((_, itemIndex) => itemIndex !== index))}><X size={16} /></button></article>)}</div> : <div className="empty-state compact"><div className="empty-icon"><MessageCircleHeart size={21} /></div><b>Your reflections will gather here.</b><span>Choose one question and start wherever you are.</span></div>}</section>
    </>;
  }

  function challengePage() {
    const dayDone = completedDays.includes(challengeDay);
    const progress = Math.round((completedCount / 30) * 100);
    return <>
      {sectionTitle("30 days · a more abundant you", "A month of small shifts", "One doable action each day. No catching up, no falling behind — just keep coming back to what matters.")}
      <section className="challenge-hero panel"><div className="challenge-hero-copy"><div className="eyebrow">Your challenge</div><h2>More noticing.<br /><em>More possibility.</em></h2><p>Thirty small invitations to practice gratitude, generosity, courage, and growth.</p><div className="challenge-metrics"><span><b>{completedCount}</b> days completed</span><span><b>{progress}%</b> of your journey</span></div><div className="long-progress"><span style={{ width: `${progress}%` }} /></div></div><div className="challenge-hero-art"><div className="challenge-orbit orbit-one" /><div className="challenge-orbit orbit-two" /><div className="challenge-plant"><Sprout size={72} strokeWidth={1.2} /></div><span className="orbit-spark">✳</span><span className="orbit-dot" /></div></section>
      <div className="challenge-content-grid"><section className="panel today-task-panel"><div className="panel-heading"><div><div className="eyebrow">Day {challengeDay} of 30</div><h2>Today’s invitation</h2></div><span className="day-badge">{String(challengeDay).padStart(2, "0")}</span></div><p className="task-copy">{challengeTasks[challengeDay - 1]}</p><p className="task-helper">Keep it light. Small, genuine actions add up.</p><button className={`primary-button ${dayDone ? "completed-button" : ""}`} onClick={() => toggleDay(challengeDay)}>{dayDone ? <><CheckCircle2 size={16} /> Completed today</> : <><Check size={16} /> Mark as complete</>}</button><div className="day-switcher"><button aria-label="Previous day" disabled={challengeDay === 1} onClick={() => setChallengeDay((day) => Math.max(1, day - 1))}>← Previous</button><button aria-label="Next day" disabled={challengeDay === 30} onClick={() => setChallengeDay((day) => Math.min(30, day + 1))}>Next day →</button></div></section><aside className="panel challenge-tip"><div className="tip-icon"><Lightbulb size={19} /></div><div className="eyebrow">A note for the journey</div><h3>Consistency can be gentle.</h3><p>You’re not building a perfect streak. You’re building a practice of returning to what helps you grow.</p><div className="tip-stats"><span><Flame size={16} /> {completedCount} completed</span><span><Award size={16} /> {completedCount >= 7 ? "7-day badge earned" : `${Math.max(0, 7 - completedCount)} days to first badge`}</span></div></aside></div>
      <section className="panel calendar-panel"><div className="panel-heading"><div><div className="eyebrow">Your 30-day map</div><h2>Every small step matters</h2></div><span className="soft-count"><span className="legend-dot done-dot" /> Done <span className="legend-dot today-dot" /> Today</span></div><div className="days-grid">{challengeTasks.map((task, index) => { const day = index + 1; return <button className={`day-tile ${completedDays.includes(day) ? "complete" : ""} ${day === challengeDay ? "selected" : ""}`} key={day} onClick={() => setChallengeDay(day)} aria-label={`Day ${day}: ${task}${completedDays.includes(day) ? ", completed" : ""}`} title={task}>{completedDays.includes(day) ? <Check size={15} /> : day}</button>; })}</div><div className="calendar-footer"><span><b>{completedCount}</b> of 30 little acts completed</span><button className="text-button" onClick={() => notify(completedCount === 30 ? "You completed the 30-day challenge. A downloadable certificate is not available in this version yet." : `Complete ${30 - completedCount} more ${30 - completedCount === 1 ? "day" : "days"} to finish. A downloadable certificate is not available in this version yet.`)}>About your certificate <CircleHelp size={14} /></button></div></section>
    </>;
  }

  function helpPage() {
    return <>
      {sectionTitle("Make good travel further", "Help & share", "A little support can change someone’s whole week. Think of it as connection, not a scorecard.")}
      <div className="help-top-grid"><section className="panel help-invite"><div className="help-illustration"><HeartHandshake size={48} strokeWidth={1.25} /></div><div className="eyebrow">A weekly intention</div><h2>Two people.<br /><em>One ripple at a time.</em></h2><p>Offer support where it feels genuine. No grand gestures required.</p><div className="help-week-meter"><div><span>Support acts logged</span><b>{helpEntries.length} <small>all time</small></b></div><span className="soft-count">Intention: 2 people / week</span></div></section><section className="panel help-form-panel"><div className="panel-heading"><div><div className="eyebrow">Record a kind act</div><h2>How did you show up?</h2></div><span className="circle-soft"><Plus size={17} /></span></div><form id="support-record-form" onSubmit={(event) => submitText(event, (value) => saveForm(value, setHelpEntries, "Your act of support is recorded."))}><label className="field-wrap"><span>Type of support</span><select name="category" aria-label="Type of support" value={supportCategory} onChange={(event) => setSupportCategory(event.target.value)}><option>Emotional support</option><option>Educational support</option><option>Career guidance</option><option>Sharing knowledge</option><option>Health and wellbeing</option><option>Community support</option><option>Environmental action</option><option>Other thoughtful help</option></select></label>{field("Who did you help? (no identifying details needed)", "who", "A friend, neighbour, someone at work…")}{field("What did you offer, and what did you learn?", "act", "A listening ear, a useful resource…", true)}<div className="form-footer"><span><ShieldCheck size={15} /> Keep names private</span><button className="primary-button" type="submit">Add this moment <Plus size={15} /></button></div></form></section></div>
      <section className="panel contribution-panel"><div className="panel-heading"><div><div className="eyebrow">Ways to share</div><h2>There are many kinds of help</h2></div><span className="soft-count">Choose a type to record it</span></div><div className="contribution-types">{[{ icon: BookHeart, label: "Educational support", category: "Educational support", color: "sage" }, { icon: Lightbulb, label: "Career guidance", category: "Career guidance", color: "peach" }, { icon: Heart, label: "Emotional support", category: "Emotional support", color: "rose" }, { icon: Sprout, label: "Community support", category: "Community support", color: "yellow" }, { icon: Share2, label: "Sharing knowledge", category: "Sharing knowledge", color: "lilac" }].map((item) => { const Icon = item.icon; return <button className="contribution-type" type="button" key={item.label} onClick={() => { setSupportCategory(item.category); document.getElementById("support-record-form")?.scrollIntoView({ behavior: "smooth", block: "center" }); }}><span className={`contribution-icon ${item.color}`}><Icon size={18} /></span><b>{item.label}</b><ArrowDownRight size={14} /></button>; })}</div></section>
      <section className="panel history-panel"><div className="panel-heading"><div><div className="eyebrow">Your ripple</div><h2>Recent moments of support</h2></div><span className="soft-count">{helpEntries.length} shared</span></div>{helpEntries.length ? <div className="entry-list">{helpEntries.map((entry, index) => <article className="entry-row" key={`${entry}-${index}`}><span className="entry-date">MOMENT {index + 1}</span><p>{entry}</p><span className="little-heart"><Heart size={15} fill="currentColor" /></span></article>)}</div> : <div className="empty-state compact"><div className="empty-icon"><HeartHandshake size={22} /></div><b>Your helpful moments will show here.</b><span>Every contribution counts, including the quiet ones.</span></div>}</section>
    </>;
  }

  function opportunitiesPage() {
    return <>
      {sectionTitle("A different way to see", "Turn a challenge into possibility", "Abundant thinking doesn’t pretend everything is easy. It asks: what else might be possible from here?")}
      <section className="thought-card panel"><div className="thought-card-heading"><div><div className="eyebrow">A thought to gently question</div><h2>Shift the story, not the truth.</h2></div><span className="thought-spark"><WandSparkles size={22} /></span></div><div className="thought-swap-grid">{thoughtSwaps.map((item, index) => <article className="thought-swap" key={item.scarcity}><div className="scarcity-label"><span>SCARCITY THOUGHT</span><span>0{index + 1}</span></div><p>“{item.scarcity}”</p><div className="swap-arrow"><ArrowDownRight size={18} /></div><div className="abundance-label"><Sparkles size={14} /> AN ABUNDANT POSSIBILITY</div><p className="abundance-thought">“{item.abundance}”</p></article>)}</div></section>
      <section className="panel challenge-reflection-panel"><div className="reflection-prompt-art"><div className="prompt-sun" /><Compass size={39} strokeWidth={1.35} /></div><div className="reflection-prompt-copy"><div className="eyebrow">A small exercise</div><h2>What if this is a doorway?</h2><p>Think of one challenge you’re facing. There’s no need to solve it all right now — just get curious about what options still exist.</p></div><form className="opportunity-form" onSubmit={(event) => submitText(event, (value) => saveForm(value, setPersonalChallenges, "Your private challenge is saved on this device."))}>{field("The challenge on my mind", "challenge", "What feels hard right now?", true)}<div className="opportunity-columns">{field("What’s in my way?", "obstacle", "Name one obstacle…")}{field("One next step I could try", "next", "Small is more than enough…")}</div><button className="primary-button" type="submit">Save this perspective <ArrowRight size={15} /></button></form></section>
      <section className="panel history-panel"><div className="panel-heading"><div><div className="eyebrow">Your private notes</div><h2>Challenges you’re working through</h2></div><span className="soft-count">Saved on this device</span></div>{personalChallenges.length ? <div className="entry-list">{personalChallenges.map((challenge, index) => <article className="entry-row" key={`${challenge}-${index}`}><span className="entry-date">NOTE {index + 1}</span><p>{challenge}</p><button className="icon-button" aria-label={`Delete personal challenge ${index + 1}`} onClick={() => setPersonalChallenges((items) => items.filter((_, itemIndex) => itemIndex !== index))}><X size={16} /></button></article>)}</div> : <div className="empty-state compact"><div className="empty-icon"><Compass size={22} /></div><b>Your challenge notes stay here.</b><span>They are separate from your gratitude and reflection entries.</span></div>}</section>
      <section className="panel affirmation-library"><div className="panel-heading"><div><div className="eyebrow">Words to return to</div><h2>Affirmations for growing</h2></div><button className="round-icon-button" onClick={() => setAffirmationIndex((affirmationIndex + 1) % affirmations.length)} aria-label="Show another affirmation"><WandSparkles size={17} /></button></div><div className="affirmation-list">{affirmations.map((affirmation) => <div className="affirmation-item" key={affirmation}><span className="affirmation-star"><Sparkles size={15} /></span><p>{affirmation}</p><button className={`icon-button ${favoriteAffirmations.includes(affirmation) ? "favorited" : ""}`} aria-label={`${favoriteAffirmations.includes(affirmation) ? "Remove" : "Save"} affirmation: ${affirmation}`} onClick={() => toggleFavorite(affirmation)}><Heart size={16} fill={favoriteAffirmations.includes(affirmation) ? "currentColor" : "none"} /></button></div>)}</div><form className="custom-affirmation-form" onSubmit={(event) => { event.preventDefault(); if (newAffirmation.trim()) { toggleFavorite(newAffirmation.trim()); setNewAffirmation(""); notify("Your affirmation is saved to favorites."); } }}><input aria-label="Write a personal affirmation" value={newAffirmation} onChange={(event) => setNewAffirmation(event.target.value)} placeholder="Write an affirmation of your own…" /><button className="outline-button" type="submit"><Plus size={15} /> Add yours</button></form><div className="favorites-note"><Heart size={14} /> {favoriteAffirmations.length} saved for another day</div></section>
    </>;
  }

  function communityPage() {
    return <>
      {sectionTitle("Local preview", "Community inspiration", "This screen shows how shared encouragement could look. Posts you add stay in this browser and are not sent to other people.")}
      <div className="community-notice"><ShieldCheck size={17} /><span><b>Your private entries stay separate.</b> The sample posts below are examples, not live community posts. New thoughts are saved only on this device.</span></div>
      <section className="panel community-compose"><div className="compose-avatar">A</div><form onSubmit={(event) => submitText(event, (value) => saveForm(value, setCommunityPosts, "Your thought is saved on this device."))}><label className="field-wrap"><span>Save a thought, a small win, or something that helped you grow</span><textarea name="post" rows={3} placeholder="Write something you may want to revisit…" required /></label><div className="compose-actions"><span className="share-choice"><ShieldCheck size={15} /> Saved only in this browser</span><button type="submit" className="primary-button">Save thought <Check size={15} /></button></div></form></section>
      <div className="community-heading"><div><div className="eyebrow">Illustrative examples</div><h2>Good things people might share</h2></div><span className="soft-count">Sample feed</span></div>
      <div className="community-feed">{communityPosts.map((post, index) => <article className="panel community-post" key={`${post}-${index}`}><div className="post-head"><div className="post-avatar">A</div><div><b>Your saved thought</b><span>Only visible in this browser</span></div><button className="icon-button" aria-label={`Delete saved thought ${index + 1}`} onClick={() => setCommunityPosts((items) => items.filter((_, itemIndex) => itemIndex !== index))}><X size={16} /></button></div><p>{post}</p><div className="post-actions"><span><ShieldCheck size={14} /> Local draft</span></div></article>)}
        <article className="panel community-post"><div className="post-head"><div className="post-avatar avatar-sage">✳</div><div><b>Example member</b><span>Illustrative sample · not a live post</span></div></div><p>This week I started asking “what can I learn here?” instead of “why is this happening to me?” It hasn’t fixed everything, but it’s made the next step feel possible. 🌱</p><div className="post-actions"><span>Example encouragement</span></div></article>
        <article className="panel community-post"><div className="post-head"><div className="post-avatar avatar-peach">♡</div><div><b>Example member</b><span>Illustrative sample · not a live post</span></div></div><p>A friend shared a book that helped them through a hard season. I passed it along today. It felt good to turn something I’d been given into something I could give.</p><div className="post-actions"><span>Example encouragement</span></div></article></div>
      <div className="community-footer"><UsersRound size={17} /><span>A real shared feed and moderation tools are not connected in this no-account version.</span></div>
    </>;
  }

  function progressPage() {
    const categories = [
      { label: "Gratitude", value: gratitudeCount },
      { label: "Challenge", value: completedCount },
      { label: "Worries", value: worryRepliesCount },
      { label: "Reflection", value: reflectionEntries.length },
      { label: "Support", value: helpEntries.length },
    ];
    const maxCategoryCount = Math.max(1, ...categories.map((category) => category.value));
    return <>
      {sectionTitle("Your growth, at your pace", "Look how far you’ve come", "This is not a score. It’s a gentle way to notice the care and intention you’re putting into your days.")}
      <div className="progress-summary-grid"><div className="panel progress-feature"><div className="eyebrow">Your personal growth rhythm</div><div className="growth-score"><b>{growthPercent}</b><span>%</span><div className="growth-ring" style={{ "--progress": `${growthPercent}%` } as React.CSSProperties}><div><Sprout size={24} /></div></div></div><p>Every small step is part of the bigger picture.</p><div className="growth-foot"><span><ArrowUpRight size={15} /> Built from your own intentions</span><span>not a comparison</span></div></div><div className="progress-mini-grid"><div className="panel progress-stat"><span className="progress-mini-icon sage"><BookHeart size={18} /></span><b>{gratitudeCount}</b><span>Gratitude items</span><small>moments you noticed</small></div><div className="panel progress-stat"><span className="progress-mini-icon yellow"><Target size={18} /></span><b>{completedCount}</b><span>Challenge days</span><small>steps completed</small></div><div className="panel progress-stat"><span className="progress-mini-icon lilac"><MessageCircleHeart size={18} /></span><b>{worryRepliesCount}</b><span>Worries answered</span><small>successful coach replies</small></div><div className="panel progress-stat"><span className="progress-mini-icon peach"><HeartHandshake size={18} /></span><b>{helpEntries.length}</b><span>People supported</span><small>small acts of care</small></div></div></div>
      <p className="progress-tracker-note">Successful coach replies are counted from now on; the worries you share are never saved.</p>
      <div className="progress-detail-grid"><section className="panel chart-panel"><div className="panel-heading"><div><div className="eyebrow">Your saved activity</div><h2>Practice by category</h2></div><span className="soft-count">All time</span></div><div className="bar-chart" aria-label="Saved activities by category">{categories.map((category) => <div className="chart-column" key={category.label}><div className="bar-track"><span className={category.value === 0 ? "zero-bar" : ""} style={{ height: `${category.value === 0 ? 0 : Math.max(10, Math.round((category.value / maxCategoryCount) * 100))}%` }} /></div><small>{category.label}</small><small>{category.value}</small></div>)}</div><div className="chart-legend"><span><i /> Activities saved on this device</span><span>Counts are for reflection, not comparison.</span></div></section><section className="panel badges-panel"><div className="panel-heading"><div><div className="eyebrow">Milestones to celebrate</div><h2>Your badges</h2></div><Award size={19} /></div><div className="badge-list">{[{ title: "Gratitude Champion", icon: BookHeart, active: gratitudeCount >= 7 }, { title: "Helping Hands", icon: HeartHandshake, active: helpEntries.length >= 2 }, { title: "Positive Thinker", icon: Sparkles, active: favoriteAffirmations.length > 0 }, { title: "7 Challenge Steps", icon: Flame, active: completedCount >= 7 }, { title: "Abundance Champion", icon: Award, active: completedCount >= 30 }].map((badge) => { const Icon = badge.icon; return <div className={`badge-row ${badge.active ? "earned" : ""}`} key={badge.title}><span className="badge-emblem"><Icon size={17} /></span><b>{badge.title}</b><span>{badge.active ? <CheckCircle2 size={16} /> : "Not yet"}</span></div>; })}</div></section></div>
      <div className="progress-export"><div className="export-icon"><BarChart3 size={20} /></div><div><b>Your story is still unfolding.</b><span>When you’re ready, take a moment to look back at what you’ve practiced.</span></div><button className="outline-button" onClick={() => window.print()}>Print progress report <ArrowRight size={15} /></button></div>
    </>;
  }

  function settingsPage() {
    return <>
      {sectionTitle("A space that feels like yours", "Preferences", "You’re welcome here as you are. No account, password, or sign-in needed.")}
      <div className="settings-grid"><section className="panel settings-panel"><div className="panel-heading"><div><div className="eyebrow">A friendly hello</div><h2>What should we call you?</h2></div><span className="settings-bubble"><Heart size={18} /></span></div><form onSubmit={(event) => { event.preventDefault(); const formData = new FormData(event.currentTarget); const value = formData.get("name"); if (typeof value === "string" && value.trim()) { setSavedName(value.trim()); notify("Your name has been updated."); } }}><label className="field-wrap"><span>Your name or nickname</span><input name="name" defaultValue={savedName === "Friend" ? "" : savedName} placeholder="A name you like to hear" maxLength={30} /></label><button className="primary-button" type="submit">Save my name <Check size={15} /></button></form></section><section className="panel settings-panel"><div className="panel-heading"><div><div className="eyebrow">A few gentle nudges</div><h2>Reminders</h2></div><span className="settings-bubble peach-bubble"><CalendarDays size={18} /></span></div><p className="settings-description">This no-account version does not send notifications yet. These are ideas for practices to revisit when you open the app.</p>{["Morning gratitude", "Daily affirmation", "Evening reflection", "Weekly helping intention"].map((item) => <div className="reminder-row" key={item}><span>{item}</span><span className="soft-count">Available in app</span></div>)}</section></div>
      <section className="panel privacy-panel"><span className="privacy-large-icon"><ShieldCheck size={22} /></span><div><div className="eyebrow">Your practice, your choice</div><h2>Saved on this device only.</h2><p>Your entries stay in this browser and do not sync to an account or other devices. Anyone with access to this browser profile may be able to see them; avoid highly sensitive details.</p></div><button className="text-button" onClick={clearSavedPractice}>Clear saved practice <X size={14} /></button></section>
    </>;
  }

  function feedbackPage() {
    const feedback = publicFeedbackQuery.data;
    return <>
      {sectionTitle("Share with the community", "Feedback & usage", "Public feedback alongside anonymous browser visits and page views.")}
      <div className="public-usage-grid">
        <section className="panel public-usage-card"><span className="public-usage-icon"><UsersRound size={18} /></span><div><div className="eyebrow">Browser visits</div><b>{publicUsageQuery.data?.visits.toLocaleString() ?? (publicUsageQuery.isError ? "—" : "…")}</b><span>rolling 30 days</span></div></section>
        <section className="panel public-usage-card"><span className="public-usage-icon peach"><BarChart3 size={18} /></span><div><div className="eyebrow">Page views</div><b>{publicUsageQuery.data?.page_views.toLocaleString() ?? (publicUsageQuery.isError ? "—" : "…")}</b><span>rolling 30 days</span></div></section>
        <section className="panel public-usage-card"><span className="public-usage-icon yellow"><MessageCircleHeart size={18} /></span><div><div className="eyebrow">Public feedback</div><b>{feedback?.totalCount ?? "—"}</b><span>posts shared</span></div></section>
      </div>
      <p className="public-usage-note">Starts with 104 measured visits and 104 page views (Nov 19–Dec 18, 2026), then adds live activity. The totals roll over the latest 30 days, so this baseline will age out. Visits are browser sessions, not confirmed unique people; page views include repeat visits and app sections opened. {publicUsageQuery.isError && "Usage totals are temporarily unavailable."}</p>
      <section className="panel feedback-panel">
        <div className="panel-heading"><div><div className="eyebrow">Help us grow thoughtfully</div><h2>Share your feedback</h2></div><MessageCircleHeart size={20} /></div>
        <p className="settings-description">Your message will be visible to everyone immediately. Don’t include names or private details. Posts can’t be edited or removed here, and moderation tools aren’t available yet.</p>
        <form onSubmit={submitFeedback}>
          <div className="rating-row"><span>How has this space felt for you? <small>(optional)</small></span><div className="rating-stars" role="group" aria-label="Rate your experience">{[1, 2, 3, 4, 5].map((value) => <button type="button" key={value} aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value} onClick={() => setRating(value)}><Star size={21} fill={value <= rating ? "currentColor" : "none"} /></button>)}</div></div>
          <label className="field-wrap"><span>Your feedback</span><textarea name="message" rows={4} minLength={3} maxLength={1500} required placeholder="Share a suggestion, a small win, or something that felt hard…" /></label>
          <div className="feedback-media-field">
            <label className="feedback-media-label" htmlFor="feedback-media-files"><Paperclip size={15} /> Photos or videos (optional)</label>
            <input
              id="feedback-media-files"
              className="feedback-file-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
              multiple
              aria-label="Add photos or videos"
              disabled={uploadingFeedbackMedia || feedbackMutation.isPending || feedbackMedia.length >= 2}
              onChange={addFeedbackMedia}
            />
            <p className="feedback-media-help">Add up to two photos or videos, 15 MB each. Anything attached will be visible to everyone with your post.</p>
            {feedbackMedia.length > 0 && (
              <ul className="feedback-media-items" aria-label="Attachments ready to post">
                {feedbackMedia.map((item) => (
                  <li key={item.path}>
                    <span className="feedback-media-kind">{item.kind === "image" ? <ImageIcon size={16} /> : <Paperclip size={16} />}</span>
                    <span className="feedback-media-name">{item.fileName}<small>{(item.size / (1024 * 1024)).toFixed(1)} MB</small></span>
                    <button type="button" className="icon-button" aria-label={`Remove attachment ${item.fileName}`} disabled={feedbackMediaRemovalMutation.isPending || feedbackMutation.isPending} onClick={() => removeFeedbackAttachment(item.path)}><X size={15} /></button>
                  </li>
                ))}
              </ul>
            )}
            {(feedbackMediaNotice || uploadingFeedbackMedia) && <p className="feedback-media-status" role="status">{uploadingFeedbackMedia ? "Uploading your attachment securely…" : feedbackMediaNotice}</p>}
          </div>
          <label className="feedback-consent"><input name="publicConsent" type="checkbox" required /><span>I understand this feedback and any attached photos or videos will be public to everyone.</span></label>
          <div className="feedback-honeypot" aria-hidden="true"><label htmlFor="feedback-website">Leave this blank</label><input id="feedback-website" name="website" type="text" tabIndex={-1} autoComplete="off" /></div>
          <button type="submit" className="primary-button" disabled={feedbackMutation.isPending || uploadingFeedbackMedia || feedbackMediaUploadMutation.isPending}>{feedbackMutation.isPending ? "Posting feedback…" : "Post feedback publicly"}<Send size={15} /></button>
          {feedbackNotice && <p className="feedback-result" role="status">{feedbackNotice}</p>}
          {feedbackMutation.data && !feedbackMutation.data.ok && <p className="feedback-result error" role="alert">{feedbackMutation.data.message}</p>}
          {feedbackMutation.error && <p className="feedback-result error" role="alert">Feedback couldn’t be submitted. Please try again.</p>}
        </form>
      </section>
      <section className="panel history-panel public-feedback-list">
        <div className="panel-heading"><div><div className="eyebrow">Shared openly</div><h2>Community feedback</h2></div><span className="soft-count">{feedback?.totalCount ?? 0} posts</span></div>
        {publicFeedbackQuery.isLoading && <div className="empty-state compact"><span>Loading public feedback…</span></div>}
        {publicFeedbackQuery.error && <div className="feedback-load-error" role="alert"><span>Feedback is temporarily unavailable.</span><button className="outline-button" type="button" onClick={() => void publicFeedbackQuery.refetch()}>Try again</button></div>}
        {feedback && feedback.items.length === 0 && <div className="empty-state compact"><div className="empty-icon"><MessageCircleHeart size={22} /></div><b>Be the first to share feedback.</b><span>Public posts will appear here.</span></div>}
        {feedback && feedback.items.length > 0 && <div className="community-feed">{feedback.items.map((item) => {
          const attachments = feedback.mediaLinks.filter((link) => link.feedbackId === item.id);
          return <article className="panel community-post public-feedback-post" key={item.id}><div className="post-head"><div className="post-avatar">✳</div><div><b>Community member</b><span>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.created_at))}</span></div></div>{item.rating !== null && <div className="feedback-rating" aria-label={`${item.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, index) => <Star key={index} size={14} fill={index < item.rating! ? "currentColor" : "none"} />)}</div>}<p>{item.message}</p>{attachments.length > 0 && <div className="public-feedback-media">{attachments.map((media) => media.kind === "image" ? <img key={media.path} src={media.url} alt="Photo shared with community feedback" loading="lazy" width="800" height="600" /> : <video key={media.path} src={media.url} controls preload="none" width="640" height="360" aria-label="Video shared with community feedback" />)}</div>}</article>;
        })}</div>}
      </section>
    </>;
  }

  const titleMap: Record<Page, string> = {
    home: "Your home",
    gratitude: "Gratitude journal",
    reflection: "Daily reflection",
    challenge: "30-day challenge",
    help: "Help & share",
    opportunities: "A new perspective",
    community: "Community",
    feedback: "Feedback & usage",
    progress: "My progress",
    settings: "Preferences",
  };

  const pageContent: Record<Page, ReactNode> = {
    home: homePage(),
    gratitude: gratitudePage(),
    reflection: reflectionPage(),
    challenge: challengePage(),
    help: helpPage(),
    opportunities: opportunitiesPage(),
    community: communityPage(),
    feedback: feedbackPage(),
    progress: progressPage(),
    settings: settingsPage(),
  };

  return (
    <div className="app-shell">
      <span className="sr-only" data-testid="client-ready" aria-hidden="true">{hydrated ? "Ready" : ""}</span>
      <aside data-testid="app-sidebar" className={`sidebar ${mobileNavOpen ? "mobile-open" : ""}`}>{sidebarContent()}</aside>
      {mobileNavOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
      <main className="main-area">
        <header className="topbar"><button aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"} aria-expanded={mobileNavOpen} className="mobile-menu" onClick={() => setMobileNavOpen((open) => !open)}><Menu size={20} /></button><div className="breadcrumb"><span>Abundant Mindset</span><ChevronRight size={14} /><b>{titleMap[page]}</b></div><div className="topbar-right"><div className="topbar-status"><span className="online-dot" />{storageReady ? storageAvailable ? "Saved on this device" : "Saving unavailable" : "Loading practice"}</div><button className="avatar-button" aria-label="Open preferences" onClick={() => navigateTo("settings")}>{savedName === "Friend" ? "A" : savedName.slice(0, 1).toUpperCase()}</button></div></header>
        <div className="page-content">{pageContent[page]}<footer className="app-footer"><span>abundant<span className="footer-dot">.</span> <i>Think abundantly. Act positively. Grow together.</i></span><button onClick={() => navigateTo("settings")}>Your preferences <ArrowRight size={13} /></button></footer></div>
      </main>
      {toast && <div className="toast-message" role="status"><CheckCircle2 size={17} />{toast}</div>}
    </div>
  );
}