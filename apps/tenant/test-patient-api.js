// Test the actual patient creation API with the fixed validation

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

async function testPatientCreation() {
    try {
        console.log('Testing patient creation API with fixed validation...');
        
        const response = await fetch('http://localhost:3001/api/patients', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(testPatientData)
        });

        const result = await response.json();
        
        if (response.ok) {
            console.log('✅ Patient creation SUCCESSFUL!');
            console.log('Created patient:', result);
        } else {
            console.log('❌ Patient creation FAILED:');
            console.log('Status:', response.status);
            console.log('Error:', result);
        }
    } catch (error) {
        console.log('❌ Network error:', error.message);
        console.log('Make sure the tenant portal is running on port 3001');
    }
}

testPatientCreation();