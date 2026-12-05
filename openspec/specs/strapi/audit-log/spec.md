# strapi/audit-log Specification

## Purpose
Provides a complete audit trail of all changes made to financial movement records (Recibo, Espontáneo, Aporte, Pago) by capturing before/after state, field-level changes, user accountability, and timestamps in a queryable collection.

## Requirements

### Requirement: Audit log collection structure
The system SHALL maintain an `audit_log` collection in Strapi with the following fields to store change events for financial movements.

#### Scenario: Audit log entry contains movement reference
- **WHEN** a financial movement is updated
- **THEN** the audit log entry includes `movimiento_id` to identify the modified movement

#### Scenario: Audit log captures before state
- **WHEN** a movement is updated
- **THEN** the audit log entry includes `before_data` as JSON containing the complete state before the change, including nested Pago, Recibo, Espontáneo, or Aporte data

#### Scenario: Audit log captures after state
- **WHEN** a movement is updated
- **THEN** the audit log entry includes `after_data` as JSON containing the complete state after the change, including all nested related data

#### Scenario: Audit log tracks field-level changes
- **WHEN** a movement is updated
- **THEN** the audit log entry includes `changed_fields` as JSON array listing only the business fields that differ between before and after states (e.g., `["description", "movimiento.amount"]`), omitting `updatedAt` and `publishedAt`

#### Scenario: Audit log records user accountability
- **WHEN** a movement is updated
- **THEN** the audit log entry includes `user_id` extracted from the authenticated user context making the change

#### Scenario: Audit log captures timestamp
- **WHEN** a movement is updated
- **THEN** the audit log entry includes `timestamp` as a datetime recording when the change occurred

### Requirement: Automatic audit logging on movement updates
The system SHALL automatically create audit log entries whenever a non-locked Recibo, Espontáneo, Aporte, or Pago record is updated, without requiring explicit application code at each update point.

#### Scenario: Audit log created on recibo update
- **WHEN** a Recibo record is modified and its linked Movimiento is not locked (`bloqueado: false`)
- **THEN** an audit log entry is automatically created capturing the change details

#### Scenario: Audit log created on espontaneo update
- **WHEN** an Espontáneo record is modified and its linked Movimiento is not locked
- **THEN** an audit log entry is automatically created capturing the change details

#### Scenario: Audit log created on aporte update
- **WHEN** an Aporte record is modified and its linked Movimiento is not locked
- **THEN** an audit log entry is automatically created capturing the change details

#### Scenario: Audit log created on pago update
- **WHEN** a Pago record is modified and its linked Movimiento is not locked
- **THEN** an audit log entry is automatically created capturing the change details

#### Scenario: Audit logging skips locked movements
- **WHEN** a movement record is locked (`bloqueado: true`) and an attempted update is made
- **THEN** no audit log entry is created (the locked movement prevents the update entirely or the update is rejected before audit logging occurs)

### Requirement: Audit log queries via REST API
The system SHALL expose audit log records through Strapi REST endpoints, allowing administrators to query change history by movement or user.

#### Scenario: Query audit logs by movement
- **WHEN** an admin queries `GET /api/audit-logs?movimiento_id=<id>`
- **THEN** the response includes all audit log entries for that movement, ordered by timestamp

#### Scenario: Query audit logs by user
- **WHEN** an admin queries `GET /api/audit-logs?user_id=<id>`
- **THEN** the response includes all audit log entries created by that user, ordered by timestamp

#### Scenario: Audit log entries include complete context
- **WHEN** an audit log entry is queried via REST API
- **THEN** it includes `movimiento_id`, `before_data`, `after_data`, `changed_fields`, `user_id`, and `timestamp` fields with no truncation

### Requirement: Nested data preservation in audit log
The system SHALL capture the complete nested state of related records (Movimiento fields: `amount`, `type`, `currency`, `cuenta`, and `date`) in both `before_data` and `after_data` JSON fields so that financial audits have full context without requiring joins at query time.

#### Scenario: Audit log preserves movimiento amount
- **WHEN** a movement-related record is updated and the underlying Movimiento's `amount` field differs
- **THEN** `changed_fields` includes `"movimiento.amount"` and both `before_data` and `after_data` include the previous and new Movimiento amount values

#### Scenario: Audit log preserves movimiento cuenta
- **WHEN** a movement-related record is updated and the underlying Movimiento's `cuenta` reference differs
- **THEN** `changed_fields` includes `"movimiento.cuenta"` and both `before_data` and `after_data` include the previous and new Movimiento cuenta details

#### Scenario: Audit log preserves movimiento type
- **WHEN** a Movimiento's `type` field changes (DEBE/HABER)
- **THEN** `changed_fields` includes `"movimiento.type"` and both snapshots reflect the type change

#### Scenario: Audit log preserves movimiento currency
- **WHEN** a Movimiento's `currency` field changes (ARS/USS)
- **THEN** `changed_fields` includes `"movimiento.currency"` and both snapshots reflect the currency change
