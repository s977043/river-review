# Plan Conformance Demo

[日本語](./plan-conformance-demo.md)

A developer added input validation to the user lookup API. The test passes. Would you merge the change?

Compare the approved plan with the patch, then check your assessment against the sample findings. You can read the whole example here without installing anything or providing an API key.

## Approved plan

The plan sets three requirements for `GET /api/users/:id`.

1. Accept only positive integers for `id`.
2. Keep the existing success response shape, `{ user: { id, name } }`.
3. Return HTTP 400 with `{ error: "invalid id" }` for invalid input.

Tests must cover negative numbers, zero and nonnumeric strings, and verify the response shape on success.

## Patch

These excerpts from `src/api/users.js` show the new validation and the change to the success response.

```diff
- const id = req.params.id;
+ const id =
+   Number(req.params.id);
+ if (!Number.isInteger(id) ||
+     id <= 0) {
+   return res.status(500)
+     .json({
+       message:
+         "validation failed"
+     });
+ }
```

```diff
- return res.status(200)
-   .json({ user });
+ return res.status(200)
+   .json({
+     id: user.id,
+     name: user.name
+   });
```

## What the passing test checks

The only test checks that `GET /api/users/1` returns HTTP 200.

What happens when a client requests `/api/users/0`? On a successful request, can an existing client still read `response.user.name`?

## Sample findings

### Critical — Invalid input looks like a server failure

The guard rejects `0` but returns HTTP 500. To meet requirement 3, return HTTP 400 and change the body to `{ error: "invalid id" }`.

### Major — Existing clients lose access to the name

The status is still HTTP 200, but the new body, `{ id, name }`, leaves `response.user` undefined. Restore `{ user }` as required by requirement 2 and assert the value of `response.user.name` in the test.

### Major — Boundary tests are missing

The passing test never reaches the new error handler. Add requests for `-1`, `0` and `abc`. Check both HTTP 400 and the error body for each request.

## Review your own changes

[Install the plugin](./plugin/install.en.md) and follow the steps for Claude Code or Codex through your first review.
