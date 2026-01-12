const http = require('http');

async function testCSSFix() {
  console.log('🧪 Testing CSS Fix...');
  
  try {
    // Test if server is running
    const response = await fetch('http://localhost:3001/dashboard');
    const html = await response.text();
    
    console.log('📍 Dashboard Response Status:', response.status);
    
    // Check for CSS file references in HTML
    const cssMatches = html.match(/_next\/static\/css\/[^"]+\.css/g) || [];
    const hasCSS = cssMatches.length > 0;
    
    // Check for Tailwind classes in HTML
    const hasTailwindClasses = /class="[^"]*(?:bg-|text-|p-|m-|flex|grid|rounded)/g.test(html);
    
    // Check for specific styling elements
    const hasStyledElements = html.includes('bg-[#F8FAFB]') || html.includes('text-[#1E3A5F]');
    
    console.log('📊 CSS Test Results:');
    console.log(`   CSS Files in HTML: ${hasCSS ? '✅' : '❌'} (${cssMatches.length} found)`);
    console.log(`   Tailwind Classes in HTML: ${hasTailwindClasses ? '✅' : '❌'}`);
    console.log(`   Styled Elements: ${hasStyledElements ? '✅' : '❌'}`);
    
    if (cssMatches.length > 0) {
      console.log('   CSS Files Found:');
      cssMatches.forEach(css => console.log(`     - ${css}`));
    }
    
    // Test CSS file accessibility
    if (cssMatches.length > 0) {
      try {
        const cssUrl = `http://localhost:3001/${cssMatches[0]}`;
        const cssResponse = await fetch(cssUrl);
        console.log(`   CSS File Accessible: ${cssResponse.status === 200 ? '✅' : '❌'} (${cssResponse.status})`);
        
        if (cssResponse.status === 200) {
          const cssContent = await cssResponse.text();
          const hasTailwindCSS = cssContent.includes('.bg-') || cssContent.includes('--tw-');
          console.log(`   Contains Tailwind CSS: ${hasTailwindCSS ? '✅' : '❌'}`);
        }
      } catch (error) {
        console.log(`   CSS File Accessible: ❌ (${error.message})`);
      }
    }
    
    const overallSuccess = hasCSS && hasTailwindClasses;
    
    console.log(`\n🎯 Overall CSS Status: ${overallSuccess ? '✅ WORKING' : '❌ NEEDS ATTENTION'}`);
    
    if (overallSuccess) {
      console.log('🎉 CSS styling appears to be working!');
      console.log('   - CSS files are being generated and referenced');
      console.log('   - Tailwind classes are present in HTML');
      console.log('   - Dashboard should be properly styled');
    } else {
      console.log('⚠️  CSS issues detected:');
      if (!hasCSS) console.log('   - No CSS files found in HTML');
      if (!hasTailwindClasses) console.log('   - No Tailwind classes found in HTML');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testCSSFix().catch(console.error);