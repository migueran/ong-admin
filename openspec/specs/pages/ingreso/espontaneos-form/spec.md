# pages/ingreso/espontaneos-form Specification

## Purpose
Provides a form for recording and managing spontaneous donations (espontáneos), allowing users to create donation records with optional donor information, assign them to accounts, and modify account assignments after creation.

## Requirements

### Requirement: Display donation list with filtering
The system SHALL display a paginated list of all spontaneous donations with filtering by account and date range. The table SHALL show fecha (date), aportante (donor), cuenta (account), monto (amount), usuario (user), and bloqueado (blocked status).
The date displayed, filtered and sorted SHALL be the associated movimiento's date; a donation does not store a separate date.

#### Scenario: User views donation list
- **WHEN** user navigates to the Espontáneos page
- **THEN** system displays all donations with account and date filters available

#### Scenario: User filters donations by account
- **WHEN** user selects an account from the "Cuenta" dropdown
- **THEN** system resets pagination to page 1 and displays only donations for that account

#### Scenario: User filters donations by date range
- **WHEN** user sets "Desde" (from) and "Hasta" (to) dates
- **THEN** system resets pagination to page 1 and displays only donations within that range

### Requirement: Create new donation with optional donor information
The system SHALL allow users to create a new spontaneous donation record by entering an optional donor name (aportante), selecting an account, specifying an amount, and providing a date and optional description. The aportante field SHALL be optional (not required).

#### Scenario: User creates donation successfully
- **WHEN** user clicks "Nuevo Espontáneo" button and completes the form with account, amount, and date
- **THEN** system saves the donation and displays a success notification

#### Scenario: User attempts to create donation without account
- **WHEN** user submits the form without selecting an account
- **THEN** system displays error: "Elegí una cuenta"

#### Scenario: User attempts to create donation with invalid amount
- **WHEN** user enters zero or negative amount
- **THEN** system displays error: "El monto debe ser mayor a cero"

#### Scenario: User can omit donor name
- **WHEN** user creates a donation without filling the aportante field
- **THEN** system saves the donation with aportante as null

#### Scenario: User can omit optional description
- **WHEN** user creates a donation without filling the description field
- **THEN** system saves the donation with description as null

### Requirement: Edit donation (account reassignment only)
The system SHALL allow users to edit an existing donation to change only its assigned account. All other fields SHALL be displayed as read-only. The account change SHALL update the movimiento.cuenta relationship.

#### Scenario: User reassigns donation to different account
- **WHEN** user clicks edit on an existing donation and selects a different account
- **THEN** system updates the account assignment and displays success notification

#### Scenario: User views read-only donation fields
- **WHEN** user opens edit modal for a donation
- **THEN** system displays fecha, aportante, descripción, monto, saldo, usuario, and bloqueado as disabled read-only fields

### Requirement: View donation details
The system SHALL allow users to view complete details of a donation without editing capability. The view SHALL display all fields including date, donor name, description, account, amount, balance, user, and blocked status.

#### Scenario: User views donation details
- **WHEN** user clicks view icon on a donation row
- **THEN** system opens a modal showing all donation details in read-only format

### Requirement: Donation lock status
The donation SHALL be blocked when its associated `movimiento.bloqueado` is true. Its lock status SHALL be displayed as a non-interactive indicator and SHALL NOT be changed from the donation.

#### Scenario: User opens a blocked donation
- **WHEN** the associated movement is blocked
- **THEN** the edit form displays an explanation and disables its fields and submit action

### Requirement: Paginate donation results
The system SHALL provide pagination controls to navigate through donation records when results exceed the page size. The user SHALL be able to move between pages while maintaining current filters.

#### Scenario: User navigates to next page
- **WHEN** user clicks next page control
- **THEN** system loads the next page of results while keeping current filters applied

#### Scenario: Filters reset pagination
- **WHEN** user modifies account or date filters
- **THEN** system resets to page 1 with new filter results
