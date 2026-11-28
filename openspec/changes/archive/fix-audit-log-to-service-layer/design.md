# Design: Audit Log Service Layer Implementation

## Architecture Decision: Move Audit Capture to Service Update Method

### Why This Approach

**Problem with Lifecycle Hooks:**
- Strapi lifecycle hooks execute outside HTTP request context
- `requestContext` is unavailable → user ID cannot be captured
- Hooks fail silently, never create audit logs
- Difficult to debug and maintain

**Service Layer Approach:**
- `update()` method is called from controller with authenticated user context available
- User ID can be passed as explicit parameter
- Errors are visible and can be handled explicitly
- Simpler debugging (no async context storage needed)
- Aligns with Strapi best practices for context-dependent operations

```
┌─────────────────────────────────────────────────────┐
│          HTTP Request (PUT /api/recibos/123)       │
│          Headers: Authorization: Bearer {token}    │
└──────────────────────┬──────────────────────────────┘
                       │
                       v
        ┌──────────────────────────────┐
        │   Controller.update(ctx)     │
        │   ctx.state.user = { id: 7 } │  ← User available
        └──────────────┬────────────────┘
                       │
                       v
        ┌──────────────────────────────────────┐
        │  Service.update(params, user)        │  ← Pass user here
        │                                      │
        │  1. beforeData = findOne(id)         │
        │  2. result = super.update()          │
        │  3. afterData = findOne(id)          │
        │  4. captureAuditLog(                 │
        │       beforeData, afterData,         │
        │       movimiento.id, user.id  ← Use it here
        │     )                                │
        │  5. catch error → captureAuditLogError()
        │                                      │
        └──────────────┬───────────────────────┘
                       │
                       v
              ✅ Audit Log Created
```

## Implementation Strategy

### 1. Update Controllers (4 files)

**File:** `src/api/{recibo|aporte|pago|espontaneo}/controllers/{name}.ts`

**Changes:**
- Override the default `update` controller action
- Extract user from `ctx.state.user`
- Call `service.update(params, user)` instead of default service call
- Return result normally

**Example:**
```typescript
export default factories.createCoreController(UID, ({ strapi }) => ({
  async update(ctx) {
    const user = ctx.state.user;  // ← Capture authenticated user
    const result = await strapi.service(UID).update(
      ctx.params,
      { data: ctx.request.body },
      user
    );
    ctx.body = { data: result };
  },
  // ... other methods
}));
```

### 2. Update Services (4 files)

**File:** `src/api/{recibo|aporte|pago|espontaneo}/services/{name}.ts`

**Changes:**

**A) Remove Lifecycle Hooks:**
```typescript
// DELETE THIS BLOCK:
strapi.db?.lifecycles?.subscribe?.({
  models: [UID],
  async beforeUpdate(event) { ... },
  async afterUpdate(event) { ... }
});

// DELETE THIS:
const beforeUpdateData = new Map<string, any>();
```

**B) Remove cambiarCuenta Method:**
```typescript
// DELETE THIS METHOD:
cambiarCuenta(documentId: string, cuenta: unknown) {
  return cambiarCuentaDetalle(UID, documentId, cuenta, POPULATE);
}
```

**C) Add/Override update Method:**
```typescript
async update(params: any, user: { id: number }) {
  try {
    // 1. Fetch before state
    const beforeData = await strapi.documents(UID).findOne({
      documentId: params.documentId,
      populate: POPULATE as any
    });

    // 2. Perform update
    const result = await super.update(params);

    // 3. Fetch after state
    const afterData = await strapi.documents(UID).findOne({
      documentId: params.documentId,
      populate: POPULATE as any
    });

    // 4. Capture audit log
    await strapi.service('api::audit-log.audit-log').captureAuditLog(
      beforeData,
      afterData,
      beforeData?.movimiento?.id,
      user.id,
      new Date()
    );

    return result;
  } catch (error) {
    // If audit-log creation fails, still return the update
    // but create an error audit-log
    console.error(`Error capturing audit log for ${UID} update:`, error);
    
    try {
      await strapi.service('api::audit-log.audit-log').captureAuditLogError({
        movimiento_id: params.movimiento?.id ?? null,
        user_id: user?.id ?? null,
        error_message: error.message ?? String(error),
        changed_fields: params.data ? Object.keys(params.data) : []
      });
    } catch (auditError) {
      console.error('Failed to create error audit-log:', auditError);
    }

    throw error;  // Re-throw so controller can handle
  }
}
```

### 3. Enhance Audit-Log Service (1 file)

**File:** `src/api/audit-log/services/audit-log.ts`

**Changes:**
- Add `captureAuditLogError()` method for failed updates
- Handle null/missing fields per spec

