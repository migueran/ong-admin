# Proposal

## Why

The organization needs complete auditability of financial movements. Currently, there is no record of changes made to Recibo, Espontáneo, Aporte, or Pago records once they are created. When corrections are needed or disputes arise, there is no way to trace who made what changes and when. By implementing an audit log, we create a complete change history of all non-locked movements, enabling compliance audits, error investigation, and accountability.

## What Changes

- Create a new `audit-log` collection type in Strapi to store change history
- Implement automatic audit logging on updates to `recibo`, `espontaneo`, `aporte`, and `pago` records
- Capture before/after state of all changed fields
- Track which user made each change and when
- Include all nested data from related Movimiento records (amount, cuenta, type, currency)
- Enable audit log queries via Strapi REST API for administrative review

## Capabilities

### New Capabilities
- `strapi/audit-log`: Comprehensive change tracking for financial movements with before/after snapshots, field-level change detection, and user accountability

### Modified Capabilities
- None (This is a new feature with no impact on existing spec-level behavior)

## Impact

**Code:**
- New Strapi content-type: `src/api/audit-log/content-types/audit-log/schema.json`
- New Strapi service or middleware: `src/api/audit-log/services/audit-log.ts` or hooks in movement services
- Updates to `recibo`, `espontaneo`, `aporte`, `pago` services to emit audit events

**Database:**
- New `audit_logs` collection table in the application database

**API:**
- New REST endpoints for querying audit logs: `GET /api/audit-logs?movimiento_id=...`, `GET /api/audit-logs?user_id=...`

**Dependencies:**
- None (uses native Strapi lifecycle hooks and JSON field types)
