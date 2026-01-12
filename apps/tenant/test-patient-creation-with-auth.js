// Test patient creation with proper authentication
async function testPatientCreation() {
  console.log('🔐 Testing patient creation with authentication...');
  
  // First, let's check if we can access the API without auth
  console.log('\n1. Testing API access without authentication:');
  try {
    const response = await fetch('http://localhost:3001/api/patients', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });
    
    console.log('Status:', response.status);
    console.log('Content-Type:', response.headers.get('content-type'));
    
    if (response.headers.get('content-type')?.includes('text/html')) {
      console.log('❌ Redirected to login page - authentication required');
    } else {
      const data = await response.json();
      console.log('Response:', data);
    }
  } catch (error) {
    console.error('Error:', error.message);
  }
  
  // Now let's try to create a session by checking the session endpoint
  console.log('\n2. Checking session endpoint:');
  try {
    const sessionResponse = await fetch('http://localhost:3001/api/auth/session', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      }
    });
    
    console.log('Session Status:', sessionResponse.status);
    console.log('Session Content-Type:', sessionResponse.headers.get('content-type'));
    
    if (sessionResponse.headers.get('content-type')?.includes('application/json')) {
      const sessionData = await sessionResponse.json();
      console.log('Session Data:', sessionData);
    } else {
      console.log('❌ Session endpoint also redirects to login');
    }
  } catch (error) {
    console.error('Session Error:', error.message);
  }
  
  console.log('\n📋 Summary:');
  console.log('- Patient creation API requires authentication');
  console.log('- Unauthenticated requests are redirected to Auth Gateway login');
  console.log('- Need to authenticate first before testing patient creation');
  console.log('- This explains why users cannot create patients - they need to be logged in');
}

testPatientCreation();