```typescript
async captureAuditLogError(errorData: {
  movimiento_id?: number | null;
  user_id?: number | null;
  error_message: string;
  changed_fields: string[];
}) {
  try {
    return await strapi.documents(UID as any).create({
      data: {
        movimiento_id: errorData.movimiento_id ?? null,
        before_data: null,
        after_data: null,
        changed_fields: errorData.changed_fields,
        user_id: errorData.user_id ?? null,
        timestamp: new Date(),
        error_message: errorData.error_message,  // If field exists in schema
      } as any,
    });
  } catch (error) {
    console.error('Error creating error audit-log:', error);
    return null;
  }
}
```

### 4. Update Pages (4 files)

**Files:**
- `src/pages/RecibosPage.tsx`
- `src/pages/AportesPage.tsx`
- `src/pages/PagosPage.tsx`
- `src/pages/EspontaneosPage.tsx`

**Changes:**
- Find code calling `.cambiarCuenta()` endpoints
- Replace with standard `.update()` calls
- Example if page has a function like `cambiarCuenta`:

```typescript
// BEFORE:
const cambiarCuenta = async (documentId, nuevaCuenta) => {
  await put(`/api/recibos/${documentId}/cambiarCuenta`, {
    cuenta: nuevaCuenta
  });
};

// AFTER:
const handleCuentaChange = async (documentId, updatedData) => {
  await put(`/api/recibos/${documentId}`, updatedData);  // Standard update
};
```

## Data Flow for Audit Capture

```
User edits Recibo in Admin Panel (changes description + cuenta)
        │
        v
    PUT /api/recibos/abc123
    Headers: Authorization: Bearer {token}
    Body: { description: "...", movimiento: { cuenta: 456 } }
        │
        v
    Controller.update(ctx)
    - ctx.state.user = { id: 7, ... }
    - calls service.update(ctx.params, ctx.state.user)
        │
        v
    Service.update(params, user)
    ┌─────────────────────────────────────────────────────┐
    │ 1. beforeData = findOne(abc123, populate=movimiento)│
    │    {                                                 │
    │      documentId: "abc123",                           │
    │      description: "Old description",                │
    │      movimiento: { id: 999, amount: 100, ... }     │
    │    }                                                 │
    └─────────────────────────────────────────────────────┘
        │
        v
    ┌─────────────────────────────────────────────────────┐
    │ 2. result = super.update(params)                    │
    │    DB updated ✓                                     │
    └─────────────────────────────────────────────────────┘
        │
        v
    ┌─────────────────────────────────────────────────────┐
    │ 3. afterData = findOne(abc123, populate=movimiento) │
    │    {                                                 │
    │      documentId: "abc123",                           │
    │      description: "New description",                │
    │      movimiento: { id: 999, amount: 100, ... }     │
    │    }                                                 │
    └─────────────────────────────────────────────────────┘
        │
        v
    ┌──────────────────────────────────────────────────────┐
    │ 4. auditLogService.captureAuditLog(                  │
    │      beforeData, afterData, 999, 7                   │
    │    )                                                 │
    │                                                      │
    │    Creates: {                                        │
    │      movimiento_id: 999,                             │
    │      before_data: { documentId, description, ... },  │
    │      after_data: { documentId, description, ... },   │
    │      changed_fields: ["description"],               │
    │      user_id: 7,                                     │
    │      timestamp: 2026-11-23T10:25:00.000Z            │
    │    }                                                 │
    └──────────────────────────────────────────────────────┘
        │
        v
    Return result to Controller
        │
        v
    HTTP 200 { data: { ... } }
        │
        v
    Admin Panel shows success ✓
    Audit Log created in background ✓
```

## Error Handling Path

```
Service.update() → Audit creation throws error
        │
        v
    catch (error)
        │
        v
    Try to create error audit-log:
    captureAuditLogError({
      movimiento_id: null (couldn't fetch),
      user_id: 7 (we have this),
      error_message: "Cannot access movimiento relation",
      changed_fields: ["description", "date"]
    })
        │
        v
    If error audit fails: log to console, don't re-throw
        │
        v
    Re-throw original error (update may have succeeded)
        │
        v
    Controller catches error
        │
        v
    HTTP 400/500 with error message
        │
        v
    User sees error in UI
    Error audit-log exists in DB (if possible)
```

## Deployment Checklist

- [ ] Lifecycle hooks removed from all 4 services
- [ ] cambiarCuenta method removed from all 4 services
- [ ] update() method added to all 4 services with audit capture
- [ ] Controllers override default update() to pass user context
- [ ] Pages refactored to use update() instead of cambiarCuenta
- [ ] Audit-log service has captureAuditLogError() method
- [ ] TypeScript compilation succeeds
- [ ] Manual testing: Edit a Recibo → audit log created with correct data
- [ ] Error testing: Simulate audit failure → error audit-log created
