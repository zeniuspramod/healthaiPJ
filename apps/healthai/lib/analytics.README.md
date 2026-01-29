# Analytics Implementation Guide

This document describes the analytics tracking implementation for the HealthAI marketing portal.

## Overview

The analytics system supports both Google Analytics and Plausible Analytics, providing comprehensive tracking of user behavior, conversions, and engagement metrics.

## Features

- **Page View Tracking**: Automatic tracking of all page views
- **Event Tracking**: Custom events for user interactions
- **Conversion Tracking**: Form submissions, downloads, and other conversions
- **UTM Parameter Tracking**: Campaign attribution tracking
- **Video Tracking**: Play, pause, and completion events
- **Button/Link Tracking**: CTA and navigation click tracking
- **Form Tracking**: Submission success/failure and validation errors

## Configuration

### Environment Variables

Add the following to your `.env.local` file:

```bash
# Google Analytics
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX

# Plausible Analytics
NEXT_PUBLIC_PLAUSIBLE_DOMAIN=healthai.example.com

# Debug Mode (logs events to console)
NEXT_PUBLIC_ANALYTICS_DEBUG=true
```

### Setup

Analytics are automatically initialized in the root layout (`app/layout.tsx`):

```tsx
import {
  GoogleAnalytics,
  PlausibleAnalytics,
  AnalyticsProvider,
} from "@/components/analytics";

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} />
        <PlausibleAnalytics domain={process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN} />
        <AnalyticsProvider>{children}</AnalyticsProvider>
      </body>
    </html>
  );
}
```

## Usage

### Tracking Page Views

Page views are automatically tracked by the `AnalyticsProvider` component. No additional code needed.

### Tracking Custom Events

```tsx
import { trackEvent } from "@/lib/analytics";

// Track a custom event
trackEvent("button_click", {
  button_label: "Request Demo",
  button_location: "hero_section",
});
```

### Tracking Form Submissions

```tsx
import { trackFormSubmit, trackFormError } from "@/lib/analytics";

// Track successful form submission
trackFormSubmit("lead_capture_demo", "/pricing", true, {
  organization_type: "hospital",
});

// Track form error
trackFormError("lead_capture_demo", "email", "Invalid email format");
```

### Tracking Conversions

```tsx
import { trackConversion } from "@/lib/analytics";

// Track a conversion
trackConversion("demo_request", undefined, undefined, {
  form_location: "/pricing",
  organization_type: "hospital",
});
```

### Using Tracked Components

#### TrackedButton

```tsx
import { TrackedButton } from "@/components/analytics";

<TrackedButton
  trackingLabel="Request Demo"
  trackingLocation="hero_section"
  trackingType="cta"
  ctaType="primary"
  onClick={() => console.log("Clicked!")}
>
  Request Demo
</TrackedButton>;
```

#### TrackedLink

```tsx
import { TrackedLink } from "@/components/analytics";

<TrackedLink
  href="/features"
  trackingLabel="Features"
  trackingMetadata={{ section: "navigation" }}
>
  View Features
</TrackedLink>;
```

#### TrackedVideo

```tsx
import { TrackedVideo } from "@/components/analytics";

<TrackedVideo
  src="/videos/demo.mp4"
  title="Product Demo"
  location="features_page"
  controls
  poster="/images/video-poster.jpg"
/>;
```

### Tracking Resource Downloads

```tsx
import { trackResourceDownload } from "@/lib/analytics";

trackResourceDownload("Healthcare Technology Guide", "whitepaper", {
  resource_id: "guide-001",
  email: "user@example.com",
});
```

### Tracking Video Interactions

```tsx
import {
  trackVideoPlay,
  trackVideoPause,
  trackVideoComplete,
} from "@/lib/analytics";

// Track video play
trackVideoPlay("Product Demo", "homepage");

// Track video pause
trackVideoPause("Product Demo", 45.5); // current time in seconds

// Track video completion
trackVideoComplete("Product Demo", 120); // duration in seconds
```

