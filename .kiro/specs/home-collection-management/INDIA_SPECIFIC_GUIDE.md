# India-Specific Implementation Guide

## Overview

This guide outlines India-specific considerations for the Home Collection Management System. The system is designed primarily for the Indian market but built with extensibility for international markets.

---

## 1. Geographic & Address System

### Pincode System

**India:** 6-digit postal codes (e.g., 110001, 400001, 560001)

**Implementation:**

```typescript
// Pincode validation
const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

function validatePincode(pincode: string): boolean {
  return PINCODE_REGEX.test(pincode);
}

// Extensible for other countries
const POSTAL_CODE_PATTERNS = {
  IN: /^[1-9][0-9]{5}$/, // India: 6 digits
  US: /^\d{5}(-\d{4})?$/, // USA: 5 or 9 digits
  UK: /^[A-Z]{1,2}\d{1,2}[A-Z]?\s?\d[A-Z]{2}$/i, // UK format
  // Add more as needed
};
```

### Address Format

**India Standard:**

```
Flat/House No: 123
Building/Society: Green Park Apartments
Street/Road: MG Road
Locality: Sector 15
City: Noida
State: Uttar Pradesh
Pincode: 201301
Landmark: Near City Mall (optional)
```

**Database Schema (Existing):**

```typescript
// Already in Appointment model
collectionAddress: string; // Full address as single string
collectionPincode: string; // 6-digit pincode
collectionLandmark: string; // Optional landmark
```

**Display Format:**

```typescript
function formatIndianAddress(appointment: Appointment): string {
  const parts = [
    appointment.collectionAddress,
    appointment.collectionLandmark
      ? `Landmark: ${appointment.collectionLandmark}`
      : null,
    `Pincode: ${appointment.collectionPincode}`,
  ].filter(Boolean);

  return parts.join("\n");
}
```

---

## 2. Navigation Integration

### Google Maps (Primary in India)

**Market Share:** 95%+ in India

**Implementation:**

```typescript
function getGoogleMapsNavigationUrl(address: string, pincode: string): string {
  const destination = encodeURIComponent(`${address}, ${pincode}, India`);
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}`;
}

// For mobile apps
function openGoogleMaps(address: string, pincode: string) {
  const url = getGoogleMapsNavigationUrl(address, pincode);

  // Opens in Google Maps app if installed, otherwise web
  window.open(url, "_blank");
}
```

**Extensibility:**

```typescript
// Support multiple navigation providers
const NAVIGATION_PROVIDERS = {
  google: (address: string) =>
    `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`,
  apple: (address: string) =>
    `http://maps.apple.com/?daddr=${encodeURIComponent(address)}`,
  waze: (address: string) =>
    `https://waze.com/ul?q=${encodeURIComponent(address)}`,
};

