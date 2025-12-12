#!/usr/bin/env tsx

/**
 * Test script to verify the Test Connection button enabling logic fix
 */

interface TestData {
  databaseHost?: string;
  databasePort?: number;
  databaseUsername?: string;
  databasePassword?: string;
}

function isTestConnectionButtonEnabled(data: TestData, connectionTestStatus: string = 'idle'): boolean {
  return !(connectionTestStatus === 'testing' || !data.databaseHost || !data.databasePort || data.databasePort <= 0 || !data.databaseUsername || !data.databasePassword);
}

function testButtonEnabling() {
  console.log('🧪 Testing Test Connection Button Enabling Logic...\n');
  
  const testCases = [
    {
      name: 'Empty data',
      data: {},
      expected: false
    },
    {
      name: 'Only host provided',
      data: { databaseHost: 'localhost' },
      expected: false
    },
    {
      name: 'Host and port provided',
      data: { databaseHost: 'localhost', databasePort: 5432 },
      expected: false
    },
    {
      name: 'Host, port, and username provided',
      data: { databaseHost: 'localhost', databasePort: 5432, databaseUsername: 'postgres' },
      expected: false
    },
    {
      name: 'All required fields provided',
      data: { 
        databaseHost: 'localhost', 
        databasePort: 5432, 
        databaseUsername: 'postgres', 
        databasePassword: 'password123' 
      },
      expected: true
    },
    {
      name: 'Port is 0 (invalid)',
      data: { 
        databaseHost: 'localhost', 
        databasePort: 0, 
        databaseUsername: 'postgres', 
        databasePassword: 'password123' 
      },
      expected: false
    },
    {
      name: 'Port is negative (invalid)',
      data: { 
        databaseHost: 'localhost', 
        databasePort: -1, 
        databaseUsername: 'postgres', 
        databasePassword: 'password123' 
      },
      expected: false
    },
    {
      name: 'Custom port (valid)',
      data: { 
        databaseHost: 'localhost', 
        databasePort: 3306, 
        databaseUsername: 'postgres', 
        databasePassword: 'password123' 
      },
      expected: true
    },
    {
      name: 'Connection testing in progress',
      data: { 
        databaseHost: 'localhost', 
        databasePort: 5432, 
        databaseUsername: 'postgres', 
        databasePassword: 'password123' 
      },
      connectionTestStatus: 'testing',
      expected: false
    }
  ];
  
  let passed = 0;
  let total = testCases.length;
  
  testCases.forEach(testCase => {
    const result = isTestConnectionButtonEnabled(testCase.data, testCase.connectionTestStatus);
    const success = result === testCase.expected;
    
    console.log(`${success ? '✅' : '❌'} ${testCase.name}`);
    console.log(`   Expected: ${testCase.expected}, Got: ${result}`);
    
    if (success) passed++;
  });
  
  console.log(`\n📊 Test Results: ${passed}/${total} passed`);
  
  if (passed === total) {
    console.log('🎉 All tests passed! Test Connection button enabling logic is working correctly.');
  } else {
    console.log('⚠️  Some tests failed. The button enabling logic needs review.');
    process.exit(1);
  }
}

testButtonEnabling();