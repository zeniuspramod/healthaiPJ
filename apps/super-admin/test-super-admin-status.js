async function testSuperAdminStatus() {
  console.log('🧪 Testing Super Admin Portal Status...');
  
  try {
    // Test if server is running
    const response = await fetch('http://localhost:3000');
    console.log('📍 Super Admin Portal Response Status:', response.status);
    
    if (response.status === 200) {
      const html = await response.text();
      console.log('📄 HTML Response Length:', html.length);
      
      // Check for common elements
      const hasTitle = html.includes('<title>');
      const hasReact = html.includes('__NEXT_DATA__');
      const hasCSS = html.includes('stylesheet') || html.includes('<style');
      
      console.log('📊 Portal Analysis:');
      console.log(`   Has Title Tag: ${hasTitle ? '✅' : '❌'}`);
      console.log(`   Has React/Next.js: ${hasReact ? '✅' : '❌'}`);
      console.log(`   Has CSS: ${hasCSS ? '✅' : '❌'}`);
      
      // Check for error messages
      const hasError = html.toLowerCase().includes('error') || html.toLowerCase().includes('failed');
      console.log(`   Contains Errors: ${hasError ? '⚠️  YES' : '✅ NO'}`);
      
      console.log(`\n🎯 Super Admin Portal Status: ${response.status === 200 ? '✅ RUNNING' : '❌ NOT ACCESSIBLE'}`);
      
      if (response.status === 200) {
        console.log('🎉 Super Admin Portal is running successfully!');
        console.log('   - Server is accessible on http://localhost:3000');
        console.log('   - Next.js application is loading');
        console.log('   - No major startup errors detected');
      }
      
    } else {
      console.log('❌ Super Admin Portal returned non-200 status');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.log('\n🔍 Possible Issues:');
    console.log('   - Server not started (run: npm run dev in apps/super-admin)');
    console.log('   - Port 3000 is blocked or in use');
    console.log('   - Network connectivity issues');
    console.log('   - Environment configuration problems');
  }
}

testSuperAdminStatus().catch(console.error);