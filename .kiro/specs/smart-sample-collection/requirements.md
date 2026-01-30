# Requirements Document: Smart Sample Collection

## Introduction

The Smart Sample Collection feature enhances the existing Lab Orders sample collection workflow by adding intelligent sample consolidation, comprehensive sample details display, multiple barcode generation and printing, and visual tube guidance. This feature addresses critical gaps in the current implementation where lab technicians cannot see which tubes to use, how many samples to collect, or print barcode labels for physical tubes.

**Current State:**

- ✅ Lab Orders page with Sample Collection tab and queue
- ✅ Sample Collection modal with basic sample type and container selection
- ✅ Single barcode generation per order
- ✅ Database schema supports multiple samples (SampleTracking model)

**Critical Gaps Being Addressed:**

- ❌ No display of sample requirements (tube types, volumes, which tests use which tubes)
- ❌ Only ONE barcode generated per order (regardless of number of tubes needed)
- ❌ No sample consolidation logic (system doesn't group tests by tube type)
- ❌ No barcode label printing functionality
- ❌ Limited tube type options (only EDTA and Serum shown)
- ❌ No visual guidance for standard blood collection tubes

**Real-World Problem:**
When a patient order has 5 tests (CBC, ESR, Blood Sugar, Lipid Profile, Liver Function), the lab technician needs to know:

1. How many tubes to collect? (Answer: 2 tubes)
2. Which tubes? (Answer: 1 EDTA Purple for CBC+ESR, 1 Serum Red for others)
3. What volumes? (Answer: 3ml EDTA, 5ml Serum)
4. How to label them? (Answer: Print 2 barcode labels, one per tube)

Currently, the system shows only test names and generates one barcode. The technician must manually figure out consolidation based on experience.

## Glossary

- **Sample_Item**: A single physical sample (tube/container) that may be used by multiple tests
- **Sample_Consolidation**: The logic that groups multiple tests requiring the same sample type and container into a single physical sample
- **Consolidated_Sample**: A sample item that serves multiple tests (e.g., one EDTA tube for CBC, ESR, and HbA1c)
- **Container_Type**: The type of blood collection tube (EDTA, Serum, Citrate, Heparin, Fluoride, etc.)
- **Sample_Requirement**: The specification of what physical samples are needed for an order (type, container, volume, tests)
- **Barcode_Label**: A printable label containing patient info, test names, barcode, and collection timestamp
- **Lab_Test**: A diagnostic test with defined sampleType, sampleVolume, and container fields (existing LabTest model)
- **Sample_Tracker**: The existing SampleTracking model that tracks individual samples through their lifecycle
- **Collection_Modal**: The existing modal dialog for sample collection (SampleCollectionModal component)

## Requirements

### Requirement 1: Sample Consolidation Logic

**User Story:** As a lab technician, I want the system to automatically determine how many tubes I need to collect and which tests go in which tube, so that I don't have to manually calculate sample consolidation based on the test catalog data.

#### Acceptance Criteria

1. WHEN a lab order contains multiple tests, THE Sample_Consolidation SHALL retrieve sampleType and container fields from each test's LabTest record
2. WHEN grouping tests for consolidation, THE Sample_Consolidation SHALL group tests by identical sampleType and container combinations from the LabTest catalog
3. WHEN calculating consolidated sample volume, THE Sample_Consolidation SHALL use the maximum sampleVolume value from the LabTest records in the group
4. WHEN a test's sampleVolume field is null, THE Sample_Consolidation SHALL use a default volume of 3ml for blood samples and 5ml for other sample types
5. THE Sample_Consolidation SHALL generate a unique barcode for each consolidated sample item

### Requirement 2: Sample Requirements Display in Collection Modal

**User Story:** As a lab technician, I want to see a clear list of all physical samples I need to collect with their tube types and volumes, so that I know exactly what to collect before starting.

#### Acceptance Criteria

1. WHEN opening the sample collection modal, THE Collection_Modal SHALL display a "Required Samples" section showing all consolidated samples
2. WHEN displaying each sample item, THE Collection_Modal SHALL show the container type with color-coded visual indicator (e.g., purple bar for EDTA)
3. WHEN displaying each sample item, THE Collection_Modal SHALL show the sample type (Blood, Urine, Serum, etc.) and required volume
4. WHEN displaying each sample item, THE Collection_Modal SHALL list all tests that will use that sample
5. WHEN displaying sample requirements, THE Collection_Modal SHALL show the total number of samples needed (e.g., "Required Samples (3)")

### Requirement 3: Multiple Barcode Generation

**User Story:** As a lab technician, I want a unique barcode generated for each physical tube I collect, so that I can track each tube separately through the lab workflow.

#### Acceptance Criteria

1. WHEN a technician clicks "Print Label" or "Print All Labels", THE Sample_Tracker SHALL generate a unique barcode for each sample that doesn't already have one
2. WHEN generating barcodes for multiple samples in one order, THE Sample_Tracker SHALL use sequential suffixes (e.g., SMP-2025-001234-01, SMP-2025-001234-02)
3. WHEN a barcode is generated, THE system SHALL store it in the modal state for later validation and collection
4. WHEN displaying sample items in the collection modal, THE Collection_Modal SHALL show the generated barcode for each sample (or "Print to generate" if not yet generated)
5. THE Sample_Tracker SHALL ensure all generated barcodes are unique across the entire system
6. WHEN the modal is opened without printing, THE system SHALL NOT generate barcodes to avoid wasting barcode sequences

### Requirement 4: Barcode Label Printing

**User Story:** As a lab technician, I want to print barcode labels for each tube, so that I can physically label the tubes immediately after collection.

#### Acceptance Criteria

1. WHEN viewing a sample item in the collection modal, THE Collection_Modal SHALL provide a "Print Label" button for that specific sample
2. WHEN viewing multiple sample items, THE Collection_Modal SHALL provide a "Print All Labels" button to print all labels in one operation
3. WHEN a print operation is initiated, THE system SHALL open the browser print dialog with print-optimized HTML
4. WHEN printing a label, THE label SHALL include patient name, MRN, test names, barcode (as scannable barcode), and collection timestamp
5. THE printed labels SHALL be formatted for standard 2" x 1" medical label sheets with proper margins and page breaks

### Requirement 5: Container Type Display from Test Catalog

**User Story:** As a lab technician, I want to see the container types defined in the test catalog, so that I use the correct tubes as specified by the lab's test definitions.

#### Acceptance Criteria

1. WHEN displaying sample requirements, THE Collection_Modal SHALL retrieve container types from the LabTest.container field for each test
2. WHEN displaying container types, THE Collection_Modal SHALL show color-coded visual indicators based on standard tube color mappings (EDTA→Purple, Plain→Red, Gel Separator→Yellow, etc.)
3. WHEN a test's container field contains a recognized tube type, THE system SHALL display the corresponding color indicator
4. WHEN a test's container field is null or unrecognized, THE system SHALL display a default indicator and log a warning
5. THE system SHALL support displaying any container type value stored in the LabTest.container field without hardcoded restrictions

### Requirement 6: Sample Collection Workflow Enhancement

**User Story:** As a lab technician, I want to mark each sample as collected individually and enter its barcode, so that I can track the collection status of each tube separately.

#### Acceptance Criteria

1. WHEN viewing sample items in the collection modal, THE Collection_Modal SHALL provide a checkbox or button to mark each sample as collected
2. WHEN marking a sample as collected, THE Collection_Modal SHALL enable a barcode input field for that specific sample
3. WHEN a barcode is entered for a sample, THE Sample_Tracker SHALL validate the barcode format and check for duplicates
4. WHEN all required samples are marked as collected with valid barcodes, THE Collection_Modal SHALL enable a "Complete Collection" button
5. WHEN collection is completed, THE Sample_Tracker SHALL update the lab order status to "collected" and record collection timestamps

### Requirement 7: Enhanced Lab Order API Response

**User Story:** As a system developer, I want the existing lab order API to include consolidated sample requirements in its response, so that the frontend can display sample details efficiently without additional API calls.

#### Acceptance Criteria

1. THE existing GET endpoint `/api/lab-orders/:id` SHALL be enhanced to include a `consolidatedSamples` field in the response when requested
2. WHEN the endpoint is called with query parameter `?includeSamples=true`, THE response SHALL include consolidated sample requirements calculated from the order's test items
3. WHEN returning sample requirements, THE response SHALL include for each consolidated sample: sampleType, container, containerColor (mapped from container name), volume (from sampleVolume), array of test objects, and generated barcode
4. WHEN the order has no tests, THE consolidatedSamples field SHALL be an empty array
5. THE consolidatedSamples SHALL be ordered by sample type (Blood first, then other types)
6. WHEN `?includeSamples=true` is NOT provided, THE response SHALL NOT include consolidatedSamples to maintain backward compatibility and avoid performance overhead for callers that don't need this data

### Requirement 8: Print-Optimized Label Layout

**User Story:** As a lab technician, I want barcode labels to print correctly on standard label sheets without wasting labels, so that I can use our existing label printers efficiently.

#### Acceptance Criteria

1. THE system SHALL generate HTML with CSS optimized for printing on 2" x 1" label sheets (50.8mm x 25.4mm)
2. WHEN printing multiple labels, THE system SHALL use CSS page-break-after property to separate each label
3. THE system SHALL include @media print CSS rules to hide non-printable UI elements (buttons, navigation, etc.)
4. WHEN rendering barcodes in labels, THE system SHALL use a barcode font or SVG/Canvas rendering for proper scanner readability
5. THE system SHALL provide appropriate margins (2mm) to prevent content from being cut off during printing

### Requirement 9: Visual Sample Summary in Orders List

**User Story:** As a lab technician, I want to see a quick summary of sample requirements in the orders list, so that I can prioritize orders and prepare materials before starting collection.

#### Acceptance Criteria

1. WHEN viewing the lab orders list, THE system SHALL display a sample summary badge for each order (e.g., "2 samples: 1× EDTA, 1× Serum")
2. WHEN displaying the sample summary, THE system SHALL use color-coded indicators matching tube cap colors
3. WHEN an order has only one sample type, THE summary SHALL show "1 sample: EDTA (Purple)" format
4. WHEN an order has multiple sample types, THE summary SHALL show count and types in abbreviated format
5. THE sample summary SHALL be calculated using the same Sample_Consolidation logic as the collection modal

### Requirement 10: Sample Collection Status Tracking

**User Story:** As a lab technician, I want to see which samples have been collected and which are pending for each order, so that I can resume interrupted collections without confusion.

#### Acceptance Criteria

1. WHEN viewing sample items in the collection modal, THE Collection_Modal SHALL display collection status for each sample (Pending, Collected)
2. WHEN a sample is marked as collected, THE system SHALL persist the collection status immediately to the database
3. WHEN reopening the collection modal for a partially collected order, THE Collection_Modal SHALL show previously collected samples with their barcodes
4. WHEN all samples for an order are collected, THE system SHALL update the order status to "collected" and move it to the Processing tab
5. WHEN viewing the orders list, THE system SHALL show a progress indicator for partially collected orders (e.g., "2/3 samples collected")

### Requirement 11: Barcode Label Content Requirements

**User Story:** As a lab technician, I want barcode labels to contain all necessary information for sample identification, so that samples can be tracked throughout the lab without referring back to the system.

#### Acceptance Criteria

1. WHEN printing a barcode label, THE label SHALL include the patient's full name in a readable font size (minimum 10pt)
2. WHEN printing a barcode label, THE label SHALL include the patient's MRN for unique identification
3. WHEN printing a barcode label, THE label SHALL include a comma-separated list of test names that use this sample
4. WHEN printing a barcode label, THE label SHALL include the barcode as a scannable barcode image (Code 128 or Code 39 format)
5. WHEN printing a barcode label, THE label SHALL include the collection date and time in DD/MM/YYYY HH:MM format

### Requirement 12: Sample Volume Calculation from Test Catalog

**User Story:** As a lab technician, I want to know the exact volume of blood to draw for each tube based on test catalog specifications, so that I collect sufficient sample for all tests without excess.

#### Acceptance Criteria

1. WHEN consolidating samples, THE Sample_Consolidation SHALL retrieve sampleVolume from each test's LabTest record
2. WHEN calculating required volume for a consolidated sample, THE Sample_Consolidation SHALL use the maximum sampleVolume value among all tests in the group
3. WHEN a test's sampleVolume field is null, THE Sample_Consolidation SHALL use a default volume of 3ml for blood samples and 5ml for other sample types
4. WHEN displaying sample requirements, THE Collection_Modal SHALL show the calculated volume with units (e.g., "5ml", "10ml")
5. THE Sample_Consolidation SHALL add a 10% buffer to the calculated volume to account for testing repeats (e.g., 5ml becomes 5.5ml, rounded up to 6ml)

### Requirement 13: Test Catalog Data Quality

**User Story:** As a system administrator, I want to ensure that tests in the catalog have complete sample collection information, so that sample consolidation works correctly.

#### Acceptance Criteria

1. WHEN viewing the test catalog, THE system SHALL highlight tests with missing sampleType, container, or sampleVolume fields
2. WHEN a test is created or updated, THE system SHALL validate that sampleType is provided (required field)
3. WHEN a test has a null container field, THE system SHALL display a warning in the admin interface indicating incomplete test definition
4. WHEN a test has a null sampleVolume field, THE system SHALL display a warning in the admin interface indicating incomplete test definition
5. THE system SHALL provide a report showing all tests with incomplete sample collection information for administrative review

### Requirement 14: Sample Collection Error Handling

**User Story:** As a lab technician, I want clear error messages when sample collection fails, so that I can correct issues without losing entered data.

#### Acceptance Criteria

1. IF a barcode validation fails, THEN THE Collection_Modal SHALL display a clear error message and keep the input field focused
2. IF a duplicate barcode is entered, THEN THE system SHALL show an error message indicating which order already uses that barcode
3. IF the collection API call fails, THEN THE Collection_Modal SHALL retain all entered data and allow the technician to retry
4. IF a sample is marked as collected but no barcode is entered, THEN THE Collection_Modal SHALL prevent completing the collection and highlight the missing barcode
5. IF the user attempts to close the modal with unsaved changes, THEN THE Collection_Modal SHALL show a confirmation dialog warning about data loss

### Requirement 15: Integration with Existing Sample Reception

**User Story:** As a lab technician, I want in-center collected samples to appear in the sample reception workflow, so that all samples follow the same tracking process regardless of collection mode.

#### Acceptance Criteria

1. WHEN samples are collected in-center, THE Sample_Tracker SHALL create SampleTracking records with collectionMode set to "walk_in" or "scheduled"
2. WHEN in-center samples are collected, THE Sample_Tracker SHALL set the collectedAt timestamp and collectedBy user ID
3. WHEN in-center collected samples need to be received in the lab, THE existing sample reception page SHALL display them alongside home collection samples
4. WHEN receiving in-center samples, THE sample reception workflow SHALL process them identically to home collection samples
5. THE Sample_Tracker SHALL maintain consistent data structure across all collection modes for unified reporting and analytics

## Critical Requirements (Added from Senior Technician Review)

### Requirement 16: Sample Rejection Workflow

**User Story:** As a lab technician, I want to reject unusable samples and initiate recollection, so that we don't waste time processing invalid samples and can get valid results for patients.

#### Acceptance Criteria

1. WHEN viewing a collected sample, THE Collection_Modal SHALL provide a "Reject Sample" button
2. WHEN rejecting a sample, THE system SHALL require selection of rejection reason from predefined list (Hemolyzed, Clotted, Insufficient Volume, Lipemic, Contaminated, Other)
3. WHEN a sample is rejected, THE system SHALL update SampleTracking status to "rejected" and record rejection reason and timestamp
4. WHEN a sample is rejected, THE system SHALL allow technician to initiate recollection with a NEW barcode
5. WHEN displaying rejected samples, THE system SHALL show rejection reason and maintain full audit trail
6. THE system SHALL track rejection metrics for quality improvement reporting

### Requirement 17: Fasting Status Verification

**User Story:** As a lab technician, I want to verify and record patient fasting status, so that test results are interpreted correctly and invalid results are flagged.

#### Acceptance Criteria

1. WHEN displaying sample requirements, THE Collection_Modal SHALL show fasting requirements for tests that require fasting (from LabTest.requiresFasting field)
2. WHEN a test requires fasting, THE Collection_Modal SHALL display a prominent "Fasting Required" indicator with duration (e.g., "12 hour fast required")
3. WHEN collecting samples for fasting tests, THE system SHALL require technician to confirm fasting status with radio buttons: "Patient Fasted" / "Patient Did Not Fast"
4. WHEN patient did not fast for fasting-required test, THE system SHALL show warning message but allow collection to proceed
5. WHEN patient did not fast, THE system SHALL flag the sample and result with "Non-Fasting" indicator visible to lab and reporting
6. THE fasting status SHALL be stored in SampleTracking and displayed on result reports

### Requirement 18: Sample Priority and STAT Handling

**User Story:** As a lab technician, I want to immediately identify and prioritize STAT/urgent samples, so that critical tests are processed first and patient safety is ensured.

#### Acceptance Criteria

1. WHEN displaying lab orders in the queue, THE system SHALL show priority indicator for each order (STAT, URGENT, ROUTINE)
2. WHEN an order is marked as STAT, THE system SHALL display a prominent red badge with "STAT" text
3. WHEN an order is marked as URGENT, THE system SHALL display a yellow badge with "URGENT" text
4. WHEN sorting the orders queue, THE system SHALL automatically sort STAT orders to the top, followed by URGENT, then ROUTINE
5. WHEN printing barcode labels for STAT samples, THE labels SHALL include prominent "STAT" text in red
6. WHEN displaying sample cards in collection modal, THE system SHALL show priority badge on each sample card
7. THE priority field SHALL be stored in LabOrder and SampleTracking for reporting and audit

### Requirement 19: Patient Identity Verification

**User Story:** As a lab technician, I want to verify patient identity before sample collection, so that we prevent wrong-patient errors and comply with regulatory requirements.

#### Acceptance Criteria

1. WHEN opening the sample collection modal, THE system SHALL display a patient verification screen BEFORE showing sample requirements
2. WHEN displaying patient verification, THE system SHALL show patient's full name, date of birth, and MRN in large, readable text
3. WHEN displaying patient verification, THE system SHALL include instruction text: "Please ask patient to state their full name and date of birth"
4. WHEN displaying patient verification, THE system SHALL require technician to check "Patient identity verified" checkbox before proceeding
5. WHEN patient identity cannot be verified, THE system SHALL provide "Cancel Collection" option with reason capture
6. WHEN identity is verified, THE system SHALL log verification timestamp and technician ID in audit trail
7. THE system SHALL NOT allow proceeding to sample collection without completing identity verification

### Requirement 20: Collection Time Tracking

**User Story:** As a lab technician, I want to track the exact time each sample was collected, so that time-sensitive tests are processed within acceptable timeframes.

#### Acceptance Criteria

1. WHEN a sample is marked as collected, THE system SHALL automatically record the collection timestamp for that specific sample
2. WHEN displaying collected samples, THE system SHALL show "Collected at: HH:MM AM/PM" for each sample
3. WHEN a sample has been collected but not yet processed, THE system SHALL calculate and display time elapsed since collection
4. WHEN time elapsed exceeds test-specific stability limits, THE system SHALL display a warning indicator (e.g., "Glucose: Process within 30 min")
5. THE collection timestamp SHALL be stored in SampleTracking.collectedAt field with precision to the minute

### Requirement 21: Actual Volume Verification

**User Story:** As a lab technician, I want to record the actual volume collected when it differs from required volume, so that the lab knows if there's sufficient sample for testing.

#### Acceptance Criteria

1. WHEN marking a sample as collected, THE Collection_Modal SHALL provide an optional "Actual Volume" input field
2. WHEN actual volume is entered and is less than required volume, THE system SHALL display a warning: "Insufficient volume - Lab may not be able to run all tests"
3. WHEN actual volume is insufficient, THE system SHALL allow technician to add notes explaining the situation (e.g., "Difficult vein, patient refused additional attempts")
4. WHEN actual volume is recorded, THE system SHALL store it in SampleTracking for lab review
5. WHEN actual volume is insufficient, THE system SHALL flag the sample for lab supervisor review before processing

### Requirement 22: Collection Site Documentation

**User Story:** As a lab technician, I want to document which arm or site was used for collection, so that future collections can avoid problematic sites and improve patient experience.

#### Acceptance Criteria

1. WHEN collecting a sample, THE Collection_Modal SHALL provide an optional "Collection Site" dropdown with options: Left Arm, Right Arm, Left Hand, Right Hand, Foot, Other
2. WHEN "Other" is selected, THE system SHALL provide a text field for specifying the site
3. WHEN collection site is documented, THE system SHALL store it in SampleTracking
4. WHEN viewing patient history, THE system SHALL display previous collection sites to help technicians plan future collections
5. THE collection site information SHALL be optional but recommended for quality improvement tracking
