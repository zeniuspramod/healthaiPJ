const puppeteer = require('puppeteer');

async function testCSSFix() {
  console.log('🧪 Testing CSS Fix...');
  
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  try {
    const page = await browser.newPage();
    
    // Navigate to dashboard
    console.log('📍 Navigating to dashboard...');
    await page.goto('http://localhost:3001/dashboard', { 
      waitUntil: 'networkidle0',
      timeout: 30000 
    });
    
    // Check if CSS is loaded
    console.log('🎨 Checking CSS loading...');
    
    // Check for Tailwind CSS classes being applied
    const hasBackgroundColor = await page.evaluate(() => {
      const body = document.body;
      const computedStyle = window.getComputedStyle(body);
      return computedStyle.backgroundColor !== 'rgba(0, 0, 0, 0)' && computedStyle.backgroundColor !== '';
    });
    
    // Check for specific dashboard elements with styling
    const dashboardTitle = await page.$('h1');
    const hasTitleStyling = await page.evaluate((element) => {
      if (!element) return false;
      const computedStyle = window.getComputedStyle(element);
      return computedStyle.fontSize !== '16px'; // Should be larger than default
    }, dashboardTitle);
    
    // Check for CSS file in network requests
    const cssRequests = await page.evaluate(() => {
      const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]'));
      return links.map(link => link.href);
    });
    
    console.log('📊 CSS Test Results:');
    console.log(`   Background Color Applied: ${hasBackgroundColor ? '✅' : '❌'}`);
    console.log(`   Title Styling Applied: ${hasTitleStyling ? '✅' : '❌'}`);
    console.log(`   CSS Files Found: ${cssRequests.length > 0 ? '✅' : '❌'}`);
    
    if (cssRequests.length > 0) {
      console.log('   CSS Files:');
      cssRequests.forEach(css => console.log(`     - ${css}`));
    }
    
    // Check for specific Tailwind classes
    const tailwindElements = await page.evaluate(() => {
      const elements = document.querySelectorAll('[class*="bg-"], [class*="text-"], [class*="p-"], [class*="m-"]');
      return elements.length;
    });
    
    console.log(`   Elements with Tailwind classes: ${tailwindElements}`);
    
    const overallSuccess = hasBackgroundColor && hasTitleStyling && cssRequests.length > 0;
    
    console.log(`\n🎯 Overall CSS Status: ${overallSuccess ? '✅ WORKING' : '❌ NOT WORKING'}`);
    
    if (overallSuccess) {
      console.log('🎉 CSS styling is now working correctly!');
      console.log('   - Tailwind CSS classes are being compiled');
      console.log('   - Styles are being applied to elements');
      console.log('   - Dashboard should look properly styled');
    } else {
      console.log('⚠️  CSS issues still exist:');
      if (!hasBackgroundColor) console.log('   - Background colors not applied');
      if (!hasTitleStyling) console.log('   - Typography styling not applied');
      if (cssRequests.length === 0) console.log('   - No CSS files loaded');
    }
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
  } finally {
    await browser.close();
  }
}

testCSSFix().catch(console.error);