# Specification: Audit Log Service Layer Capture

## Requirement 1: Service update() Method Must Capture All Changes

Each movement service (Recibo, Aporte, Pago, Espontáneo) must have an `update(params, user)` method that:

1. **Fetches the existing record** before updating (beforeData)
   - Includes all scalar fields of the entity (Recibo, Aporte, Pago, or Espontáneo)
   - Includes the linked Movimiento record and all its fields
   - Populates any other related entities as configured

2. **Performs the database update**
   - Calls `super.update(params)` or uses `strapi.documents().update()`
   - Returns the updated entity

3. **Fetches the updated record** (afterData)
   - Same structure as beforeData
   - Reflects all changes made in the update

4. **Calls audit-log service**
   - `strapi.service('api::audit-log.audit-log').captureAuditLog(beforeData, afterData, movimientoId, userId)`
   - Captures the authenticated user's ID (passed as parameter)
   - Passes complete before/after snapshots including nested movimiento data

**Scenarios:**
- S1.1: Update a Recibo's description → audit-log created with before/after snapshots and user.id
- S1.2: Update an Aporte's date → audit-log created with changed_fields: ["date"]
- S1.3: Update a Pago's amount (via movimiento) → audit-log includes full movimiento before/after
- S1.4: Multiple fields changed simultaneously → changed_fields array lists all changed fields

## Requirement 2: Error Handling with Fallback Audit Logs

If audit-log creation fails during update:

1. **Catch the error** in the update method
2. **Create a fallback audit-log** using `captureAuditLogError()` with:
   - `movimiento_id`: ID of the linked movimiento (or null if unavailable)
   - `before_data`: null (data was not fully captured)
   - `after_data`: null (data was not fully captured)
   - `changed_fields`: [array of field names that changed, or empty if unknown]
   - `error_message`: String describing what failed
   - `user_id`: The authenticated user's ID
   - `timestamp`: When the error occurred

3. **Allow the update to succeed** even if audit-log creation fails (lenient mode)
   - Return the updated entity normally
   - Log the error but don't break the update

**Scenarios:**
- S2.1: Audit-log service throws exception → fallback audit-log created with error_message field
- S2.2: User ID is missing/invalid → audit-log still created but user_id = null
- S2.3: Movimiento record not found → audit-log created with movimiento_id = null
- S2.4: Update succeeds but audit fails → update is committed, audit error is logged separately

## Requirement 3: Pages Must Use Service update() Instead of cambiarCuenta

Each page (RecibosPage, AportesPage, PagosPage, EspontaneosPage) must:

1. **Remove calls to `cambiarCuenta` endpoint**
   - Find API calls like `PUT /api/recibos/{id}/cambiarCuenta`
   - Remove these routes/methods

2. **Use standard update** when modifying records
   - Call the service's `update()` method directly (or the standard update endpoint)
   - Pass the authenticated user context

3. **Maintain the same user experience**
   - Updates still appear immediately in the UI
   - Errors are still shown to the user
   - Audit logs are created transparently in the background

**Scenarios:**
- S3.1: RecibosPage saves a modified Recibo → update() called on service with user
- S3.2: AportesPage changes cuenta via UI → standard update endpoint used, audit captured
- S3.3: Page receives error from update → user sees error, audit-log error entry created
- S3.4: User with permission edits Pago → audit-log has correct user_id from context

## Requirement 4: Audit Log Schema Must Support Error Tracking

The audit-log content-type schema must include:

1. **Existing fields:**
   - `movimiento_id`: number (nullable)
   - `before_data`: JSON (nullable)
   - `after_data`: JSON (nullable)
   - `changed_fields`: JSON array (nullable)
   - `user_id`: number (nullable)
   - `timestamp`: datetime

2. **New error field (optional but recommended):**
   - `error_message`: text or JSON (nullable)
   - Stores the error details when audit creation fails

**Scenarios:**
- S4.1: Successful update → error_message is null
- S4.2: Failed audit → error_message contains the exception message
- S4.3: Querying audits by error status → can filter where error_message IS NOT null

## Requirement 5: Eliminate Lifecycle Hooks

The implementation must:

1. **Remove all lifecycle hooks** from the 4 movement services
   - Delete `strapi.db?.lifecycles?.subscribe?()` blocks
   - Delete `beforeUpdate` and `afterUpdate` handlers
   - Delete `beforeUpdateData` Map storage

2. **Verify hooks are gone**
   - No lifecycle event listeners registered for movement entities
   - Audit capture happens only in update() method, not in hooks

**Scenarios:**
- S5.1: Recibo updated via API → only service.update() triggers audit, not lifecycle hooks
- S5.2: Recibo updated via admin panel → same behavior, audit in service layer
- S5.3: Recibo created → no audit (only on update)
- S5.4: Multiple updates in sequence → each calls update() separately, each creates audit

## Requirement 6: Eliminate cambiarCuenta Method

Each movement service must:

1. **Remove the `cambiarCuenta()` method** entirely
2. **Remove the `cambiarCuentaDetalle()` utility call** if only used by cambiarCuenta
3. **Verify no routes** point to cambiarCuenta endpoint
   - If routes exist (e.g., `POST /api/recibos/:id/cambiarCuenta`), remove them

**Scenarios:**
- S6.1: Old code trying to call cambiarCuenta → method not found (refactored to update)
- S6.2: Routes file doesn't have cambiarCuenta route → clean structure
- S6.3: Changing cuenta via update() → audit-log captures the change
