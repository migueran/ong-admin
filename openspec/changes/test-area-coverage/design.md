# Design

## Context

See proposal.md for motivation and specs/area-management/spec.md for the observable contract. The Area controller, service, and router are Strapi core factories; Area-specific behavior currently lives in `AreasPage.tsx` and shared admin helpers in `src/admin/api.ts`. Tests use Node's built-in runner, and `src/admin/api.test.js` demonstrates transpiling the admin TypeScript module with a stub for `@strapi/strapi/admin`.

## Goals / Non-Goals

**Goals:**
- Test Area input and request behavior without mounting React components.
- Enforce the linked-Group deletion rule at the Area service boundary, not only in the page.
- Cover `resolveArea` and `withRollback` for existing/new Area paths and partial Group-creation failures.

**Non-Goals:**
- Add React Testing Library, browser tests, or other new testing dependencies.
- Add database-backed transaction tests; unit tests will verify the transaction boundary and cleanup calls.
- Change Area uniqueness rules or unrelated Group/Socio behavior.

## Decisions

- **Use the existing Node test style.** Add focused JavaScript tests that load compiled Strapi services from `dist`. For admin helpers, follow `src/admin/api.test.js` by transpiling `src/admin/api.ts` in memory and stubbing its Strapi admin import. This avoids introducing a UI test framework.
- **Extract small Area form helpers.** Move name validation, trimming, and optional-description normalization from `AreasPage.save()` into a pure payload helper in `src/admin/api.ts`. Also centralize the page number and ascending-name sort in an Area list-params helper. `AreasPage` will use both helpers, allowing Node tests to verify the contracts without mounting React.
- **Enforce delete protection in the service.** Override the Area service's delete path to check for associated Groups and reject before deleting. Keep the existing page-level count check for a useful early message, but treat it as UX only; the service is the authoritative guard for direct API calls.
- **Test new-Area rollback through shared helpers.** Test `resolveArea` with an existing ID and with `NUEVO`, then test `withRollback` when Group creation fails. Assert reverse-order cleanup and that a cleanup failure does not replace the original Group error.
- **Keep test discovery explicit.** Add the new test file paths to `npm test`; the script already builds `dist` before invoking Node tests.

## Risks / Trade-offs

- **A Group may be linked after the count check but before Area deletion** → Keep the server-side guard authoritative and use the database's relation constraint/transaction behavior where available; add a follow-up database-backed test if the deployment database does not guarantee this invariant.
- **The pure helpers do not test React rendering or notifications** → Keep those UI interactions out of this scope; helper tests plus existing component code review cover the page's business request contracts.
- **Mocked cleanup does not prove a real rollback across HTTP requests** → Verify calls and original-error propagation in unit tests; do not claim atomic database rollback for the UI's multi-request flow.
