# Spec Delta

## Purpose

Persiste el plan de cuentas administrativo y rechaza altas, ediciones y bajas que rompan el árbol estricto.

## ADDED Requirements

### Requirement: Persist chart account
The system MUST persist a chart account with codigo, nombre, optional parent, level, naturaleza, typeCuenta, isAttributable, bloqueado, and currency. Naturaleza MUST be DEUDORA or ACREEDORA. TypeCuenta MUST be ACTIVO, PASIVO, PATRIMONIO, INGRESO, or EGRESO. Currency MUST be ARS or USD. Naturaleza MUST be independent of the parent.

#### Scenario: Create a valid root
- **WHEN** a caller creates an account without parent, with a codigo that contains no dot, and with valid required fields
- **THEN** the system stores the account with bloqueado false, level 1, and the submitted isAttributable value

#### Scenario: Reject an invalid enumeration
- **WHEN** a caller submits a naturaleza, typeCuenta, or currency outside the allowed values
- **THEN** the system rejects the operation and does not persist the account

### Requirement: Inherit type and currency
A child account MUST use the same typeCuenta and currency as its parent. An account that has children MUST NOT change its typeCuenta or currency.

#### Scenario: Child matches parent
- **WHEN** a caller creates a child whose typeCuenta and currency equal those of its parent
- **THEN** the system stores the child

#### Scenario: Child differs from parent
- **WHEN** a caller creates or updates a child whose typeCuenta or currency differs from its parent
- **THEN** the system rejects the operation

### Requirement: Enforce codigo hierarchy
A root codigo MUST NOT contain a dot. A child codigo MUST equal its parent codigo, a dot, and one non-empty segment that contains no dot. Codigo MUST be unique. An account that has children MUST NOT change its codigo.

#### Scenario: Child continues parent codigo
- **WHEN** parent codigo is `1.1` and the child codigo is `1.1.2`
- **THEN** the system accepts the child

#### Scenario: Duplicate or malformed codigo
- **WHEN** a caller submits a duplicate codigo, a dotted root codigo, or a child codigo that does not continue its parent with exactly one segment
- **THEN** the system rejects the operation

### Requirement: Compute level
The system MUST set a root level to 1 and a child level to its parent level plus 1. A caller-supplied level MUST NOT override that calculation. Reparenting an account MUST recompute the level of that account and of every descendant.

#### Scenario: Ignore submitted level
- **WHEN** a caller creates a root and submits a level other than 1
- **THEN** the system stores level 1

#### Scenario: Reparent recomputes the branch
- **WHEN** a leaf under a level-1 parent is moved under a level-2 parent and its codigo matches the new parent
- **THEN** the system stores level 3 for that leaf

### Requirement: Keep attributable accounts as leaves
An account with children MUST NOT be attributable. An attributable account MUST NOT gain a child. Creating a child and marking an account attributable MUST be separate valid states; both cannot be true for the same account.

#### Scenario: Create an attributable leaf
- **WHEN** a caller creates an account with no children and isAttributable true
- **THEN** the system stores it as attributable

#### Scenario: Child under attributable parent
- **WHEN** a caller creates a child whose parent is attributable
- **THEN** the system rejects the operation

#### Scenario: Mark a parent attributable
- **WHEN** a caller sets isAttributable true on an account that has at least one child
- **THEN** the system rejects the operation

### Requirement: Reject cycles
The system MUST reject a parent that is the account itself or one of its descendants. Reparenting MUST leave every descendant codigo matching its own parent; otherwise the system MUST reject the operation and MUST NOT change the tree.

#### Scenario: Parent is a descendant
- **WHEN** a caller sets an account's parent to itself or to one of its descendants
- **THEN** the system rejects the operation and the existing relations remain unchanged

#### Scenario: Reparent breaks descendant codigo
- **WHEN** a caller moves an account that has children and the children codigos no longer continue the moved account codigo
- **THEN** the system rejects the operation and does not change parent or levels

### Requirement: Protect blocked accounts
A new account MUST default bloqueado to false. A blocked account MUST NOT be updated or deleted, and MUST NOT be selected as a parent.

#### Scenario: Use a blocked parent
- **WHEN** a caller creates a child whose parent has bloqueado true
- **THEN** the system rejects the operation

#### Scenario: Edit a blocked account
- **WHEN** a caller updates or deletes an account whose bloqueado is true
- **THEN** the system rejects the operation and the account remains unchanged

### Requirement: Delete only leaves
The system MUST delete an unblocked account that has no children and MUST reject deletion of an account that has at least one child.

#### Scenario: Delete a parent
- **WHEN** a caller deletes an account that has a child
- **THEN** the system rejects the deletion and both accounts remain

#### Scenario: Delete a leaf
- **WHEN** a caller deletes an unblocked account that has no children
- **THEN** the system removes that account and does not remove any other account
