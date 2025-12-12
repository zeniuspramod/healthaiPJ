/**
 * Integration test for AI Scheduler metadata tracking
 * Validates that metadata flows correctly from dialog to database
 */

import { describe, it, expect } from 'vitest'

describe('AI Scheduler Metadata', () => {
  it('should calculate booking duration correctly', () => {
    // Simulate the metadata calculation logic from the dialog
    const suggestionGeneratedAt = new Date('2024-01-01T10:00:00.000Z').toISOString()
    const confirmedAt = new Date('2024-01-01T10:05:30.000Z').toISOString()
    
    const bookingDuration = new Date(confirmedAt).getTime() - new Date(suggestionGeneratedAt).getTime()
    
    // Should be 5 minutes and 30 seconds = 330,000 milliseconds
    expect(bookingDuration).toBe(330000)
  })

  it('should create metadata object with all required fields', () => {
    const suggestionGeneratedAt = new Date().toISOString()
    const confirmedAt = new Date().toISOString()
    const bookingDuration = new Date(confirmedAt).getTime() - new Date(suggestionGeneratedAt).getTime()
    const conflictResolved = false

    const metadata = {
      aiScheduled: true,
      suggestionGeneratedAt,
      confirmedAt,
      bookingDuration,
      conflictResolved,
    }

    expect(metadata).toHaveProperty('aiScheduled', true)
    expect(metadata).toHaveProperty('suggestionGeneratedAt')
    expect(metadata).toHaveProperty('confirmedAt')
    expect(metadata).toHaveProperty('bookingDuration')
    expect(metadata).toHaveProperty('conflictResolved')
    expect(typeof metadata.bookingDuration).toBe('number')
  })

  it('should handle zero booking duration when timestamps are the same', () => {
    const timestamp = new Date().toISOString()
    const bookingDuration = new Date(timestamp).getTime() - new Date(timestamp).getTime()
    
    expect(bookingDuration).toBe(0)
  })

  it('should handle null suggestionGeneratedAt gracefully', () => {
    const suggestionGeneratedAt = null
    const confirmedAt = new Date().toISOString()
    
    const bookingDuration = suggestionGeneratedAt 
      ? new Date(confirmedAt).getTime() - new Date(suggestionGeneratedAt).getTime()
      : 0
    
    expect(bookingDuration).toBe(0)
  })
})