### UTM Parameter Tracking

UTM parameters are automatically captured and stored in session storage:

```tsx
import { getUTMParams, getStoredUTMParams } from "@/lib/analytics";

// Get current UTM parameters from URL
const currentUTM = getUTMParams();

// Get stored UTM parameters (persists across pages)
const storedUTM = getStoredUTMParams();

// Include in form submissions
const formData = {
  ...data,
  utmParams: getStoredUTMParams(),
};
```

## Event Types

The following event types are supported:

- `page_view` - Page navigation
- `button_click` - Button interactions
- `form_submit` - Form submissions
- `form_error` - Form validation errors
- `video_play` - Video started
- `video_pause` - Video paused
- `video_complete` - Video finished
- `demo_request` - Demo request submitted
- `resource_download` - Resource downloaded
- `newsletter_subscribe` - Newsletter subscription
- `lead_capture` - Lead form submitted
- `navigation_click` - Navigation link clicked
- `cta_click` - Call-to-action clicked
- `external_link_click` - External link clicked

## Event Categories

Events are automatically categorized:

- **Navigation**: Page views, navigation clicks
- **Engagement**: Button clicks, CTA clicks, external links
- **Conversion**: Form submissions, downloads, subscriptions
- **Media**: Video interactions
- **Error**: Form errors, validation failures

## Best Practices

1. **Use Descriptive Labels**: Make tracking labels clear and consistent
2. **Include Context**: Add metadata to provide context for events
3. **Track Conversions**: Always track successful form submissions as conversions
4. **Track Errors**: Track form errors to identify UX issues
5. **Use UTM Parameters**: Include UTM parameters in all conversion events
6. **Test in Debug Mode**: Enable debug mode during development to verify tracking

## Debug Mode

Enable debug mode to see all analytics events in the browser console:

```bash
NEXT_PUBLIC_ANALYTICS_DEBUG=true
```

This will log all events without sending them to analytics services (unless in production).

## Privacy Considerations

- Analytics only track anonymous usage data
- No personally identifiable information (PII) is sent to analytics services
- Email addresses captured in forms are stored separately and not sent to analytics
- Users can opt out of analytics tracking via browser settings
- Complies with GDPR and privacy regulations

## Monitoring

### Key Metrics to Monitor

1. **Traffic Metrics**
   - Page views
   - Unique visitors
   - Session duration
   - Bounce rate

2. **Conversion Metrics**
   - Form submission rate
   - Demo request rate
   - Resource download rate
   - Newsletter subscription rate

3. **Engagement Metrics**
   - Button click rate
   - Video completion rate
   - Navigation patterns
   - Exit pages

4. **Attribution Metrics**
   - Traffic sources (UTM)
   - Campaign performance
   - Conversion by source

### Google Analytics Dashboard

Access your analytics at: https://analytics.google.com

Key reports:

- Real-time overview
- Acquisition > Traffic acquisition
- Engagement > Events
- Conversions > Conversion events

### Plausible Analytics Dashboard

Access your analytics at: https://plausible.io/[your-domain]

Key features:

- Real-time visitor count
- Top pages
- Traffic sources
- Goal conversions

## Troubleshooting

### Events Not Showing Up

1. Check that environment variables are set correctly
2. Verify analytics scripts are loaded (check browser network tab)
3. Enable debug mode to see console logs
4. Check that you're not blocking analytics with ad blockers
5. Verify the GA ID or Plausible domain is correct

### Duplicate Events

1. Ensure you're not calling tracking functions multiple times
2. Check for duplicate AnalyticsProvider components
3. Verify event handlers aren't being attached multiple times

### UTM Parameters Not Persisting

1. Check that sessionStorage is available
2. Verify UTM parameters are in the URL
3. Check browser console for errors

## Support

For issues or questions about analytics implementation, contact the development team or refer to:

- Google Analytics Documentation: https://developers.google.com/analytics
- Plausible Analytics Documentation: https://plausible.io/docs
