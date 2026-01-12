const testPatient = {
  firstName: 'Test',
  lastName: 'Patient',
  dateOfBirth: '1990-01-01',
  gender: 'male',
  email: 'test@example.com',
  phone: '+1234567890',
  address: '123 Test St',
  emergencyContactName: 'Emergency Contact',
  emergencyContactRelationship: 'Spouse',
  emergencyContactPhone: '+1234567890',
  isFastTrack: true
};

console.log('Testing patient creation endpoint...');
console.log('Payload:', JSON.stringify(testPatient, null, 2));

fetch('http://localhost:3001/api/patients', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Cookie': 'session-token=test-session'
  },
  body: JSON.stringify(testPatient)
})
.then(async res => {
  console.log('Status:', res.status);
  console.log('Headers:', Object.fromEntries(res.headers.entries()));
  const text = await res.text();
  console.log('Response:', text);
  
  if (!res.ok) {
    console.error('❌ Request failed');
  } else {
    console.log('✅ Request successful');
  }
})
.catch(err => {
  console.error('❌ Network error:', err.message);
});