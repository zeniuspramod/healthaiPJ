# Design Document

## Overview

This design document outlines the architecture and implementation approach for transforming the auth-gateway portal into a world-class marketing and lead generation website for the HealthAI platform. The enhanced portal will serve as the public-facing entry point where potential healthcare organizations can learn about the platform, explore features, view pricing, and register their interest through lead capture forms.

### Key Design Principles

1. **Preserve Existing Functionality**: All existing authentication flows (login, signup, password reset, MFA) must remain functional
2. **Maintain Brand Identity**: Continue using the established color scheme (#FF6B35 orange, #1E3A5F dark blue, #4ECDC4 teal)
3. **Marketing-First Approach**: Design optimized for lead generation and conversion
4. **Performance-Oriented**: Fast loading times and excellent SEO for discoverability
5. **Mobile-First**: Responsive design that works seamlessly across all devices
6. **Modular Architecture**: Component-based design for easy maintenance and updates

### Design Goals

- Transform the basic landing page into a comprehensive marketing website
- Integrate lead capture forms with the super-admin portal's lead management system
- Showcase platform features with compelling visuals and demonstrations
- Provide clear pricing information and call-to-action buttons
- Maintain existing authentication gateway functionality
- Achieve excellent performance metrics (PageSpeed 85+ mobile, 90+ desktop)
- Implement comprehensive SEO for organic discovery

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Auth-Gateway Portal                       │
│                  (Next.js 16 Application)                    │
├─────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────────┐         ┌──────────────────┐          │
│  │  Marketing Pages │         │  Auth Pages      │          │
│  │  - Homepage      │         │  - Login         │          │
│  │  - Features      │         │  - Signup        │          │
│  │  - Pricing       │         │  - Reset Pass    │          │
│  │  - About         │         │  - Forgot Pass   │          │
│  │  - Contact       │         │  - Activation    │          │
│  │  - Resources     │         │  - MFA Verify    │          │
│  └──────────────────┘         └──────────────────┘          │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Shared Components                        │   │
│  │  - Header/Navigation  - Footer  - Forms              │   │
│  │  - Feature Cards      - CTAs    - Testimonials       │   │
│  └──────────────────────────────────────────────────────┘   │
│                                                               │
└─────────────────────────────────────────────────────────────┘
                            │
                            ├──────────────────────────────────┐
                            │                                  │
                    ┌───────▼────────┐              ┌─────────▼────────┐
                    │  Lead Capture  │              │  Authentication  │
                    │     API        │              │      API         │
                    └───────┬────────┘              └─────────┬────────┘
                            │                                  │
                    ┌───────▼────────┐              ┌─────────▼────────┐
                    │  Super-Admin   │              │  Session Manager │
                    │  Lead System   │              │  Portal Router   │
                    └────────────────┘              └──────────────────┘
                                                             │
                                        ┌────────────────────┼────────────────────┐
                                        │                    │                    │
                                ┌───────▼────────┐  ┌───────▼────────┐  ┌───────▼────────┐
                                │  Super-Admin   │  │  Tenant Portal │  │  Patient Portal│
                                │    Portal      │  │  (Hospital)    │  │                │
                                └────────────────┘  └────────────────┘  └────────────────┘
                                                             │
                                                    ┌────────▼────────┐
                                                    │  Diagnostic     │
                                                    │  Center Portal  │
                                                    └─────────────────┘
```

### Technology Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with existing color scheme
- **UI Components**: @healthai/ui (shadcn/ui based)
- **Forms**: React Hook Form + Zod validation
- **Icons**: Lucide React
- **Analytics**: Google Analytics / Plausible
- **SEO**: Next.js built-in SEO features
- **Email**: Existing email service integration
- **Database**: @healthai/database (Prisma)
- **Services**: @healthai/services

## Components and Interfaces

### Page Components

#### 1. Enhanced Homepage (`app/page.tsx`)

**Purpose**: Main landing page showcasing platform value proposition and driving conversions

**Structure**:

```typescript
interface HomePageProps {}

interface HeroSectionProps {
  title: string;
  subtitle: string;
  ctaButtons: CTAButton[];
  backgroundImage?: string;
}

interface FeaturesSectionProps {
  features: Feature[];
  sectionTitle: string;
  sectionSubtitle: string;
}

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

interface CTASectionProps {
  title: string;
  description: string;
  primaryCTA: CTAButton;
  secondaryCTA?: CTAButton;
}
```

**Key Sections**:

- Hero section with value proposition and primary CTA
- Trust indicators (client logos, certifications)
- Features overview with icons and descriptions
- Platform capabilities showcase
- Customer testimonials
- Pricing teaser with CTA
- Final conversion section

#### 2. Features Page (`app/features/page.tsx`)

**Purpose**: Comprehensive showcase of platform capabilities

**Structure**:

```typescript
interface FeaturesPageProps {}

interface FeatureCategoryProps {
  category: string;
  features: DetailedFeature[];
  icon: React.ReactNode;
}

interface DetailedFeature {
  id: string;
  title: string;
  description: string;
  benefits: string[];
  screenshot?: string;
  demoVideo?: string;
  useCases: string[];
}
```

**Feature Categories**:

- EHR/EMR System
- Telehealth Platform
- AI Appointment Intelligence
- Virtual Voice Agents
- Communication Stack
- Diagnostic Center Integration
- Pharmacy Management
- Specialty Practice Support
- Analytics & Reporting

#### 3. Pricing Page (`app/pricing/page.tsx`)

**Purpose**: Display pricing tiers and drive demo requests

**Structure**:

```typescript
interface PricingPageProps {}

interface PricingTier {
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

interface PricingFAQ {
  question: string;
  answer: string;
}
```

**Pricing Tiers** (Example):

- Starter (Small Clinics)
- Professional (Medium Practices)
- Enterprise (Hospitals/Large Organizations)
- Custom (Diagnostic Centers/Specialty Practices)

#### 4. Contact Page (`app/contact/page.tsx`)

**Purpose**: Provide multiple contact methods and lead capture

**Structure**:

```typescript
interface ContactPageProps {}

interface ContactForm {
  name: string;
  email: string;
  phone: string;
  organizationType:
    | "hospital"
    | "clinic"
    | "diagnostic_center"
    | "specialty_practice";
  organizationName: string;
  message: string;
  preferredContactMethod: "email" | "phone" | "whatsapp";
}

interface ContactInfo {
  type: "email" | "phone" | "address";
  value: string;
  label: string;
}
```

#### 5. About Page (`app/about/page.tsx`)

**Purpose**: Build trust through company information and team

**Structure**:

```typescript
interface AboutPageProps {}

interface TeamMember {
  name: string;
  role: string;
  bio: string;
  photo: string;
  linkedin?: string;
}

interface CompanyInfo {
  mission: string;
  vision: string;
  values: string[];
  founded: string;
  location: string;
  certifications: string[];
}
```

#### 6. Resources Page (`app/resources/page.tsx`)

**Purpose**: Provide educational content and capture leads

**Structure**:

```typescript
interface ResourcesPageProps {}

interface Resource {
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
```

### Shared Components

#### Navigation Component (`components/Navigation.tsx`)

**Purpose**: Main navigation header with responsive menu

**Structure**:

```typescript
interface NavigationProps {
  transparent?: boolean;
  sticky?: boolean;
}

interface NavLink {
  label: string;
  href: string;
  children?: NavLink[];
}

interface NavCTA {
  label: string;
  href: string;
  variant: "primary" | "secondary";
}
```

**Features**:

- Logo with link to homepage
- Main navigation links (Features, Pricing, About, Resources, Contact)
- Sign In button (existing functionality)
- Mobile hamburger menu
- Sticky header on scroll
- Transparent variant for hero sections

#### Footer Component (`components/Footer.tsx`)

**Purpose**: Site-wide footer with links and information

**Structure**:

```typescript
interface FooterProps {}

interface FooterSection {
  title: string;
  links: FooterLink[];
}

interface FooterLink {
  label: string;
  href: string;
  external?: boolean;
}

interface SocialLink {
  platform: "linkedin" | "twitter" | "facebook" | "youtube";
  url: string;
}
```

**Sections**:

- Product (Features, Pricing, Demo)
- Company (About, Careers, Contact)
- Resources (Blog, Case Studies, Documentation)
- Legal (Privacy Policy, Terms of Service)
- Social media links
- Newsletter subscription

#### Lead Capture Form Component (`components/LeadCaptureForm.tsx`)

**Purpose**: Reusable form for capturing leads

**Structure**:

```typescript
interface LeadCaptureFormProps {
  variant: "demo" | "contact" | "newsletter" | "download";
  title?: string;
  description?: string;
  onSuccess?: () => void;
}

interface LeadFormData {
  name: string;
  email: string;
  phone?: string;
  organizationType?: string;
  organizationName?: string;
  message?: string;
}

interface LeadSubmissionResponse {
  success: boolean;
  leadId?: string;
  error?: string;
}
```

**Features**:

- Form validation with Zod
- CAPTCHA integration
- Loading states
- Success/error messages
- Integration with super-admin lead system

#### Feature Card Component (`components/FeatureCard.tsx`)

**Purpose**: Reusable card for displaying features

**Structure**:

```typescript
interface FeatureCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  link?: string;
  variant?: "default" | "highlighted";
}
```

#### Testimonial Component (`components/Testimonial.tsx`)

**Purpose**: Display customer testimonials

**Structure**:

```typescript
interface TestimonialProps {
  quote: string;
  author: string;
  role: string;
  organization: string;
  photo?: string;
  organizationLogo?: string;
}
```

#### CTA Section Component (`components/CTASection.tsx`)

**Purpose**: Reusable call-to-action sections

**Structure**:

```typescript
interface CTASectionProps {
  title: string;
  description: string;
  primaryButton: {
    text: string;
    href: string;
    onClick?: () => void;
  };
  secondaryButton?: {
    text: string;
    href: string;
  };
  variant?: "default" | "gradient" | "dark";
}
```

### API Routes

#### Lead Capture API (`app/api/leads/capture/route.ts`)

**Purpose**: Handle lead form submissions and forward to super-admin portal

**Endpoint**: `POST /api/leads/capture`

**Request**:

```typescript
interface LeadCaptureRequest {
  name: string;
  email: string;
  phone?: string;
  organizationType?: string;
  organizationName?: string;
  message?: string;
  source: string; // 'demo', 'contact', 'pricing', etc.
  utmParams?: {
    source?: string;
    medium?: string;
    campaign?: string;
  };
}
```

**Response**:

```typescript
interface LeadCaptureResponse {
  success: boolean;
  leadId?: string;
  error?: string;
}
```

**Implementation**:

1. Validate request data
2. Check for duplicate leads (by email)
3. Create lead record in database
4. Send lead to super-admin portal API
5. Send confirmation email to lead
6. Send notification to sales team
7. Return success response

#### Newsletter Subscription API (`app/api/newsletter/subscribe/route.ts`)

**Purpose**: Handle newsletter subscriptions

**Endpoint**: `POST /api/newsletter/subscribe`

**Request**:

```typescript
interface NewsletterSubscribeRequest {
  email: string;
  name?: string;
}
```

**Response**:

```typescript
interface NewsletterSubscribeResponse {
  success: boolean;
  error?: string;
}
```

## Data Models

### Lead Model

```typescript
interface Lead {
  id: string;
  name: string;
  email: string;
  phone?: string;
  organizationType?:
    | "hospital"
    | "clinic"
    | "diagnostic_center"
    | "specialty_practice"
    | "other";
  organizationName?: string;
  message?: string;
  source: string; // 'demo', 'contact', 'pricing', 'download', etc.
  status: "new" | "contacted" | "qualified" | "converted" | "lost";
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  createdAt: Date;
  updatedAt: Date;
}
```

### Newsletter Subscription Model

```typescript
interface NewsletterSubscription {
  id: string;
  email: string;
  name?: string;
  status: "active" | "unsubscribed";
  subscribedAt: Date;
  unsubscribedAt?: Date;
}
```

### Resource Download Model

```typescript
interface ResourceDownload {
  id: string;
  resourceId: string;
  email: string;
  name?: string;
  downloadedAt: Date;
}
```

### Analytics Event Model

```typescript
interface AnalyticsEvent {
  id: string;
  eventType:
    | "page_view"
    | "button_click"
    | "form_submit"
    | "video_play"
    | "demo_request";
  eventData: Record<string, any>;
  sessionId: string;
  userId?: string;
  timestamp: Date;
}
```

## Design System

### Color Palette (Existing)

```typescript
const colors = {
  // Primary Brand Colors
  orange: "#FF6B35", // Primary CTA, highlights
  darkBlue: "#1E3A5F", // Primary background, headers
  teal: "#4ECDC4", // Secondary accents, links

  // Supporting Colors
  lightBlue: "#2A4A6F", // Gradient variations
  white: "#FFFFFF", // Text on dark backgrounds

  // Semantic Colors
  success: "#10B981", // Success messages
  error: "#EF4444", // Error messages
  warning: "#F59E0B", // Warning messages
  info: "#3B82F6", // Info messages

  // Neutral Colors
  gray: {
    50: "#F9FAFB",
    100: "#F3F4F6",
    200: "#E5E7EB",
    300: "#D1D5DB",
    400: "#9CA3AF",
    500: "#6B7280",
    600: "#4B5563",
    700: "#374151",
    800: "#1F2937",
    900: "#111827",
  },
};
```

### Typography

```typescript
const typography = {
  // Font Families
  fontFamily: {
    sans: ["Inter", "system-ui", "sans-serif"],
    mono: ["Fira Code", "monospace"],
  },

  // Font Sizes
  fontSize: {
    xs: "0.75rem", // 12px
    sm: "0.875rem", // 14px
    base: "1rem", // 16px
    lg: "1.125rem", // 18px
    xl: "1.25rem", // 20px
    "2xl": "1.5rem", // 24px
    "3xl": "1.875rem", // 30px
    "4xl": "2.25rem", // 36px
    "5xl": "3rem", // 48px
    "6xl": "3.75rem", // 60px
    "7xl": "4.5rem", // 72px
  },

  // Font Weights
  fontWeight: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },

  // Line Heights
  lineHeight: {
    tight: 1.25,
    normal: 1.5,
    relaxed: 1.75,
  },
};
```

### Spacing

```typescript
const spacing = {
  0: "0",
  1: "0.25rem", // 4px
  2: "0.5rem", // 8px
  3: "0.75rem", // 12px
  4: "1rem", // 16px
  5: "1.25rem", // 20px
  6: "1.5rem", // 24px
  8: "2rem", // 32px
  10: "2.5rem", // 40px
  12: "3rem", // 48px
  16: "4rem", // 64px
  20: "5rem", // 80px
  24: "6rem", // 96px
  32: "8rem", // 128px
};
```

### Component Variants

#### Button Variants

```typescript
const buttonVariants = {
  primary: {
    bg: colors.orange,
    hover: "#E55A2B",
    text: colors.white,
    className: "bg-[#FF6B35] hover:bg-[#E55A2B] text-white font-bold",
  },
  secondary: {
    bg: colors.teal,
    hover: "#3DB8AE",
    text: colors.white,
    className: "bg-[#4ECDC4] hover:bg-[#3DB8AE] text-white font-medium",
  },
  outline: {
    border: colors.orange,
    text: colors.orange,
    hover: colors.orange + "10",
    className: "border-2 border-[#FF6B35] text-[#FF6B35] hover:bg-[#FF6B35]/10",
  },
  ghost: {
    text: colors.white,
    hover: "rgba(255, 255, 255, 0.1)",
    className: "text-white hover:bg-white/10",
  },
};
```

#### Card Variants

```typescript
const cardVariants = {
  default: {
    bg: "rgba(255, 255, 255, 0.05)",
    border: "rgba(255, 255, 255, 0.1)",
    hover: "rgba(255, 255, 255, 0.1)",
    className: "bg-white/5 border border-white/10 hover:bg-white/10",
  },
  highlighted: {
    bg: "rgba(255, 107, 53, 0.1)",
    border: colors.orange,
    className: "bg-[#FF6B35]/10 border-2 border-[#FF6B35]",
  },
  solid: {
    bg: colors.white,
    text: colors.darkBlue,
    className: "bg-white text-[#1E3A5F]",
  },
};
```

### Layout Patterns

#### Container

```typescript
const containerSizes = {
  sm: "640px",
  md: "768px",
  lg: "1024px",
  xl: "1280px",
  "2xl": "1536px",
};

// Usage: max-w-7xl mx-auto px-4
```

#### Grid Layouts

```typescript
const gridPatterns = {
  features: "grid md:grid-cols-2 lg:grid-cols-3 gap-6",
  testimonials: "grid md:grid-cols-2 lg:grid-cols-3 gap-8",
  pricing: "grid md:grid-cols-2 lg:grid-cols-4 gap-6",
  resources: "grid md:grid-cols-2 lg:grid-cols-3 gap-8",
};
```

## Error Handling

### Form Validation Errors

```typescript
interface FormError {
  field: string;
  message: string;
  type: "required" | "invalid" | "min" | "max" | "pattern";
}

// Display inline below form fields
// Use red-400 color for error text
// Show error icon (AlertCircle from lucide-react)
```

### API Errors

```typescript
interface APIError {
  code: string;
  message: string;
  details?: Record<string, any>;
}

// Common error codes:
// - VALIDATION_ERROR: Invalid input data
// - DUPLICATE_LEAD: Email already exists
// - RATE_LIMIT_EXCEEDED: Too many requests
// - INTERNAL_ERROR: Server error
// - NETWORK_ERROR: Connection failed
```

### Error Display Strategy

1. **Form Errors**: Display inline below fields with red text and icon
2. **API Errors**: Display in toast notification or alert banner
3. **Network Errors**: Display retry button with error message
4. **404 Errors**: Custom 404 page with navigation back to home
5. **500 Errors**: Custom error page with support contact information

## Testing Strategy

### Unit Testing

**Tools**: Vitest, React Testing Library

**Coverage Areas**:

- Component rendering and props
- Form validation logic
- Utility functions
- API route handlers
- Data transformations

**Example Test Structure**:

```typescript
describe("LeadCaptureForm", () => {
  it("should validate required fields", () => {
    // Test validation
  });

  it("should submit form data successfully", async () => {
    // Test submission
  });

  it("should display error message on failure", async () => {
    // Test error handling
  });
});
```

### Integration Testing

**Tools**: Playwright or Cypress

**Coverage Areas**:

- End-to-end user flows
- Form submission to super-admin portal
- Navigation between pages
- Authentication flows
- Mobile responsiveness

**Example Test Scenarios**:

1. Visitor fills out demo request form → Lead appears in super-admin portal
2. User clicks Sign In → Redirected to login page → Authenticated → Routed to correct portal
3. Visitor navigates through features → Clicks pricing → Fills contact form
4. Mobile user browses site → Opens menu → Navigates to resources

### Performance Testing

**Tools**: Lighthouse, WebPageTest

**Metrics to Track**:

- First Contentful Paint (FCP) < 1.8s
- Largest Contentful Paint (LCP) < 2.5s
- Time to Interactive (TTI) < 3.8s
- Cumulative Layout Shift (CLS) < 0.1
- Total Blocking Time (TBT) < 300ms

### Accessibility Testing

**Tools**: axe DevTools, WAVE

**Coverage Areas**:

- Keyboard navigation
- Screen reader compatibility
- Color contrast ratios
- ARIA labels and roles
- Focus management
- Alt text for images

## Correctness Properties

_A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees._

### Property 1: Page Load Performance

_For any_ page in the portal, when accessed on a standard broadband connection, the initial render should complete within 2 seconds on desktop and within 3 seconds on mobile 4G connections.

**Validates: Requirements 1.7, 12.5**

### Property 2: CTA Button Interaction

_For any_ call-to-action button (Request Demo, Get Started, Contact Us), when clicked by a visitor, the portal should display the appropriate lead capture form or navigate to the correct page.

**Validates: Requirements 4.1**

### Property 3: Form Validation

_For any_ form submission with missing or invalid required fields, the form handler should reject the submission, display field-specific error messages, and preserve all entered data.

**Validates: Requirements 4.3, 4.9**

### Property 4: Lead Capture Integration

_For any_ successfully submitted lead form, the lead data should be transmitted to the super-admin portal's lead management system within 1 second and appear in the leads list.

**Validates: Requirements 4.4, 11.2**

### Property 5: Form Submission Performance

_For any_ form submission, the portal should complete the submission process (validation, transmission, response) within 3 seconds.

**Validates: Requirements 4.8**

### Property 6: Authentication Routing

_For any_ authenticated user, the authentication gateway should determine their role and redirect them to the correct portal (super-admin, tenant, diagnostic-center, or patient) based on their role assignment.

**Validates: Requirements 10.3**

### Property 7: Authentication Error Handling

_For any_ failed authentication attempt, the portal should display a clear error message, preserve the entered username/email, and allow the user to retry without page reload.

**Validates: Requirements 10.8**

### Property 8: Responsive Layout Rendering

_For any_ viewport width, the portal should render an appropriate layout: mobile-optimized for widths < 768px, tablet-optimized for 768px-1024px, and desktop layout for widths > 1024px.

**Validates: Requirements 12.1**

### Property 9: Semantic HTML Structure

_For any_ page in the portal, the HTML structure should follow proper heading hierarchy (single H1, H2s nested under H1, H3s nested under H2s) with no skipped levels.

**Validates: Requirements 13.1**

### Property 10: Analytics Event Tracking

_For any_ user interaction (page view, button click, form submission, video play), the analytics tracker should record the event with timestamp, event type, and relevant metadata.

**Validates: Requirements 14.1, 14.2**

### Property 11: Input Sanitization

_For any_ form input containing potentially malicious content (SQL injection patterns, XSS scripts, HTML tags), the portal should sanitize or reject the input before processing.

**Validates: Requirements 16.3**

### Property 12: Rate Limiting

_For any_ IP address, when more than 5 form submissions are attempted within a 1-hour window, the portal should block subsequent submissions and display a rate limit error message.

**Validates: Requirements 16.5**

### Property 13: Newsletter Integration

_For any_ newsletter subscription with a valid email address, the portal should add the email to the email marketing platform and send a confirmation email within 30 seconds.

**Validates: Requirements 17.1**

### Property 14: Keyboard Navigation

_For any_ interactive element (buttons, links, form fields, dropdowns), the element should be accessible via keyboard navigation (Tab, Enter, Space) and display visible focus indicators.

**Validates: Requirements 20.3**

### Property 15: Color Contrast Compliance

_For any_ text element on the portal, the color contrast ratio between text and background should be at least 4.5:1 for normal text and 3:1 for large text (18pt+ or 14pt+ bold).

**Validates: Requirements 20.4**

### Property 16: Feature Media Presence

_For any_ major feature displayed in the features section, the feature should include at least one type of supporting media (screenshot, demo video, or interactive walkthrough).

**Validates: Requirements 2.9**

## SEO Strategy

### On-Page SEO

**Meta Tags**:

```typescript
interface PageMeta {
  title: string; // 50-60 characters
  description: string; // 150-160 characters
  keywords: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogType: "website" | "article";
  twitterCard: "summary_large_image";
  canonical: string;
}
```

**Example Meta Tags**:

```html
<!-- Homepage -->
<title>
  HealthAI - AI-Powered Unified Care Platform for Hospitals & Clinics
</title>
<meta
  name="description"
  content="Transform your healthcare organization with HealthAI's comprehensive platform featuring EHR/EMR, telehealth, AI appointment management, and more."
/>

<!-- Features Page -->
<title>Features - Comprehensive Healthcare Platform | HealthAI</title>
<meta
  name="description"
  content="Explore HealthAI's powerful features: EHR/EMR, telehealth, AI voice agents, diagnostic integration, pharmacy management, and analytics."
/>

<!-- Pricing Page -->
<title>Pricing Plans - Affordable Healthcare Software | HealthAI</title>
<meta
  name="description"
  content="Flexible pricing for hospitals, clinics, and diagnostic centers. Start with our Starter plan or get custom enterprise pricing."
/>
```

### Structured Data

**Organization Schema**:

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Zenius IT Services - HealthAI",
  "url": "https://healthai.example.com",
  "logo": "https://healthai.example.com/logo.png",
  "description": "AI-powered unified care platform for healthcare organizations",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "...",
    "addressLocality": "...",
    "addressRegion": "...",
    "postalCode": "...",
    "addressCountry": "..."
  },
  "contactPoint": {
    "@type": "ContactPoint",
    "telephone": "+1-xxx-xxx-xxxx",
    "contactType": "sales",
    "email": "sales@healthai.example.com"
  }
}
```

**Product Schema**:

```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "name": "HealthAI Platform",
  "applicationCategory": "HealthApplication",
  "operatingSystem": "Web",
  "offers": {
    "@type": "AggregateOffer",
    "priceCurrency": "USD",
    "lowPrice": "99",
    "highPrice": "999"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.8",
    "reviewCount": "150"
  }
}
```

### Content Strategy

**Target Keywords**:

- Primary: "healthcare management software", "hospital management system", "EHR software"
- Secondary: "telehealth platform", "medical practice management", "diagnostic center software"
- Long-tail: "AI-powered appointment scheduling for hospitals", "integrated healthcare communication platform"

**Content Types**:

1. **Blog Posts**: Healthcare technology trends, best practices, case studies
2. **Whitepapers**: In-depth guides on healthcare digitization, compliance, ROI
3. **Case Studies**: Customer success stories with measurable outcomes
4. **Guides**: Implementation guides, feature tutorials, integration documentation

### Technical SEO

**Sitemap Structure**:

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://healthai.example.com/</loc>
    <lastmod>2024-01-01</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>https://healthai.example.com/features</loc>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>
  <!-- Additional URLs -->
</urlset>
```

**Robots.txt**:

```
User-agent: *
Allow: /
Disallow: /api/
Disallow: /login
Disallow: /reset-password
Disallow: /activate

Sitemap: https://healthai.example.com/sitemap.xml
```

## Performance Optimization

### Image Optimization

**Strategy**:

- Use Next.js Image component for automatic optimization
- Implement lazy loading for below-the-fold images
- Use WebP format with JPEG/PNG fallbacks
- Provide responsive images with srcset
- Compress images to < 200KB

**Implementation**:

```typescript
import Image from 'next/image'

<Image
  src="/feature-screenshot.png"
  alt="EHR Dashboard Screenshot"
  width={1200}
  height={800}
  quality={85}
  loading="lazy"
  placeholder="blur"
/>
```

### Code Splitting

**Strategy**:

- Use dynamic imports for heavy components
- Split routes automatically with Next.js App Router
- Lazy load non-critical components
- Defer loading of analytics and third-party scripts

**Implementation**:

```typescript
import dynamic from 'next/dynamic'

const DemoVideoPlayer = dynamic(() => import('@/components/DemoVideoPlayer'), {
  loading: () => <div>Loading video player...</div>,
  ssr: false
})
```

### Caching Strategy

**Static Assets**:

```typescript
// next.config.ts
const nextConfig = {
  images: {
    formats: ["image/webp", "image/avif"],
  },
  headers: async () => [
    {
      source: "/static/:path*",
      headers: [
        {
          key: "Cache-Control",
          value: "public, max-age=31536000, immutable",
        },
      ],
    },
  ],
};
```

**API Routes**:

- No caching for lead capture endpoints
- Cache static content (features, pricing) for 5 minutes
- Use stale-while-revalidate for testimonials and resources

### Bundle Size Optimization

**Targets**:

- Initial bundle < 200KB (gzipped)
- Total JavaScript < 500KB (gzipped)
- CSS < 50KB (gzipped)

**Techniques**:

- Tree shaking unused code
- Remove unused dependencies
- Use barrel exports carefully
- Analyze bundle with @next/bundle-analyzer

## Deployment Strategy

### Environment Configuration

**Environments**:

1. **Development**: Local development with hot reload
2. **Staging**: Pre-production testing environment
3. **Production**: Live public-facing website

**Environment Variables**:

```bash
# .env.example
NEXT_PUBLIC_SITE_URL=https://healthai.example.com
NEXT_PUBLIC_API_URL=https://api.healthai.example.com

# Super Admin Portal Integration
SUPER_ADMIN_API_URL=https://admin.healthai.example.com/api
SUPER_ADMIN_API_KEY=xxx

# Analytics
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
NEXT_PUBLIC_PLAUSIBLE_DOMAIN=healthai.example.com

# Email Service
EMAIL_SERVICE_API_KEY=xxx
EMAIL_FROM=noreply@healthai.example.com
SALES_EMAIL=sales@healthai.example.com

# Security
CAPTCHA_SITE_KEY=xxx
CAPTCHA_SECRET_KEY=xxx
RATE_LIMIT_MAX_REQUESTS=5
RATE_LIMIT_WINDOW_MS=3600000

# Database
DATABASE_URL=postgresql://...
```

### Build Process

**Build Steps**:

1. Install dependencies: `npm install`
2. Run linting: `npm run lint`
3. Run type checking: `tsc --noEmit`
4. Run tests: `npm test`
5. Build application: `npm run build`
6. Generate sitemap: `npm run generate-sitemap`

**Build Optimization**:

```json
// package.json
{
  "scripts": {
    "dev": "next dev -p 3004",
    "build": "next build",
    "start": "next start -p 3004",
    "lint": "eslint",
    "test": "vitest run",
    "test:watch": "vitest",
    "type-check": "tsc --noEmit",
    "generate-sitemap": "node scripts/generate-sitemap.js"
  }
}
```

### Deployment Pipeline

**CI/CD Workflow**:

```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: "20"
      - run: npm ci
      - run: npm run lint
      - run: npm run type-check
      - run: npm test
      - run: npm run build
      - name: Deploy to Vercel
        run: vercel --prod
        env:
          VERCEL_TOKEN: ${{ secrets.VERCEL_TOKEN }}
```

### Monitoring and Observability

**Metrics to Track**:

- Page load times (FCP, LCP, TTI)
- API response times
- Error rates
- Conversion rates (form submissions)
- Traffic sources and user behavior
- Core Web Vitals

**Tools**:

- Google Analytics for user behavior
- Sentry for error tracking
- Vercel Analytics for performance
- Uptime monitoring (UptimeRobot, Pingdom)

## Migration Strategy

### Preserving Existing Functionality

**Critical Paths to Maintain**:

1. `/login` - Login page and authentication flow
2. `/forgot-password` - Password reset flow
3. `/reset-password` - Password reset confirmation
4. `/activate` - Account activation
5. `/api/auth/*` - All authentication API routes

**Migration Approach**:

1. **Phase 1**: Create new marketing pages without touching auth pages
2. **Phase 2**: Update homepage with new design while keeping auth links
3. **Phase 3**: Add new features (pricing, resources, contact)
4. **Phase 4**: Integrate lead capture with super-admin portal
5. **Phase 5**: Add analytics and SEO optimizations

### Backward Compatibility

**Ensure**:

- All existing routes continue to work
- Authentication flows remain unchanged
- Session management stays intact
- Portal routing logic preserved
- MFA functionality maintained
- Existing API contracts honored

### Testing Before Deployment

**Checklist**:

- [ ] Login flow works for all user types
- [ ] Password reset sends emails correctly
- [ ] MFA verification functions properly
- [ ] Users are routed to correct portals after login
- [ ] Session timeout works as expected
- [ ] All existing API endpoints respond correctly
- [ ] No breaking changes to authentication
- [ ] Mobile responsiveness maintained
- [ ] Performance metrics meet targets
- [ ] SEO meta tags present on all pages

## Security Considerations

### Input Validation

**Strategy**:

- Validate all form inputs on client and server
- Use Zod schemas for type-safe validation
- Sanitize HTML and SQL injection attempts
- Implement CAPTCHA on all forms
- Rate limit form submissions

**Example Validation**:

```typescript
import { z } from "zod";

const leadCaptureSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/)
    .optional(),
  organizationType: z.enum([
    "hospital",
    "clinic",
    "diagnostic_center",
    "specialty_practice",
    "other",
  ]),
  organizationName: z.string().min(2).max(200),
  message: z.string().max(1000).optional(),
});
```

### CSRF Protection

**Implementation**:

- Use Next.js built-in CSRF protection
- Include CSRF tokens in all form submissions
- Validate tokens on server side

### Rate Limiting

**Strategy**:

- Implement rate limiting on all form endpoints
- Track by IP address
- Allow 5 submissions per hour per IP
- Return 429 status code when limit exceeded

**Implementation**:

```typescript
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const ratelimit = new Ratelimit({
  redis: Redis.fromEnv(),
  limiter: Ratelimit.slidingWindow(5, "1 h"),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for") ?? "unknown";
  const { success } = await ratelimit.limit(ip);

  if (!success) {
    return Response.json(
      { error: "Too many requests. Please try again later." },
      { status: 429 },
    );
  }

  // Process request
}
```

### Data Protection

**Strategy**:

- Encrypt sensitive data at rest
- Use HTTPS for all connections (TLS 1.3)
- Implement Content Security Policy headers
- Set secure cookie flags
- Sanitize all user inputs
- Log security events

**CSP Headers**:

```typescript
// next.config.ts
const securityHeaders = [
  {
    key: "Content-Security-Policy",
    value:
      "default-src 'self'; script-src 'self' 'unsafe-eval' 'unsafe-inline' *.google-analytics.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' *.google-analytics.com;",
  },
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "origin-when-cross-origin",
  },
];
```

## Maintenance and Updates

### Content Updates

**Process**:

1. Content manager updates content in CMS or code
2. Changes reviewed in staging environment
3. Approved changes deployed to production
4. Monitor for any issues post-deployment

**Update Frequency**:

- Blog posts: Weekly
- Features: Monthly or as new features launch
- Pricing: Quarterly or as needed
- Testimonials: Monthly
- Resources: Bi-weekly

### Code Maintenance

**Best Practices**:

- Follow existing code style and conventions
- Write tests for new features
- Document complex logic
- Keep dependencies updated
- Regular security audits
- Performance monitoring

### Analytics Review

**Monthly Review**:

- Traffic sources and trends
- Conversion rates by page
- Form submission rates
- Bounce rates and exit pages
- User journey analysis
- Performance metrics

**Optimization Actions**:

- A/B test CTAs and headlines
- Improve underperforming pages
- Update content based on user behavior
- Optimize conversion funnels
- Address performance bottlenecks
