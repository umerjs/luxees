"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  Loader2,
  MapPin,
  Share2,
  Store,
} from "lucide-react";
import { supabase } from "@/shared/lib/supabase/client";
import { logger } from "@/shared/lib/logger";
import { cn } from "@/shared/lib/utils";
import { useAuth } from "@/app/providers/AuthContext";
import { useStoreSettings } from "@/app/providers/StoreSettingsContext";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Label } from "@/shared/ui/label";
import { Switch } from "@/shared/ui/switch";
import { Textarea } from "@/shared/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";

interface OnboardingForm {
  store_name: string;
  support_email: string;
  store_phone: string;
  currency: string;
  store_address: string;
  footer_description: string;
  social_facebook: string;
  social_instagram: string;
  social_whatsapp: string;
  social_x: string;
  cod_enabled: boolean;
  stripe_enabled: boolean;
}

type FieldErrors = Partial<Record<keyof OnboardingForm, string>>;

const CURRENCIES = ["PKR", "USD", "EUR", "GBP", "AED", "SAR", "INR"] as const;

const optionalUrl = z
  .string()
  .trim()
  .max(300, { error: "Link too long" })
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), {
    error: "Enter a full link starting with https://",
  });

const STEPS = [
  {
    id: "basics",
    title: "Store basics",
    description: "Your store's name and how customers reach you.",
    icon: Store,
    schema: z.object({
      store_name: z
        .string()
        .trim()
        .min(2, { error: "Store name must be at least 2 characters" })
        .max(60, { error: "Store name too long" }),
      support_email: z.email({ error: "Enter a valid email address" }),
      store_phone: z
        .string()
        .trim()
        .max(20, { error: "Phone number too long" })
        .refine((v) => v === "" || /^[+\d][\d\s-]{6,}$/.test(v), {
          error: "Enter a valid phone number",
        }),
      currency: z.enum(CURRENCIES),
    }),
  },
  {
    id: "location",
    title: "Location & brand",
    description: "Shown in the footer, invoices and emails.",
    icon: MapPin,
    schema: z.object({
      store_address: z.string().trim().max(300, { error: "Address too long" }),
      footer_description: z
        .string()
        .trim()
        .max(300, { error: "Keep it under 300 characters" }),
    }),
  },
  {
    id: "social",
    title: "Social links",
    description: "Optional. Leave any field empty to hide its icon.",
    icon: Share2,
    schema: z.object({
      social_facebook: optionalUrl,
      social_instagram: optionalUrl,
      social_whatsapp: optionalUrl,
      social_x: optionalUrl,
    }),
  },
  {
    id: "payments",
    title: "Payments",
    description: "Choose how customers pay. You can change this later.",
    icon: CreditCard,
    schema: z
      .object({ cod_enabled: z.boolean(), stripe_enabled: z.boolean() })
      .refine((v) => v.cod_enabled || v.stripe_enabled, {
        error: "Turn on at least one payment method",
        path: ["cod_enabled"],
      }),
  },
] as const;

/** Placeholder values seeded by migrations should not prefill the form. */
function cleanSocial(value: string | undefined): string {
  return value && value !== "#" ? value : "";
}

