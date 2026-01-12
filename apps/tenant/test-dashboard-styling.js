/**
 * Test script to check dashboard styling and API responses
 */

async function testDashboard() {
    console.log('🎨 Testing Dashboard Styling and API...\n');

    const baseUrl = 'http://localhost:3001';
    
    try {
        // Test 1: Check if dashboard page loads
        console.log('1. Testing dashboard page...');
        const dashboardResponse = await fetch(`${baseUrl}/dashboard`, {
            redirect: 'manual'
        });
        
        if (dashboardResponse.status === 302 || dashboardResponse.status === 307) {
            const location = dashboardResponse.headers.get('location');
            console.log(`   ✅ Dashboard redirects to auth (as expected): ${location}`);
        } else if (dashboardResponse.status === 200) {
            const html = await dashboardResponse.text();
            console.log('   ✅ Dashboard page loads (Status: 200)');
            
            // Check for key styling elements
            const hasProperStyling = html.includes('bg-[#F8FAFB]') && 
                                   html.includes('text-[#1E3A5F]') && 
                                   html.includes('bg-[#FF6B35]');
            
            console.log(`   CSS Classes Present: ${hasProperStyling ? '✅' : '❌'}`);
            
            // Check for dashboard layout components
            const hasLayout = html.includes('DashboardLayout') || 
                            html.includes('Dashboard') ||
                            html.includes('Total Patients');
            
            console.log(`   Dashboard Content: ${hasLayout ? '✅' : '❌'}`);
            
        } else {
            console.log(`   ⚠️  Unexpected dashboard response: ${dashboardResponse.status}`);
        }

        // Test 2: Check dashboard stats API (this will fail without auth, but we can see the error)
        console.log('\n2. Testing dashboard stats API...');
        const statsResponse = await fetch(`${baseUrl}/api/dashboard/stats`);
        console.log(`   Stats API Status: ${statsResponse.status}`);
        
        if (statsResponse.status === 401) {
            console.log('   ✅ API correctly requires authentication');
        } else if (statsResponse.status === 200) {
            const data = await statsResponse.json();
            console.log('   ✅ API returns data:', Object.keys(data));
        }

        console.log('\n🎉 Dashboard Test Complete!');

    } catch (error) {
        console.error('❌ Dashboard test failed:', error.message);
    }
}

testDashboard();