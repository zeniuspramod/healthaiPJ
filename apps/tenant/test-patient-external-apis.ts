#!/usr/bin/env tsx

/**
 * Test script for Patient Portal External APIs
 * 
 * This script tests all the external API endpoints that the Patient Portal
 * will call to retrieve patient data from the Tenant Portal.
 * 
 * Usage:
 * npm run test:patient-apis
 * or
 * npx tsx test-patient-external-apis.ts
 */

import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

interface TestResult {
  endpoint: string
  method: string
  status: 'PASS' | 'FAIL' | 'SKIP'
  message: string
  responseTime?: number
}

const results: TestResult[] = []

// Test configuration
const BASE_URL = process.env.NEXTAUTH_URL || 'http://localhost:3001'
const PATIENT_PORTAL_API_KEY = process.env.PATIENT_PORTAL_API_KEY || 'test-patient-portal-key'

// Test patient ID (will be created if doesn't exist)
let testPatientId: string
let testTenantId: string

async function log(message: string, type: 'info' | 'success' | 'error' | 'warn' = 'info') {
  const colors = {
    info: '\x1b[36m',    // Cyan
    success: '\x1b[32m', // Green
    error: '\x1b[31m',   // Red
    warn: '\x1b[33m',    // Yellow
  }
  const reset = '\x1b[0m'
  console.log(`${colors[type]}${message}${reset}`)
}

async function setupTestData() {
  log('Setting up test data...', 'info')
  
  try {
    // Create or find test tenant config
    const tenantConfig = await prisma.tenantConfig.upsert({
      where: { tenantId: 'test-tenant-external-api' },
      update: {},
      create: {
        tenantId: 'test-tenant-external-api',
        tenantName: 'Test Tenant for External API',
        superAdminApiUrl: 'http://localhost:3000',
        superAdminApiKey: 'encrypted-test-key',
      },
    })
    
    testTenantId = tenantConfig.tenantId

    // Create test patient
    const patient = await prisma.patient.upsert({
      where: { mrn: 'TEST-EXT-API-001' },
      update: {},
      create: {
        tenantId: testTenantId,
        mrn: 'TEST-EXT-API-001',
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'male',
        email: 'john.doe.test@example.com',
        phone: '+1234567890',
        address: '123 Test Street',
        emergencyContactName: 'Jane Doe',
        emergencyContactRelationship: 'Spouse',
        emergencyContactPhone: '+1234567891',
      },
    })
    
    testPatientId = patient.id

    // Create test doctor
    const doctor = await prisma.user.upsert({
      where: { email: 'test.doctor.external@example.com' },
      update: {},
      create: {
        tenantId: testTenantId,
        email: 'test.doctor.external@example.com',
        password: 'hashed-password',
        firstName: 'Dr. Jane',
        lastName: 'Smith',
        role: 'doctor',
        phone: '+1234567892',
      },
    })

    // Create test appointments
    await prisma.appointment.createMany({
      data: [
        {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: doctor.id,
          appointmentDate: new Date('2023-12-15T10:00:00Z'),
          duration: 30,
          type: 'consultation',
          status: 'scheduled',
          reasonForVisit: 'Regular checkup',
        },
        {
          tenantId: testTenantId,
          patientId: testPatientId,
          doctorId: doctor.id,
          appointmentDate: new Date('2023-12-20T14:00:00Z'),
          duration: 45,
          type: 'follow-up',
          status: 'completed',
          reasonForVisit: 'Follow-up visit',
        },
      ],
      skipDuplicates: true,
    })

    // Create test medical records
    await prisma.medicalRecord.createMany({
      data: [
        {
          patientId: testPatientId,
          doctorId: doctor.id,
          visitDate: new Date('2023-12-01T09:00:00Z'),
          chiefComplaint: 'Routine checkup',
          symptoms: 'No symptoms reported',
          diagnosis: 'Healthy',
          prescription: 'Continue current medications',
          notes: 'Patient is in good health',
        },
        {
          patientId: testPatientId,
          doctorId: doctor.id,
          visitDate: new Date('2023-11-15T14:30:00Z'),
          chiefComplaint: 'Headache',
          symptoms: 'Mild headache, no fever',
          diagnosis: 'Tension headache',
          prescription: 'Ibuprofen 400mg as needed',
          notes: 'Advised rest and hydration',
        },
      ],
      skipDuplicates: true,
    })

    // Create test prescriptions
    await prisma.prescriptionOrder.createMany({
      data: [
        {
          patientId: testPatientId,
          doctorId: doctor.id,
          medicationCode: 'IBU400',
          medicationName: 'Ibuprofen 400mg',
          dosage: '400mg',
          frequency: 'As needed',
          duration: '7 days',
          quantity: 14,
          refills: 1,
          instructions: 'Take with food',
          status: 'active',
          prescribedDate: new Date('2023-11-15T14:30:00Z'),
        },
        {
          patientId: testPatientId,
          doctorId: doctor.id,
          medicationCode: 'VIT-D3',
          medicationName: 'Vitamin D3 1000IU',
          dosage: '1000IU',
          frequency: 'Once daily',
          duration: '30 days',
          quantity: 30,
          refills: 2,
          instructions: 'Take with breakfast',
          status: 'active',
          prescribedDate: new Date('2023-12-01T09:00:00Z'),
        },
      ],
      skipDuplicates: true,
    })

    // Create test lab orders
    await prisma.labOrder.createMany({
      data: [
        {
          patientId: testPatientId,
          doctorId: doctor.id,
          testCode: 'CBC',
          testName: 'Complete Blood Count',
          status: 'completed',
          priority: 'routine',
          orderDate: new Date('2023-11-20T10:00:00Z'),
          collectionDate: new Date('2023-11-21T08:00:00Z'),
          resultDate: new Date('2023-11-22T16:00:00Z'),
          result: 'All values within normal range',
          notes: 'No abnormalities detected',
        },
        {
          patientId: testPatientId,
          doctorId: doctor.id,
          testCode: 'LIPID',
          testName: 'Lipid Panel',
          status: 'pending',
          priority: 'routine',
          orderDate: new Date('2023-12-01T09:00:00Z'),
          collectionDate: null,
          resultDate: null,
          result: null,
          notes: 'Fasting required',
        },
      ],
      skipDuplicates: true,
    })

    log(`✅ Test data created successfully`, 'success')
    log(`   Patient ID: ${testPatientId}`, 'info')
    log(`   Tenant ID: ${testTenantId}`, 'info')
    
  } catch (error) {
    log(`❌ Failed to setup test data: ${error}`, 'error')
    throw error
  }
}

