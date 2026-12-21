# Plan Conformance Demo

[日本語](./README.md)

The test passes. Would you merge the change?

In this five-minute walkthrough, a developer adds input validation to `GET /api/users/:id`. Compare the approved plan with the patch and the tests to see which promises the change breaks. You can read the entire example here without installing anything or providing an API key.

## Review the change

1. Read the [approved plan](./plan.en.md). The endpoint must accept positive integer IDs, preserve the existing response shape and return HTTP 400 for invalid input.
2. Inspect the [patch](./diff.patch). The new guard rejects invalid IDs. What does a caller receive for `/api/users/0`? Can a client still read `response.user.name` for a valid user?
3. Check the [test cases](./test-cases.en.md). The only check looks for HTTP 200 on `/api/users/1`. It never reads the response body or exercises the new guard.

## Expected findings

| Severity | Finding                                   | Evidence and suggested fix                                                                   |
| -------- | ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| Critical | Invalid input looks like a server failure | The guard returns HTTP 500. Requirement 3 calls for HTTP 400 with `{ error: "invalid id" }`. |
| Major    | Existing clients lose the `user` field    | The patch returns `{ id, name }`. Restore `{ user: { id, name } }` to meet requirement 2.    |
| Major    | Boundary tests are missing                | Add requests for `-1`, `0` and `abc`. Each should return HTTP 400.                           |

See the [expected findings in JSON](./expected-findings.en.json) for the evidence and suggested fixes. These are example results for this patch. No live review runs when you open this page.

A status-only test would still pass after the response shape changed. Add an assertion for the nested `user` object so the test protects the contract that existing clients rely on.

## Try a review in your own repository

Follow the [English quickstart](../../pages/guides/quickstart.en.md) to review your own changes.
