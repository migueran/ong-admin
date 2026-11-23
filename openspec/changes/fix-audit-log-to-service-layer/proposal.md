# Fix: Move Audit Log Capture to Service Layer

## Problem

The current audit-log implementation uses Strapi lifecycle hooks (beforeUpdate/afterUpdate) to capture changes. This approach has critical failures:

1. **No User Context**: Lifecycle hooks execute outside the HTTP request context, so `requestContext` is unavailable
   - User ID cannot be captured
   - Audit logs fail silently and are never created

2. **Hook Pattern Incompatible**: The old-style model hooks don't work reliably with Strapi v5's Documents API
   - Hooks may not fire at all
   - Event structure doesn't match expectations

3. **Hidden Failures**: Errors are caught and logged to console, but never visible in admin panel
   - No feedback when audit creation fails
   - No tracking of partial failures

## Solution

Move audit-log capture from lifecycle hooks to the **service layer**, specifically in the `update` method of each movement service (Recibo, Aporte, Pago, Espontáneo).

This enables:
- ✅ Access to authenticated user via method parameter
- ✅ Full before/after snapshots including nested movimiento data
- ✅ Explicit error handling with fallback audit logs
- ✅ Replace `cambiarCuenta()` with standard `update()` pattern

## Scope

### Services to modify (4):
- `src/api/recibo/services/recibo.ts`
- `src/api/aporte/services/aporte.ts`
- `src/api/pago/services/pago.ts`
- `src/api/espontaneo/services/espontaneo.ts`

**Changes per service:**
1. Remove lifecycle hooks (beforeUpdate/afterUpdate)
2. Remove `cambiarCuenta()` method
3. Override/add `update(params, user)` method that:
   - Fetches beforeData (entity + movimiento)
   - Calls super.update() or strapi.documents().update()
   - Fetches afterData (entity + movimiento)
   - Calls audit-log service with beforeData, afterData, user.id
   - Handles errors by creating error audit-logs

### Pages to modify (4):
- `src/pages/RecibosPage.tsx`
- `src/pages/AportesPage.tsx`
- `src/pages/PagosPage.tsx`
- `src/pages/EspontaneosPage.tsx`

**Changes per page:**
1. Find code calling `.cambiarCuenta()` endpoints
2. Replace with direct `.update()` calls to the service
3. Pass authenticated user context if needed

### Services to enhance (1):
- `src/api/audit-log/services/audit-log.ts`

**Changes:**
1. Add `captureAuditLogError()` method for failed updates
2. Ensure it stores null for missing fields per requirements

### Controllers to update (4):
- `src/api/recibo/controllers/recibo.ts`
- `src/api/aporte/controllers/aporte.ts`
- `src/api/pago/controllers/pago.ts`
- `src/api/espontaneo/controllers/espontaneo.ts`

**Changes:**
1. Override default `update()` to pass user context to service

## Expected Outcome

After implementation:
- All updates to Recibo, Aporte, Pago, Espontáneo create audit logs
- Each audit log includes: beforeData, afterData, changed_fields, user_id, timestamp
- Failed audit creation is logged with error details
- No more silent failures
- Code is simpler (no lifecycle hooks to debug)
