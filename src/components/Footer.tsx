import { Link } from "react-router-dom";
import {
  Mail,
  Truck,
  RefreshCw,
  Shield,
  Headphones,
  ArrowRight,
  Sparkles,
  MapPin,
  Phone,
} from "lucide-react";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, XIcon } from "@/components/SocialIcons";
import { Input } from "./ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useStoreSettings } from "@/contexts/StoreSettingsContext";
import { motion } from "framer-motion";

const footerLinks = {
  shop: [
    { label: "New Arrivals", to: "/new-arrivals" },
    { label: "Men", to: "/products?category=men" },
    { label: "Women", to: "/products?category=women" },
    { label: "Accessories", to: "/products?category=accessories" },
    { label: "Sale", to: "/sale" },
  ],
  support: [
    { label: "Contact Us", to: "/contact" },
    { label: "Shipping Info", to: "/shipping" },
    { label: "Returns & Exchanges", to: "/returns" },
    { label: "Track Your Order", to: "/track-order" },
    { label: "Size Guide", to: "/size-guide" },
    { label: "FAQ", to: "/faq" },
  ],
  company: [
    { label: "About Us", to: "/about" },
    { label: "Blog", to: "/blog" },
    { label: "Careers", to: "/careers" },
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms & Conditions", to: "/terms" },
  ],
};

const trustFeatures = [
  { icon: Truck, label: "Free Delivery", sublabel: "On orders over PKR 5,000" },
  { icon: RefreshCw, label: "Easy Returns", sublabel: "30-day hassle-free" },
  { icon: Shield, label: "Secure Checkout", sublabel: "100% encrypted" },
  { icon: Headphones, label: "24/7 Support", sublabel: "Always here for you" },
];