function getNavigationUrl(
  address: string,
  provider: string = "google",
): string {
  const formatter =
    NAVIGATION_PROVIDERS[provider] || NAVIGATION_PROVIDERS.google;
  return formatter(address);
}
```

---

## 3. Communication Channels

### WhatsApp (Primary)

**Penetration:** 90%+ smartphone users in India

**Priority Order:**

1. WhatsApp (if consent given)
2. SMS (fallback)
3. Email (optional)

**Implementation:**

```typescript
async function sendNotification(
  patient: Patient,
  message: string,
  type: "assignment" | "en_route" | "completed" | "cancelled",
) {
  // Check WhatsApp consent
  if (patient.whatsappConsent) {
    try {
      await sendWhatsAppNotification(patient.phone, message, type);
      return { channel: "whatsapp", success: true };
    } catch (error) {
      // Fallback to SMS if WhatsApp fails
      console.error("WhatsApp failed, falling back to SMS:", error);
    }
  }

  // Send SMS
  await sendSMSNotification(patient.phone, message);
  return { channel: "sms", success: true };
}
```

**WhatsApp Templates (India-Specific):**

```typescript
const WHATSAPP_TEMPLATES_INDIA = {
  assignment: {
    en: "Hello {patientName}, your home sample collection is scheduled for {date} between {timeWindow}. Phlebotomist: {phlebotomistName} ({phone}). Address: {address}. For queries, call {centerPhone}.",
    hi: "नमस्ते {patientName}, आपका होम सैंपल कलेक्शन {date} को {timeWindow} के बीच निर्धारित है। फ्लेबोटोमिस्ट: {phlebotomistName} ({phone})। पता: {address}। प्रश्नों के लिए कॉल करें {centerPhone}।",
  },
  en_route: {
    en: "Hello {patientName}, our phlebotomist {phlebotomistName} is on the way to your location. Expected arrival: {eta} minutes. Phone: {phone}.",
    hi: "नमस्ते {patientName}, हमारे फ्लेबोटोमिस्ट {phlebotomistName} आपके स्थान पर आ रहे हैं। अपेक्षित आगमन: {eta} मिनट। फोन: {phone}।",
  },
  completed: {
    en: "Sample collected successfully! Barcode: {barcode}. Your report will be ready by {reportDate}. Track status: {trackingUrl}",
    hi: "सैंपल सफलतापूर्वक एकत्र किया गया! बारकोड: {barcode}। आपकी रिपोर्ट {reportDate} तक तैयार हो जाएगी। स्थिति ट्रैक करें: {trackingUrl}",
  },
  cancelled: {
    en: "Your home collection for {date} has been cancelled. Reason: {reason}. To reschedule, call {centerPhone} or visit {bookingUrl}",
    hi: "आपका {date} का होम कलेक्शन रद्द कर दिया गया है। कारण: {reason}। पुनर्निर्धारित करने के लिए, {centerPhone} पर कॉल करें या {bookingUrl} पर जाएं",
  },
};
```

---

## 4. Currency & Pricing

### Indian Rupees (₹)

**Symbol:** ₹ (U+20B9)
**Format:** ₹1,234.56 (comma separator for thousands)

**Implementation:**

```typescript
function formatIndianCurrency(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Examples:
formatIndianCurrency(100); // ₹100
formatIndianCurrency(1500); // ₹1,500
formatIndianCurrency(50000); // ₹50,000
```

**Typical Home Collection Fees:**

- **Urban Areas:** ₹50-₹100
- **Suburban Areas:** ₹100-₹150
- **Remote Areas:** ₹150-₹200
- **Express Service:** +₹50-₹100

**Database Storage:**

```typescript
// Store as numeric (no currency symbol)
homeCollectionFee: number; // e.g., 100, 150, 200

// Display with currency formatting
const displayFee = formatIndianCurrency(area.homeCollectionFee);
```

---

## 5. Date & Time Formats

### Date Format

**India Standard:** DD/MM/YYYY

**Implementation:**

```typescript
import { format, parse } from "date-fns";
import { enIN } from "date-fns/locale";

function formatIndianDate(date: Date): string {
  return format(date, "dd/MM/yyyy", { locale: enIN });
}

function formatIndianDateTime(date: Date): string {
  return format(date, "dd/MM/yyyy hh:mm a", { locale: enIN });
}

// Examples:
formatIndianDate(new Date("2025-01-20")); // 20/01/2025
formatIndianDateTime(new Date("2025-01-20T09:30:00")); // 20/01/2025 09:30 AM
```

### Time Windows

**Common Slots in India:**

- 07:00-09:00 (Early morning)
- 09:00-11:00 (Morning)
- 11:00-13:00 (Late morning)
- 14:00-16:00 (Afternoon)
- 16:00-18:00 (Evening)
- 18:00-20:00 (Late evening - metro cities only)

**Implementation:**

```typescript
const INDIA_TIME_WINDOWS = [
  { start: 7, end: 9, label: "07:00-09:00 AM", popular: true },
  { start: 9, end: 11, label: "09:00-11:00 AM", popular: true },
  { start: 11, end: 13, label: "11:00-01:00 PM", popular: false },
  { start: 14, end: 16, label: "02:00-04:00 PM", popular: false },
  { start: 16, end: 18, label: "04:00-06:00 PM", popular: true },
  { start: 18, end: 20, label: "06:00-08:00 PM", popular: false },
];
```

---

## 6. Mobile Optimization

### Android-First Design

**Market Share:** 85%+ in India

**Screen Sizes:**

- **Small:** 320px-375px (budget phones)
- **Medium:** 375px-414px (mid-range)
- **Large:** 414px+ (premium)

**Implementation:**

```css
/* Mobile-first responsive design */
.phlebotomist-route {
  /* Base styles for 320px+ */
  padding: 12px;
  font-size: 14px;
}

@media (min-width: 375px) {
  .phlebotomist-route {
    padding: 16px;
    font-size: 16px;
  }
}

@media (min-width: 414px) {
  .phlebotomist-route {
    padding: 20px;
  }
}

/* Touch targets - minimum 44x44px */
.action-button {
  min-width: 44px;
  min-height: 44px;
  padding: 12px 20px;
  font-size: 16px;
}
```

### Offline Capability

**Network Conditions in India:**

- 3G/4G with intermittent connectivity
- Data cost consciousness
- Network congestion in urban areas

**Implementation:**

```typescript
// Service Worker for offline support
class OfflineQueue {
  private queue: Array<{
    id: string;
    action: string;
    data: any;
    timestamp: number;
  }> = [];

  async addToQueue(action: string, data: any) {
    const item = {
      id: crypto.randomUUID(),
      action,
      data,
      timestamp: Date.now(),
    };

    this.queue.push(item);
    await this.saveToLocalStorage();

    // Try to sync immediately
    if (navigator.onLine) {
      await this.syncQueue();
    }
  }

  async syncQueue() {
    if (!navigator.onLine || this.queue.length === 0) return;

    const itemsToSync = [...this.queue];

    for (const item of itemsToSync) {
      try {
        await this.syncItem(item);
        this.queue = this.queue.filter((q) => q.id !== item.id);
      } catch (error) {
        console.error("Sync failed for item:", item.id, error);
        // Keep in queue for retry
      }
    }

    await this.saveToLocalStorage();
  }

  private async syncItem(item: any) {
    // Sync status update to server
    const response = await fetch("/api/home-collection/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item.data),
    });

    if (!response.ok) {
      throw new Error("Sync failed");
    }
  }

  private async saveToLocalStorage() {
    localStorage.setItem("offline_queue", JSON.stringify(this.queue));
  }
}

