import { Metadata } from "next";
import { Navigation, Footer, TeamMember } from "@/components/marketing";
import { Award, MapPin, Calendar, Shield, Users, Target } from "lucide-react";
import { pageMetadata } from "@/lib/metadata";
import {
  BreadcrumbSchema,
  breadcrumbConfigs,
} from "@/components/structured-data";

export const metadata: Metadata = pageMetadata.about;

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-[#1E3A5F] via-[#2A4A6F] to-[#1E3A5F]">
      {/* Structured Data */}
      <BreadcrumbSchema items={breadcrumbConfigs.about} />

      {/* Navigation */}
      <Navigation sticky={true} transparent={false} />

      {/* About Header */}
      <div className="container mx-auto px-4 py-20">
        <div className="text-center mb-16">
          <h1 className="text-5xl font-bold text-white mb-4">About HealthAI</h1>
          <p className="text-xl text-white/70 max-w-3xl mx-auto">
            Transforming healthcare delivery through innovative AI-powered
            technology and unified care management.
          </p>
        </div>

        {/* Company Information */}
        <div className="max-w-6xl mx-auto mb-20">
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
              <Calendar className="h-8 w-8 text-[#FF6B35] mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-1">Founded</h3>
              <p className="text-white/70">2019</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
              <MapPin className="h-8 w-8 text-[#FF6B35] mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-1">Location</h3>
              <p className="text-white/70">San Francisco, CA</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
              <Users className="h-8 w-8 text-[#FF6B35] mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-1">Team Size</h3>
              <p className="text-white/70">50+ Professionals</p>
            </div>
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-xl p-6 text-center">
              <Award className="h-8 w-8 text-[#FF6B35] mx-auto mb-3" />
              <h3 className="text-white font-semibold mb-1">Customers</h3>
              <p className="text-white/70">100+ Organizations</p>
            </div>
          </div>

          {/* Mission, Vision, Values */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
              <div className="bg-[#FF6B35]/10 p-3 rounded-lg w-fit mb-4">
                <Target className="h-8 w-8 text-[#FF6B35]" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">
                Our Mission
              </h2>
              <p className="text-white/70 leading-relaxed">
                To empower healthcare organizations with cutting-edge AI
                technology that improves patient outcomes, streamlines
                operations, and makes quality healthcare accessible to everyone.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
              <div className="bg-[#4ECDC4]/10 p-3 rounded-lg w-fit mb-4">
                <Award className="h-8 w-8 text-[#4ECDC4]" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">Our Vision</h2>
              <p className="text-white/70 leading-relaxed">
                To become the world's most trusted healthcare technology
                platform, enabling seamless care coordination and data-driven
                decision making across the entire healthcare ecosystem.
              </p>
            </div>

            <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
              <div className="bg-[#FF6B35]/10 p-3 rounded-lg w-fit mb-4">
                <Shield className="h-8 w-8 text-[#FF6B35]" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-4">Our Values</h2>
              <ul className="space-y-2 text-white/70">
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1">✓</span>
                  <span>Patient-first approach</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1">✓</span>
                  <span>Innovation & excellence</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1">✓</span>
                  <span>Data security & privacy</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-[#4ECDC4] mt-1">✓</span>
                  <span>Continuous improvement</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Company Story */}
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 mb-16">
            <h2 className="text-3xl font-bold text-white mb-6">Our Story</h2>
            <div className="space-y-4 text-white/70 leading-relaxed">
              <p>
                Founded in 2019 by Zenius IT Services, HealthAI was born from a
                simple observation: healthcare organizations were struggling
                with fragmented systems, inefficient workflows, and limited
                access to actionable insights.
              </p>
              <p>
                We set out to build a unified platform that would bring together
                EHR/EMR, telehealth, diagnostic integration, pharmacy
                management, and AI-powered intelligence into a single, cohesive
                ecosystem. Our goal was to eliminate the complexity and enable
                healthcare providers to focus on what matters most: delivering
                exceptional patient care.
              </p>
              <p>
                Today, HealthAI serves over 100 healthcare organizations, from
                small clinics to large hospital networks, helping them improve
                patient outcomes, reduce operational costs, and scale their
                services efficiently. Our platform processes millions of patient
                interactions annually and continues to evolve with the latest
                advances in AI and healthcare technology.
              </p>
            </div>
          </div>

          {/* Certifications & Compliance */}
          <div className="bg-gradient-to-r from-[#FF6B35]/10 to-[#4ECDC4]/10 backdrop-blur-sm border border-white/10 rounded-2xl p-8">
            <h2 className="text-3xl font-bold text-white mb-6 text-center">
              Certifications & Compliance
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="bg-white/10 p-4 rounded-lg w-fit mx-auto mb-3">
                  <Shield className="h-12 w-12 text-[#FF6B35]" />
                </div>
                <h3 className="text-white font-semibold mb-2">
                  HIPAA Compliant
                </h3>
                <p className="text-white/70 text-sm">
                  Full compliance with HIPAA regulations for patient data
                  protection and privacy.
                </p>
              </div>
              <div className="text-center">
                <div className="bg-white/10 p-4 rounded-lg w-fit mx-auto mb-3">
                  <Shield className="h-12 w-12 text-[#4ECDC4]" />
                </div>
                <h3 className="text-white font-semibold mb-2">
                  GDPR Compliant
                </h3>
                <p className="text-white/70 text-sm">
                  Adherence to GDPR standards for data protection and user
                  privacy rights.
                </p>
              </div>
              <div className="text-center">
                <div className="bg-white/10 p-4 rounded-lg w-fit mx-auto mb-3">
                  <Award className="h-12 w-12 text-[#FF6B35]" />
                </div>
                <h3 className="text-white font-semibold mb-2">ISO 27001</h3>
                <p className="text-white/70 text-sm">
                  Certified information security management system for data
                  protection.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Team Section */}
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-white mb-4">
              Meet Our Team
            </h2>
            <p className="text-xl text-white/70 max-w-2xl mx-auto">
              Our leadership team brings decades of experience in healthcare,
              technology, and innovation.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <TeamMember
              name="Vijender Jain"
              role="Chief Executive Officer"
              bio="Former healthcare executive with 20+ years of experience in hospital administration and healthcare technology. Led digital transformation initiatives at major healthcare systems."
              photo="/team/sarah-johnson.jpg"
              // eslint-disable-next-line no-restricted-syntax
              linkedin="https://linkedin.com/in/vijay8783"
            />
            <TeamMember
              name="Michael Chen"
              role="Chief Technology Officer"
              bio="AI and machine learning expert with a PhD in Computer Science. Previously led engineering teams at leading healthcare tech companies. Passionate about applying AI to healthcare challenges."
              photo="/team/michael-chen.jpg"
              // eslint-disable-next-line no-restricted-syntax
              linkedin="https://linkedin.com/in/michael-chen"
            />
            <TeamMember
              name="Dr. Priya Patel"
              role="Chief Medical Officer"
              bio="Board-certified physician with expertise in internal medicine and healthcare informatics. Advocates for technology that enhances clinical decision-making and patient care."
              photo="/team/priya-patel.jpg"
              // eslint-disable-next-line no-restricted-syntax
              linkedin="https://linkedin.com/in/priya-patel"
            />
            <TeamMember
              name="James Rodriguez"
              role="VP of Product"
              bio="Product leader with extensive experience building healthcare software. Focuses on user-centered design and creating intuitive solutions for complex healthcare workflows."
              photo="/team/james-rodriguez.jpg"
              // eslint-disable-next-line no-restricted-syntax
              linkedin="https://linkedin.com/in/james-rodriguez"
            />
            <TeamMember
              name="Emily Thompson"
              role="VP of Customer Success"
              bio="Healthcare operations specialist dedicated to ensuring customer success. Works closely with healthcare organizations to optimize their use of the HealthAI platform."
              photo="/team/emily-thompson.jpg"
              // eslint-disable-next-line no-restricted-syntax
              linkedin="https://linkedin.com/in/emily-thompson"
            />
            <TeamMember
              name="David Kim"
              role="VP of Engineering"
              bio="Software architect with deep expertise in scalable healthcare systems. Leads the engineering team in building robust, secure, and performant solutions."
              photo="/team/david-kim.jpg"
              // eslint-disable-next-line no-restricted-syntax
              linkedin="https://linkedin.com/in/david-kim"
            />
          </div>
        </div>

        {/* Join Us Section */}
        <div className="max-w-4xl mx-auto mt-20">
          <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-12 text-center">
            <h2 className="text-3xl font-bold text-white mb-4">
              Join Our Mission
            </h2>
            <p className="text-white/70 text-lg mb-8">
              We're always looking for talented individuals who are passionate
              about transforming healthcare.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="/contact"
                className="bg-[#FF6B35] text-white px-8 py-3 rounded-lg font-semibold hover:bg-[#E55A2B] transition-colors shadow-lg"
              >
                View Open Positions
              </a>
              <a
                href="/contact"
                className="bg-transparent text-white px-8 py-3 rounded-lg font-semibold hover:bg-white/10 transition-colors border-2 border-white/30 hover:border-white/50"
              >
                Contact Us
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <Footer />
    </div>
  );
}
