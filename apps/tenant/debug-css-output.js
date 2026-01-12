/**
 * Debug CSS output
 */

async function debugCSS() {
    try {
        const response = await fetch('http://localhost:3001/test-dashboard');
        const html = await response.text();
        
        console.log('=== HTML HEAD SECTION ===');
        const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
        if (headMatch) {
            console.log(headMatch[1]);
        }
        
        console.log('\n=== LOOKING FOR CSS REFERENCES ===');
        const cssRefs = html.match(/href="[^"]*\.css[^"]*"/g);
        if (cssRefs) {
            console.log('CSS files found:', cssRefs);
        } else {
            console.log('No CSS files found in HTML');
        }
        
        console.log('\n=== LOOKING FOR STYLE TAGS ===');
        const styleTags = html.match(/<style[^>]*>[\s\S]*?<\/style>/gi);
        if (styleTags) {
            console.log('Inline styles found:', styleTags.length);
        } else {
            console.log('No inline styles found');
        }
        
        console.log('\n=== BODY CLASSES ===');
        const bodyMatch = html.match(/<body[^>]*class="([^"]*)"[^>]*>/i);
        if (bodyMatch) {
            console.log('Body classes:', bodyMatch[1]);
        } else {
            console.log('No body classes found');
        }
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

debugCSS();