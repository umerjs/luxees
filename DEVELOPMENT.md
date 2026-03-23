# ✧ LUXE — AI & Developer Guide  
### Instructions for Humans, LLMs, and AI Agents

**Current date context:** March 2026 — LUXE targets React 19 + modern ecosystem patterns.

This file is the dedicated "README for machines" (and power users).  
It provides concise, high-signal context, conventions, guardrails, and prompts that help AI agents (Cursor, Copilot, Claude, Grok, etc.) produce better, more consistent contributions — while also serving developers who want to dive deep quickly.

---

## ✦ Core Project Identity

- **Purpose** → Premium, high-fashion e-commerce experience for the modern elite  
- **Tone & Aesthetics** → Luxurious, sophisticated, "Midnight Gold" theme (deep blacks, gold accents, glassmorphism, subtle depth, cinematic transitions)  
- **Non-negotiables** → Flawless performance (virtualized lists, zero-latency feels), bullet-proof security (RLS, 2FA, rate-limiting), optimistic UI patterns  
- **Target user** → Discerning high-net-worth individuals who expect perfection  

**Never compromise on:** elegance, speed, trust, visual polish.

---

## ✵ Key Conventions & Style Rules (Follow These Strictly)

### Code & Architecture
- Use **React 19** features (new hooks, compiler optimizations, actions if applicable)  
- Prefer **atomic / composable components** — everything is a small, thematic building block  
- State management → **TanStack Query** for server state, minimal local state (use Zustand only if truly needed)  
- Forms → **React Hook Form** + **zod** for validation  
- Animations → **Framer Motion** only — smooth, intentional, never excessive  
- Styling → **Tailwind CSS 4** classes exclusively — no vanilla CSS unless absolutely unavoidable  
- File naming → PascalCase for components, kebab-case for utilities/hooks if multi-word  
- Imports → Group by external → internal → relative (alphabetical within groups)  

### UI/UX Philosophy
- **Optimistic updates** everywhere possible (cart, wishlist, reviews)  
- **Above-the-fold priority** — smart preloading + lazy hydration  
- **Accessibility** — ARIA roles, keyboard navigation, high contrast where gold meets black  
- **Mobile-first** but desktop is the hero experience (large hero images, expansive layouts)  

### Security & Data Rules
- **Row Level Security (RLS)** is enforced at Supabase — never bypass or assume public access  
- **Never expose** anon keys or sensitive env vars in client code  
- **Payments** → Stripe only, handle via secure edge functions  
- **Rate limiting** → Respect Upstash Redis rules; never flood  

### Testing Expectations
- **Jest** + **React Testing Library** for all new features  
- Prefer **behavioral** tests over implementation details  
- Snapshot luxury UI sparingly — only stable, non-animated parts  
- Aim for **>85% coverage** on business logic (cart math, filtering, auth flows)  

---

## ✦ Prompting & Agent Guidance (Copy-Paste Friendly)

When working on LUXE, start your prompt with:

> You are a senior full-stack engineer specializing in premium React e-commerce.  
> Follow LUXE conventions from AGENTS.md strictly: atomic components, Tailwind 4, TanStack Query, optimistic UI, Midnight Gold aesthetic, zero-compromise performance & security.  
> Produce clean, production-ready code. Explain your reasoning step-by-step.  
> Task: [your specific task here]

### Dos for Agents / LLMs
- Always propose **small, focused PRs**  
- Include **why** this change improves luxury/performance/trust  
- Add/update **Jest tests** for new/changed logic  
- Suggest **visual consistency** fixes if you notice drift  
- Use **optimistic patterns** by default  

### Don'ts (Hard Rules)
- Do **not** add new dependencies without strong justification  
- Do **not** write long vanilla CSS — use Tailwind  
- Do **not** disable RLS or auth checks "for simplicity"  
- Do **not** generate overly animated / distracting effects  
- Do **not** commit commented-out debug code  

---

## ✵ Quick Reference: Common Tasks

- **Add a new product card variant** → Create atomic component in `components/product`, use existing tokens, add variant prop  
- **Implement new filter** → TanStack Query infinite query + URL params sync + persistent localStorage  
- **Fix checkout bug** → Check edge function first, then client optimistic flow, add test  
- **Style regression** → Compare against "Midnight Gold" tokens, propose Tailwind fix  

---

## ✦ Want to Contribute Code?

See the main README for high-level vision.  
Open draft PRs → disclose if AI-assisted → include clear before/after reasoning.

**Thank you for helping keep LUXE exquisite.**

> Built with precision for the elite digital experience  
> © 2026 LUXE
