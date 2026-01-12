/**
 * Test the test dashboard page directly
 */

async function testDashboardDirect() {
    try {
        const response = await fetch('http://localhost:3001/test-dashboard');
        console.log('Test Dashboard Status:', response.status);
        
        if (response.ok) {
            const html = await response.text();
            
            // Check for styling elements
            const hasBackground = html.includes('bg-[#F8FAFB]');
            const hasColors = html.includes('text-[#1E3A5F]') && html.includes('bg-[#FF6B35]');
            const hasCards = html.includes('CardContent') || html.includes('card');
            
            console.log('Background styling:', hasBackground ? '✅' : '❌');
            console.log('Color scheme:', hasColors ? '✅' : '❌');
            console.log('Card components:', hasCards ? '✅' : '❌');
            
            // Check if CSS is being applied
            const hasCSS = html.includes('_next/static/css/') || html.includes('<style');
            console.log('CSS loading:', hasCSS ? '✅' : '❌');
            
        } else {
            console.log('Failed to load test dashboard');
        }
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

testDashboardDirect();