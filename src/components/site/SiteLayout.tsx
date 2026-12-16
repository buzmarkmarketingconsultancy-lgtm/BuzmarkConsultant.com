import type { ReactNode } from "react";
import { MessageCircle } from "lucide-react";
import { SiteHeader } from "./SiteHeader";
import { SiteFooter } from "./SiteFooter";
import { AnimatedWords } from "./AnimatedWords";

const WHATSAPP_MESSAGE = encodeURIComponent(
  "Hello Buzmark Management Consultants, I would like to enquire about your services.",
);

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <a
        href={`https://wa.me/254705242144?text=${WHATSAPP_MESSAGE}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with Buzmark on WhatsApp"
        className="fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#1ebe5d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2"
      >
        <MessageCircle className="size-5" aria-hidden />
        <span>Chat on WhatsApp</span>
      </a>
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  description,
  animateTitle = false,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  animateTitle?: boolean;
}) {
  return (
    <section className="relative overflow-hidden bg-gradient-navy py-20">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_10%,color-mix(in_oklab,var(--brand)_32%,transparent),transparent_58%)]" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-[0.3em] text-brand">{eyebrow}</p>
        <h1 className="mt-4 max-w-3xl text-4xl font-extrabold text-navy-foreground sm:text-5xl">
          {animateTitle ? <AnimatedWords segments={[{ text: title }]} /> : title}
        </h1>
        {description && (
          <p className="mt-5 max-w-2xl text-lg text-navy-foreground/75">{description}</p>
        )}
      </div>
    </section>
  );
}
