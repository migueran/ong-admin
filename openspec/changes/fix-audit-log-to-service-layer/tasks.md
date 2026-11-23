# Implementation Tasks: Audit Log Service Layer

## Task Group 1: Enhance Audit-Log Service

- [x] 1.1 Add `captureAuditLogError()` method to audit-log service to handle failed audits with error messages
- [x] 1.2 Test captureAuditLogError() with various error scenarios (missing movimiento_id, missing user_id, exception message)

## Task Group 2: Update Recibo Service

- [x] 2.1 Remove lifecycle hooks block from `src/api/recibo/services/recibo.ts` (delete beforeUpdate/afterUpdate handlers and beforeUpdateData Map)
- [x] 2.2 Remove `cambiarCuenta()` method from recibo service
- [x] 2.3 Add `update(params, user)` method to recibo service that: fetches beforeData, calls super.update(), fetches afterData, calls captureAuditLog()
- [x] 2.4 Add error handling in update() to call captureAuditLogError() if audit creation fails
- [x] 2.5 Verify TypeScript compilation succeeds for recibo service

## Task Group 3: Update Recibo Controller

- [x] 3.1 Override default `update()` action in recibo controller to extract user from ctx.state.user and pass to service
- [x] 3.2 Verify recibo controller compiles and exports correctly

## Task Group 4: Update Recibo Page

- [x] 4.1 Find all calls to cambiarCuenta endpoint in `src/pages/RecibosPage.tsx` and replace with standard update() calls
- [ ] 4.2 Test RecibosPage: edit a Recibo and verify it saves correctly
- [ ] 4.3 Verify audit log is created after RecibosPage update

## Task Group 5: Update Aporte Service

- [x] 5.1 Remove lifecycle hooks block from `src/api/aporte/services/aporte.ts`
- [x] 5.2 Remove `cambiarCuenta()` method from aporte service
- [x] 5.3 Add `update(params, user)` method to aporte service with audit capture
- [x] 5.4 Add error handling for audit failures in aporte update()
- [x] 5.5 Verify TypeScript compilation succeeds for aporte service

## Task Group 6: Update Aporte Controller

- [x] 6.1 Override `update()` action in aporte controller to pass user context to service
- [x] 6.2 Verify aporte controller compiles

## Task Group 7: Update Aporte Page

- [x] 7.1 Find and replace cambiarCuenta calls in `src/pages/AportesPage.tsx` with standard update() calls
- [ ] 7.2 Test AportesPage: edit an Aporte and verify audit log creation

## Task Group 8: Update Pago Service

- [x] 8.1 Remove lifecycle hooks block from `src/api/pago/services/pago.ts`
- [x] 8.2 Remove `cambiarCuenta()` method from pago service
- [x] 8.3 Add `update(params, user)` method to pago service with audit capture
- [x] 8.4 Add error handling for audit failures in pago update()
- [x] 8.5 Verify TypeScript compilation succeeds for pago service

## Task Group 9: Update Pago Controller

- [x] 9.1 Override `update()` action in pago controller to pass user context to service
- [x] 9.2 Verify pago controller compiles

## Task Group 10: Update Pago Page

- [x] 10.1 Find and replace cambiarCuenta calls in `src/pages/PagosPage.tsx` with standard update() calls
- [ ] 10.2 Test PagosPage: edit a Pago and verify audit log creation

## Task Group 11: Update Espontaneo Service

- [x] 11.1 Remove lifecycle hooks block from `src/api/espontaneo/services/espontaneo.ts`
- [x] 11.2 Remove `cambiarCuenta()` method from espontaneo service
- [x] 11.3 Add `update(params, user)` method to espontaneo service with audit capture
- [x] 11.4 Add error handling for audit failures in espontaneo update()
- [x] 11.5 Verify TypeScript compilation succeeds for espontaneo service

## Task Group 12: Update Espontaneo Controller

- [x] 12.1 Override `update()` action in espontaneo controller to pass user context to service
- [x] 12.2 Verify espontaneo controller compiles

## Task Group 13: Update Espontaneo Page

- [x] 13.1 Find and replace cambiarCuenta calls in `src/pages/EspontaneosPage.tsx` with standard update() calls
- [ ] 13.2 Test EspontaneosPage: edit an Espontaneo and verify audit log creation

## Task Group 14: Verification and Integration Tests

- [x] 14.1 Run `npm run build` and verify all TypeScript compiles without errors
- [ ] 14.2 Manual test: Edit a Recibo in admin panel → verify audit log created with correct before/after data
- [ ] 14.3 Manual test: Edit an Aporte in admin panel → verify audit log created
- [ ] 14.4 Manual test: Edit a Pago in admin panel → verify audit log created
- [ ] 14.5 Manual test: Edit an Espontaneo in admin panel → verify audit log created
- [ ] 14.6 Manual test: Simulate audit error (break audit-log service temporarily) → verify error audit-log created
- [x] 14.7 Verify no cambiarCuenta endpoints exist: search codebase for any remaining references
- [x] 14.8 Verify no lifecycle hooks exist: search codebase for strapi.db.lifecycles subscribe blocks
