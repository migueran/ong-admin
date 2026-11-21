# Proposal

## Why

Currently, three pages (Recibos, Espontáneos, and Aportes) each wrap the `IngresoPage` component, which is a generalized form for recording financial movements (HABER type transactions). The component is not reused elsewhere and adds an unnecessary layer of indirection. By eliminating this wrapper pattern and moving the form logic directly into each page, we can simplify the codebase, improve maintainability, and make each page's specific business logic clearer and more self-contained.

## What Changes

- **Remove** the `IngresoPage` component abstraction from `src/admin/components/IngresoPage.tsx`.
- **Consolidate** the form logic into each of the three consuming pages:
  - `RecibosPage.tsx` (nroComprobante field)
  - `EspontaneosPage.tsx` (aportante field)
  - `AportesPage.tsx` (grupo field)
- **Preserve all functionality**: filtering by account and date range, field-specific validation, create/edit/view modals, account switching, blocking/unblocking records, and all API interactions remain unchanged.
- Each page becomes self-contained and directly manages its own form state and API calls, eliminating the indirection of the wrapper component.

## Capabilities

### New Capabilities
- `pages/ingreso/recibos-form`: Complete form logic for recording and managing receipts (recibos), including nroComprobante field validation and account management.
- `pages/ingreso/espontaneos-form`: Complete form logic for recording and managing spontaneous donations (espontáneos), including aportante field and account management.
- `pages/ingreso/aportes-form`: Complete form logic for recording and managing group contributions (aportes), including grupo field selection and account management.

### Modified Capabilities
- None. This is a pure refactoring that does not change external behavior or APIs.

## Impact

- **Code**: Eliminates one component file and inlines its logic into three page files. No changes to `api.ts` or related services.
- **UI/UX**: No visible changes to end users; all functionality preserved exactly as before.
- **Testing**: Each page's form tests become more direct and self-contained.
- **Bundle**: Slight reduction due to eliminated wrapper indirection.
