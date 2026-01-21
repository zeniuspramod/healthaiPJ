# Phlebotomist Mobile Route Guide

## Overview

The Phlebotomist Route Page is a mobile-first interface designed for field workers to manage their daily home collection appointments. Optimized for Android devices and Indian network conditions (3G/4G with intermittent connectivity).

## Accessing the Route Page

**URL:** `/phlebotomist/route`

**Requirements:**

- Active phlebotomist account
- Assigned home collection appointments for the day
- Mobile device (optimized for 320px-414px screens)

## Features

### 1. Today's Route Overview

When you open the page, you'll see:

- **Date:** Current date in readable format
- **Route Status Badge:** Shows current route status (Pending, Planned, In Progress, Completed)
- **Connection Status:** Indicates if you're online or offline
- **Sync Status:** Shows pending updates that need to sync

### 2. Appointment Cards

Each appointment displays:

- **Sequence Number:** Your order of visits (#1, #2, etc.)
- **Patient Name:** Full name of the patient
- **Phone Number:** Clickable to call directly
- **Address:** Complete collection address with landmark
- **Pincode:** 6-digit postal code
- **Time Window:** Scheduled time slot (e.g., 09:00-11:00)
- **Tests:** List of tests to be collected
- **Status Badge:** Current appointment status

### 3. Navigation

**Navigate Button:**

- Opens Google Maps with the patient's address pre-filled
- Works on all appointments regardless of status
- Tap to get turn-by-turn directions

**How to use:**

1. Tap the "Navigate" button on any appointment card
2. Google Maps will open automatically
3. Start navigation to reach the patient's location

### 4. Starting Your Route

**When route status is "Pending" or "Planned":**

1. Review all appointments in your route
2. Tap the "Start Route" button at the top
3. Route status changes to "In Progress"
4. Status update buttons become available

**Note:** You must be online to start a route.

### 5. Updating Appointment Status

#### Mark En Route

**When:** You're heading to a patient's location
**How:**

1. Find the appointment card
2. Tap "Mark En Route" button
3. Status updates to "On the Way"
4. Patient receives WhatsApp notification

#### Mark Collected

**When:** You've successfully collected the sample
**How:**

1. Tap "Mark Collected" button
2. Barcode input dialog appears
3. Enter the sample barcode number (or scan with camera)
4. Tap "Confirm"
5. Status updates to "Collected"
6. Patient receives confirmation with barcode

**Barcode Entry:**

- **Manual Entry:** Type the barcode number in the input field
- **Camera Scan:** Tap "Scan with Camera" to use device camera (coming soon)
- **Required:** You cannot mark as collected without a barcode

#### Cancel Collection

**When:** Collection cannot be completed (patient unavailable, wrong address, etc.)
**How:**

1. Tap "Cancel Collection" button (red button)
2. Status updates to "Cancelled"
3. Patient receives cancellation notification

### 6. Offline Mode

**What happens when you go offline:**

- Yellow banner appears: "Offline - Updates will sync when connected"
- All status updates are queued locally
- You can continue working normally
- Updates sync automatically when connection restores

**Queued Updates:**

- Stored securely on your device
- Shows count of pending updates
- Tap "Sync Now" when online to manually sync
- Auto-syncs when connection is restored

**Limitations while offline:**

- Cannot start a route
- Cannot fetch new appointments
- Navigation links still work (Google Maps offline mode)

### 7. Mobile Optimization

**Touch Targets:**

- All buttons are minimum 44x44px for easy tapping
- Large, readable fonts (14px-16px base)
- Adequate spacing between interactive elements

**Screen Sizes:**

- Optimized for 320px-414px width
- Works in portrait mode (recommended)
- Responsive layout adapts to screen size

**Data Efficiency:**

- Minimal API calls
- Cached data when possible
- Compressed responses
- Works on 3G/4G networks

### 8. Status Flow

```
Scheduled → En Route → Collected
     ↓
Cancelled (from any state)
```

**Valid Transitions:**

- Scheduled → En Route
- Scheduled → Cancelled
- En Route → Collected
- En Route → Cancelled

**Invalid Transitions:**

- Collected → En Route (cannot go back)
- Cancelled → any other status (terminal state)

## Common Scenarios

### Scenario 1: Normal Collection Flow

1. Open route page in the morning
2. Review all appointments
3. Tap "Start Route"
4. Navigate to first patient
5. Tap "Mark En Route" when heading there
6. Collect sample at patient's location
7. Tap "Mark Collected" and enter barcode
8. Move to next appointment
9. Repeat until all collections complete

### Scenario 2: Patient Not Available

1. Navigate to patient location
2. Tap "Mark En Route"
3. Arrive at location, patient not available
4. Tap "Cancel Collection"
5. Move to next appointment

### Scenario 3: Working Offline

1. Start route while online
2. Lose connection during travel
3. Continue marking status updates
4. Updates queue locally
5. Connection restores automatically
6. Updates sync in background
7. Continue working normally

### Scenario 4: Multiple Appointments in Same Area

1. View appointments in sequence order
2. All appointments in same area grouped together
3. Navigate to first location
4. Complete collection
5. Navigate to next nearby location
6. Efficient route minimizes travel time

## Troubleshooting

### Issue: Cannot start route

**Solution:** Ensure you're online. Route start requires server connection.

### Issue: Barcode won't submit

**Solution:** Check that you've entered a barcode number. Field cannot be empty.

### Issue: Updates not syncing

**Solution:**

1. Check internet connection
2. Tap "Sync Now" button manually
3. Wait for connection to stabilize
4. Updates will sync automatically

### Issue: Navigation not opening

**Solution:**

1. Ensure Google Maps is installed
2. Check location permissions
3. Try tapping Navigate button again

### Issue: Appointments not loading

**Solution:**

1. Check internet connection
2. Pull down to refresh (if available)
3. Close and reopen the page
4. Contact support if issue persists

## Best Practices

### Before Starting Your Day

- ✅ Charge your phone fully
- ✅ Enable mobile data or WiFi
- ✅ Open the route page and review appointments
- ✅ Check that all addresses are clear
- ✅ Ensure you have sample collection supplies

### During Collections

- ✅ Update status immediately after each action
- ✅ Double-check barcode numbers before submitting
- ✅ Call patients if you can't find the address
- ✅ Take note of any issues for reporting

### End of Day

- ✅ Ensure all appointments are marked (collected or cancelled)
- ✅ Verify all updates have synced (no pending queue)
- ✅ Submit samples at the lab
- ✅ Report any issues to operations team

## Technical Specifications

**Supported Devices:**

- Android 8.0+ (recommended)
- iOS 12+ (supported)
- Screen width: 320px minimum

**Supported Browsers:**

- Chrome (recommended)
- Samsung Internet
- Safari (iOS)
- Firefox

**Network Requirements:**

- 3G/4G/5G mobile data
- WiFi
- Offline mode with local storage

**Data Usage:**

- Approximately 1-2 MB per day
- Minimal background sync
- Optimized for cost-conscious users

## Support

**For technical issues:**

- Contact IT Support: [support phone/email]
- Report bugs through the system
- Check documentation for updates

**For operational questions:**

- Contact Operations Manager
- Refer to training materials
- Ask senior phlebotomists

## Updates and Improvements

**Recent Updates:**

- ✅ Mobile-first responsive design
- ✅ Offline support with sync queue
- ✅ Google Maps navigation integration
- ✅ Large touch-friendly buttons
- ✅ Real-time status updates

**Coming Soon:**

- 📷 Camera barcode scanning
- 🗺️ Route optimization suggestions
- 📊 Daily performance metrics
- 🌐 Hindi language support
- 🔔 Push notifications

## Feedback

We value your feedback! If you have suggestions for improving the phlebotomist route page:

- Share with your manager
- Submit through feedback form
- Participate in user testing sessions

---

**Last Updated:** January 28, 2025
**Version:** 1.0
**Document Owner:** Home Collection Operations Team
