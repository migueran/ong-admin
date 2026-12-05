# pages/ingreso/aportes-form Specification

## Purpose
Provides a form for recording and managing group contributions (aportes), allowing users to create contribution records with mandatory group selection, assign them to accounts, and modify account assignments after creation.

## Requirements

### Requirement: Display contribution list with filtering
The system SHALL display a paginated list of all group contributions with filtering by account and date range. The table SHALL show fecha (date), grupo (group), cuenta (account), monto (amount), usuario (user), and a non-interactive lock icon: red and closed when blocked, green and open when unlocked.
The date displayed, filtered and sorted SHALL be the associated movimiento's date.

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

### Requirement: Edit contribution (descripción, grupo y fecha)
The system SHALL allow users to edit an unblocked contribution's description, grupo and date via `PUT /aportes/[id]`, which SHALL create an audit log entry. The edit form SHALL NOT allow creating a new grupo. If the contribution is blocked, all fields SHALL be disabled and a notice SHALL explain that it is blocked.
The date input reads and updates `movimiento.date`; an aporte does not store a separate date.
The blocked status is determined by `movimiento.bloqueado`; an aporte does not store its own blocked status.

#### Scenario: User edits an unblocked contribution
- **WHEN** user opens edit on an unblocked contribution, changes description, grupo or date, and saves
- **THEN** system sends `PUT /aportes/[id]`, shows a success notification and an audit log entry is created

#### Scenario: User opens edit on a blocked contribution
- **WHEN** user opens edit on a blocked contribution
- **THEN** system shows a notice that it is blocked, all fields are disabled and saving is disabled

#### Scenario: Grupo selection in edit
- **WHEN** user opens the grupo selector in edit
- **THEN** only existing grupos are offered (no "create new grupo" option)

### Requirement: View contribution details
The system SHALL allow users to view complete details of a contribution without editing capability. The view SHALL display all fields including date, group, description, account, amount, balance, user, and blocked status.

#### Scenario: User views contribution details
- **WHEN** user clicks view icon on a contribution row
- **THEN** system opens a modal showing all contribution details in read-only format

### Requirement: Display contribution lock status
The contribution form SHALL display the lock status as a non-interactive icon. Blocking is handled automatically by balances; the form SHALL NOT offer manual locking or unlocking.

#### Scenario: User views contribution lock status
- **WHEN** user views a contribution row
- **THEN** the icon identifies the contribution as blocked or unblocked without allowing the status to be changed

#### Scenario: Existing contribution lock status is migrated
- **WHEN** an existing contribution is blocked before the schema change
- **THEN** its associated movimiento remains blocked after migration

### Requirement: Paginate contribution results
The system SHALL provide pagination controls to navigate through contribution records when results exceed the page size. The user SHALL be able to move between pages while maintaining current filters.

#### Scenario: User navigates to next page
- **WHEN** user clicks next page control
- **THEN** system loads the next page of results while keeping current filters applied

#### Scenario: Filters reset pagination
- **WHEN** user modifies account or date filters
- **THEN** system resets to page 1 with new filter results
