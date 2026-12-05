"use client";

import Link from "next/link";
import { ArrowUp } from "lucide-react";
import {
  FacebookIcon,
  InstagramIcon,
  WhatsAppIcon,
  XIcon,
} from "@/shared/ui/SocialIcons";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import { supabase } from "@/shared/lib/supabase/client";
import { cn } from "@/shared/lib/utils";

export interface FooterLink {
  label: string;
  to: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
  columnKey: "shop" | "support" | "company" | "legal";
}

export interface SocialLink {
  href: string;
  Icon: React.ElementType;
  label: string;
}

export interface TrustFeature {
  icon?: React.ElementType;
  label: string;
  sublabel: string;
}

export interface FooterProps {
  className?: string;
}

const COLUMNS: FooterColumn[] = [
  {
    title: "Shop",
    columnKey: "shop",
    links: [
      { label: "New arrivals", to: "/new-arrivals" },
      { label: "Men", to: "/products?category=men" },
      { label: "Women", to: "/products?category=women" },
      { label: "Accessories", to: "/products?category=accessories" },
      { label: "Sale", to: "/sale" },
    ],
  },
  {
    title: "Help",
    columnKey: "support",
    links: [
      { label: "Contact us", to: "/contact" },
      { label: "Shipping", to: "/shipping" },
      { label: "Returns and exchanges", to: "/returns" },
      { label: "Track your order", to: "/track-order" },
      { label: "Size guide", to: "/size-guide" },
      { label: "FAQ", to: "/faq" },
    ],
  },
  {
    title: "Company",
    columnKey: "company",
    links: [
      { label: "About us", to: "/about" },
      { label: "Journal", to: "/blog" },
      { label: "Careers", to: "/careers" },
      { label: "Privacy policy", to: "/privacy" },
      { label: "Terms and conditions", to: "/terms" },
    ],
  },
];

const PROMISES: TrustFeature[] = [
  { label: "Free delivery", sublabel: "On orders over PKR 5,000" },
  { label: "30 day returns", sublabel: "Exchange or refund, no questions" },
  { label: "Secure checkout", sublabel: "Card details never touch our servers" },
  { label: "Real people", sublabel: "Reach us by email or phone" },
];

const link =
  "text-[0.9375rem] text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground";

