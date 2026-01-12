async function testCSSFile() {
  console.log('🧪 Testing CSS File Access...');
  
  try {
    const cssUrl = 'http://localhost:3001/_next/static/chunks/%5Broot-of-the-server%5D__4369d875._.css';
    console.log('📍 Testing CSS URL:', cssUrl);
    
    const response = await fetch(cssUrl);
    console.log('📊 CSS Response Status:', response.status);
    console.log('📊 CSS Response Headers:', Object.fromEntries(response.headers.entries()));
    
    if (response.status === 200) {
      const cssContent = await response.text();
      console.log('📄 CSS Content Length:', cssContent.length);
      
      // Check for Tailwind CSS patterns
      const hasTailwindBase = cssContent.includes('*,::before,::after') || cssContent.includes('--tw-');
      const hasTailwindUtilities = cssContent.includes('.bg-') || cssContent.includes('.text-');
      const hasCustomVariables = cssContent.includes('--background') || cssContent.includes('--foreground');
      
      console.log('🎨 CSS Content Analysis:');
      console.log(`   Contains Tailwind Base: ${hasTailwindBase ? '✅' : '❌'}`);
      console.log(`   Contains Tailwind Utilities: ${hasTailwindUtilities ? '✅' : '❌'}`);
      console.log(`   Contains Custom Variables: ${hasCustomVariables ? '✅' : '❌'}`);
      
      // Show first 500 characters
      console.log('\n📋 CSS Content Preview (first 500 chars):');
      console.log(cssContent.substring(0, 500) + '...');
      
      // Show last 500 characters
      console.log('\n📋 CSS Content Preview (last 500 chars):');
      console.log('...' + cssContent.substring(cssContent.length - 500));
      
      const isWorking = hasTailwindBase || hasTailwindUtilities || hasCustomVariables;
      console.log(`\n🎯 CSS File Status: ${isWorking ? '✅ WORKING' : '❌ EMPTY/INVALID'}`);
      
    } else {
      console.log('❌ CSS file not accessible');
      
      // Try to get error details
      const errorText = await response.text();
      console.log('Error response:', errorText.substring(0, 200));
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  }
}

testCSSFile().catch(console.error);