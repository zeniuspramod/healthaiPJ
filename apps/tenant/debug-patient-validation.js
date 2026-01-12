// Debug patient validation with the provided data
import { createPatientSchema } from './lib/validations/patient.ts';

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

console.log('🔍 Testing patient validation with provided data...\n');

try {
  const result = createPatientSchema.parse(patientData);
  console.log('✅ Validation passed!');
  console.log('Validated data:', JSON.stringify(result, null, 2));
} catch (error) {
  console.log('❌ Validation failed!');
  console.log('Error details:', error.message);
  
  if (error.errors) {
    console.log('\n📋 Specific validation errors:');
    error.errors.forEach((err, index) => {
      console.log(`${index + 1}. Field: ${err.path.join('.')}`);
      console.log(`   Error: ${err.message}`);
      console.log(`   Code: ${err.code}`);
      if (err.received !== undefined) {
        console.log(`   Received: "${err.received}"`);
      }
      if (err.expected !== undefined) {
        console.log(`   Expected: ${err.expected}`);
      }
      console.log('');
    });
  }
}

// Test individual problematic fields
console.log('\n🔬 Testing individual fields:');

// Test phone number
console.log('\n📞 Phone number validation:');
const phoneRegex = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/;
const testPhone = "+91 9898989898";
console.log(`Phone: "${testPhone}"`);
console.log(`Matches regex: ${phoneRegex.test(testPhone)}`);

// Test emergency contact phone
const emergencyPhone = "09716341491";
console.log(`Emergency phone: "${emergencyPhone}"`);
console.log(`Matches regex: ${phoneRegex.test(emergencyPhone)}`);

// Test relationship with trailing space
const relationship = "Parent ";
console.log(`Relationship: "${relationship}" (length: ${relationship.length})`);
console.log(`Trimmed: "${relationship.trim()}"`);

console.log('\n🎯 Analysis complete!');