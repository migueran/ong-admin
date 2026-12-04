# pages/ingreso/recibos-form Specification

## Purpose
Provides a form for recording and managing financial receipts (recibos), allowing users to create new receipt records with a mandatory receipt number, assign them to accounts, and modify the account assignment after creation.

## Requirements

### Requirement: Display receipt list with filtering
The system SHALL display a paginated list of all receipts with filtering by account and date range. The table SHALL show fecha (date), nroComprobante, cuenta (account), monto (amount), usuario (user), and bloqueado (blocked status).
The date displayed, filtered and sorted SHALL be the associated movimiento's date; a receipt does not store a separate date.

#### Scenario: User views receipt list
- **WHEN** user navigates to the Recibos page
- **THEN** system displays all receipts with account and date filters available

#### Scenario: User filters receipts by account
- **WHEN** user selects an account from the "Cuenta" dropdown
- **THEN** system resets pagination to page 1 and displays only receipts for that account

#### Scenario: User filters receipts by date range
- **WHEN** user sets "Desde" (from) and "Hasta" (to) dates
- **THEN** system resets pagination to page 1 and displays only receipts within that range

### Requirement: Create new receipt with required comprobante number
The system SHALL allow users to create a new receipt record by entering a mandatory receipt number (nroComprobante), selecting an account, specifying an amount, and providing a date and optional description. The nroComprobante field SHALL be required and validated.

#### Scenario: User creates receipt successfully
- **WHEN** user clicks "Nuevo Recibo" button and completes the form with all required fields
- **THEN** system saves the receipt and displays a success notification

#### Scenario: User attempts to create receipt without comprobante number
- **WHEN** user submits the form without entering nroComprobante
- **THEN** system displays an error message: "nro de comprobante es obligatorio"

#### Scenario: User attempts to create receipt without account
- **WHEN** user submits the form without selecting an account
- **THEN** system displays error: "Elegí una cuenta"

#### Scenario: User attempts to create receipt with invalid amount
- **WHEN** user enters zero or negative amount
- **THEN** system displays error: "El monto debe ser mayor a cero"

#### Scenario: User can omit optional description
- **WHEN** user creates a receipt without filling the description field
- **THEN** system saves the receipt with description as null

### Requirement: Edit receipt (account reassignment only)
The system SHALL allow users to edit an existing receipt to change only its assigned account. All other fields SHALL be displayed as read-only. The account change SHALL update the movimiento.cuenta relationship.

#### Scenario: User reassigns receipt to different account
- **WHEN** user clicks edit on an existing receipt and selects a different account
- **THEN** system updates the account assignment and displays success notification

#### Scenario: User views read-only receipt fields
- **WHEN** user opens edit modal for a receipt
- **THEN** system displays fecha, nroComprobante, descripción, monto, saldo, usuario, and bloqueado as disabled read-only fields

### Requirement: View receipt details
The system SHALL allow users to view complete details of a receipt without editing capability. The view SHALL display all fields including date, comprobante number, description, account, amount, balance, user, and blocked status.

#### Scenario: User views receipt details
- **WHEN** user clicks view icon on a receipt row
- **THEN** system opens a modal showing all receipt details in read-only format

### Requirement: Receipt lock status
The receipt SHALL be blocked when its associated `movimiento.bloqueado` is true. Its lock status SHALL be displayed as a non-interactive indicator and SHALL NOT be changed from the receipt.

#### Scenario: User opens a blocked receipt
- **WHEN** the associated movement is blocked
- **THEN** the edit form displays an explanation and disables its fields and submit action

### Requirement: Paginate receipt results
The system SHALL provide pagination controls to navigate through receipt records when results exceed the page size. The user SHALL be able to move between pages while maintaining current filters.

#### Scenario: User navigates to next page
- **WHEN** user clicks next page control
- **THEN** system loads the next page of results while keeping current filters applied

#### Scenario: Filters reset pagination
- **WHEN** user modifies account or date filters
- **THEN** system resets to page 1 with new filter results