export const Footer = () => {
  const { settings } = useStoreSettings();
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    toast({
      title: "You're subscribed!",
      description: "Thank you for joining our newsletter.",
    });
    setSubmitted(true);
    setEmail("");
    setTimeout(() => setSubmitted(false), 4000);
  };

  return (
    <footer className="relative bg-gradient-to-b from-stone-50 to-amber-50/30 border-t border-stone-200 mt-10 md:mt-16 pb-24 md:pb-8">
      {/* Decorative gradient line */}
      <div className="h-1 bg-gradient-to-r from-transparent via-amber-400 to-transparent opacity-70" />

      {/* ── Trust Strip ── */}
      <div className="border-b border-stone-200/60 bg-white/40 backdrop-blur-sm">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-0 lg:divide-x divide-stone-200/60 py-5 md:py-6">
            {trustFeatures.map(({ icon: Icon, label, sublabel }) => (
              <div key={label} className="flex flex-col sm:flex-row items-center sm:justify-start justify-center gap-3 px-2 md:px-6 group text-center sm:text-left hover:scale-[1.02] transition-transform duration-300">
                <div className="w-9 h-9 md:w-10 md:h-10 rounded-[14px] flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-amber-100 to-orange-100 group-hover:from-amber-200 group-hover:to-orange-200 transition-all duration-300 shadow-sm border border-amber-200/50">
                  <Icon className="w-4 h-4 md:w-5 md:h-5 text-amber-700 transition-transform duration-300 group-hover:scale-110" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] md:text-xs font-bold text-stone-800 uppercase tracking-wide">{label}</p>
                  <p className="text-[10px] md:text-[11px] text-stone-500 mt-0.5">{sublabel}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Main Grid ── */}
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 pt-12 md:pt-16 pb-8 md:pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-14">

          {/* Brand Section */}
          <div className="lg:col-span-4 space-y-6">
            <Link to="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-9 h-9 md:w-10 md:h-10 rounded-[12px] flex items-center justify-center bg-gradient-to-br from-amber-500 to-orange-500 shadow-md shadow-amber-500/20 group-hover:shadow-amber-500/40 transition-all duration-300 group-hover:scale-105">
                <Sparkles className="w-4 h-4 md:w-5 md:h-5 text-white" />
              </div>
              <span className="text-2xl md:text-[28px] font-bold tracking-tight bg-gradient-to-r from-stone-900 to-stone-700 bg-clip-text text-transparent group-hover:opacity-80 transition-opacity">
                {settings.store_name}
              </span>
            </Link>

            <p className="text-[13px] md:text-sm text-stone-600 leading-relaxed max-w-sm font-medium">
              {settings.footer_description}
            </p>

            {/* Contact details */}
            <div className="space-y-4 pt-1">
              {settings.support_email && (
                <a
                  href={`mailto:${settings.support_email}`}
                  className="flex items-center gap-3 text-[13px] md:text-sm text-stone-600 hover:text-amber-600 transition-colors group font-medium"
                >
                  <div className="w-8 h-8 rounded-lg bg-stone-100 group-hover:bg-amber-100 flex items-center justify-center transition-colors border border-stone-200 group-hover:border-amber-200">
                    <Mail className="w-3.5 h-3.5 text-stone-500 group-hover:text-amber-600" />
                  </div>
                  <span>{settings.support_email}</span>
                </a>
              )}
              {settings.store_phone && (
                <a
                  href={`tel:${settings.store_phone}`}
                  className="flex items-center gap-3 text-[13px] md:text-sm text-stone-600 hover:text-amber-600 transition-colors group font-medium"
                >
                  <div className="w-8 h-8 rounded-lg bg-stone-100 group-hover:bg-amber-100 flex items-center justify-center transition-colors border border-stone-200 group-hover:border-amber-200">
                    <Phone className="w-3.5 h-3.5 text-stone-500 group-hover:text-amber-600" />
                  </div>
                  <span>{settings.store_phone}</span>
                </a>
              )}
              {settings.store_address && (
                <div className="flex items-start gap-3 text-[13px] md:text-sm text-stone-600 font-medium">
                  <div className="w-8 h-8 rounded-lg bg-stone-100 flex items-center justify-center flex-shrink-0 border border-stone-200 mt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-500" />
                  </div>
                  <span className="leading-relaxed py-1">{settings.store_address}</span>
                </div>
              )}
            </div>

            {/* Social icons */}
            <div className="flex items-center gap-3 pt-3">
              {[
                { href: settings.social_facebook, Icon: FacebookIcon, label: "Facebook" },
                { href: settings.social_instagram, Icon: InstagramIcon, label: "Instagram" },
                { href: settings.social_whatsapp, Icon: WhatsAppIcon, label: "WhatsApp" },
                { href: settings.social_x, Icon: XIcon, label: "X" },
              ].map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow us on ${label}`}
                  className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-white hover:bg-gradient-to-br hover:from-amber-500 hover:to-orange-500 text-stone-600 hover:text-white flex items-center justify-center transition-all duration-300 hover:scale-110 hover:shadow-md hover:shadow-amber-500/20 shadow-sm border border-stone-200 hover:border-transparent"
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Links */}
          <div className="lg:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-8 md:gap-10">
            {/* Shop */}
            <div>
              <h4 className="text-[11px] md:text-xs font-bold uppercase tracking-[0.2em] text-amber-600 mb-5 md:mb-6">Shop</h4>
              <ul className="space-y-3.5">
                {footerLinks.shop.map(({ label, to }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-[13px] md:text-sm text-stone-600 hover:text-amber-600 transition-colors flex items-center gap-2 group font-medium"
                    >
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 text-amber-500" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div>
              <h4 className="text-[11px] md:text-xs font-bold uppercase tracking-[0.2em] text-amber-600 mb-5 md:mb-6">Support</h4>
              <ul className="space-y-3.5">
                {footerLinks.support.map(({ label, to }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-[13px] md:text-sm text-stone-600 hover:text-amber-600 transition-colors flex items-center gap-2 group font-medium"
                    >
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 text-amber-500" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Company */}
            <div className="col-span-2 sm:col-span-1">
              <h4 className="text-[11px] md:text-xs font-bold uppercase tracking-[0.2em] text-amber-600 mb-5 md:mb-6">Company</h4>
              <ul className="space-y-3.5">
                {footerLinks.company.map(({ label, to }) => (
                  <li key={label}>
                    <Link
                      to={to}
                      className="text-[13px] md:text-sm text-stone-600 hover:text-amber-600 transition-colors flex items-center gap-2 group font-medium"
                    >
                      <ArrowRight className="w-3.5 h-3.5 opacity-0 -ml-5 group-hover:opacity-100 group-hover:ml-0 transition-all duration-300 text-amber-500" />
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Newsletter - Preserving the beautiful box but compacting */}
          <div className="lg:col-span-3 lg:ml-auto w-full lg:max-w-[280px]">
            <div className="bg-white/80 backdrop-blur-md rounded-[20px] p-6 shadow-sm border border-stone-200/80 hover:shadow-md hover:border-amber-200/50 transition-all duration-500">
              <h4 className="text-[11px] md:text-xs font-bold uppercase tracking-[0.2em] text-amber-600 mb-3 text-center lg:text-left">Stay in the Loop</h4>
              <p className="text-[12px] md:text-[13px] text-stone-500 leading-relaxed mb-6 font-medium text-center lg:text-left">
                Exclusive offers and early access to new arrivals.
              </p>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex items-center gap-3 p-4 rounded-xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200/50"
                >
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                    <Mail className="w-4 h-4 text-white" />
                  </div>
                  <div>
                     <p className="text-[13px] font-bold text-amber-700 leading-tight">Subscribed!</p>
                     <p className="text-[10px] text-stone-600 mt-0.5 font-medium leading-tight">Welcome to Luxee.</p>
                  </div>
                </motion.div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="space-y-3">
                  <div className="relative group">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400 group-focus-within:text-amber-500 transition-colors pointer-events-none" />
                    <Input
                      type="email"
                      placeholder="your@email.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-10 h-[46px] bg-stone-50 border-stone-200 text-stone-800 placeholder:text-stone-400 rounded-xl focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:border-amber-400 text-[13px] shadow-sm font-medium transition-all"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full h-[46px] rounded-xl text-[13px] font-bold text-white flex items-center justify-center gap-2 transition-all hover:-translate-y-0.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md shadow-amber-500/20 hover:shadow-lg hover:shadow-amber-500/30"
                  >
                    Subscribe
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <p className="text-[10px] text-stone-400 text-center font-medium">No spam. Unsubscribe anytime.</p>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* ── Bottom Bar ── */}
        <div className="mt-12 md:mt-16 pt-6 md:pt-8 border-t border-stone-200/80 flex flex-col md:flex-row items-center justify-between gap-6 md:gap-8">
          <p className="text-[10px] md:text-[11px] text-stone-500 font-bold tracking-[0.1em] uppercase order-2 md:order-1 text-center md:text-left">
            © {new Date().getFullYear()} {settings.store_name}. All rights reserved.
          </p>

          <div className="flex items-center flex-wrap justify-center gap-2 md:gap-3 order-1 md:order-2 opacity-80 hover:opacity-100 transition-opacity">
            {["VISA", "MC", "AMEX", "PAYPAL"].map((method) => (
              <span
                key={method}
                className="px-2.5 py-1.5 rounded-md text-[9px] md:text-[10px] font-bold tracking-wider text-stone-500 bg-stone-100 border border-stone-200 shadow-sm"
              >
                {method}
              </span>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
