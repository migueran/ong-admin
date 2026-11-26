# Spec Delta

## ADDED Requirements

### Requirement: Aporte audit failure handling
When audit capture fails during an Aporte update, the system SHALL attempt to create a fallback audit record and then rethrow the original audit error. Failure to create the fallback SHALL NOT replace the original error.

#### Scenario: Audit failure creates fallback and rethrows original error
- **WHEN** audit capture fails after an Aporte update
- **THEN** the system attempts a fallback record with null snapshots, available movement/user identifiers, changed fields, an error message, and a timestamp, then rethrows the original audit error

#### Scenario: Fallback creation also fails
- **WHEN** both audit capture and fallback creation fail during an Aporte update
- **THEN** the system logs the fallback failure and rethrows the original audit error

#### Scenario: Movement or user identifier is unavailable
- **WHEN** audit capture fails and the movement or user identifier is unavailable
- **THEN** the fallback record stores null for each unavailable identifier

### Requirement: Audit fallback schema supports incomplete snapshots
The audit-log collection SHALL allow null movement identifiers, before/after snapshots, and user identifiers, and SHALL provide a nullable error message field for fallback records.

#### Scenario: Fallback record is persisted
- **WHEN** an Aporte audit failure is recorded
- **THEN** the fallback record can persist with null snapshots or identifiers, a changed-fields array, a timestamp, and an error message

### Requirement: Aporte account reassignment audit identifies the previous movement
When an Aporte account reassignment replaces its linked movement, the audit entry SHALL identify the movement linked before reassignment and include the before/after Aporte snapshots.

#### Scenario: Reassignment audit retains the previous movement ID
- **WHEN** an Aporte is reassigned to a different account and its movement is replaced
- **THEN** the audit entry's `movimiento_id` is the previous movement ID and its snapshots show the old and new linked movement states
