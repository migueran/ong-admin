# Spec Delta

## Purpose

Defines the server-side contract for creating and updating Aportes, including finite amount validation and safe account reassignment.

## ADDED Requirements

### Requirement: Aporte registration accepts only finite positive amounts
The system SHALL reject Aporte registrations whose amount is not a finite number greater than zero before creating a movement or Aporte detail.

#### Scenario: Non-finite amount is rejected
- **WHEN** an Aporte registration contains a non-finite amount
- **THEN** the request fails validation and creates neither a movement nor an Aporte detail

### Requirement: Aporte updates are limited to account and lock changes
The system SHALL allow Aporte updates to reassign the linked movement account or change the blocked status, and SHALL reject changes to other Aporte fields.

#### Scenario: Account reassignment is accepted
- **WHEN** an update changes the linked movement account
- **THEN** the Aporte is reassigned without changing its date, group, description, amount, or other movement values

#### Scenario: Read-only Aporte fields are rejected
- **WHEN** an update attempts to change the date, group, description, amount, or another unsupported field
- **THEN** the update is rejected and the persisted Aporte and movement remain unchanged

#### Scenario: Locked Aporte cannot be reassigned
- **WHEN** an update attempts to reassign the account of a blocked Aporte
- **THEN** the update is rejected without changing the Aporte or its movements

#### Scenario: Aporte can be unblocked
- **WHEN** an update changes a blocked Aporte's status from blocked to unblocked
- **THEN** the status change is accepted without changing the Aporte's other fields

### Requirement: Account reassignment preserves movement ledger integrity
The system SHALL perform an Aporte account reassignment as one transaction, preserving the movement values and recalculating the destination account balance.

#### Scenario: Valid reassignment creates a replacement movement
- **WHEN** an Aporte's current movement is the latest movement in its source account and a different account is selected
- **THEN** the system creates a replacement movement for the destination account, updates the Aporte relation, recalculates the balance, and removes the old movement atomically

#### Scenario: Reassignment of a non-latest movement is rejected
- **WHEN** the current movement is not the latest movement in its source account
- **THEN** the reassignment is rejected and the Aporte and account balances remain unchanged
