/**
 * Check CSS file content
 */

async function checkCSS() {
    try {
        // Try to fetch the CSS file directly
        const cssUrl = 'http://localhost:3001/_next/static/chunks/%5Broot-of-the-server%5D__4369d875._.css';
        const response = await fetch(cssUrl);
        
        console.log('CSS file status:', response.status);
        
        if (response.ok) {
            const css = await response.text();
            console.log('CSS file size:', css.length, 'characters');
            
            // Check for key Tailwind classes
            const hasTailwind = css.includes('.bg-\\[\\#F8FAFB\\]') || css.includes('bg-[#F8FAFB]');
            const hasColors = css.includes('#FF6B35') || css.includes('#1E3A5F');
            const hasUtilities = css.includes('.text-') || css.includes('.bg-');
            
            console.log('Contains Tailwind classes:', hasTailwind ? '✅' : '❌');
            console.log('Contains brand colors:', hasColors ? '✅' : '❌');
            console.log('Contains utility classes:', hasUtilities ? '✅' : '❌');
            
            // Show first 500 characters
            console.log('\n=== CSS PREVIEW ===');
            console.log(css.substring(0, 500) + '...');
            
        } else {
            console.log('Failed to fetch CSS file');
        }
        
    } catch (error) {
        console.error('Error:', error.message);
    }
}

checkCSS();