async function makeApiRequest(endpoint: string, options: RequestInit = {}) {
  const startTime = Date.now()
  
  try {
    const response = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'X-API-Key': PATIENT_PORTAL_API_KEY,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    })
    
    const responseTime = Date.now() - startTime
    const data = await response.json()
    
    return {
      status: response.status,
      data,
      responseTime,
    }
  } catch (error) {
    return {
      status: 0,
      data: { error: error.message },
      responseTime: Date.now() - startTime,
    }
  }
}

async function testAppointmentsEndpoint() {
  log('\n📅 Testing Appointments Endpoint...', 'info')
  
  // Test basic appointments retrieval
  const response1 = await makeApiRequest(`/api/external/patients/${testPatientId}/appointments`)
  
  if (response1.status === 200 && response1.data.success) {
    results.push({
      endpoint: '/api/external/patients/[id]/appointments',
      method: 'GET',
      status: 'PASS',
      message: `Retrieved ${response1.data.data.appointments.length} appointments`,
      responseTime: response1.responseTime,
    })
    log(`   ✅ Basic retrieval: ${response1.data.data.appointments.length} appointments found`, 'success')
  } else {
    results.push({
      endpoint: '/api/external/patients/[id]/appointments',
      method: 'GET',
      status: 'FAIL',
      message: `Failed: ${response1.data.error?.message || 'Unknown error'}`,
      responseTime: response1.responseTime,
    })
    log(`   ❌ Basic retrieval failed: ${response1.data.error?.message}`, 'error')
  }

  // Test with status filter
  const response2 = await makeApiRequest(`/api/external/patients/${testPatientId}/appointments?status=scheduled`)
  
  if (response2.status === 200 && response2.data.success) {
    const scheduledCount = response2.data.data.appointments.filter((a: any) => a.status === 'scheduled').length
    if (scheduledCount === response2.data.data.appointments.length) {
      log(`   ✅ Status filter: ${scheduledCount} scheduled appointments`, 'success')
    } else {
      log(`   ⚠️  Status filter: Some non-scheduled appointments returned`, 'warn')
    }
  }

  // Test with date range
  const response3 = await makeApiRequest(`/api/external/patients/${testPatientId}/appointments?from=2023-12-14&to=2023-12-16`)
  
  if (response3.status === 200 && response3.data.success) {
    log(`   ✅ Date filter: ${response3.data.data.appointments.length} appointments in range`, 'success')
  }
}

