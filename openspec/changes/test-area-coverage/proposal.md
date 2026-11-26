# Proposal

## Why

Area management has no dedicated automated tests, despite owning required relationships to groups and participating in group creation flows. The current deletion safeguard and new-area rollback are implemented in the admin UI/helpers, so regressions could leave invalid relationships or orphaned records unnoticed.

## What Changes

- Add Node tests for Area list request construction and the form payload's required-name, trimming, and optional-description behavior.
- Enforce and test that an Area with associated groups cannot be deleted through the server API, rather than relying only on the UI guard.
- Test selecting an existing Area and creating a new Area as part of group creation.
- Verify that a newly created Area is removed if the subsequent group creation fails, while preserving the original error.
- Use the existing Node `node:test` setup; do not add React testing dependencies or component-level UI tests.

## Capabilities

### New Capabilities

- `area-management`: define Area CRUD, group relationship protection, and Area creation behavior used by group workflows.

### Modified Capabilities

## Impact

- Affected code: Area service, Area and group admin pages, `resolveArea`/`withRollback` helpers, a testable Area form-payload helper, and focused Node tests.
- Affected test execution: include the new tests in the existing `npm test` command.
- No dependencies or React/UI test tooling are introduced.
