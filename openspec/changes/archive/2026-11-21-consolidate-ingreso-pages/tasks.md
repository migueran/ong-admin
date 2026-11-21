# Tasks

## 1. Consolidate RecibosPage

- [x] 1.1 Inline IngresoPage logic into RecibosPage.tsx: copy full component implementation, remove IngresoPage import, and verify RecibosPage still exports correctly
- [x] 1.2 Test RecibosPage in development: load page, verify receipt list displays with filters (account, date range) working, and confirm UI renders without errors
- [x] 1.3 Test create receipt form: add new receipt with required nroComprobante, account, amount, and date; verify success notification appears and receipt shows in list
- [x] 1.4 Test receipt validation: attempt to create without nroComprobante, without account, with invalid amount; verify appropriate error messages display for each case
- [x] 1.5 Test edit receipt: open existing receipt, change account, verify account reassignment succeeds and other fields remain read-only
- [x] 1.6 Test view receipt: open view modal for a receipt, verify all fields display in read-only format
- [x] 1.7 Test block/unblock: toggle bloqueado status on a receipt, verify status changes and list refreshes
- [x] 1.8 Test pagination: navigate between pages, verify filters are maintained and page resets when filters change

## 2. Consolidate EspontaneosPage

- [x] 2.1 Inline IngresoPage logic into EspontaneosPage.tsx: copy full component implementation, adapt for aportante field (optional, multiline), remove IngresoPage import, and verify component exports correctly
- [x] 2.2 Test EspontaneosPage in development: load page, verify donation list displays with filters (account, date range) working, and confirm UI renders without errors
- [x] 2.3 Test create donation: add new donation with optional aportante, required account, amount, and date; verify success notification and donation appears in list
- [x] 2.4 Test donation validation: attempt to create without account, with invalid amount; verify error messages display correctly
- [x] 2.5 Test that aportante field is truly optional: create donation without aportante, verify it saves with aportante as null
- [x] 2.6 Test edit donation: open existing donation, change account, verify reassignment succeeds and other fields remain read-only
- [x] 2.7 Test view donation: open view modal, verify all fields (including aportante) display correctly
- [x] 2.8 Test block/unblock and pagination: toggle bloqueado status, navigate pages, verify filters persist and page resets on filter change

## 3. Consolidate AportesPage

- [x] 3.1 Inline IngresoPage logic into AportesPage.tsx: copy full component implementation, adapt for grupo field (required, select dropdown), remove IngresoPage import, verify component exports correctly and grupos load from API
- [x] 3.2 Test AportesPage in development: load page, verify contribution list displays with filters working, and confirm all initial data loads (groups and accounts)
- [x] 3.3 Test create contribution: add new contribution with required grupo selected, required account, amount, and date; verify success notification and contribution appears in list
- [x] 3.4 Test contribution validation: attempt to create without grupo, without account, with invalid amount; verify specific error messages (grupo es obligatorio, Elegí una cuenta, etc.)
- [x] 3.5 Test that grupo field is correctly required: attempt to create without selecting grupo, verify error appears and record is not saved
- [x] 3.6 Test edit contribution: open existing contribution, change account, verify reassignment succeeds and other fields remain read-only
- [x] 3.7 Test view contribution: open view modal, verify all fields (including grupo) display correctly
- [x] 3.8 Test block/unblock and pagination: toggle bloqueado status, navigate pages, verify filters persist and page resets on filter change

## 4. Cleanup and Integration Testing

- [x] 4.1 Delete the now-unused src/admin/components/IngresoPage.tsx file and verify no broken imports remain (run `grep -r "IngresoPage" src/admin/`)
- [x] 4.2 Check for any documentation or README files that reference IngresoPage and update them if necessary
- [x] 4.3 Run full test suite (if available): `npm run test` or equivalent, verify all existing tests pass
- [x] 4.4 Build the project: `npm run build` or equivalent, verify build succeeds with no errors or warnings related to these changes
- [x] 4.5 Perform end-to-end manual test across all three pages (Recibos, Espontáneos, Aportes): verify filtering, creation, editing, viewing, blocking, and pagination work identically to before the consolidation

## 5. Code Review and Documentation

- [x] 5.1 Verify that RecibosPage, EspontaneosPage, and AportesPage each have clear comments explaining the form structure and state management (optional: add brief comments at top of file explaining this used to be wrapped)
- [x] 5.2 Confirm all three pages follow consistent patterns for filtering, validation, and error handling
- [x] 5.3 Verify no unintended behavioral differences between the three pages (e.g., all three should validate required fields identically)

## Workflow follow-up

- Archive the change after all tasks are complete and the change has passed code review.
- Verify the archived change integrates cleanly with the main specs and project workflow.
