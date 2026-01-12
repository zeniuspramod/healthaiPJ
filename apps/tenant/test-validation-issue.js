// Simple validation test to identify the issue
console.log('🔍 Analyzing patient validation issue...\n');

// The provided data
const patientData = {
  "firstName": "PRAMOD",
  "lastName": "JOSHI", 
  "dateOfBirth": "2018-12-31",
  "gender": "male",
  "phone": "+91 9898989898",
  "email": "pramod.joshi@zeniusit.com",
  "address": "Saket",
  "city": "Floral",
  "state": "Uttar Pradesh", 
  "zipCode": "20103",
  "country": "India",
  "preferredCommunicationMethod": "email",
  "bloodType": "O+",
  "emergencyContactName": "PRAMOD JOSHI",
  "emergencyContactPhone": "09716341491",
  "emergencyContactRelationship": "Parent ",
  "conditions": [],
  "insurancePolicies": [],
  "documents": [],
  "consents": [],
  "lifestyle": {},
  "socialDeterminants": {},
  "allergies": [],
  "familyHistory": [],
  "mentalHealthAssessments": [],
  "careGaps": [],
  "journeyStages": [],
  "symptomLogs": [],
  "reminders": []
};

console.log('📋 Analyzing potential validation issues:\n');

// Check phone number format
const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
console.log('📞 Phone Number Analysis:');
console.log(`Patient phone: "${patientData.phone}"`);
console.log(`Regex test: ${phoneRegex.test(patientData.phone)}`);
console.log(`Issue: Phone has space after country code - may not match strict regex\n`);

console.log('📞 Emergency Contact Phone Analysis:');
console.log(`Emergency phone: "${patientData.emergencyContactPhone}"`);
console.log(`Regex test: ${phoneRegex.test(patientData.emergencyContactPhone)}`);
console.log(`Issue: Emergency phone starts with 0, not +91\n`);

console.log('👤 Emergency Contact Relationship:');
console.log(`Relationship: "${patientData.emergencyContactRelationship}"`);
console.log(`Length: ${patientData.emergencyContactRelationship.length}`);
console.log(`Has trailing space: ${patientData.emergencyContactRelationship.endsWith(' ')}`);
console.log(`Trimmed: "${patientData.emergencyContactRelationship.trim()}"\n`);

console.log('📧 Email Analysis:');
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
console.log(`Email: "${patientData.email}"`);
console.log(`Basic email test: ${emailRegex.test(patientData.email)}\n`);

console.log('📅 Date of Birth Analysis:');
console.log(`DOB: "${patientData.dateOfBirth}"`);
const dobDate = new Date(patientData.dateOfBirth);
const age = new Date().getFullYear() - dobDate.getFullYear();
console.log(`Calculated age: ${age} years`);
console.log(`Note: This makes the patient ${age} years old (very young)\n`);

console.log('🎯 LIKELY ISSUES:');
console.log('1. Phone number "+91 9898989898" has space - regex may be too strict');
console.log('2. Emergency phone "09716341491" doesn\'t match international format');
console.log('3. Relationship "Parent " has trailing space');
console.log('4. Patient would be 6 years old (DOB: 2018-12-31)');

console.log('\n💡 RECOMMENDED FIXES:');
console.log('1. Update phone regex to handle spaces in international numbers');
console.log('2. Normalize phone numbers by removing spaces before validation');
console.log('3. Trim string fields before validation');
console.log('4. Add age validation warnings for unusual ages');