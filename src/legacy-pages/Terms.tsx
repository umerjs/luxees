"use client";

import { Navigation } from "@/app/components/Navigation";
import { Footer } from "@/app/components/Footer";

const TermsOfService = () => {
  return (
    <div className="min-h-screen flex flex-col">
      <Navigation />
      <main className="grow container mx-auto px-4 py-12 max-w-4xl">
        <h1 className="text-4xl font-bold mb-8">Terms of Service</h1>

        <div className="prose prose-slate max-w-none">
          <p className="text-muted-foreground mb-8">
            Last updated: {new Date().toLocaleDateString()}
          </p>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">
              1. Acceptance of Terms
            </h2>
            <p className="text-muted-foreground mb-4">
              By accessing or using this website, you agree to be bound by these
              Terms of Service. If you do not agree, please do not use our
              services. These terms comply with the laws of the Islamic Republic
              of Pakistan.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">2. Use of Service</h2>
            <p className="text-muted-foreground mb-4">
              You agree to use our website only for lawful purposes and in
              accordance with these Terms. You must not:
            </p>
            <ul className="list-disc pl-6 text-muted-foreground space-y-2">
              <li>Use the site for any fraudulent or unlawful activity</li>
              <li>Misuse any promotional or discount codes</li>
              <li>
                Attempt to disrupt the website's functionality or security
              </li>
            </ul>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">3. Orders & Payment</h2>
            <p className="text-muted-foreground mb-4">
              All orders are subject to acceptance and availability. We accept
              Cash on Delivery (COD) within Pakistan and online payments via
              Stripe. Prices are listed in PKR or USD as indicated and include
              applicable taxes.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">
              4. Returns & Refunds
            </h2>
            <p className="text-muted-foreground mb-4">
              We offer a 30-day return policy from the date of delivery. Items
              must be unworn, unwashed, and in original condition with all tags
              attached. Refunds are processed to the original payment method
              within 5-7 business days after inspection.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">5. Privacy</h2>
            <p className="text-muted-foreground mb-4">
              Your privacy is important to us. Please review our Privacy Policy
              to understand how we collect, use, and protect your personal
              information in accordance with Pakistani data protection laws.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">
              6. Governing Law & Dispute Resolution
            </h2>
            <p className="text-muted-foreground mb-4">
              These Terms shall be governed by and construed in accordance with
              the laws of the Islamic Republic of Pakistan. Any disputes arising
              from these Terms shall be subject to the exclusive jurisdiction of
              the courts of Lahore, Pakistan.
            </p>
          </section>

          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">
              7. Contact Information
            </h2>
            <p className="text-muted-foreground mb-4">
              For questions about these Terms, please contact us through our
              Contact page or email us at support@luxe.com.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default TermsOfService;
