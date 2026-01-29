# Implementation Plan: Agent Handoff Modal Responsive Fix

## Overview

This implementation plan focuses on applying responsive Tailwind CSS classes to the existing HandoffDialog component to fix responsiveness issues across mobile, tablet, and desktop devices. The approach is styling-only with no changes to component logic or data flow.

## Tasks

- [x] 1. Update DialogContent container with responsive width and scrolling
  - Replace `max-w-2xl` with responsive width classes: `w-full max-w-full sm:max-w-lg md:max-w-xl lg:max-w-2xl`
  - Add responsive padding: `px-4 sm:px-6`
  - Add max-height and overflow: `max-h-[90vh] overflow-y-auto`
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.3_

- [x] 2. Update form fields container with responsive spacing
  - Update spacing from `space-y-4` to `space-y-3 sm:space-y-4`
  - _Requirements: 4.1, 4.2, 4.3_

- [ ] 3. Make keywords input field responsive
  - [x] 3.1 Update keywords input container layout
    - Change flex container to stack on mobile: `flex flex-col sm:flex-row gap-2`
    - Add `flex-1` class to Input component for proper sizing on larger screens
    - Add `w-full sm:w-auto` to Add button for full-width on mobile
    - _Requirements: 3.2, 3.3_
  - [ ]\* 3.2 Write property test for keywords input responsiveness
    - **Property 5: Keyword Tags Wrapping**
    - **Validates: Requirements 3.4**
  - [x] 3.3 Update keyword tags container spacing
    - Change gap from `gap-2` to `gap-1.5 sm:gap-2`
    - _Requirements: 3.4_

- [ ] 4. Make confidence slider touch-friendly
  - [x] 4.1 Update slider container and styling
    - Update gap: `gap-2 sm:gap-4`
    - Add responsive height to slider: `h-2 sm:h-auto`
    - Add inline style for minimum touch target: `style={{ minHeight: '44px' }}`
    - Add `text-right` to percentage span
    - _Requirements: 3.1, 6.1, 6.2, 6.3_
  - [ ]\* 4.2 Write property test for slider layout stability
    - **Property 7: Layout Stability During Slider Changes**
    - **Validates: Requirements 6.4**

- [x] 5. Make textarea responsive
  - Add responsive min-height: `min-h-[80px] sm:min-h-[100px]`
  - Add vertical resize: `resize-y`
  - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [ ] 6. Make action buttons responsive
  - [x] 6.1 Update action buttons container
    - Change layout: `flex flex-col-reverse sm:flex-row justify-end`
    - Update spacing: `gap-2 sm:gap-2`
    - Update margin: `mt-4 sm:mt-6`
    - _Requirements: 5.1, 5.2_
  - [x] 6.2 Update individual button styling
    - Add `w-full sm:w-auto` to both Cancel and Save buttons
    - _Requirements: 5.1, 5.2, 5.3_

- [x] 7. Update labels and helper text with responsive font sizes
  - Add responsive font size to all Label components: `text-sm sm:text-base`
  - Add responsive font size to all helper text paragraphs: `text-xs sm:text-sm`
  - _Requirements: 3.5_

- [ ] 8. Checkpoint - Manual testing across viewports
  - Test on mobile viewport (375px width)
  - Test on tablet viewport (768px width)
  - Test on desktop viewport (1280px width)
  - Verify no horizontal scrolling at any viewport size
  - Verify all interactive elements are touch-friendly on mobile
  - Ensure all tests pass, ask the user if questions arise

- [ ]\* 9. Write property-based tests for responsive behavior
  - [ ]\* 9.1 Write property test for responsive container width
    - **Property 1: Responsive Container Width**
    - **Validates: Requirements 1.1, 1.2, 1.3**
  - [ ]\* 9.2 Write property test for no horizontal overflow
    - **Property 2: No Horizontal Overflow**
    - **Validates: Requirements 1.4, 7.4**
  - [ ]\* 9.3 Write property test for vertical scrolling
    - **Property 3: Vertical Scrolling with Height Constraints**
    - **Validates: Requirements 2.1, 2.3**
  - [ ]\* 9.4 Write property test for touch target sizes
    - **Property 4: Minimum Touch Target Sizes**
    - **Validates: Requirements 3.1, 5.3**
  - [ ]\* 9.5 Write property test for readable font sizes
    - **Property 6: Readable Font Sizes**
    - **Validates: Requirements 3.5**

- [ ]\* 10. Write unit tests for specific breakpoint behaviors
  - [ ]\* 10.1 Write snapshot tests at key breakpoints
    - Capture snapshots at 375px (mobile), 768px (tablet), 1280px (desktop)
    - _Requirements: 1.1, 1.2, 1.3_
  - [ ]\* 10.2 Write unit tests for class application
    - Verify correct Tailwind classes applied at each breakpoint
    - _Requirements: 1.1, 1.2, 1.3, 3.2, 3.3, 5.1, 5.2_
  - [ ]\* 10.3 Write unit tests for edge cases
    - Test with very long text in all fields
    - Test with 20+ keyword tags
    - Test with content exceeding viewport height
    - _Requirements: 1.4, 2.1, 3.4, 7.4_

- [ ] 11. Final checkpoint - Comprehensive testing
  - Run all unit tests and property tests
  - Perform manual testing on real devices if available
  - Test with browser zoom at 150% and 200%
  - Verify accessibility with keyboard navigation
  - Ensure all tests pass, ask the user if questions arise

## Notes

- Tasks marked with `*` are optional and can be skipped for faster implementation
- All styling changes use Tailwind CSS utility classes
- No changes to component logic, state management, or API interactions
- Focus on mobile-first responsive design approach
- Each task references specific requirements for traceability