async function testMedicalRecordsEndpoint() {
  log('\n📋 Testing Medical Records Endpoint...', 'info')
  
  const response = await makeApiRequest(`/api/external/patients/${testPatientId}/records`)
  
  if (response.status === 200 && response.data.success) {
    results.push({
      endpoint: '/api/external/patients/[id]/records',
      method: 'GET',
      status: 'PASS',
      message: `Retrieved ${response.data.data.medicalRecords.length} medical records`,
      responseTime: response.responseTime,
    })
    log(`   ✅ Retrieved ${response.data.data.medicalRecords.length} medical records`, 'success')
    
    // Verify data structure
    const record = response.data.data.medicalRecords[0]
    if (record && record.chiefComplaint && record.diagnosis && record.doctor) {
      log(`   ✅ Data structure is correct`, 'success')
    } else {
      log(`   ⚠️  Data structure may be incomplete`, 'warn')
    }
  } else {
    results.push({
      endpoint: '/api/external/patients/[id]/records',
      method: 'GET',
      status: 'FAIL',
      message: `Failed: ${response.data.error?.message || 'Unknown error'}`,
      responseTime: response.responseTime,
    })
    log(`   ❌ Failed: ${response.data.error?.message}`, 'error')
  }
}

async function testPrescriptionsEndpoint() {
  log('\n💊 Testing Prescriptions Endpoint...', 'info')
  
  const response = await makeApiRequest(`/api/external/patients/${testPatientId}/prescriptions`)
  
  if (response.status === 200 && response.data.success) {
    results.push({
      endpoint: '/api/external/patients/[id]/prescriptions',
      method: 'GET',
      status: 'PASS',
      message: `Retrieved ${response.data.data.prescriptions.length} prescriptions`,
      responseTime: response.responseTime,
    })
    log(`   ✅ Retrieved ${response.data.data.prescriptions.length} prescriptions`, 'success')
    
    // Test status filter
    const activeResponse = await makeApiRequest(`/api/external/patients/${testPatientId}/prescriptions?status=active`)
    if (activeResponse.status === 200 && activeResponse.data.success) {
      log(`   ✅ Status filter: ${activeResponse.data.data.prescriptions.length} active prescriptions`, 'success')
    }
  } else {
    results.push({
      endpoint: '/api/external/patients/[id]/prescriptions',
      method: 'GET',
      status: 'FAIL',
      message: `Failed: ${response.data.error?.message || 'Unknown error'}`,
      responseTime: response.responseTime,
    })
    log(`   ❌ Failed: ${response.data.error?.message}`, 'error')
  }
}

async function testLabResultsEndpoint() {
  log('\n🧪 Testing Lab Results Endpoint...', 'info')
  
  const response = await makeApiRequest(`/api/external/patients/${testPatientId}/lab-results`)
  
  if (response.status === 200 && response.data.success) {
    results.push({
      endpoint: '/api/external/patients/[id]/lab-results',
      method: 'GET',
      status: 'PASS',
      message: `Retrieved ${response.data.data.labResults.length} lab results`,
      responseTime: response.responseTime,
    })
    log(`   ✅ Retrieved ${response.data.data.labResults.length} lab results`, 'success')
    
    // Test hasResults filter
    const completedResponse = await makeApiRequest(`/api/external/patients/${testPatientId}/lab-results?hasResults=true`)
    if (completedResponse.status === 200 && completedResponse.data.success) {
      const withResults = completedResponse.data.data.labResults.filter((r: any) => r.hasResult)
      log(`   ✅ Results filter: ${withResults.length} lab results with results`, 'success')
    }
  } else {
    results.push({
      endpoint: '/api/external/patients/[id]/lab-results',
      method: 'GET',
      status: 'FAIL',
      message: `Failed: ${response.data.error?.message || 'Unknown error'}`,
      responseTime: response.responseTime,
    })
    log(`   ❌ Failed: ${response.data.error?.message}`, 'error')
  }
}