export function StoreOnboardingWizard() {
  const router = useRouter();
  const { user } = useAuth();
  const { settings, loading, refreshSettings } = useStoreSettings();
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<OnboardingForm | null>(null);
  const finishedRef = useRef(false);

  // Prefill once from current settings (seeded defaults on a fresh store).
  useEffect(() => {
    if (loading || form) return;
    setForm({
      store_name: settings.store_name ?? "",
      support_email: settings.support_email || user?.email || "",
      store_phone: settings.store_phone ?? "",
      currency: CURRENCIES.includes(
        settings.currency as (typeof CURRENCIES)[number],
      )
        ? settings.currency
        : "PKR",
      store_address: settings.store_address ?? "",
      footer_description: settings.footer_description ?? "",
      social_facebook: cleanSocial(settings.social_facebook),
      social_instagram: cleanSocial(settings.social_instagram),
      social_whatsapp: cleanSocial(settings.social_whatsapp),
      social_x: cleanSocial(settings.social_x),
      cod_enabled: settings.cod_enabled !== false,
      stripe_enabled: settings.stripe_enabled === true,
    });
  }, [loading, form, settings, user?.email]);

  // Already set up (e.g. opened the URL again): go to the dashboard.
  useEffect(() => {
    if (
      !loading &&
      !finishedRef.current &&
      settings.store_onboarding_completed !== false
    ) {
      router.replace("/admin");
    }
  }, [loading, settings.store_onboarding_completed, router]);

  const ownerName = useMemo(() => {
    const full = (user?.user_metadata?.full_name as string | undefined) ?? "";
    return full.trim().split(/\s+/)[0] || "there";
  }, [user]);

  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const current = STEPS[step];
  const isLast = step === STEPS.length - 1;

  const update = <K extends keyof OnboardingForm>(
    key: K,
    value: OnboardingForm[K],
  ) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validateStep = (index: number): boolean => {
    const result = STEPS[index].schema.safeParse(form);
    if (result.success) {
      setErrors({});
      return true;
    }
    const next: FieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof OnboardingForm | undefined;
      if (key && !next[key]) next[key] = issue.message;
    }
    setErrors(next);
    return false;
  };

  const goNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  };

  const goBack = () => {
    setErrors({});
    setStep((s) => Math.max(s - 1, 0));
  };

  const finish = async () => {
    for (let i = 0; i < STEPS.length; i++) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
    }

    setSaving(true);
    try {
      const rows = (Object.keys(form) as (keyof OnboardingForm)[]).map(
        (key) => ({
          key,
          value:
            typeof form[key] === "boolean"
              ? String(form[key])
              : (form[key] as string).trim(),
        }),
      );

      const { error } = await supabase
        .from("store_settings")
        .upsert(rows, { onConflict: "key" });
      if (error) throw error;

      // Mark done last so a failed save can simply be retried.
      const { error: doneError } = await supabase
        .from("store_settings")
        .upsert(
          { key: "store_onboarding_completed", value: "true" },
          { onConflict: "key" },
        );
      if (doneError) throw doneError;

      finishedRef.current = true;
      await refreshSettings();
      toast.success(`${form.store_name.trim()} is ready. Welcome aboard!`);
      router.replace("/admin");
    } catch (err) {
      logger.error("Store onboarding save failed", err);
      toast.error("Could not save your store details. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const fieldError = (key: keyof OnboardingForm) =>
    errors[key] ? (
      <p className="text-xs font-medium text-destructive mt-1.5">
        {errors[key]}
      </p>
    ) : null;

  return (
    <div className="min-h-screen bg-muted/30 flex items-start sm:items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <header className="mb-8">
          <p className="text-sm text-muted-foreground">
            Hi {ownerName}, let's set up your store
          </p>
          <h1 className="text-3xl font-display font-bold mt-1">
            Store onboarding
          </h1>
        </header>

        {/* Progress */}
        <ol className="grid grid-cols-4 gap-2 mb-8" aria-label="Setup steps">
          {STEPS.map((s, i) => {
            const done = i < step;
            const active = i === step;
            const Icon = s.icon;
            return (
              <li key={s.id} className="flex flex-col gap-2">
                <div
                  className={cn(
                    "h-1.5 rounded-full transition-colors",
                    done || active ? "bg-primary" : "bg-border",
                  )}
                />
                <div
                  className={cn(
                    "flex items-center gap-1.5 text-xs font-medium",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                  aria-current={active ? "step" : undefined}
                >
                  {done ? (
                    <Check className="h-3.5 w-3.5 text-primary" />
                  ) : (
                    <Icon className="h-3.5 w-3.5" />
                  )}
                  <span className="hidden sm:inline">{s.title}</span>
                </div>
              </li>
            );
          })}
        </ol>

        <section className="rounded-2xl border bg-card p-6 sm:p-8 shadow-sm">
          <div className="mb-6">
            <h2 className="text-xl font-semibold">{current.title}</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {current.description}
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (isLast) void finish();
              else goNext();
            }}
            className="space-y-5"
            noValidate
          >
            {current.id === "basics" && (
              <>
                <div>
                  <Label htmlFor="store_name">Store name</Label>
                  <Input
                    id="store_name"
                    value={form.store_name}
                    onChange={(e) => update("store_name", e.target.value)}
                    placeholder="e.g. Luxee"
                    autoFocus
                    className="mt-1.5"
                  />
                  {fieldError("store_name")}
                </div>
                <div className="grid sm:grid-cols-2 gap-5">
                  <div>
                    <Label htmlFor="support_email">Support email</Label>
                    <Input
                      id="support_email"
                      type="email"
                      value={form.support_email}
                      onChange={(e) => update("support_email", e.target.value)}
                      placeholder="support@yourstore.com"
                      className="mt-1.5"
                    />
                    {fieldError("support_email")}
                  </div>
                  <div>
                    <Label htmlFor="store_phone">
                      Phone{" "}
                      <span className="text-muted-foreground font-normal">
                        (optional)
                      </span>
                    </Label>
                    <Input
                      id="store_phone"
                      type="tel"
                      value={form.store_phone}
                      onChange={(e) => update("store_phone", e.target.value)}
                      placeholder="+92 300 1234567"
                      className="mt-1.5"
                    />
                    {fieldError("store_phone")}
                  </div>
                </div>
                <div className="sm:w-1/2 sm:pr-2.5">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={form.currency}
                    onValueChange={(v) => update("currency", v)}
                  >
                    <SelectTrigger id="currency" className="mt-1.5">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCIES.map((c) => (
                        <SelectItem key={c} value={c}>
                          {c}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {fieldError("currency")}
                </div>
              </>
            )}

            {current.id === "location" && (
              <>
                <div>
                  <Label htmlFor="store_address">
                    Store address{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </Label>
                  <Textarea
                    id="store_address"
                    value={form.store_address}
                    onChange={(e) => update("store_address", e.target.value)}
                    placeholder="Shop #, street, area, city"
                    rows={3}
                    autoFocus
                    className="mt-1.5"
                  />
                  {fieldError("store_address")}
                </div>
                <div>
                  <Label htmlFor="footer_description">
                    Short description{" "}
                    <span className="text-muted-foreground font-normal">
                      (optional)
                    </span>
                  </Label>
                  <Textarea
                    id="footer_description"
                    value={form.footer_description}
                    onChange={(e) =>
                      update("footer_description", e.target.value)
                    }
                    placeholder="One or two lines about your store"
                    rows={3}
                    className="mt-1.5"
                  />
                  <p className="text-xs text-muted-foreground mt-1.5">
                    {form.footer_description.length}/300
                  </p>
                  {fieldError("footer_description")}
                </div>
              </>
            )}

            {current.id === "social" && (
              <div className="grid sm:grid-cols-2 gap-5">
                {(
                  [
                    ["social_instagram", "Instagram"],
                    ["social_facebook", "Facebook"],
                    ["social_whatsapp", "WhatsApp"],
                    ["social_x", "X (Twitter)"],
                  ] as const
                ).map(([key, label], i) => (
                  <div key={key}>
                    <Label htmlFor={key}>{label}</Label>
                    <Input
                      id={key}
                      type="url"
                      value={form[key]}
                      onChange={(e) => update(key, e.target.value)}
                      placeholder="https://"
                      autoFocus={i === 0}
                      className="mt-1.5"
                    />
                    {fieldError(key)}
                  </div>
                ))}
              </div>
            )}

            {current.id === "payments" && (
              <div className="space-y-3">
                {(
                  [
                    [
                      "cod_enabled",
                      "Cash on delivery",
                      "Customers pay the rider when the order arrives.",
                    ],
                    [
                      "stripe_enabled",
                      "Card payments (Stripe)",
                      "Needs Stripe keys configured on the server.",
                    ],
                  ] as const
                ).map(([key, label, hint]) => (
                  <label
                    key={key}
                    htmlFor={key}
                    className="flex items-center justify-between gap-4 rounded-xl border p-4 cursor-pointer hover:bg-muted/40 transition-colors"
                  >
                    <span>
                      <span className="block font-medium">{label}</span>
                      <span className="block text-sm text-muted-foreground">
                        {hint}
                      </span>
                    </span>
                    <Switch
                      id={key}
                      checked={form[key]}
                      onCheckedChange={(v) => update(key, v)}
                    />
                  </label>
                ))}
                {fieldError("cod_enabled")}
              </div>
            )}

            <div className="flex items-center justify-between pt-4 border-t">
              <Button
                type="button"
                variant="ghost"
                onClick={goBack}
                disabled={step === 0 || saving}
              >
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving…
                  </>
                ) : isLast ? (
                  <>
                    Finish setup
                    <Check className="h-4 w-4 ml-2" />
                  </>
                ) : (
                  <>
                    Continue
                    <ArrowRight className="h-4 w-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          </form>
        </section>

        <p className="text-xs text-muted-foreground text-center mt-6">
          Everything here can be changed later in Admin → Settings.
        </p>
      </div>
    </div>
  );
}
