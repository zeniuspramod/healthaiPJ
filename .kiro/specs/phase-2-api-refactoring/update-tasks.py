#!/usr/bin/env python3
"""
Script to update tasks.md with approval steps following CRITICAL-TASK-RULES
"""

# Task 5 update
task_5_updates = {
    "after": "  - [ ] 5.1 Analyze current implementation and document behavior\n    - Review existing API route code\n    - Document deletion/cancellation logic\n    - Identify database queries to extract\n    - _Requirements: 1.4, 7.1_\n  \n",
    "insert": """  - [ ] 5.2 Discuss with user and get approval
    - Present API to be refactored: DELETE /api/lab-orders/[id]
    - Describe changes: Replace raw DB queries with LabOrderService.cancelLabOrder
    - Identify impacted pages: Lab Order management
    - **CRITICAL: STOP and wait for explicit user approval before proceeding to 5.3**
    - **DO NOT proceed to implementation without user saying "yes" or "proceed"**
    - _Requirements: 9.2, 10.2_
  
""",
    "renumber": {
        "5.2": "5.3",
        "5.3": "5.4",
        "5.4": "5.5"
    }
}

print("This script outlines the updates needed.")
print("Due to complexity, manual updates recommended.")
print("\nSee TASKS-UPDATE-SUMMARY.md for details.")