async function testAuthenticationAndSecurity() {
  log('\n🔒 Testing Authentication and Security...', 'info')
  
  // Test without API key
  const noKeyResponse = await makeApiRequest(`/api/external/patients/${testPatientId}/appointments`, {
    headers: {}, // No API key
  })
  
  if (noKeyResponse.status === 401) {
    log(`   ✅ Correctly rejected request without API key`, 'success')
  } else {
    log(`   ❌ Should reject requests without API key`, 'error')
  }
  
  // Test with invalid API key
  const invalidKeyResponse = await makeApiRequest(`/api/external/patients/${testPatientId}/appointments`, {
    headers: {
      'X-API-Key': 'invalid-key',
    },
  })
  
  if (invalidKeyResponse.status === 401) {
    log(`   ✅ Correctly rejected request with invalid API key`, 'success')
  } else {
    log(`   ❌ Should reject requests with invalid API key`, 'error')
  }
  
  // Test with non-existent patient
  const nonExistentResponse = await makeApiRequest(`/api/external/patients/non-existent-id/appointments`)
  
  if (nonExistentResponse.status === 404) {
    log(`   ✅ Correctly returned 404 for non-existent patient`, 'success')
  } else {
    log(`   ❌ Should return 404 for non-existent patient`, 'error')
  }
}

async function printSummary() {
  log('\n📊 Test Summary', 'info')
  log('=' .repeat(60), 'info')
  
  const passed = results.filter(r => r.status === 'PASS').length
  const failed = results.filter(r => r.status === 'FAIL').length
  const skipped = results.filter(r => r.status === 'SKIP').length
  
  results.forEach(result => {
    const statusIcon = result.status === 'PASS' ? '✅' : result.status === 'FAIL' ? '❌' : '⏭️'
    const responseTime = result.responseTime ? ` (${result.responseTime}ms)` : ''
    log(`${statusIcon} ${result.method} ${result.endpoint}${responseTime}`, result.status === 'PASS' ? 'success' : result.status === 'FAIL' ? 'error' : 'warn')
    log(`   ${result.message}`, 'info')
  })
  
  log('\n' + '='.repeat(60), 'info')
  log(`Total: ${results.length} | Passed: ${passed} | Failed: ${failed} | Skipped: ${skipped}`, 'info')
  
  if (failed === 0) {
    log('🎉 All tests passed!', 'success')
  } else {
    log(`⚠️  ${failed} test(s) failed`, 'error')
  }
}

async function cleanup() {
  log('\n🧹 Cleaning up test data...', 'info')
  
  try {
    // Delete test data in reverse order of creation
    await prisma.labOrder.deleteMany({
      where: { patientId: testPatientId },
    })
    
    await prisma.prescriptionOrder.deleteMany({
      where: { patientId: testPatientId },
    })
    
    await prisma.medicalRecord.deleteMany({
      where: { patientId: testPatientId },
    })
    
    await prisma.appointment.deleteMany({
      where: { patientId: testPatientId },
    })
    
    await prisma.user.deleteMany({
      where: { email: 'test.doctor.external@example.com' },
    })
    
    await prisma.patient.deleteMany({
      where: { mrn: 'TEST-EXT-API-001' },
    })
    
    await prisma.tenantConfig.deleteMany({
      where: { tenantId: 'test-tenant-external-api' },
    })
    
    log('✅ Test data cleaned up successfully', 'success')
  } catch (error) {
    log(`⚠️  Error during cleanup: ${error}`, 'warn')
  }
}

async function main() {
  log('🚀 Starting Patient Portal External API Tests', 'info')
  log(`Base URL: ${BASE_URL}`, 'info')
  
  try {
    await setupTestData()
    
    await testAppointmentsEndpoint()
    await testMedicalRecordsEndpoint()
    await testPrescriptionsEndpoint()
    await testLabResultsEndpoint()
    await testAuthenticationAndSecurity()
    
    await printSummary()
    
  } catch (error) {
    log(`💥 Test execution failed: ${error}`, 'error')
    process.exit(1)
  } finally {
    await cleanup()
    await prisma.$disconnect()
  }
}

// Run the tests
if (require.main === module) {
  main().catch(console.error)
}

export { main as testPatientExternalApis }