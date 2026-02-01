/**
 * Tab Component Template
 * 
 * MANDATORY: All tab components MUST follow this structure
 * 
 * KEY REQUIREMENTS:
 * 1. MUST accept isActive prop
 * 2. MUST return null when not active (early return)
 * 3. MUST use useTabData hook for data fetching
 * 4. MUST NOT fetch data when inactive
 * 
 * AI AGENT RULES:
 * 1. Copy this template for all tab components
 * 2. Use useTabData hook from '@/lib/hooks/use-tab-data'
 * 3. Add isActive prop to component interface
 * 4. Add early return: if (!isActive) return null
 * 5. Use shared UI components from @healthai/ui
 */

'use client'

import { useTabData } from '@/lib/hooks/use-tab-data'
import { Button, Card } from '@healthai/ui'
import { Loader2, AlertCircle } from 'lucide-react'

// ============================================================================
// SECTION 1: TYPE DEFINITIONS (Required)
// ============================================================================

/**
 * Data type returned from API
 */
interface [DataType] {
  id: string
  // Add other fields
}

/**
 * Component props interface
 * CRITICAL: Must include isActive prop
 */
interface [ComponentName]Props {
  /**
   * CRITICAL: Whether this tab is currently active
   * Used to control data fetching
   */
  isActive: boolean
  
  // Other required props
  // [propName]: [type]
  
  // Optional props
  // [propName]?: [type]
  
  // Callback props
  // on[Action]?: (data: [type]) => void
}

// ============================================================================
// SECTION 2: COMPONENT DEFINITION (Required)
// ============================================================================

/**
 * [ComponentName] Tab Component
 * 
 * Purpose: [WHAT_THIS_TAB_DOES]
 * 
 * Features:
 * - Only fetches data when tab is active
 * - Caches data to avoid refetching
 * - Returns null when inactive (performance optimization)
 * 
 * Usage:
 * ```tsx
 * <Tabs value={activeTab} onValueChange={setActiveTab}>
 *   <TabsList>
 *     <TabsTrigger value="tab1">Tab 1</TabsTrigger>
 *   </TabsList>
 *   
 *   <TabsContent value="tab1">
 *     <[ComponentName] isActive={activeTab === 'tab1'} />
 *   </TabsContent>
 * </Tabs>
 * ```
 */
export function [ComponentName]({
  isActive,
  // Other props
}: [ComponentName]Props) {
  
  // ==========================================================================
  // SECTION 3: DATA FETCHING (Required for Tab Components)
  // ==========================================================================
  
  /**
   * Fetch data using useTabData hook
   * - Only fetches when isActive is true
   * - Caches data automatically
   * - Handles loading and error states
   */
  const { data, isLoading, error, refetch } = useTabData<[DataType][]>(
    '/api/[endpoint]', // API endpoint
    isActive // Only fetch when active
  )
  
  // ==========================================================================
  // SECTION 4: EARLY RETURN FOR INACTIVE TABS (CRITICAL)
  // ==========================================================================
  
  /**
   * CRITICAL: Return null when tab is not active
   * This prevents rendering and improves performance
   */
  if (!isActive) return null
  
  // ==========================================================================
  // SECTION 5: LOADING STATE (Required)
  // ==========================================================================
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
        <span className="ml-2 text-muted-foreground">Loading...</span>
      </div>
    )
  }
  
  // ==========================================================================
  // SECTION 6: ERROR STATE (Required)
  // ==========================================================================
  
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-4">
        <AlertCircle className="h-12 w-12 text-destructive" />
        <div className="text-center">
          <p className="text-sm font-medium text-destructive">Error loading data</p>
          <p className="text-xs text-muted-foreground mt-1">{error.message}</p>
        </div>
        <Button onClick={refetch} variant="outline" size="sm">
          Try Again
        </Button>
      </div>
    )
  }
  
  // ==========================================================================
  // SECTION 7: EMPTY STATE (Optional but Recommended)
  // ==========================================================================
  
  if (!data || data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 space-y-4">
        <p className="text-sm text-muted-foreground">No data available</p>
        <Button onClick={refetch} variant="outline" size="sm">
          Refresh
        </Button>
      </div>
    )
  }
  
  // ==========================================================================
  // SECTION 8: EVENT HANDLERS (If Needed)
  // ==========================================================================
  
  const handle[Action] = async () => {
    try {
      // Handle action
      // After success, refetch data
      await refetch()
    } catch (err) {
      console.error('Error:', err)
    }
  }
  
  // ==========================================================================
  // SECTION 9: RENDER LOGIC (Required)
  // ==========================================================================
  
  return (
    <div className="space-y-4">
      {/* Header with actions */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">[Tab Title]</h3>
        <Button onClick={handle[Action]} size="sm">
          [Action Label]
        </Button>
      </div>
      
      {/* Main content */}
      <div className="space-y-2">
        {data.map((item) => (
          <Card key={item.id} className="p-4">
            {/* Render item */}
          </Card>
        ))}
      </div>
    </div>
  )
}

// ============================================================================
// SECTION 10: EXPORT (Required)
// ============================================================================

export default [ComponentName]

// ============================================================================
// TAB COMPONENT CHECKLIST
// ============================================================================
// [ ] isActive prop added to interface
// [ ] useTabData hook used for data fetching
// [ ] Early return when !isActive
// [ ] Loading state handled
// [ ] Error state handled
// [ ] Empty state handled (optional)
// [ ] Uses @healthai/ui components
// [ ] TypeScript strict mode
// [ ] Proper error handling

// ============================================================================
// PARENT COMPONENT PATTERN
// ============================================================================
/*
// Parent component must track active tab and pass isActive prop

'use client'

import { useState } from 'react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@healthai/ui'
import { [ComponentName] } from './[component-name]'

export function ParentComponent() {
  const [activeTab, setActiveTab] = useState('tab1')

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab}>
      <TabsList>
        <TabsTrigger value="tab1">Tab 1</TabsTrigger>
        <TabsTrigger value="tab2">Tab 2</TabsTrigger>
      </TabsList>

      <TabsContent value="tab1">
        <[ComponentName] isActive={activeTab === 'tab1'} />
      </TabsContent>

      <TabsContent value="tab2">
        <OtherTabComponent isActive={activeTab === 'tab2'} />
      </TabsContent>
    </Tabs>
  )
}
*/

// ============================================================================
// PERFORMANCE NOTES
// ============================================================================
/*
BEFORE (Inefficient):
- All tabs render on mount
- All tabs fetch data immediately
- Switching tabs refetches data
- Result: 6 tabs = 6 API calls

AFTER (Optimized):
- Only active tab renders
- Only active tab fetches data
- Switching tabs uses cached data
- Result: 6 tabs = 1-2 API calls (70-80% reduction)

EXAMPLE METRICS:
- API calls reduced: 6 → 1-2 (70-80% reduction)
- Tab switching: Instant (cached)
- Page load time: 3-5s → <2s
*/