export const Footer = ({ className = "" }: FooterProps) => {
  const { settings } = useStoreSettings();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const year = new Date().getFullYear();

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed || subscribing) return;
    setSubscribing(true);
    try {
      const { error } = await supabase.functions.invoke(
        "newsletter-subscribe",
        { body: { email: trimmed } },
      );
      if (error) throw error;
      toast("Subscribed", { description: `We'll write to ${trimmed}.` });
      setSubmitted(true);
      setEmail("");
    } catch {
      toast.error("We couldn't subscribe that address. Try again.");
    } finally {
      setSubscribing(false);
    }
  };

  useEffect(() => {
    const onScroll = () => setShowBackToTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const socialLinks = (
    [
      { href: settings.social_instagram, Icon: InstagramIcon, label: "Instagram" },
      { href: settings.social_facebook, Icon: FacebookIcon, label: "Facebook" },
      { href: settings.social_whatsapp, Icon: WhatsAppIcon, label: "WhatsApp" },
      { href: settings.social_x, Icon: XIcon, label: "X" },
    ] as SocialLink[]
  ).filter((l) => l.href && l.href !== "#");

  return (
    <footer
      className={cn(
        "relative mt-24 border-t border-border bg-background pb-28 md:mt-36 md:pb-10",
        className,
      )}
    >
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-16">
        {/* Promises: plain facts, one rule between them */}
        <ul className="grid grid-cols-2 border-b border-border lg:grid-cols-4">
          {PROMISES.map((p, i) => (
            <li
              key={p.label}
              className={cn(
                "py-6 pr-4 lg:py-8",
                i % 2 === 1 && "border-l border-border pl-4 lg:pl-8",
                i === 2 && "border-t border-border lg:border-l lg:border-t-0 lg:pl-8",
                i === 3 && "border-t border-border lg:border-t-0",
              )}
            >
              <p className="text-[0.9375rem] text-foreground">{p.label}</p>
              <p className="mt-1 text-sm text-muted-foreground">{p.sublabel}</p>
            </li>
          ))}
        </ul>

        <div className="grid gap-14 py-16 lg:grid-cols-12 lg:gap-8 lg:py-24">
          {/* Letter */}
          <div className="lg:col-span-5">
            <h2 className="max-w-[16ch] font-display text-[2.25rem] leading-[1.05] text-foreground sm:text-[2.75rem]">
              New pieces, sent once a month.
            </h2>
            <p className="mt-4 max-w-[44ch] text-[1.0625rem] text-muted-foreground">
              First look at arrivals and private sale dates. Unsubscribe from any
              letter.
            </p>

            {submitted ? (
              <p
                role="status"
                className="mt-8 border-l-2 border-primary pl-4 text-[1.0625rem] text-foreground"
              >
                You're on the list. The next letter goes out at the start of the
                month.
              </p>
            ) : (
              <form
                onSubmit={handleNewsletterSubmit}
                className="mt-8 flex max-w-[30rem] items-end gap-3 border-b border-input focus-within:border-primary"
              >
                <label className="flex-1">
                  <span className="visually-hidden">Email address</span>
                  <input
                    type="email"
                    name="email"
                    autoComplete="email"
                    placeholder="Email address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    aria-label="Email address"
                    className="h-12 w-full bg-transparent text-[1.0625rem] text-foreground placeholder:text-muted-foreground focus:outline-none focus-visible:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={subscribing}
                  className="h-12 shrink-0 text-[0.9375rem] font-medium text-primary transition-colors duration-[var(--dur-short)] hover:text-foreground disabled:opacity-60"
                >
                  {subscribing ? "Subscribing" : "Subscribe"}
                </button>
              </form>
            )}
          </div>

          {/* Link columns */}
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:col-span-7 lg:pl-12"
          >
            {COLUMNS.map((col) => (
              <div key={col.columnKey}>
                <h3 className="font-sans text-sm font-normal tracking-normal text-foreground">
                  {col.title}
                </h3>
                <ul className="mt-4 space-y-3">
                  {col.links.map(({ label, to }) => (
                    <li key={to}>
                      <Link href={to} className={link}>
                        {label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Mast: wordmark, contact, social */}
        <div className="grid gap-10 border-t border-border pt-12 lg:grid-cols-12 lg:items-end lg:gap-8">
          <div className="lg:col-span-7">
            <Link
              href="/"
              className="block font-display text-[clamp(3.5rem,11vw,9rem)] font-semibold leading-[0.85] tracking-[-0.03em] text-foreground"
            >
              {settings.store_name}
            </Link>
            {settings.footer_description && (
              <p className="mt-6 max-w-[48ch] text-[0.9375rem] text-muted-foreground">
                {settings.footer_description}
              </p>
            )}
          </div>

          <div className="space-y-2 lg:col-span-5 lg:pl-12">
            {settings.support_email && (
              <a href={`mailto:${settings.support_email}`} className={cn(link, "block")}>
                {settings.support_email}
              </a>
            )}
            {settings.store_phone && (
              <a href={`tel:${settings.store_phone}`} className={cn(link, "block tabular-nums")}>
                {settings.store_phone}
              </a>
            )}
            {settings.store_address && (
              <p className="text-[0.9375rem] text-muted-foreground">
                {settings.store_address}
              </p>
            )}
            {socialLinks.length > 0 && (
              <ul className="flex gap-1 pt-3 -ml-2.5">
                {socialLinks.map(({ href, Icon, label }) => (
                  <li key={label}>
                    <a
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${settings.store_name} on ${label}`}
                      className="inline-flex h-11 w-11 items-center justify-center text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground"
                    >
                      <Icon className="h-[18px] w-[18px]" />
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {year} {settings.store_name}. All rights reserved.
          </p>
          <p>We accept Visa, Mastercard, American Express and PayPal.</p>
        </div>
      </div>

      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Back to top"
          className="fixed bottom-24 right-4 z-[200] inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-colors duration-[var(--dur-short)] hover:text-foreground md:bottom-6 md:right-6"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </footer>
  );
};
