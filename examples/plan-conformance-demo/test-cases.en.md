# Test cases

Compare this test inventory with the [approved plan](./plan.en.md) and the [patch](./diff.patch).

## Existing coverage

The change reuses a test that checks whether `GET /api/users/1` returns HTTP 200.

## Missing tests

| Request              | Expected result                        |
| -------------------- | -------------------------------------- |
| `GET /api/users/-1`  | HTTP 400 for a negative ID             |
| `GET /api/users/0`   | HTTP 400 for zero                      |
| `GET /api/users/abc` | HTTP 400 for a non-integer ID          |
| `GET /api/users/1`   | HTTP 200 with `{ user: { id, name } }` |

The existing test checks only the status. It passes even when the response loses the `user` field. Compare your observations with the [expected findings](./README.en.md#expected-findings).
