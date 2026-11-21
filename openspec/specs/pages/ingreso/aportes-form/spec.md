# pages/ingreso/aportes-form Specification

## Purpose
Provides a form for recording and managing group contributions (aportes), allowing users to create contribution records with mandatory group selection, assign them to accounts, and modify account assignments after creation.

## Requirements

### Requirement: Display contribution list with filtering
The system SHALL display a paginated list of all group contributions with filtering by account and date range. The table SHALL show fecha (date), grupo (group), cuenta (account), monto (amount), usuario (user), and bloqueado (blocked status).

#### Scenario: User views contribution list
- **WHEN** user navigates to the Aportes page
- **THEN** system displays all contributions with account and date filters available

#### Scenario: User filters contributions by account
- **WHEN** user selects an account from the "Cuenta" dropdown
- **THEN** system resets pagination to page 1 and displays only contributions for that account

#### Scenario: User filters contributions by date range
- **WHEN** user sets "Desde" (from) and "Hasta" (to) dates
- **THEN** system resets pagination to page 1 and displays only contributions within that range

### Requirement: Create new contribution with required group selection
The system SHALL allow users to create a new contribution record by selecting a mandatory group (grupo), selecting an account, specifying an amount, and providing a date and optional description. The grupo field SHALL be required and validated.

#### Scenario: User creates contribution successfully
- **WHEN** user clicks "Nuevo Aporte" button and completes the form with all required fields
- **THEN** system saves the contribution and displays a success notification

#### Scenario: User attempts to create contribution without group
- **WHEN** user submits the form without selecting a grupo
- **THEN** system displays an error message: "grupo es obligatorio"

#### Scenario: User attempts to create contribution without account
- **WHEN** user submits the form without selecting an account
- **THEN** system displays error: "Elegí una cuenta"

#### Scenario: User attempts to create contribution with invalid amount
- **WHEN** user enters zero or negative amount
- **THEN** system displays error: "El monto debe ser mayor a cero"

#### Scenario: User can omit optional description
- **WHEN** user creates a contribution without filling the description field
- **THEN** system saves the contribution with description as null

### Requirement: Edit contribution (account reassignment only)
The system SHALL allow users to edit an existing contribution to change only its assigned account. All other fields SHALL be displayed as read-only. The account change SHALL update the movimiento.cuenta relationship.

#### Scenario: User reassigns contribution to different account
- **WHEN** user clicks edit on an existing contribution and selects a different account
- **THEN** system updates the account assignment and displays success notification

#### Scenario: User views read-only contribution fields
- **WHEN** user opens edit modal for a contribution
- **THEN** system displays fecha, grupo, descripción, monto, saldo, usuario, and bloqueado as disabled read-only fields

### Requirement: View contribution details
The system SHALL allow users to view complete details of a contribution without editing capability. The view SHALL display all fields including date, group, description, account, amount, balance, user, and blocked status.

#### Scenario: User views contribution details
- **WHEN** user clicks view icon on a contribution row
- **THEN** system opens a modal showing all contribution details in read-only format

### Requirement: Block and unblock contributions
The system SHALL allow users to toggle the bloqueado (blocked) status of a contribution. This action SHALL update the contribution record and refresh the list.

#### Scenario: User blocks contribution
- **WHEN** user clicks the toggle lock icon on a contribution row
- **THEN** system sets bloqueado to true and refreshes the list

#### Scenario: User unblocks contribution
- **WHEN** user clicks the toggle lock icon on a blocked contribution
- **THEN** system sets bloqueado to false and refreshes the list

### Requirement: Paginate contribution results
The system SHALL provide pagination controls to navigate through contribution records when results exceed the page size. The user SHALL be able to move between pages while maintaining current filters.

#### Scenario: User navigates to next page
- **WHEN** user clicks next page control
- **THEN** system loads the next page of results while keeping current filters applied

#### Scenario: Filters reset pagination
- **WHEN** user modifies account or date filters
- **THEN** system resets to page 1 with new filter results
