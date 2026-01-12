// Simple test to verify phone number normalization logic

// Phone normalization function (copied from TypeScript)
const normalizePhoneNumber = (phone) => {
  if (!phone) return phone;
  // Keep leading + and remove all other non-digit characters
  return phone.replace(/(?!^\+)\D/g, '');
}

// Phone validation function (copied from TypeScript)
const isValidPhoneNumber = (phone) => {
  if (!phone) return false;
  
  const patterns = [
    /^\+\d{10,15}$/, // International format: +919876543210
    /^\d{10}$/, // US format: 9876543210
    /^\d{11}$/, // With country code: 19876543210
    /^0\d{10}$/, // Indian format: 09876543210
  ];
  
  return patterns.some(pattern => pattern.test(phone));
}

// Test the problematic phone numbers
const testCases = [
    "+91 9898989898", // This was failing before
    "09716341491",    // Emergency contact format
    "(555) 123-4567", // US format with parentheses
    "555-123-4567",   // US format with hyphens
    "+1 555 123 4567" // International with spaces
];

console.log('Testing phone number normalization and validation:');
console.log('='.repeat(60));

testCases.forEach(phone => {
    const normalized = normalizePhoneNumber(phone);
    const isValid = isValidPhoneNumber(normalized);
    
    console.log(`Original: "${phone}"`);
    console.log(`Normalized: "${normalized}"`);
    console.log(`Valid: ${isValid ? '✅' : '❌'}`);
    console.log('-'.repeat(40));
});

// Test string trimming
const testString = "Parent ";
const trimmed = testString.trim();
console.log(`\nString trimming test:`);
console.log(`Original: "${testString}" (length: ${testString.length})`);
console.log(`Trimmed: "${trimmed}" (length: ${trimmed.length})`);
console.log(`Trimming works: ${trimmed === "Parent" ? '✅' : '❌'}`);