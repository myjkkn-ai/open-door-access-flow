import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BookHeart, Heart, MessageCircleHeart, ShieldCheck, Sparkles } from "lucide-react";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: "FAQs — Abundant Mindset Momentum" },
      {
        name: "description",
        content: "Answers about using Abundant Mindset Momentum and keeping your practice on this device.",
      },
      { property: "og:title", content: "FAQs — Abundant Mindset Momentum" },
      {
        property: "og:description",
        content: "Answers about your practice, privacy, and the AI abundance coach.",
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
    question: "Can other people see my practice or community thoughts?",
    answer:
      "Your practice entries and thoughts you save in Community stay in this browser. The example community posts are illustrations, not real posts from other members.",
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
          <p><b>Your practice stays on this device.</b> For your comfort, avoid entering highly sensitive information.</p>
        </aside>
      </div>
    </main>
  );
}