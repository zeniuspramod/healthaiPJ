async function debugHTMLSource() {
  console.log('🔍 Debugging HTML Source...');
  
  try {
    const response = await fetch('http://localhost:3001/dashboard');
    const html = await response.text();
    
    console.log('📄 HTML Response Length:', html.length);
    
    // Look for any CSS-related elements
    const linkTags = html.match(/<link[^>]*>/g) || [];
    const styleTags = html.match(/<style[^>]*>[\s\S]*?<\/style>/g) || [];
    
    console.log('\n🔗 Link Tags Found:');
    linkTags.forEach((link, i) => {
      console.log(`  ${i + 1}. ${link}`);
    });
    
    console.log('\n🎨 Style Tags Found:');
    styleTags.forEach((style, i) => {
      console.log(`  ${i + 1}. ${style.substring(0, 100)}...`);
    });
    
    // Look for Next.js specific patterns
    const nextStaticMatches = html.match(/_next\/static\/[^"']*/g) || [];
    console.log('\n📦 Next.js Static Assets:');
    nextStaticMatches.forEach((asset, i) => {
      console.log(`  ${i + 1}. ${asset}`);
    });
    
    // Check for CSS imports in the HTML
    const cssImports = html.match(/import[^;]*\.css[^;]*;/g) || [];
    console.log('\n📥 CSS Imports:');
    cssImports.forEach((imp, i) => {
      console.log(`  ${i + 1}. ${imp}`);
    });
    
    // Look for any error messages
    const errorPatterns = [
      /error/gi,
      /failed/gi,
      /cannot find/gi,
      /module not found/gi
    ];
    
    console.log('\n⚠️  Potential Errors in HTML:');
    errorPatterns.forEach(pattern => {
      const matches = html.match(pattern) || [];
      if (matches.length > 0) {
        console.log(`  - Pattern "${pattern.source}": ${matches.length} matches`);
      }
    });
    
    // Save a snippet of the HTML for manual inspection
    const headSection = html.match(/<head[\s\S]*?<\/head>/i);
    if (headSection) {
      console.log('\n📋 Head Section (first 500 chars):');
      console.log(headSection[0].substring(0, 500) + '...');
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }
}

debugHTMLSource().catch(console.error);