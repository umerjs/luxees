import { Link } from "react-router-dom";
import { Facebook, Instagram, Mail } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export const Footer = () => {
  const [email, setEmail] = useState("");
  const { toast } = useToast();

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      toast({
        title: "Success!",
        description: "Thank you for subscribing to our newsletter.",
      });
      setEmail("");
    }
  };

  // Cozy custom X icon (replaces the sharp Lucide one)
  const CozyX = () => (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      xmlns="http://www.w3.org/2000/svg"
    >
      <path d="M18.9 3h3.6l-7.9 9.3 9.3 12.7h-7.2l-5.6-7.4-6.4 7.4H2.3l8.4-9.7L2 3h7.4l5.1 6.8L18.9 3z" />
      {/* Soft inner glow effect */}
      <path
        d="M18.9 3h3.6l-7.9 9.3 9.3 12.7h-7.2l-5.6-7.4-6.4 7.4H2.3l8.4-9.7L2 3h7.4l5.1 6.8L18.9 3z"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.15"
      />
    </svg>
  );

  return (
    <footer className="border-t glass-card mt-20">
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <h3 className="text-2xl font-bold tracking-tighter mb-4">
              <span className="text-gradient">LUXE</span>
            </h3>
            <p className="text-sm text-muted-foreground mb-6">
              Premium fashion for the modern lifestyle.
            </p>
            <div className="flex gap-4">
              <a
                href="#"
                className="hover-lift hover:text-primary transition-all"
                aria-label="Follow us on Facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="hover-lift hover:text-primary transition-all"
                aria-label="Follow us on Instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="hover-lift hover:text-primary transition-all"
                aria-label="Follow us on X (formerly Twitter)"
              >
                <CozyX />
              </a>
            </div>
          </div>

          {/* Shop */}
          <div>
            <h4 className="font-semibold mb-4">Shop</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link to="/products?category=men" className="hover:text-primary transition-all hover-lift inline-block">
                  Men
                </Link>
              </li>
              <li>
                <Link to="/products?category=women" className="hover:text-primary transition-all hover-lift inline-block">
                  Women
                </Link>
              </li>
              <li>
                <Link to="/new-arrivals" className="hover:text-primary transition-all hover-lift inline-block">
                  New Arrivals
                </Link>
              </li>
              <li>
                <Link to="/products?category=sale" className="hover:text-primary transition-all hover-lift inline-block">
                  Sale
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h4 className="font-semibold mb-4">Support</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link to="/contact" className="hover:text-primary transition-all hover-lift inline-block">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="hover:text-primary transition-all hover-lift inline-block">
                  Shipping Info
                </Link>
              </li>
              <li>
                <Link to="/returns" className="hover:text-primary transition-all hover-lift inline-block">
                  Returns
                </Link>
              </li>
              <li>
                <Link to="/track-order" className="hover:text-primary transition-all hover-lift inline-block">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/size-guide" className="hover:text-primary transition-all hover-lift inline-block">
                  Size Guide
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-primary transition-all hover-lift inline-block">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h4 className="font-semibold mb-4">Company</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li>
                <Link to="/about" className="hover:text-primary transition-all hover-lift inline-block">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/blog" className="hover:text-primary transition-all hover-lift inline-block">
                  Blog
                </Link>
              </li>
              <li>
                <Link to="/careers" className="hover:text-primary transition-all hover-lift inline-block">
                  Careers
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-primary transition-all hover-lift inline-block">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-primary transition-all hover-lift inline-block">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t mt-8 pt-8 text-center text-sm text-muted-foreground">
          <p>© 2025 LUXE. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};
