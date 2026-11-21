# Design

## Context

The `IngresoPage` component is a generalized wrapper that handles HABER-type (income/receipt) financial movements for three different pages: RecibosPage, EspontaneosPage, and AportesPage. It wraps a form modal, data table, filtering, and pagination logic. Each page currently passes configuration (uid, recurso, titulo, singular, campos) to the wrapper, which manages state and API interactions.

The main codebase structure:
- `src/admin/components/IngresoPage.tsx` - Generalized wrapper component (~250 lines)
- `src/admin/pages/RecibosPage.tsx`, `EspontaneosPage.tsx`, `AportesPage.tsx` - Thin wrappers that call IngresoPage
- API layer: `useApi()`, `useMovimientosApi()`, `useListadoMovimientos()` from `src/admin/api/index.ts`

## Goals / Non-Goals

**Goals:**
- Eliminate the wrapper pattern and inline IngresoPage logic into each of the three pages
- Maintain 100% feature parity for end users - no visible behavioral changes
- Improve code clarity by making each page self-contained and less dependent on indirect abstraction
- Reduce component indirection while preserving all API interactions and business logic

**Non-Goals:**
- Refactor the underlying API layer, hooks, or data structures
- Change the UI/UX or visual appearance
- Modify validation rules or error messages
- Split pages into additional subcomponents or add new abstraction layers
- Create a reusable component for future income-type pages (consolidation is deliberate)

## Decisions

### Decision: Inline entire IngresoPage logic into each page component

**Chosen Approach**: Copy and paste the full IngresoPage implementation into each of the three pages (RecibosPage, EspontaneosPage, AportesPage) and remove the wrapper component. Each page will manage its own form state, filtering, pagination, and API calls.

**Rationale**:
- Each page becomes self-contained and independently testable
- No new abstractions or intermediate layers
- Straightforward to understand: a developer reading RecibosPage sees all relevant logic in one place
- Eliminates the cognitive load of jumping between wrapper and consumer

**Alternatives Considered**:
1. **Keep IngresoPage but make it less abstract** - Add a custom hook to encapsulate shared logic and import it into each page. Rejected because this still adds indirection and doesn't simplify the architecture.
2. **Create separate lower-level hooks** (useIngresoForm, useIngresoFilters) - Would create two layers of abstraction and complicate testing without reducing code duplication.
3. **Keep IngresoPage as a reusable component but document it clearly** - Conflicts with the goal of consolidation; leaves a generalized wrapper that may encourage future misuse.

### Decision: Preserve all state management and API interaction patterns

**Chosen Approach**: Each page will use the same React hooks (`useState`, `useEffect`, `useApi()`, `useMovimientosApi()`, `useListadoMovimientos()`) and maintain identical state shape and flow as the original IngresoPage.

**Rationale**:
- Guarantees behavioral fidelity with zero risk of behavior change
- API layer is well-tested and battle-proven
- Validation logic, error handling, and UI patterns remain consistent across all three pages

**Alternatives Considered**:
1. **Modernize to useReducer for state management** - Unnecessary refactoring; `useState` works well for this complexity level.
2. **Extract a custom hook for each page** - Would add intermediate abstraction; defeats the goal of consolidation.

### Decision: Maintain identical field validation and form structure

**Chosen Approach**: Each page will implement its specific field (nroComprobante for Recibos, aportante for Espontáneos, grupo for Aportes) using the exact same pattern as the original `campos` array and conditional rendering logic.

**Rationale**:
- Each page already declares its custom field via the `campos` prop in the original design
- Preserves field-specific requirements (required status, field kind)
- Required/optional status and multiline vs. select dropdown logic already works correctly

**Alternatives Considered**:
1. **Normalize field handling further** - Not justified; current structure is clear and works well per-page.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| **Code duplication**: Three pages will now contain very similar form logic | Each page is small and self-contained (~250 lines). Duplication is acceptable for clarity. If future pages need the same pattern, common logic can be extracted at that time. |
| **Maintenance burden if business logic changes**: Fixing a bug in the form logic requires editing all three pages | Unlikely, as the form logic is stable. When changes are needed, the files are co-located and easy to find. Document this trade-off in the code. |
| **Accidental divergence between pages**: Over time, one page might gain features the others don't | Mitigate with code review discipline and integration tests that verify identical behavior across all three pages. Keep the implementations side-by-side and regularly compare. |
| **Testing complexity**: Each page now needs its own test suite instead of relying on a single component test | Acceptable trade-off. Each test suite will be simpler because it tests a single page's specific requirements without abstraction overhead. |

## Migration Plan

**Phase 1: Preparation**
1. Create copies of IngresoPage logic in each page file
2. Remove the IngresoPage import from each page
3. Update component structure to be a standalone functional component

**Phase 2: Validation**
1. Run the development server and manually test each page (Recibos, Espontáneos, Aportes)
2. Verify filtering, creation, editing, viewing, and account reassignment work identically
3. Run existing integration tests to ensure no behavioral regression

**Phase 3: Cleanup**
1. Delete the now-unused `src/admin/components/IngresoPage.tsx` file
2. Update any documentation that references IngresoPage
3. Commit changes

**Rollback Strategy**: If unexpected issues arise after deployment, revert commits to restore the IngresoPage component and three-page wrapper pattern.

## Open Questions

None - all technical decisions are clear and can proceed to task breakdown without further design clarification.
