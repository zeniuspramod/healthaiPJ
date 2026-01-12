async function debugSuperAdminErrors() {
  console.log('🔍 Debugging Super Admin Portal Errors...');
  
  try {
    const response = await fetch('http://localhost:3000');
    const html = await response.text();
    
    // Look for specific error patterns
    const errorPatterns = [
      { name: 'JavaScript Errors', pattern: /error|Error|ERROR/g },
      { name: 'Failed Requests', pattern: /failed|Failed|FAILED/g },
      { name: 'Module Not Found', pattern: /module not found|Module not found|Cannot find module/gi },
      { name: 'Database Errors', pattern: /database|Database|connection/gi },
      { name: 'Authentication Errors', pattern: /auth|Auth|authentication|unauthorized/gi }
    ];
    
    console.log('📋 Error Analysis:');
    errorPatterns.forEach(({ name, pattern }) => {
      const matches = html.match(pattern) || [];
      if (matches.length > 0) {
        console.log(`   ${name}: ${matches.length} matches`);
        // Show first few matches
        const uniqueMatches = [...new Set(matches)].slice(0, 3);
        uniqueMatches.forEach(match => console.log(`     - "${match}"`));
      }
    });
    
    // Check for specific Next.js error indicators
    const nextjsErrors = [
      'Application error',
      'Internal Server Error',
      'This page could not be found',
      'There was an error while hydrating'
    ];
    
    console.log('\n🔧 Next.js Specific Issues:');
    nextjsErrors.forEach(errorText => {
      if (html.includes(errorText)) {
        console.log(`   ⚠️  Found: "${errorText}"`);
      }
    });
    
    // Check server logs for more details
    console.log('\n📊 Server Response Details:');
    console.log(`   Status: ${response.status}`);
    console.log(`   Content-Type: ${response.headers.get('content-type')}`);
    console.log(`   Content-Length: ${html.length}`);
    
    // Extract title for context
    const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    if (titleMatch) {
      console.log(`   Page Title: "${titleMatch[1]}"`);
    }
    
  } catch (error) {
    console.error('❌ Debug failed:', error.message);
  }
}

debugSuperAdminErrors().catch(console.error);