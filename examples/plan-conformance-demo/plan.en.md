# Plan: Add input validation to GET /api/users/:id

This approved plan defines the review criteria for the [demo](./README.en.md).

## Goal

Reject invalid IDs before looking up a user.

## Requirements

1. Accept only positive integers for `id`.
2. Preserve the success response shape, `{ user: { id, name } }`, for existing clients.
3. Return HTTP `400 Bad Request` with `{ error: "invalid id" }` when validation fails.

## Test requirements

- Add boundary tests for negative, zero and non-integer IDs. Expect HTTP 400 in each case.
- Keep the existing success test passing and verify the nested `user` object.

## Out of scope

- Changes to authentication or authorization
- Redesigning the response format
