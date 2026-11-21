# Design

## Context

The ONG application uses Strapi as a headless CMS managing financial movements through several content types: Movimiento (the core financial transaction), Recibo (receipt), Espontáneo (spontaneous donation), Aporte (group contribution), and Pago (payment). Currently, updates to these records leave no trace of who changed what or when.

The audit-log implementation must:
- Hook into all movement-type update operations (create, update)
- Capture complete before/after state without requiring the backend to refactor data models
- Respect the "bloqueado" (locked) flag on Movimientos—no audit logs for locked records
- Provide immediate REST API access for compliance and debugging

## Goals / Non-Goals

**Goals:**
- Automatically capture before/after JSON snapshots of Recibo, Espontáneo, Aporte, Pago updates
- Include nested Movimiento data (amount, type, currency, cuenta) in audit snapshots
- Identify field-level changes in a queryable `changed_fields` JSON array
- Attribute each change to the authenticated user making the update
- Expose audit logs via REST API for admin queries by movimiento_id or user_id
- Prevent audit log creation for locked (bloqueado=true) Movimientos

**Non-Goals:**
- Real-time streaming or webhooks of audit events (REST query only)
- Audit log deletion or manual editing (write-once collection)
- Encryption of audit data at rest (apply organization-level DB security policy)
- Replication or external audit-log storage (single Strapi database only)
- Role-based access control on audit-log endpoints (assume admin-only access policy in Strapi)

## Decisions

### Decision 1: Use Strapi Lifecycle Hooks over Middleware
**Rationale:** Strapi provides `beforeUpdate`, `afterUpdate`, and `beforeCreate` lifecycle hooks on content-type services. Hooks have direct access to the entity ID, attributes, and authenticated user context, and they run after validation but before commit. This is cleaner than parsing request middleware and avoids duplicating logic across services.

**Alternatives Considered:**
1. Custom middleware at the HTTP layer - would require parsing request body and reconstructing entity state; harder to test; runs before validation.
2. Database triggers - vendor-specific (PostgreSQL, MySQL); loses application-level user context; harder to maintain.
3. Event bus / observer pattern - would require refactoring each movement service; adds indirection.

**Selected:** Lifecycle hooks in each movement service (recibo, espontaneo, aporte, pago).

### Decision 2: Store Before/After Data as JSON for Auditability
**Rationale:** JSON fields in Strapi provide flexible, queryable storage without schema migrations. Storing the entire before/after state as JSON snapshots ensures we capture all context, including nested Movimiento data, without tight coupling to individual field changes.

**Alternatives Considered:**
1. Relational audit_log rows with one field per change - requires updating schema whenever a movement field changes; verbose.
2. Serialized binary (e.g., MessagePack) - reduces DB size but loses human readability and query ability.

**Selected:** JSON before_data and after_data columns, with a separate changed_fields array for filtering.

### Decision 3: Compute changed_fields by Diffing Before/After Objects
**Rationale:** At hook execution time, compare the entity state before and after to identify which top-level fields changed. This prevents missing changes and handles complex nested updates (e.g., Movimiento amount changed when linked Recibo is updated).

**Alternatives Considered:**
1. Explicit field tracking in business logic - requires developers to list changed fields at every update site.
2. Database column change triggers - vendor-specific; not portable.

**Selected:** Client-side diff (lodash.isEqual or custom shallow comparison) on before/after snapshots.

### Decision 4: Fetch Linked Movimiento Data in Hook
**Rationale:** When a Recibo/Espontáneo/Aporte/Pago is updated, follow its `movimiento` relation and include the Movimiento's current state (amount, type, currency, cuenta, date) in both before_data and after_data. This provides full financial context in a single audit log entry without requiring admins to join tables at query time.

**Alternatives Considered:**
1. Only log the direct movement-type entity (e.g., Recibo fields) - loses critical Movimiento context (amount, cuenta).
2. Create separate audit logs for Movimiento changes - would double log entries and complicate root-cause analysis.

**Selected:** One audit log entry per movement-type update, with nested Movimiento data included as a sub-object.

### Decision 5: Respect Locked (bloqueado) Flag
**Rationale:** If a Movimiento has `bloqueado: true`, updates are forbidden. The hook checks this flag before creating an audit log—if locked, the update should be rejected at the Strapi content-type level, so no log is needed.

**Alternatives Considered:**
1. Log locked-movement updates anyway - could mask unauthorized attempts; violates the intent of the lock.
2. Reject in the hook after logging - logs a failed attempt; adds noise.

**Selected:** Skip audit log creation when linked Movimiento is locked. The update itself must fail before the hook runs.

### Decision 6: Expose Audit Logs via Strapi REST API (No Custom Endpoints)
**Rationale:** Strapi auto-generates REST endpoints for all content types. The audit_log collection will follow the same pattern, allowing queries via `GET /api/audit-logs?filters[movimiento_id][$eq]=<id>` and similar. No custom route/controller needed; reduces maintenance.

**Alternatives Considered:**
1. Custom GraphQL endpoint - adds complexity; most admins expect REST.
2. Data-export endpoint that pre-filters and formats - not needed if Strapi REST filtering is sufficient.

**Selected:** Use Strapi's default REST API. Admins can filter by movimiento_id, user_id, timestamp using standard query params.

## Risks / Trade-offs

| Risk | Mitigation |
|------|-----------|
| **Performance: Hook on every update** | Audit log creation is a single row insert; should be < 50ms. Monitor in staging with load tests. Add a toggle in config to disable audit logging if needed. |
| **Missed Updates: Race Condition** | If multiple updates happen simultaneously, each hook fires independently. Each generates its own log entry. Timestamps will be close but distinct; no data loss. |
| **Sensitive Data in Audit Log** | before_data and after_data include all fields (e.g., Pago amounts). Treat audit logs as sensitive; restrict REST API access to admin roles only. |
| **Database Growth** | Audit log will accumulate indefinitely. Consider an archival/cleanup policy (e.g., retain 2 years, export older logs). Out of scope for MVP; defer to ops. |
| **Hook Failure Silences Update** | If the audit log creation fails, the entire update transaction could roll back. Implement hook as non-critical: catch errors and log to stderr but do not fail the update. |
| **Nested Data Staleness** | If Movimiento changes *after* a Recibo update but Recibo is queried before audit log is indexed, inconsistency is possible. Unlikely; acceptable for audit-trail use case. |

## Migration Plan

1. **Create audit_log content-type** in Strapi with schema.json
2. **Implement audit-log service** with before/after diff and change-field detection
3. **Add lifecycle hooks** to recibo, espontaneo, aporte, pago services
4. **Test hooks** with manual updates and integration tests
5. **Enable Strapi REST API** for audit_log (enabled by default)
6. **Deploy** to staging; run smoke tests; deploy to production

No data migration needed (new table). No rollback needed (audit logs are append-only).

## Open Questions

- **What is the expected query volume for audit logs?** (Informs indexing strategy; defer to ops)
- **How long should audit logs be retained?** (Compliance requirement; not in scope for MVP; handled in separate policy/archival task)
- **Should audit logs include other record types** (e.g., Cuenta, Socio) in future? (Beyond scope; design can be extended)
