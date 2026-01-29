# Lead Capture Form Locations

## Where to Find the Lead Capture Forms

The LeadCaptureForm component is now integrated into the following pages:

### 1. Contact Page ✅
**URL**: `http://localhost:3004/contact`

**Form Variant**: `contact`

**Features**:
- Full contact form with all fields (name, email, phone, organization type, organization name, message)
- Contact information displayed (email, phone, office address)
- "What to Expect" section explaining the demo process
- Professional layout with contact methods on the left, form on the right

**How to Access**:
- Click "Contact" in the navigation menu
- Click "Request Demo" button on homepage (redirects to /contact)
- Direct navigation to `/contact`

---

### 2. Pricing Page ✅
**URL**: `http://localhost:3004/pricing`

**Form Variant**: `demo`

**Features**:
- Demo request form at the bottom of the pricing page
- Full form with all fields
- Displayed after pricing tiers and FAQ section
- Contextual placement for users ready to request a demo after viewing pricing

**How to Access**:
- Click "Pricing" in the navigation menu
- Click "View Pricing" button on homepage
- Direct navigation to `/pricing`

---

### 3. Homepage (Indirect) ✅
**URL**: `http://localhost:3004`

**CTA Buttons**:
- "Request Demo" button in hero section → Links to `/contact`
- "Request Demo" button in final CTA section → Links to `/contact`

**Note**: The homepage doesn't have an embedded form, but has multiple CTAs that direct users to the contact page where the form is located.

---

## Form Variants

The LeadCaptureForm component supports multiple variants:

### 1. `demo` - Demo Request
- Used on: Pricing page
- Shows: Full form with all fields
- Purpose: Schedule product demonstrations

### 2. `contact` - General Contact
- Used on: Contact page
- Shows: Full form with all fields
- Purpose: General inquiries and contact requests

### 3. `newsletter` - Newsletter Subscription
- Not currently used on any page
- Shows: Minimal form (email only)
- Purpose: Newsletter subscriptions

### 4. `download` - Resource Download
- Not currently used on any page
- Shows: Minimal form (name and email)
- Purpose: Gated content downloads

---

## Testing the Forms

### Quick Test:
1. Start the HealthAI app: `npm run dev`
2. Navigate to `http://localhost:3004/contact`
3. Fill out the form with test data
4. Submit and verify:
   - Success message appears
   - Lead appears in super-admin portal
   - Confirmation email sent to your email
   - Notification email sent to sales team

### Using the Test Script:
```bash
node apps/healthai/test-lead-capture.mjs
```

This will test:
- Valid submissions
- Validation errors
- Rate limiting
- API responses

---

## Future Enhancements

### Potential Additional Locations:
1. **Features Page** - Add a demo request form at the bottom
2. **About Page** - Add a contact form in a "Get in Touch" section
3. **Resources Page** - Add download gates for whitepapers/case studies
4. **Modal/Popup** - Trigger form in a modal from CTA buttons
5. **Sticky Footer** - Add a persistent "Request Demo" button that opens a modal

### Recommended Next Steps:
1. Add the form to the Features page
2. Create a modal version for quick access from any page
3. Add exit-intent popup with newsletter signup
4. Implement A/B testing for form placement and copy

---

## Navigation Flow

```
Homepage
├── "Request Demo" (Hero) → /contact → LeadCaptureForm (contact variant)
├── "Request Demo" (CTA) → /contact → LeadCaptureForm (contact variant)
└── "View Pricing" → /pricing → LeadCaptureForm (demo variant)

Navigation Menu
├── Features → /features (no form yet)
├── Pricing → /pricing → LeadCaptureForm (demo variant)
├── About → /about (no form yet)
├── Resources → /resources (no form yet)
└── Contact → /contact → LeadCaptureForm (contact variant)
```

---

## Component Usage Examples

### Basic Usage:
```tsx
import { LeadCaptureForm } from '@/components/marketing'

<LeadCaptureForm
  variant="demo"
  title="Request a Demo"
  description="Fill out the form and we'll get back to you."
/>
```

### With Success Callback:
```tsx
<LeadCaptureForm
  variant="contact"
  title="Get in Touch"
  onSuccess={() => {
    console.log('Lead captured!')
    // Redirect or show additional message
  }}
/>
```

### Newsletter Variant:
```tsx
<LeadCaptureForm
  variant="newsletter"
  title="Subscribe to Our Newsletter"
  description="Get the latest healthcare technology insights."
/>
```

---

## Summary

✅ **Contact Page** - Full contact form with contact information
✅ **Pricing Page** - Demo request form after pricing tiers
✅ **Homepage** - CTA buttons linking to contact page
✅ **API Integration** - Fully functional with PlatformLeadService
✅ **Email Notifications** - Confirmation + sales team notifications
✅ **Rate Limiting** - 5 submissions per hour per IP
✅ **Bot Protection** - Honeypot field implementation

The lead capture system is fully operational and ready to capture leads from potential customers!