// Listen for online event
window.addEventListener("online", () => {
  offlineQueue.syncQueue();
});
```

---

## 7. Language Support

### Bilingual: English & Hindi

**Primary:** English (business/urban)
**Secondary:** Hindi (wider reach)

**Implementation:**

```typescript
// Using i18next for internationalization
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const resources = {
  en: {
    translation: {
      home_collection: "Home Collection",
      book_appointment: "Book Appointment",
      operations: "Operations",
      phlebotomist: "Phlebotomist",
      route: "Route",
      status: "Status",
      scheduled: "Scheduled",
      en_route: "On the Way",
      collected: "Collected",
      cancelled: "Cancelled",
      pincode: "Pincode",
      address: "Address",
      landmark: "Landmark",
      time_window: "Time Window",
      patient_name: "Patient Name",
      phone: "Phone Number",
      tests: "Tests",
      barcode: "Barcode",
      navigate: "Navigate",
      start_route: "Start Route",
      mark_collected: "Mark Collected",
      submit_samples: "Submit Samples",
    },
  },
  hi: {
    translation: {
      home_collection: "होम कलेक्शन",
      book_appointment: "अपॉइंटमेंट बुक करें",
      operations: "संचालन",
      phlebotomist: "फ्लेबोटोमिस्ट",
      route: "मार्ग",
      status: "स्थिति",
      scheduled: "निर्धारित",
      en_route: "रास्ते में",
      collected: "एकत्रित",
      cancelled: "रद्द",
      pincode: "पिनकोड",
      address: "पता",
      landmark: "लैंडमार्क",
      time_window: "समय खिड़की",
      patient_name: "रोगी का नाम",
      phone: "फोन नंबर",
      tests: "परीक्षण",
      barcode: "बारकोड",
      navigate: "नेविगेट करें",
      start_route: "मार्ग शुरू करें",
      mark_collected: "एकत्रित चिह्नित करें",
      submit_samples: "नमूने जमा करें",
    },
  },
};

