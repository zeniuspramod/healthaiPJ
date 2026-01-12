const { createPatientSchema } = require('./lib/validations/patient.ts');

// Test data that was previously failing
const testPatientData = {
    "firstName": "PRAMOD",
    "lastName": "JOSHI",
    "dateOfBirth": "2018-12-31",
    "gender": "male",
    "phone": "+91 9898989898", // This was failing before
    "email": "pramod.joshi@zeniusit.com",
    "address": "Saket",
    "city": "Floral",
    "state": "Uttar Pradesh",
    "zipCode": "20103",
    "country": "India",
    "preferredCommunicationMethod": "email",
    "bloodType": "O+",
    "emergencyContactName": "PRAMOD JOSHI",
    "emergencyContactPhone": "09716341491", // This was also an issue
    "emergencyContactRelationship": "Parent ", // Trailing space issue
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

console.log('Testing patient validation with previously failing data...');

try {
    const result = createPatientSchema.parse(testPatientData);
    console.log('✅ Validation PASSED!');
    console.log('Normalized phone:', result.phone);
    console.log('Normalized emergency phone:', result.emergencyContactPhone);
    console.log('Trimmed relationship:', `"${result.emergencyContactRelationship}"`);
} catch (error) {
    console.log('❌ Validation FAILED:');
    console.log(error.errors || error.message);
}

// Test additional phone number formats
const phoneTestCases = [
    "+91 9898989898",
    "(555) 123-4567",
    "555-123-4567",
    "555.123.4567",
    "09716341491",
    "+1 555 123 4567"
];

console.log('\nTesting various phone number formats:');
phoneTestCases.forEach(phone => {
    try {
        const testData = { ...testPatientData, phone };
        const result = createPatientSchema.parse(testData);
        console.log(`✅ "${phone}" → "${result.phone}"`);
    } catch (error) {
        console.log(`❌ "${phone}" failed:`, error.errors?.[0]?.message || error.message);
    }
});