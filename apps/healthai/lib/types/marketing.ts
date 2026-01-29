// Marketing page types

export interface Feature {
  id: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  link?: string;
}

export interface DetailedFeature {
  id: string;
  title: string;
  description: string;
  benefits: string[];
  screenshot?: string;
  demoVideo?: string;
  useCases: string[];
}

export interface FeatureCategory {
  category: string;
  features: DetailedFeature[];
  icon: React.ReactNode;
}

export interface TestimonialData {
  quote: string;
  author: string;
  role: string;
  organization: string;
  photo?: string;
  organizationLogo?: string;
}

export interface PricingTier {
  id: string;
  name: string;
  description: string;
  price: string | "Custom";
  billingPeriod: "monthly" | "annual" | "custom";
  features: string[];
  highlighted: boolean;
  ctaText: string;
  ctaAction: "signup" | "contact" | "demo";
}

export interface Resource {
  id: string;
  type: "blog" | "whitepaper" | "case_study" | "guide";
  title: string;
  description: string;
  author: string;
  publishedDate: string;
  readTime: string;
  category: string;
  thumbnail: string;
  downloadUrl?: string;
  requiresEmail: boolean;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
  photo: string;
  linkedin?: string;
}

export interface CompanyInfo {
  mission: string;
  vision: string;
  values: string[];
  founded: string;
  location: string;
  certifications: string[];
}
