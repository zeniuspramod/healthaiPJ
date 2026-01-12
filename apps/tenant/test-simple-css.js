/**
 * Simple CSS test
 */

async function testCSS() {
    try {
        const response = await fetch('http://localhost:3001/login');
        const html = await response.text();
        
        console.log('Login page response status:', response.status);
        console.log('HTML contains gradient classes:', html.includes('bg-gradient-to-b'));
        console.log('HTML contains text-white:', html.includes('text-white'));
        console.log('HTML contains backdrop-blur:', html.includes('backdrop-blur'));
        
        // Check if CSS is being compiled
        const cssMatch = html.match(/_next\/static\/css\/[^"]+\.css/);
        if (cssMatch) {
            console.log('CSS file found:', cssMatch[0]);
        } else {
            console.log('No CSS file found in HTML');
        }
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

testCSS();