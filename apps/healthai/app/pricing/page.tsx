"use client";

import { useState, useEffect } from "react";
import {
  Navigation,
  Footer,
  LeadCaptureForm,
  PricingTier,
} from "@/components/marketing";
import { Check, Globe } from "lucide-react";
import { detectCurrency, getPricingTiers } from "@/lib/pricing";

export default function PricingPage() {
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [isLoading, setIsLoading] = useState(true);
  const [pricingTiers, setPricingTiers] = useState(getPricingTiers("USD"));

  // Detect currency on mount
  useEffect(() => {
    async function loadCurrency() {
      try {
        const currencyInfo = await detectCurrency();
        setCurrency(currencyInfo.code);
        setPricingTiers(getPricingTiers(currencyInfo.code));
      } catch (error) {
        console.error("Failed to detect currency:", error);
        // Default to USD
        setCurrency("USD");
        setPricingTiers(getPricingTiers("USD"));
      } finally {
        setIsLoading(false);
      }
    }

    loadCurrency();
  }, []);

  // Manual currency toggle
  const toggleCurrency = () => {
    const newCurrency = currency === "USD" ? "INR" : "USD";
    setCurrency(newCurrency);
    setPricingTiers(getPricingTiers(newCurrency));
  };

  const faqs = [
    {
      question: "How is pricing determined?",
      answer:
        "Pricing is based on the number of providers, features needed, and your organization size. All plans include a 30-day free trial with no credit card required.",
    },
    {
      question: "Is there a free trial?",
      answer:
        "Yes! We offer a 30-day free trial for Starter and Professional plans. No credit card required to get started. You can explore all features before committing.",
    },
    {
      question: "Can I switch plans later?",
      answer:
        "Absolutely! You can upgrade or downgrade your plan at any time. We'll prorate the charges accordingly, so you only pay for what you use.",
    },
    {
      question: "What payment methods do you accept?",
      answer:
        "We accept all major credit cards (Visa, Mastercard, Amex), ACH transfers, wire transfers, and UPI (for India). Enterprise customers can also opt for annual invoicing.",
    },
    {
      question: "Are there any setup fees?",
      answer:
        "No setup fees for Starter and Professional plans. Enterprise plans may include implementation and training services, which are quoted separately based on your needs.",
    },
    {
      question: "What happens after the trial ends?",
      answer:
        "After your 30-day trial, you can choose to continue with a paid plan or downgrade to our free tier (limited features). Your data is always safe and accessible.",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Navigation */}
      <Navigation sticky={true} transparent={false} />

      {/* Pricing Header */}
      <div className="container mx-auto px-4 py-12 sm:py-16 md:py-20">
        <div className="text-center mb-12 sm:mb-16">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-4 sm:mb-6 px-4">
            Simple, Transparent Pricing
          </h1>
          <p className="text-lg sm:text-xl text-white/70 max-w-3xl mx-auto mb-6 sm:mb-8 px-4">
            Choose the plan that fits your organization. All plans include core
            features with flexible pricing based on your needs.
          </p>

          {/* Currency Toggle */}
          <div className="inline-flex items-center gap-2 sm:gap-3 bg-white/5 backdrop-blur-sm border border-white/10 rounded-full p-1.5">
            <button
              onClick={toggleCurrency}
              className={`px-4 sm:px-6 py-2 rounded-full font-semibold transition-all text-sm sm:text-base min-h-[44px] ${
                currency === "USD"
                  ? "bg-[#FF6B35] text-white"
                  : "text-white/60 hover:text-white"
              }`}
              disabled={isLoading}
            >
              USD ($)
            </button>
            <button
              onClick={toggleCurrency}
              className={`px-4 sm:px-6 py-2 rounded-full font-semibold transition-all text-sm sm:text-base min-h-[44px] ${
                currency === "INR"
                  ? "bg-[#FF6B35] text-white"
                  : "text-white/60 hover:text-white"
              }`}
              disabled={isLoading}
            >
              INR (₹)
            </button>
          </div>

          {!isLoading && (
            <p className="text-white/50 text-sm mt-4 flex items-center justify-center gap-2 px-4">
              <Globe className="w-4 h-4 flex-shrink-0" />
              <span>
                Showing prices in{" "}
                {currency === "INR" ? "Indian Rupees" : "US Dollars"}
              </span>
            </p>
          )}
        </div>

        {/* Pricing Tiers */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto mb-16 sm:mb-20">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6 sm:p-8 animate-pulse"
              >
                <div className="h-8 bg-white/10 rounded mb-4" />
                <div className="h-4 bg-white/10 rounded mb-6" />
                <div className="h-12 bg-white/10 rounded mb-6" />
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map((j) => (
                    <div key={j} className="h-4 bg-white/10 rounded" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 max-w-6xl mx-auto mb-16 sm:mb-20">
            {pricingTiers.map((tier) => (
              <PricingTier
                key={tier.id}
                name={tier.name}
                description={tier.description}
                price={tier.price}
                currency={tier.currency}
                features={tier.features}
                highlighted={tier.highlighted}
                ctaText={tier.ctaText}
                ctaHref={tier.price === "Custom" ? "/contact" : "/contact"}
              />
            ))}
          </div>
        )}

        {/* Features Comparison */}
        <div className="max-w-6xl mx-auto mb-16 sm:mb-20">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 sm:mb-12 px-4">
            All Plans Include
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6">
              <div className="bg-[#4ECDC4]/10 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                <Check className="w-6 h-6 text-[#4ECDC4]" />
              </div>
              <h3 className="text-white font-semibold mb-2">HIPAA Compliant</h3>
              <p className="text-white/60 text-sm">
                Full HIPAA compliance with encrypted data storage and secure
                access controls.
              </p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6">
              <div className="bg-[#4ECDC4]/10 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                <Check className="w-6 h-6 text-[#4ECDC4]" />
              </div>
              <h3 className="text-white font-semibold mb-2">
                99.9% Uptime SLA
              </h3>
              <p className="text-white/60 text-sm">
                Guaranteed uptime with redundant infrastructure and 24/7
                monitoring.
              </p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 sm:col-span-2 lg:col-span-1">
              <div className="bg-[#4ECDC4]/10 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                <Check className="w-6 h-6 text-[#4ECDC4]" />
              </div>
              <h3 className="text-white font-semibold mb-2">Regular Updates</h3>
              <p className="text-white/60 text-sm">
                Continuous platform improvements and new features at no extra
                cost.
              </p>
            </div>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-3xl mx-auto mb-16 sm:mb-20">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-8 sm:mb-12 px-4">
            Frequently Asked Questions
          </h2>
          <div className="space-y-4 sm:space-y-6">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 sm:p-6 hover:bg-white/10 transition-all"
              >
                <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">
                  {faq.question}
                </h3>
                <p className="text-white/70 text-sm">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Demo Request Section */}
        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-6 sm:mb-8 px-4">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
              Ready to Get Started?
            </h2>
            <p className="text-white/70 text-sm sm:text-base">
              Schedule a demo to see HealthAI in action and get a custom quote
              for your organization.
            </p>
          </div>
          <LeadCaptureForm
            variant="demo"
            title="Request a Demo"
            description="Fill out the form and we'll schedule a personalized demo for your team."
          />
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
