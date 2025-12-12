# HealthAI System Context Summary

## Project Goal
HealthAI is a comprehensive hospital management system meant to serve multiple hospitals (tenants) through a centralized platform. It aims to digitize operations including patient management, clinical workflows (triage, inpatient, outpatient), staff management, and billing.

## Current State
The project is split into three separate codebases (Super Admin, Tenant, Patient) likely residing in the same repository but not strictly configured as a modern monorepo workspaces.

### Key Strengths
- **Modern Stack**: Built with the latest Next.js and TypeScript standards.
- **Modular Design**: Clear separation of concerns between system admin, hospital staff, and patients.
- **UI Consistency**: Use of shadcn/ui ensures a professional and consistent look, though implemented via duplication.

### Key Challenges
- **Code Duplication**: UI and utility logic is copy-pasted across apps, leading to maintenance debt.
- **Incomplete Features**: Critical backend logic for tenant lifecycle (backup/cleanup) and patient billing is mocked or missing.
- **Testing**: While `vitest` is present, coverage seems selective.

## Roadmap Suggestion
1.  **Refactor**: Adopt a TurboRepo workspace structure to share code.
2.  **Complete Backend**: Replace mock API implementations with real logic.
3.  **Verify Flows**: specifically the "Triage -> Treatment -> Discharge -> Billing" end-to-end flow.
