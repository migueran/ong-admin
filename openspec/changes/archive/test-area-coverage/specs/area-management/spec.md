# Spec Delta

## Purpose

Defines Area administration and the safe use of Areas in Group creation, including required names, relationship protection, and cleanup after partial failures.

## ADDED Requirements

### Requirement: Areas have a required normalized name
The system SHALL require a non-empty Area name and persist its trimmed value; the description MAY be omitted.

#### Scenario: Area name is trimmed and optional description is empty
- **WHEN** an Area is saved with surrounding whitespace and no description
- **THEN** the stored name is trimmed and the description is null or omitted

#### Scenario: Blank Area name is rejected
- **WHEN** an Area is saved with a blank name
- **THEN** the save is rejected and no Area is created or modified

### Requirement: Area listing is sorted and paginated
The Area administration page SHALL list Areas in ascending name order and preserve pagination when requesting each page.

#### Scenario: User requests an Area page
- **WHEN** the Area page loads or the user changes page
- **THEN** the request includes the selected page and ascending name sort, and the response pagination is used

### Requirement: Areas with associated Groups cannot be deleted
The system SHALL prevent deletion of an Area while one or more Groups reference it, including requests made directly to the server API.

#### Scenario: Delete is rejected when Groups reference the Area
- **WHEN** an Area with at least one associated Group is deleted
- **THEN** the operation is rejected and both the Area and its Groups remain unchanged

#### Scenario: Delete succeeds when no Groups reference the Area
- **WHEN** an Area with no associated Groups is deleted
- **THEN** the Area is removed

### Requirement: Group creation can reuse or create an Area
The system SHALL allow a Group to use an existing Area or create a new Area and link the Group to it.

#### Scenario: Existing Area is selected
- **WHEN** a Group is created using an existing Area
- **THEN** the Group references that Area and no additional Area is created

#### Scenario: New Area is created with a Group
- **WHEN** a Group is created with a new Area's required name and optional description
- **THEN** the new Area is saved and its identifier is linked to the Group

### Requirement: Failed Group creation cleans up a newly created Area
If a new Area is created as part of Group creation and the Group save fails, the system SHALL attempt to remove the new Area and preserve the original Group-save error.

#### Scenario: Group creation fails after Area creation
- **WHEN** the Area is created but the subsequent Group save fails
- **THEN** the system attempts to remove the new Area and surfaces the original Group-save error
