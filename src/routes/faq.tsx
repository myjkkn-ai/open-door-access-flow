import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ArrowLeft, BarChart3, BookHeart, Heart, MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";
import { recordAnonymousPageView } from "@/lib/anonymous-usage";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQs — Abundant Mindset Momentum" },
      {
        name: "description",
        content: "Answers about private practice, public feedback, and usage figures in Abundant Mindset Momentum.",
      },
      { property: "og:title", content: "FAQs — Abundant Mindset Momentum" },
      {
        property: "og:description",
        content: "Answers about your practice, public feedback, usage figures, and the AI abundance coach.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: FaqPage,
});

const questions = [
  {
    icon: ShieldCheck,
    question: "Do I need an account or password?",
    answer: "No. You can use the app without creating an account or signing in.",
  },
  {
    icon: BookHeart,
    question: "Where are my journal entries and challenge progress saved?",
    answer:
      "They are saved in this browser on this device. They do not sync to another device, and anyone using this browser profile may be able to see them.",
  },
  {
    icon: Heart,
    question: "What can other people see?",
    answer:
      "Your practice entries and thoughts you save in Community stay in this browser. Feedback you post on Feedback & usage is public to everyone as soon as it is submitted. The example community posts are illustrations, not real posts from other members.",
  },
  {
    icon: MessageCircleHeart,
    question: "Can feedback be private, edited, or removed?",
    answer:
      "No. Feedback appears publicly right away, and this no-account version cannot edit or remove a post. Moderation tools are not available yet, so avoid names and private details.",
  },
  {
    icon: BarChart3,
    question: "What do the usage numbers count?",
    answer:
      "The rolling 30-day totals start with 104 measured visits and 104 page views from Nov 19–Dec 18, 2026, then add live activity. That historical baseline rolls out as it falls beyond 30 days. Visits are browser sessions, not confirmed unique people, and the figures contain no names or account IDs.",
  },
  {
    icon: ShieldCheck,
    question: "Can I attach photos or videos to feedback?",
    answer:
      "Yes. You can attach up to two photos or videos, up to 15 MB each. Feedback and all attachments are public to everyone, so avoid names and private details.",
  },
  {
    icon: MessageCircleHeart,
    question: "Does the AI coach save the worry I share?",
    answer:
      "Your worry is sent to the AI coach to generate a response, but it is not saved with your practice entries. Avoid sharing highly sensitive details.",
  },
  {
    icon: Sparkles,
    question: "How do I clear my saved practice?",
    answer:
      "Open Preferences, choose “Clear saved practice,” and confirm. This clears the practice saved in this browser.",
  },
  {
    icon: ShieldCheck,
    question: "Will the app send me reminders?",
    answer:
      "Not yet. The reminder ideas in Preferences are in-app prompts only; they do not send notifications.",
  },
];

function FaqPage() {
  const trackedPageView = useRef(false);

  useEffect(() => {
    if (trackedPageView.current) return;
    trackedPageView.current = true;
    void recordAnonymousPageView();
  }, []);

  return (
    <main className="faq-page">
      <header className="faq-topbar">
        <Link to="/" className="faq-back-link">
          <ArrowLeft size={16} /> Back to your practice
        </Link>
        <span className="faq-brand">abundant<span>.</span></span>
      </header>
      <div className="faq-content">
        <div className="faq-heading">
          <span className="faq-heading-icon"><Sparkles size={18} /></span>
          <div className="eyebrow">A little clarity for your journey</div>
          <h1>Frequently asked questions</h1>
          <p>Simple answers about how this space works and where your practice stays.</p>
        </div>
        <section className="faq-list" aria-label="Frequently asked questions">
          {questions.map((item) => {
            const Icon = item.icon;
            return (
              <details className="faq-item" key={item.question}>
                <summary>
                  <span className="faq-item-icon"><Icon size={17} /></span>
                  <span>{item.question}</span>
                  <span className="faq-chevron" aria-hidden="true">+</span>
                </summary>
                <p>{item.answer}</p>
              </details>
            );
          })}
        </section>
        <aside className="faq-privacy-note">
          <ShieldCheck size={19} />
          <p><b>Your practice stays on this device.</b> Feedback is public to everyone; avoid names and sensitive details there.</p>
        </aside>
      </div>
    </main>
  );
}