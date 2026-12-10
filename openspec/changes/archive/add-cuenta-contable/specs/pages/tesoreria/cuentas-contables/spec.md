# Spec Delta

## Purpose

Permite al administrador consultar el plan de cuentas y dar de alta, modificar o eliminar cuentas desde el panel.

## ADDED Requirements

### Requirement: List chart accounts
The chart accounts page MUST list every chart account with codigo, nombre, parent codigo when present, level, typeCuenta, currency, isAttributable, and bloqueado. A parent MUST appear before its children.

#### Scenario: Open the list
- **WHEN** an administrator opens the chart accounts page
- **THEN** the page shows the stored accounts with those fields and places each parent before its children

### Requirement: Create and edit from the page
The page MUST let an administrator create an account and edit an unblocked account. The form MUST collect codigo, nombre, optional parent, naturaleza, typeCuenta, isAttributable, bloqueado, and currency. Level MUST NOT be an editable field. The page MUST submit the form and MUST show the saved account afterward.

#### Scenario: Create an account
- **WHEN** an administrator submits a valid new account
- **THEN** the page shows the created account in the list, including its computed level

#### Scenario: Edit an unblocked account
- **WHEN** an administrator changes the nombre of an unblocked account and submits
- **THEN** the page shows the updated nombre

### Requirement: Prevent blocked edits in the form
The page MUST NOT offer edit or delete for an account whose bloqueado is true.

#### Scenario: Blocked account actions
- **WHEN** the list includes an account with bloqueado true
- **THEN** that row does not offer edit or delete

### Requirement: Limit parent choices
The parent selector MUST exclude the account being edited, its descendants, blocked accounts, and attributable accounts.

#### Scenario: Edit a parent choice
- **WHEN** an administrator edits an account
- **THEN** the parent selector omits that account, its descendants, blocked accounts, and attributable accounts

### Requirement: Confirm deletion
The page MUST ask for confirmation before deleting an account. After confirmation it MUST request deletion and, when accepted, MUST remove that account from the list. When the server rejects the deletion, the page MUST keep the account and MUST show the rejection.

#### Scenario: Confirm and delete a leaf
- **WHEN** an administrator confirms deletion of an unblocked leaf
- **THEN** the page removes that account from the list

#### Scenario: Server rejects deletion
- **WHEN** the server rejects a deletion
- **THEN** the account remains in the list and the page shows the rejection

### Requirement: Show validation errors
The page MUST show a server validation rejection without clearing the submitted form values.

#### Scenario: Invalid child
- **WHEN** the server rejects a submitted account
- **THEN** the form remains open with the submitted values and shows the rejection

### Requirement: Reach the page from tesorería
The admin menu MUST expose the chart accounts page under tesorería.

#### Scenario: Open from the menu
- **WHEN** an administrator opens the tesorería menu
- **THEN** a chart accounts entry navigates to the chart accounts page