i18n.use(initReactI18next).init({
  resources,
  lng: "en", // default language
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

export default i18n;
```

**Usage in Components:**

```typescript
import { useTranslation } from 'react-i18next'

function PhlebotomistRoute() {
  const { t, i18n } = useTranslation()

  return (
    <div>
      <h1>{t('home_collection')}</h1>
      <button onClick={() => i18n.changeLanguage('hi')}>
        हिंदी
      </button>
      <button onClick={() => i18n.changeLanguage('en')}>
        English
      </button>
    </div>
  )
}
```

---

## 8. Extensibility for International Markets

### Configuration-Based Approach

**Country Configuration:**

```typescript
interface CountryConfig {
  code: string;
  name: string;
  postalCodePattern: RegExp;
  postalCodeLabel: string;
  currency: string;
  currencySymbol: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";
  primaryNavigation: "google" | "apple" | "waze";
  primaryMessaging: "whatsapp" | "sms" | "email";
  languages: string[];
  addressFormat: string[];
}

const COUNTRY_CONFIGS: Record<string, CountryConfig> = {
  IN: {
    code: "IN",
    name: "India",
    postalCodePattern: /^[1-9][0-9]{5}$/,
    postalCodeLabel: "Pincode",
    currency: "INR",
    currencySymbol: "₹",
    dateFormat: "DD/MM/YYYY",
    timeFormat: "12h",
    primaryNavigation: "google",
    primaryMessaging: "whatsapp",
    languages: ["en", "hi"],
    addressFormat: [
      "flat",
      "building",
      "street",
      "locality",
      "city",
      "state",
      "pincode",
      "landmark",
    ],
  },
  US: {
    code: "US",
    name: "United States",
    postalCodePattern: /^\d{5}(-\d{4})?$/,
    postalCodeLabel: "ZIP Code",
    currency: "USD",
    currencySymbol: "$",
    dateFormat: "MM/DD/YYYY",
    timeFormat: "12h",
    primaryNavigation: "google",
    primaryMessaging: "sms",
    languages: ["en"],
    addressFormat: ["street", "apt", "city", "state", "zip"],
  },
  // Add more countries as needed
};

// Usage
const config = COUNTRY_CONFIGS[process.env.COUNTRY_CODE || "IN"];
```

**Environment Variables:**

```env
# .env
COUNTRY_CODE=IN
DEFAULT_LANGUAGE=en
SUPPORTED_LANGUAGES=en,hi
CURRENCY=INR
DATE_FORMAT=DD/MM/YYYY
PRIMARY_NAVIGATION=google
PRIMARY_MESSAGING=whatsapp
```

---

## 9. Performance Optimization for India

### Data Efficiency

**Considerations:**

- Data costs are a concern for users
- Network speeds vary (3G to 5G)
- Minimize payload sizes

**Implementation:**

```typescript
// Compress API responses
app.use(compression())

// Paginate large lists
const ITEMS_PER_PAGE = 20

// Lazy load images
<img loading="lazy" src={imageUrl} alt={alt} />

// Use WebP format for images (smaller size)
<picture>
  <source srcSet={`${imageUrl}.webp`} type="image/webp" />
  <img src={`${imageUrl}.jpg`} alt={alt} />
</picture>

// Cache static assets aggressively
// Service Worker caching strategy
```

### CDN for India

**Recommended:** Use CDN with Indian edge locations

- Cloudflare (has Mumbai, Delhi, Chennai locations)
- AWS CloudFront (Mumbai region)
- Google Cloud CDN (Mumbai region)

---

## 10. Testing for India

### Test Data

```typescript
const INDIA_TEST_DATA = {
  pincodes: ["110001", "400001", "560001", "700001", "600001"],
  cities: ["Delhi", "Mumbai", "Bangalore", "Kolkata", "Chennai"],
  states: ["Delhi", "Maharashtra", "Karnataka", "West Bengal", "Tamil Nadu"],
  phones: ["+919876543210", "+918765432109"],
  addresses: [
    "Flat 101, Green Park Apartments, MG Road, Sector 15, Noida, Uttar Pradesh, 201301",
    "House 23, Sunshine Colony, Anna Nagar, Chennai, Tamil Nadu, 600040",
  ],
  fees: [50, 100, 150, 200],
};
```

### Device Testing

**Priority Devices (India):**

1. Samsung Galaxy M series (budget)
2. Xiaomi Redmi series (mid-range)
3. OnePlus Nord series (premium)
4. Realme series (budget-mid)

**Browsers:**

1. Chrome (dominant)
2. Samsung Internet
3. Firefox
4. UC Browser

---

## Summary

This guide provides India-specific implementation details while maintaining extensibility for international markets. Key focus areas:

1. ✅ **Pincode-based geography** (6-digit Indian postal codes)
2. ✅ **WhatsApp-first notifications** (90%+ penetration)
3. ✅ **Google Maps navigation** (95%+ market share)
4. ✅ **Mobile-optimized for Android** (85%+ market share)
5. ✅ **Offline capability** (intermittent 3G/4G)
6. ✅ **Rupee currency** (₹ symbol, Indian formatting)
7. ✅ **Bilingual support** (English & Hindi)
8. ✅ **DD/MM/YYYY date format** (Indian standard)
9. ✅ **Configuration-based extensibility** (easy to add new countries)
10. ✅ **Performance optimization** (data efficiency, CDN)

All implementations use configuration-based approaches that allow easy extension to other markets without changing core code.
