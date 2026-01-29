import { Metadata } from "next";
import { Navigation, Footer, LeadCaptureForm } from "@/components/marketing";
import { Mail, Phone, MapPin, MessageCircle, Clock } from "lucide-react";
import { pageMetadata } from "@/lib/metadata";
import {
  BreadcrumbSchema,
  breadcrumbConfigs,
} from "@/components/structured-data";

export const metadata: Metadata = pageMetadata.contact;

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Structured Data */}
      <BreadcrumbSchema items={breadcrumbConfigs.contact} />

      {/* Navigation */}
      <Navigation sticky={true} transparent={false} />

      {/* Contact Header */}
      <div className="container mx-auto px-4 py-12 sm:py-16 md:py-20">
        <div className="text-center mb-12 sm:mb-16">
          <h1 className="text-4xl sm:text-5xl font-bold text-white mb-4 px-4">
            Get in Touch
          </h1>
          <p className="text-lg sm:text-xl text-white/70 max-w-2xl mx-auto px-4">
            Ready to transform your healthcare organization? Contact our team to
            schedule a demo or learn more about HealthAI.
          </p>
        </div>

        {/* Contact Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12 max-w-6xl mx-auto">
          {/* Contact Information */}
          <div className="space-y-6 sm:space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4 sm:mb-6">
                Contact Information
              </h2>
              <p className="text-white/70 mb-6 sm:mb-8 text-sm sm:text-base">
                Fill out the form and our team will get back to you within 24
                hours.
              </p>
            </div>

            {/* Contact Methods */}
            <div className="space-y-4 sm:space-y-6">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="bg-[#FF6B35]/10 p-3 rounded-lg flex-shrink-0">
                  <Mail className="h-5 w-5 sm:h-6 sm:w-6 text-[#FF6B35]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold mb-1 text-sm sm:text-base">
                    Email
                  </h3>
                  <p className="text-white/70 text-sm break-words">
                    sales@healthai.example.com
                  </p>
                  <p className="text-white/50 text-xs sm:text-sm mt-1">
                    We'll respond within 24 hours
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 sm:gap-4">
                <div className="bg-[#FF6B35]/10 p-3 rounded-lg flex-shrink-0">
                  <Phone className="h-5 w-5 sm:h-6 sm:w-6 text-[#FF6B35]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold mb-1 text-sm sm:text-base">
                    Phone
                  </h3>
                  <p className="text-white/70 text-sm">+1 (555) 123-4567</p>
                  <p className="text-white/50 text-xs sm:text-sm mt-1">
                    Mon-Fri 9am-6pm EST
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 sm:gap-4">
                <div className="bg-[#FF6B35]/10 p-3 rounded-lg flex-shrink-0">
                  <MapPin className="h-5 w-5 sm:h-6 sm:w-6 text-[#FF6B35]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold mb-1 text-sm sm:text-base">
                    Office
                  </h3>
                  <p className="text-white/70 text-sm">
                    123 Healthcare Drive
                    <br />
                    Suite 100
                    <br />
                    San Francisco, CA 94102
                  </p>
                </div>
              </div>

              {/* Live Chat - Conditional */}
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="bg-[#4ECDC4]/10 p-3 rounded-lg flex-shrink-0">
                  <MessageCircle className="h-5 w-5 sm:h-6 sm:w-6 text-[#4ECDC4]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold mb-1 text-sm sm:text-base">
                    Live Chat
                  </h3>
                  <p className="text-white/70 text-sm">
                    Available during business hours
                  </p>
                  <p className="text-white/50 text-xs sm:text-sm mt-1">
                    Mon-Fri 9am-6pm EST
                  </p>
                </div>
              </div>

              {/* Response Times */}
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="bg-[#4ECDC4]/10 p-3 rounded-lg flex-shrink-0">
                  <Clock className="h-5 w-5 sm:h-6 sm:w-6 text-[#4ECDC4]" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-white font-semibold mb-1 text-sm sm:text-base">
                    Response Times
                  </h3>
                  <p className="text-white/70 text-sm">
                    Email: Within 24 hours
                  </p>
                  <p className="text-white/70 text-sm">
                    Phone: Immediate during business hours
                  </p>
                  <p className="text-white/70 text-sm">
                    Live Chat: Instant response
                  </p>
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-5 sm:p-6 mt-6 sm:mt-8">
              <h3 className="text-white font-semibold mb-3 text-sm sm:text-base">
                What to Expect
              </h3>
              <ul className="space-y-2 text-white/70 text-sm">
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1 flex-shrink-0">✓</span>
                  <span>Personalized demo tailored to your organization</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1 flex-shrink-0">✓</span>
                  <span>Discussion of your specific needs and challenges</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1 flex-shrink-0">✓</span>
                  <span>Custom pricing and implementation timeline</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1 flex-shrink-0">✓</span>
                  <span>No obligation or pressure to commit</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Contact Form */}
          <div>
            <LeadCaptureForm
              variant="contact"
              title="Send us a message"
              description="Fill out the form below and we'll get back to you as soon as possible."
            />
          </div>
        </div>

        {/* Map Section */}
        <div className="mt-12 sm:mt-16 max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white mb-6 text-center px-4">
            Visit Our Office
          </h2>
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl overflow-hidden">
            {/* Map Placeholder - Replace with actual map integration (Google Maps, Mapbox, etc.) */}
            <div className="relative w-full h-64 sm:h-80 md:h-96 bg-gradient-to-br from-[#1E3A5F] to-[#2A4A6F] flex items-center justify-center p-4">
              <div className="text-center">
                <MapPin className="h-12 w-12 sm:h-16 sm:w-16 text-[#FF6B35] mx-auto mb-4" />
                <p className="text-white/70 text-base sm:text-lg">
                  123 Healthcare Drive, Suite 100
                  <br />
                  San Francisco, CA 94102
                </p>
                <p className="text-white/50 text-xs sm:text-sm mt-4">
                  Map integration available - Add Google Maps or Mapbox API key
                </p>
              </div>
            </div>
          </div>

          {/* Directions Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mt-6 sm:mt-8">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 sm:p-6">
              <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">
                By Car
              </h3>
              <p className="text-white/70 text-sm">
                Free parking available in the building garage. Enter from
                Healthcare Drive.
              </p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 sm:p-6">
              <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">
                Public Transit
              </h3>
              <p className="text-white/70 text-sm">
                Accessible via BART and Muni. Closest station: Civic Center (5
                min walk).
              </p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-5 sm:p-6 sm:col-span-2 lg:col-span-1">
              <h3 className="text-white font-semibold mb-2 text-sm sm:text-base">
                Office Hours
              </h3>
              <p className="text-white/70 text-sm">
                Monday - Friday: 9:00 AM - 6:00 PM
                <br />
                Saturday - Sunday: Closed
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
