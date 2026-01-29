# Marketing Components

This directory contains reusable components for the HealthAI marketing website.

## Components

### Navigation
Main navigation header with responsive mobile menu.

**Props:**
- `transparent?: boolean` - Use transparent background (default: false)
- `sticky?: boolean` - Make header sticky on scroll (default: true)

**Usage:**
```tsx
import { Navigation } from '@/components/marketing'

<Navigation sticky={true} />
```

### Footer
Site-wide footer with links, social media, and company information.

**Usage:**
```tsx
import { Footer } from '@/components/marketing'

<Footer />
```

### CTASection
Reusable call-to-action section with customizable buttons and styling.

**Props:**
- `title: string` - Section title
- `description: string` - Section description
- `primaryButton: { text: string, href: string, onClick?: () => void }` - Primary CTA button
- `secondaryButton?: { text: string, href: string }` - Optional secondary button
- `variant?: 'default' | 'gradient' | 'dark'` - Visual variant (default: 'default')

**Usage:**
```tsx
import { CTASection } from '@/components/marketing'

<CTASection
  title="Ready to Transform Your Healthcare Organization?"
  description="Schedule a demo to see how HealthAI can help."
  primaryButton={{ text: "Request Demo", href: "/contact" }}
  secondaryButton={{ text: "Learn More", href: "/features" }}
  variant="gradient"
/>
```

### LeadCaptureForm
Form component for capturing leads with validation and submission handling.

**Props:**
- `variant: 'demo' | 'contact' | 'newsletter' | 'download'` - Form variant
- `title?: string` - Form title
- `description?: string` - Form description
- `onSuccess?: () => void` - Callback on successful submission

**Usage:**
```tsx
import { LeadCaptureForm } from '@/components/marketing'

<LeadCaptureForm
  variant="demo"
  title="Request a Demo"
  description="Fill out the form and we'll get back to you shortly."
  onSuccess={() => console.log('Lead captured!')}
/>
```

### FeatureCard
Card component for displaying features with icon, title, and description.

**Props:**
- `icon: React.ReactNode` - Feature icon
- `title: string` - Feature title
- `description: string` - Feature description
- `link?: string` - Optional link to feature details
- `variant?: 'default' | 'highlighted'` - Visual variant (default: 'default')

**Usage:**
```tsx
import { FeatureCard } from '@/components/marketing'
import { Database } from 'lucide-react'

<FeatureCard
  icon={<Database className="w-8 h-8 text-[#FF6B35]" />}
  title="Comprehensive EHR"
  description="Centralized patient records with AI-driven insights."
  link="/features/ehr"
/>
```

### Testimonial
Component for displaying customer testimonials with author information.

**Props:**
- `quote: string` - Testimonial quote
- `author: string` - Author name
- `role: string` - Author role
- `organization: string` - Organization name
- `photo?: string` - Author photo URL
- `organizationLogo?: string` - Organization logo URL

**Usage:**
```tsx
import { Testimonial } from '@/components/marketing'

<Testimonial
  quote="HealthAI has transformed how we manage patient care."
  author="Dr. Jane Smith"
  role="Chief Medical Officer"
  organization="City Hospital"
/>
```

## Design System

### Colors
- Primary: `#FF6B35` (Orange)
- Secondary: `#1E3A5F` (Dark Blue)
- Accent: `#4ECDC4` (Teal)

### Typography
- Font Family: Inter
- Headings: Bold (700)
- Body: Regular (400)

### Spacing
- Container: `max-w-7xl mx-auto px-4`
- Section Padding: `py-20`
- Component Gap: `gap-6` or `gap-8`

## API Integration

### Lead Capture API
Endpoint: `POST /api/leads/capture`

**Request:**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "+1234567890",
  "organizationType": "hospital",
  "organizationName": "City Hospital",
  "message": "Interested in a demo",
  "source": "demo"
}
```

**Response:**
```json
{
  "success": true,
  "leadId": "lead_1234567890"
}
```

### Newsletter API
Endpoint: `POST /api/newsletter/subscribe`

**Request:**
```json
{
  "email": "john@example.com",
  "name": "John Doe"
}
```

**Response:**
```json
{
  "success": true
}
```

## Environment Variables

Required environment variables for marketing features:

```env
# Lead Capture
LEAD_CAPTURE_ENABLED=true
LEAD_NOTIFICATION_EMAIL=sales@example.com

# Analytics
NEXT_PUBLIC_GA_MEASUREMENT_ID=G-XXXXXXXXXX
NEXT_PUBLIC_ANALYTICS_ENABLED=true

# Super Admin Integration
SUPER_ADMIN_API_BASE_URL=http://localhost:3000/api
SUPER_ADMIN_API_KEY=your-api-key
```

**Note**: Email service is configured via `PlatformIntegrationService` in the super-admin portal, not through environment variables. This ensures centralized email provider management across the platform.

## Development

To test components locally:

1. Start the development server:
   ```bash
   npm run dev
   ```

2. Navigate to the marketing pages:
   - Homepage: http://localhost:3004
   - Features: http://localhost:3004/features
   - Pricing: http://localhost:3004/pricing
   - Contact: http://localhost:3004/contact
   - About: http://localhost:3004/about
   - Resources: http://localhost:3004/resources

## Testing

Components should be tested for:
- Rendering with different props
- Form validation
- API integration
- Responsive design
- Accessibility (keyboard navigation, ARIA labels)
