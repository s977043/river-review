# Audit QA evidence from the plugin (Beta)

This page shows how to record the result of QA you ran yourself as JSON evidence and have River Review audit it. You run the bundled CLI (`river run`) from the installed Claude Code / Codex plugin. The [Runner CLI reference](../../reference/runner-cli-reference.en.md#qa-evidence) is the source of truth for the acceptance rules and behavior of the flags.

## Before you start

- The feature is Beta: the evidence format and the flags may change in minor versions. The formats of the audit result and completion assessment files are Experimental and may change without notice ([stability labels](../../reference/stable-interfaces.en.md)).
- In the first version no acceptance criterion (AC) becomes verified. There is no path that supplies the AC population, and the independence between whoever ran the QA and the audit is always `unknown`. What you get is a report of missing, contradictory, or stale evidence and the residual risk. The completion state is never `COMPLETE` or `INCOMPLETE`; it is `UNVERIFIED` or another state.
- Artifacts the evidence references (logs and so on) are read on macOS 11 or later only. On other platforms the references stay unresolved, and the AC is not counted as verified.
- Checked with Node 22. No node_modules is needed.
- The GitHub Action cannot use it. The Action runs `river run` but does not pass the QA inputs (`--qa-evidence` / `--qa-audit-output` / `--entry`).

## Update the plugin

You need a version that ships the launcher `scripts/plugin-river.mjs`. The converter `bundles/qa-evidence-from-junit/index.mjs` and `/river-review:qa` need a version that ships them. If you have an older one, update it as described in [Update, disable, and uninstall](./update-and-uninstall.en.md).

## Minimal evidence JSON

The format is `schemas/qa-evidence.schema.json` (shipped in the plugin too). The audit accepts the example below (`accepted: true`). Set `subjectRevision` to `git rev-parse HEAD` of the working tree under review.

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "owner/name",
    "subjectRevision": "<the 40 hex digits of git rev-parse HEAD>",
    "acceptanceCriteria": [{ "id": "AC-1" }]
  },
  "verification": [{ "acId": "AC-1", "status": "PASS" }]
}
```

Fields fall into two kinds.

| Kind                               | Fields                                                                                                                                                                               | When missing                                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------- |
| Required                           | `schemaVersion`, `target` (`repository` / `subjectRevision` / `acceptanceCriteria[].id`), `verification[]` (`acId` / `status`)                                                       | The whole document is rejected (`accepted: false`, `QA_EVIDENCE_MALFORMED`)                          |
| Counted as unverified when missing | `acceptanceCriteria[].expected` (`value` / `source`), `verification[].basis`, `verification[].attempts`, `execution.runner`, `environment.os`, `artifacts.refs[].sha256`, and others | Accepted, but the AC counts as unverified with a reason code (such as `QA_EXECUTION_RUNNER_MISSING`) |

`docs/development/qa-evidence-contract.md` is the source of truth for every field.

### Build it from a skeleton or JUnit XML

The plugin ships the converter as a single file that needs no node_modules, at `bundles/qa-evidence-from-junit/index.mjs`. In a clone of the River Review repository, `scripts/qa-evidence-from-junit.mjs` takes the same arguments.

If the map contains entries and none match a JUnit testcase, the converter warns on stderr. A successful conversion still exits with code 0. Check the testcase `name` or the full `suite > test name` path. The converter ignores `classname`.

If every entry for an AC misses, add `--show-match-examples` to the JUnit conversion command below to record up to three names from the start of the report in the evidence's `gaps`. Long names are truncated. Omit this option for sensitive reports because it can store unmatched test names.

The example uses `--runner unittest --os windows` for tests run with unittest on Windows. Supply only values supported by the original test records. You can omit either option. The converter never infers missing values from its own host. These options apply only to JUnit conversion.

```bash
# Skeleton: every AC is NOT_RUN
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --skeleton --repository owner/name \
  --revision "$(git rev-parse HEAD)" --ac AC-1 --ac AC-2 --output ./qa-evidence.json

# From the map alone: every AC in map.json is NOT_RUN
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --skeleton --map ./map.json \
  --repository owner/name --revision "$(git rev-parse HEAD)" --output ./qa-evidence.json

# From JUnit XML: map.json is {"AC-1": ["suite > test name"], "AC-2": [{"glob": "login > *"}]}
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map ./map.json --junit junit.xml \
  --runner unittest --os windows \
  --repository owner/name --revision "$(git rev-parse HEAD)" --output ./qa-evidence.json
```

- Match an exact testcase `name` or the ancestor `testsuite` names and testcase `name` joined by `>` with one space on each side. A `{ "glob": "..." }` entry matches either name with `*` as the only wildcard. Neither `classname` nor the root `testsuites` name is used.
- `--junit` takes one file; giving it twice stops with exit code 2. If you ran the tests in parts, merge the reports into one JUnit XML.
- When you have no JUnit XML and cannot run the tests, pass `--map` with `--skeleton` to list which ACs are unverified. The mapped test names go to `gaps`, and any expected value in `map.json` is kept. `basis` is not written because nothing has run. It cannot be combined with `--ac`.
- Only `map.json` links ACs to tests. A mapped test missing from the JUnit report is `NOT_RUN`, skipped is `SKIP`, and failure or error is `FAIL`.
- The nearest usable ancestor testsuite timestamp takes precedence. It must be RFC 3339 with a time-zone offset. The node:test JUnit reporter writes no timestamp; pass the recorded start time as `--started-at`. If any matched testcase has neither time, that AC has no attempt and gaps records why.
- JUnit does not record the command or the exit code either. Pass the command that ran the tests as `--command "npm test"` and the exit code of that whole run as `--exit-code "$status"`; both are written to every attempt. Without them the AC counts as unverified (`QA_EXECUTION_COMMAND_MISSING`, `QA_EXECUTION_EXIT_CODE_UNKNOWN`). A value that starts with `-` needs the `--command=<value>` or `--exit-code=<value>` form. The `--command` value is written as is, so leave out tokens and other secrets.
- The exit code is one value for the whole run, not per AC. If any test failed it is non-zero, and the audit does not count the `PASS` ACs (`QA_EXECUTION_EXIT_CODE_MISMATCH`).

### Minimal input with correct matching and fewer reasons

This is synthetic teaching data, not evidence of a real QA run. Save the XML as `junit.xml` and the mapping as `map.json`.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="ignored-root">
  <testsuite name="api" timestamp="2026-12-18T10:00:00+09:00">
    <testsuite name="auth">
      <testcase name="returns 200" classname="legacy.AuthTest"/>
    </testsuite>
  </testsuite>
</testsuites>
```

```json
{ "AC-1": ["api > auth > returns 200"] }
```

The unqualified name also matches, but can match multiple tests. The classname-based key does not match and yields `NOT_RUN`. Converter exit code 0 does not mean matching succeeded; inspect `verification[].status` and `gaps.items`.

The zoned timestamp makes `--started-at` unnecessary. The values below come from synthetic run metadata; this command does not run tests.

```bash
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map map.json --junit junit.xml \
  --repository example/synthetic-qa --revision aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa \
  --command 'python -m unittest fixture_auth' --exit-code 0 --output qa-evidence.json
```

For real QA, pass the recorded test command, exit code, and target revision. Supply tasks when running QA Flow. After conversion, fill only fields supported by the original execution records. You can also write the expected value and `basis` in `map.json` before you convert.

| Field                                                                   | Reason that can be cleared                                                                                                           |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `expected.value`                                                        | `QA_TARGET_EXPECTED_MISSING`                                                                                                         |
| `expected.source`, `sourceRef`, and the actual source artifact and hash | `QA_TARGET_EXPECTED_SOURCE_MISSING`; unresolved or untrusted sources still produce reasons                                           |
| `verification[].basis`                                                  | `QA_VERIFICATION_BASIS_MISSING`                                                                                                      |
| `attempts[].assertions`                                                 | `QA_VERIFICATION_ASSERTIONS_MISSING`; record the actual count, or keep `null` if it is unknown. Never use the testcase count instead |
| `execution.runner`, `environment.os`                                    | `QA_EXECUTION_RUNNER_MISSING`, `QA_ENVIRONMENT_INCOMPLETE`; use the test execution environment, not the conversion host              |
| `attempts[].command`, `exitCode`                                        | `QA_EXECUTION_COMMAND_MISSING`, `QA_EXECUTION_EXIT_CODE_UNKNOWN`; missing run time must be addressed first if there is no attempt    |

Artifact resolution and matching hashes, as well as a matching observed clean HEAD, are also needed. `QA_CONTROL_MISSING` is record-only; do not invent a control run.

In production, the first version cannot clear `QA_AC_POPULATION_UNKNOWN` or `QA_INDEPENDENCE_UNKNOWN` from user evidence. It also receives no trusted source IDs, so a resolved sourced reference still yields `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`. On hosts that cannot open artifacts, `QA_ARTIFACT_UNRESOLVED` and `QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` may remain. Do not minimize the code count by inventing evidence.

The synthetic run metadata specifies `unittest` on `windows`, one passing assertion, and basis `verified`. For the sample expected-value source, save this one line with a final LF as `spec.txt`.

```text
SYNTHETIC pre-change specification: a valid token returns HTTP 200.
```

This is the supplemented evidence JSON. The hashes come from the exact fixture bytes; recompute them if the files change. After supplementing fields, update only the corresponding missing-field notes in gaps and retain genuine gaps.

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "example/synthetic-qa",
    "subjectRevision": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    "acceptanceCriteria": [
      {
        "id": "AC-1",
        "expected": {
          "value": "a valid token returns HTTP 200",
          "source": "sourced",
          "sourceRef": "spec"
        }
      }
    ]
  },
  "verification": [
    {
      "acId": "AC-1",
      "status": "PASS",
      "attempts": [
        {
          "startedAt": "2026-12-18T10:00:00+09:00",
          "status": "PASS",
          "logRef": "junit",
          "assertions": {
            "total": 1,
            "passed": 1
          },
          "command": "python -m unittest fixture_auth",
          "exitCode": 0,
          "exitCodeSource": "Given by the caller as the exit code of the whole test run, not of this AC"
        }
      ],
      "basis": "verified"
    }
  ],
  "artifacts": {
    "refs": [
      {
        "id": "junit",
        "root": "repository",
        "path": "junit.xml",
        "sha256": "ea6b90701180567e05f50ae09399e969c428279923a1d674efe1ade59a3df5ff"
      },
      {
        "id": "spec",
        "root": "repository",
        "path": "spec.txt",
        "sha256": "6b081685fa39ccd93abc0461f87c5dd5aa336ce4bb501d162e8ddf689ae7d6e0"
      }
    ]
  },
  "gaps": {
    "items": [
      "Synthetic example: supplied fields from synthetic run metadata; not evidence of an actual QA run.",
      "AC-1 matched 1 testcases: api > auth > returns 200"
    ]
  },
  "execution": {
    "runner": "unittest"
  },
  "environment": {
    "os": "windows"
  }
}
```

In a repository checkout, `node --test tests/qa-minimal-input.test.mjs` audits the matching synthetic fixtures. The matching revision and clean host observation are also synthetic.

| Audit path                                                           | Remaining reason codes                                                                                                  |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Production audit function on Linux                                   | `QA_AC_POPULATION_UNKNOWN`, `QA_INDEPENDENCE_UNKNOWN`, `QA_ARTIFACT_UNRESOLVED`, `QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` |
| Unit test assuming resolved artifacts                                | `QA_AC_POPULATION_UNKNOWN`, `QA_INDEPENDENCE_UNKNOWN`, `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`                            |
| Unit test also assuming trusted provenance (not the production path) | `QA_AC_POPULATION_UNKNOWN`, `QA_INDEPENDENCE_UNKNOWN`                                                                   |

All have `accepted: true` and `verified: false`. `QA_CONTROL_MISSING` is record-only. Do not self-report trust or independence to reduce the count to two. Actual environments or revisions may add reasons.

### Write the expected value and basis in map.json

An AC can take the following form instead of an array of tests. The expected value, its source and `basis` then go into the evidence. Everything but `tests` is optional, and you can mix both forms.

```json
{
  "AC-1": {
    "tests": ["api > auth > returns 200"],
    "expected": {
      "value": "a valid token returns HTTP 200",
      "source": "sourced",
      "sourcePath": "docs/spec.md"
    },
    "basis": "verified"
  },
  "AC-2": ["api > auth > rejects expired token"]
}
```

- `expected` needs a `value`. `source` is `sourced`, `reproduced` or `derived`, and `basis` is `verified` or `explore`.
- `sourcePath` is the path of the source file relative to the repository, so run the converter from the repository root. The converter computes the file's sha256 and writes `sourceRef` and the artifact. A file it cannot read stops it with exit code 1.
- An AC that ends up `SKIP` or `NOT_RUN` gets no `basis`.
- These are recorded as your own claims and do not relax the audit. The converter writes the assertion count as `null`, so an AC with every field filled in still does not count as verified.

### Choose field values

Use these criteria for the fields you fill in by hand after conversion. When unsure, write only what your records support.

| Field                          | Value                     | When to choose it                                                                                                           |
| ------------------------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `expected.source`              | `sourced`                 | A requirement or specification that existed before the change states the expected value. Put its artifact id in `sourceRef` |
|                                | `reproduced`              | You got the value by reproducing the claimed behavior. Reference only; never counted as verified                            |
|                                | `derived`                 | The verifier worked the value out. Reference only; never counted as verified                                                |
| `basis`                        | `verified`                | Assertions decided pass or fail                                                                                             |
|                                | `explore`                 | You ran and observed it, with no assertion deciding the result                                                              |
| `notRunReason`                 | `criteria-ambiguous`      | The AC is too ambiguous to decide pass or fail                                                                              |
|                                | `environment-unavailable` | The required environment was not available                                                                                  |
|                                | `out-of-scope`            | It is outside the permitted scope of work                                                                                   |
|                                | `execution-failed`        | It ran but gave no conclusive result                                                                                        |
|                                | `requires-human-judgment` | A person must decide the expected value                                                                                     |
| `artifacts.refs[].sensitivity` | `restricted` (default)    | The audit result shows only the id, not the path or size                                                                    |
|                                | `public`                  | The audit result may also show the path and size                                                                            |

- When `status` is `SKIP` or `NOT_RUN`, omit `basis` and write `notRunReason`. Remove any `attempts` the converter wrote.
- When there are attempts, `status` must equal the `status` of the last attempt; otherwise the whole document is rejected.
- `environment.runtimes` can record the runtimes and versions used, as in `[{ "name": "python", "version": "3.14.7" }]` (optional).

**An AC with no test**: map it to an empty array, `"AC-9": []`, and it stays in the evidence as `NOT_RUN`. If you leave the key out, the AC is missing from the evidence.

**Assertion counts**: the converter reads no count from the JUnit XML and writes `null` (unknown). If your runner reports a count per test, add up only the tests mapped to that AC and write it as `{ "total": 12, "passed": 12 }`. In PHPUnit, this is the `assertions` attribute of each `testcase` in the JUnit XML. If you only know the total for the whole run, keep `null`. The standard pytest output has no count, so keep `null`; the AC then keeps `QA_VERIFICATION_ASSERTIONS_MISSING`. `{ "total": 0, "passed": 0 }` means that zero assertions ran, so do not use it for an unknown count.

**An AC you checked only in part**: split it into `subcases`. Record a run of the same test on the code before the change in `controls`. This synthetic example uses both.

```json
{
  "verification": [
    {
      "acId": "AC-3",
      "status": "NOT_RUN",
      "subcases": [
        {
          "id": "macos",
          "status": "PASS",
          "basis": "verified",
          "attempts": [
            {
              "startedAt": "2026-12-18T10:00:00+09:00",
              "status": "PASS",
              "logRef": "junit",
              "assertions": null,
              "command": "pytest tests/test_install.py",
              "exitCode": 0
            }
          ]
        },
        { "id": "linux", "status": "NOT_RUN", "notRunReason": "environment-unavailable" }
      ],
      "controls": [
        {
          "revision": "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
          "status": "FAIL",
          "logRef": "control-log"
        }
      ]
    }
  ]
}
```

- An AC with `subcases` must not have its own `basis`, `attempts`, or `notRunReason`; the whole document is rejected if it does.
- The AC's `status` must equal the worst subcase result. From worst to best: `FAIL`, `NOT_RUN`, `SKIP`, `PASS`.
- `controls` records that the same check gives `FAIL` on a commit before the change. It applies to the whole AC and is not a condition for verified.
- A `FAIL` that stops before the check itself, such as an import error, does not show that the test can detect the change. Use a run that failed on the assertion you care about.
- `junit` and `control-log` in the example are ids in `artifacts.refs[]`. A reference to a missing id rejects the whole document.

**An AC you checked by hand**: record visual or manual checks in the same form. If you only observed the behavior, set `basis` to `explore`, save the steps and the result to a file, and reference that artifact from `logRef`. With no exit code, set `exitCode` to `null` and give the reason in `exitCodeSource`. An attempt always needs `startedAt`, `status`, `logRef`, and `assertions`; without any of them the whole document is rejected, so write `"assertions": null` when there is no count. If you kept no record of a check, do not write an attempt; note it in `gaps.items`.

### Write it by hand without JUnit XML

Write the evidence JSON by hand for an AC you checked with a script that produces no JUnit XML, or one that a person checked and only reports the result of. `/river-review:qa` cannot be used here because it requires `--junit`. Pass the evidence to the audit as described in [Run it](#run-it).

Commit the change before you start checking, and add no commit until the audit is done. First keep a record of the run in files. Copy the start time and the exit code from this output.

```bash
mkdir -p qa-logs
date -u +%Y-%m-%dT%H:%M:%SZ
python3 scripts/check_config.py > qa-logs/ac-1.log 2>&1; echo "exit=$?"
```

For an AC that a person checks, ask that person to write the start time, the steps, and the result to a file (`qa-logs/ac-2.md` in the example). Without a record, do not write an attempt; note it in `gaps.items`.

Once every record is written, compute the sha256 values. Compute them again if you edit a file later.

```bash
shasum -a 256 qa-logs/ac-1.log qa-logs/ac-2.md docs/spec.md
```

This synthetic example has three ACs.

- AC-1: a script decided the result.
- AC-2: a person checked it in the browser and kept the steps and the result in `qa-logs/ac-2.md`.
- AC-3: it needs an SSO token that only the user holds, so the AI could not run it.

```json
{
  "schemaVersion": "1",
  "target": {
    "repository": "owner/name",
    "subjectRevision": "<the 40 hex digits of git rev-parse HEAD>",
    "acceptanceCriteria": [
      {
        "id": "AC-1",
        "expected": {
          "value": "the config check reports no missing key",
          "source": "sourced",
          "sourceRef": "spec"
        }
      },
      {
        "id": "AC-2",
        "expected": {
          "value": "the settings page shows the saved time zone",
          "source": "sourced",
          "sourceRef": "spec"
        }
      },
      {
        "id": "AC-3",
        "expected": {
          "value": "an SSO user lands on the dashboard after login",
          "source": "sourced",
          "sourceRef": "spec"
        }
      }
    ]
  },
  "execution": { "runner": "python3 (AC-1), manual (AC-2)" },
  "environment": { "os": "macOS 15" },
  "verification": [
    {
      "acId": "AC-1",
      "status": "PASS",
      "basis": "verified",
      "attempts": [
        {
          "startedAt": "2026-12-18T01:00:00Z",
          "status": "PASS",
          "logRef": "ac-1-log",
          "assertions": null,
          "command": "python3 scripts/check_config.py",
          "exitCode": 0,
          "exitCodeSource": "Printed by the shell right after the command, not through a pipe"
        }
      ]
    },
    {
      "acId": "AC-2",
      "status": "PASS",
      "basis": "explore",
      "attempts": [
        {
          "startedAt": "2026-12-18T01:10:00Z",
          "status": "PASS",
          "logRef": "ac-2-notes",
          "assertions": null,
          "exitCode": null,
          "exitCodeSource": "Checked by a person in the browser; there is no exit code"
        }
      ]
    },
    { "acId": "AC-3", "status": "NOT_RUN", "notRunReason": "environment-unavailable" }
  ],
  "artifacts": {
    "refs": [
      {
        "id": "ac-1-log",
        "root": "repository",
        "path": "qa-logs/ac-1.log",
        "sha256": "<the 64 hex digits of shasum -a 256>"
      },
      {
        "id": "ac-2-notes",
        "root": "repository",
        "path": "qa-logs/ac-2.md",
        "sha256": "<the 64 hex digits of shasum -a 256>"
      },
      {
        "id": "spec",
        "root": "repository",
        "path": "docs/spec.md",
        "sha256": "<the 64 hex digits of shasum -a 256>"
      }
    ]
  },
  "gaps": {
    "items": ["AC-3 needs an SSO token that only the user holds. Resume when the user runs it."]
  }
}
```

- `execution.runner` is one field for the whole evidence. Name what ran the checks, and write something like `manual` for checks by a person. If there are several, list them as in the example. Naming who ran a check does not establish independence.
- `environment.os` is the OS the checks ran on, not the one you wrote the evidence on.
- If the script reports no assertion count, set `assertions` to `null`. Do not use the number of output lines or scripts instead.
- If you ran the same AC more than once, list every attempt from the oldest `startedAt`, including the failed ones. An AC that went from `FAIL` to `PASS` is treated as flaky and does not count as verified (`QA_VERIFICATION_FLAKY`).
- When the AI cannot run a check, choose `notRunReason` by why it cannot. Use `environment-unavailable` when a token, a device, or a test database is missing, and `out-of-scope` when it is not permitted to run it. `requires-human-judgment` means that a person must decide the expected value, so do not use it just because only a person can operate the check.
- For an AC left as not run, note in `gaps.items` what is needed to resume. Once a person has run it, rewrite it in the form of AC-2.

The audit accepts this example (`accepted: true`), but `verified` is `false` even for the `PASS` ACs. `PASS` is the result you reported; `verified` means that the audit confirmed every condition. When no tracked file has uncommitted changes and HEAD matches `subjectRevision`, an audit on macOS leaves the reason codes below. Every AC also gets `QA_CONTROL_MISSING`, which is record-only.

| AC   | Remaining reason codes                                                                                                                 | How to reduce them                                                                                                                   |
| ---- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| All  | `QA_AC_POPULATION_UNKNOWN`, `QA_INDEPENDENCE_UNKNOWN`, `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`                                           | These are limits of the first version; editing the evidence does not clear them                                                      |
| AC-1 | `QA_VERIFICATION_ASSERTIONS_MISSING`                                                                                                   | Write the count if the script reports one                                                                                            |
| AC-2 | `QA_VERIFICATION_EXPLORE_ONLY`, `QA_VERIFICATION_ASSERTIONS_MISSING`, `QA_EXECUTION_COMMAND_MISSING`, `QA_EXECUTION_EXIT_CODE_UNKNOWN` | Replace the check with a test that decides by assertions. They stay as long as the check is manual; do not make up values to fill in |
| AC-3 | `QA_VERIFICATION_NOT_PASS`                                                                                                             | Have someone who can run it check it                                                                                                 |

An AC without `expected` gets `QA_TARGET_EXPECTED_MISSING` and `QA_TARGET_EXPECTED_SOURCE_MISSING` instead of `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`. Adding `value` and its source as in the example clears these two. Do not write `sourced` for an expected value whose source you cannot show.

Artifacts can be read only on macOS 11 or later. Elsewhere `QA_TARGET_EXPECTED_SOURCE_UNRESOLVED` replaces `QA_TARGET_EXPECTED_SOURCE_UNTRUSTED`, and AC-1 and AC-2, which have attempts, also get `QA_ARTIFACT_UNRESOLVED`.

### Match pytest results

By default, every `testsuite` in a pytest JUnit report is named `pytest`, and the file and class names appear only in `classname`. The converter ignores `classname`, so match with `test_login` or `pytest > test_login`. A parametrized test has a suffix such as `[admin]` in its name, so match it with `{ "glob": "test_login[*" }`.

If several files or classes have a test with the same name, the entry matches all of them, and one failure makes the AC `FAIL`. To tell them apart, give the tests unique names. If you cannot rename them, run each file separately to get separate reports. If the tests are in different classes of one file, run each class separately, as in `tests/test_login.py::TestAdmin`.

```bash
pytest tests/test_login.py -o junit_suite_name=test_login --junit-xml=junit-login.xml
```

The matching key is then `test_login > <test name>`. One conversion reads one report, so you get one evidence file per report.

### Use the JUnit XML from CI

When you cannot run the tests locally, you can build the evidence from the JUnit XML that GitHub Actions produced. Do not write a JUnit XML by copying results out of the CI log.

**Check which commit was tested**: by default, CI triggered by `pull_request` does not test the PR head. It tests a merge commit that combines the head with the base branch. The head SHA that `gh` and the web page show is a different commit. If you pass that SHA as `--revision`, the evidence is for a commit that was not tested.

So prepare a job that checks out and tests the PR head, and saves its records with the JUnit XML in one artifact. This example uses pytest.

```yaml
steps:
  - uses: actions/checkout@v7
    with:
      ref: ${{ github.event.pull_request.head.sha || github.sha }}
  # Install Python and the dependencies here
  - name: Test
    run: |
      mkdir -p qa-ci
      git rev-parse HEAD > qa-ci/revision.txt
      date -u +%Y-%m-%dT%H:%M:%SZ > qa-ci/started-at.txt
      set +e
      pytest --junit-xml=qa-ci/junit.xml
      code=$?
      echo "$code" > qa-ci/exit-code.txt
      exit "$code"
  - uses: actions/upload-artifact@v7
    if: ${{ !cancelled() }}
    with:
      name: qa-junit
      path: qa-ci/
```

- A job with this `ref` does not test the head combined with the base branch. If you need that check, keep a job with the default checkout too.
- Do not use this in a `pull_request_target` workflow. It could run the PR's code with write permissions and secrets.
- In a matrix job, give each job its own artifact name, such as `qa-junit-<os>`.
- Write `started-at.txt` right before the tests and `exit-code.txt` right after the test command. Do not fill them in later by guessing.

When CI has finished, download the artifact from a working tree that has the PR head checked out. For `-D`, give a new directory outside the repository.

```bash
gh run list --workflow <workflow-file> --commit "$(git rev-parse HEAD)" \
  --json databaseId,event,attempt,createdAt,conclusion
gh run download <run-id> -n qa-junit -D ../qa-ci &&
  diff <(git rev-parse HEAD) ../qa-ci/revision.txt
```

If the download succeeds and `diff` prints nothing, the tested commit is your HEAD. If they differ, do not use the artifact. If there is no `junit.xml`, the tests stopped before writing results. Find the cause in the CI log and fix it.

Do not pick only the run that passed. If the same commit has a failed run or a re-run (`attempt` of 2 or more), add every attempt to the converted evidence from the oldest `startedAt`, including the failed ones. For an attempt whose records you cannot get, say so in `gaps.items`. The audit cannot detect an attempt you left out.

Convert the report as follows. Change `--command`, `--runner`, and `--os` to match your workflow.

```bash
node "<plugin root>/bundles/qa-evidence-from-junit/index.mjs" --map ./map.json \
  --junit ../qa-ci/junit.xml --artifact-root artifacts --artifact-path junit.xml \
  --repository owner/name --revision "$(cat ../qa-ci/revision.txt)" \
  --started-at "$(cat ../qa-ci/started-at.txt)" --command 'pytest --junit-xml=qa-ci/junit.xml' \
  --exit-code="$(cat ../qa-ci/exit-code.txt)" --runner pytest --os linux --output ./qa-evidence.json
```

For the audit, add `--qa-artifacts ../qa-ci` to the command in [Run it](#run-it). With `/river-review:qa`, pass `--junit ../qa-ci/junit.xml` and write the start time and exit code as the values in the files. Also pass the same `--command`, `--runner`, and `--os` as in the conversion above.

If CI does not save a JUnit XML, add the settings above and run CI again. A green CI run alone does not show which test checked an AC, so do not record it as evidence. CI results also count as reported by you, and never as verified.

## Run it all with `/river-review:qa` (Claude Code)

In Claude Code one command builds the evidence, runs the audit and the completion assessment, and summarizes them. Run your tests first and keep the JUnit XML; the command does not run tests.

Work in this order:

1. Commit the change locally.
2. Run the tests and write the JUnit XML.
3. Run QA.
4. Open the pull request.

The audit checks that the evidence revision is HEAD and that no tracked file has uncommitted changes. With uncommitted changes, every AC gets `QA_TARGET_REVISION_UNOBSERVED`. A commit added after QA moves HEAD, so the same evidence becomes `QA_TARGET_REVISION_STALE`; start again from the tests.

```text
/river-review:qa --junit junit.xml --map map.json --tasks tasks.md --started-at 2026-12-11T01:02:03Z
```

- `--entry review-qa-only` skips the code review. The default is `review-qa`.
- Without `--started-at`, no attempts are written for tests that have no usable zoned `timestamp` in the JUnit report. The command never fills in a time.
- `--command 'npm test'` and `--exit-code 0` are handed to the converter. When omitted they are not passed, and the command never guesses them. The `--command` value is only recorded, not run. Their meaning and cautions are the same as in [Build it from a skeleton or JUnit XML](#build-it-from-a-skeleton-or-junit-xml).
- For `--exit-code`, give the number the test command itself returned, not one read through a pipe. Variables such as `$status` are not expanded in slash command arguments.
- Without `--repository owner/name`, it is taken from `git remote get-url origin`; if that fails, the command asks.
- When the JUnit XML is outside the repository, the command passes its directory to the audit as `--qa-artifacts`. A directory that contains the repository (as with `../junit.xml`) cannot be used; put the file in a directory of its own.
- When a tracked file has uncommitted changes, the command lists the changed files, stops, and asks whether to commit and start again or to go on as is. It never makes a commit.
- Output goes to `.river/qa/<UTC time>/` as `qa-evidence.json`, `qa-audit.json`, and `qa-completion.json`. With `--out-dir <dir>` it goes to `<dir>/<UTC time>/`, which can be outside the repository. Give an absolute or relative path: `~` and variables such as `$HOME` are not expanded. When the JUnit XML is outside the repository, the output cannot go under its directory.
- The evidence holds the `--command` value as is, so do not commit output written inside the repository.
- The summary (the state of each AC, the completion assessment, and the next steps) is written in Japanese.

Codex does not receive slash commands. In Codex, ask the agent to follow the steps below.

## Run it

`<plugin root>` is the directory the plugin is installed in. When you ask an agent to run it, the river-review skill finds the plugin root the same way it finds its own SKILL.md. Run this in the repository under review:

```bash
node "<plugin root>/scripts/plugin-river.mjs" run . \
  --qa-evidence ./qa-evidence.json \
  --qa-audit-output ./qa-audit.json \
  --entry review-qa \
  --artifact tasks=./tasks.md \
  --qa-completion-output ./qa-completion.json
```

- `--entry review-qa` reviews the change and judges the QA. `--entry review-qa-only` runs no code review and refuses `--output json`.
- Without `--artifact tasks=<file>`, the QA Flow stops on a missing required input and produces no completion assessment (stderr says why). In the tasks file, list the work items of this change with their AC ids as GFM task lines (`- [ ] AC-1 …` / `- [x] AC-1 …`).
- If you built the evidence with `--artifact-root artifacts`, pass the directory that holds the JUnit XML as `--qa-artifacts <dir>`. Without it the reference stays unresolved (`QA_ARTIFACT_UNRESOLVED`). Output files cannot go under `--qa-artifacts`, so use a directory that holds only artifacts.
- `--qa-audit-output` and `--qa-completion-output` must name paths that do not exist yet.
- The launcher only runs the bundled CLI with the plugin root as `RIVER_REPO_ROOT`.

## Read the output

### Audit result (`--qa-audit-output`)

- `accepted`: whether the evidence was accepted as a whole. When `false`, `rejectReasons` and `violations` say why.
- `criteria[]`: each AC's `status`, `verified` (always `false` in the first version), and `reasonCodes` (why it counts as unverified).
- `globalReasonCodes`: reasons that apply to the whole evidence (such as `QA_AC_POPULATION_UNKNOWN`).
- `skillFindings`: added only when a skill that reads `qaEvidence` finished reading the evidence. A run that calls no LLM, such as `--dry-run`, has no such field.
- The audit result can replace a long path or similar text with `<REDACTED:highEntropy>` because it looks like a secret. The `security.redact.allowlist` setting does not prevent this. Your own evidence file is not rewritten.
- `<restricted-artifact>` in `revision.changedFiles` means that a `restricted` artifact has an uncommitted change. Use `git status` to see which file it is.

### Completion assessment (stderr and `--qa-completion-output`)

stderr carries lines of this form:

```text
QA completion (review-qa): UNVERIFIED (scope task; ACCEPTANCE_CRITERION_UNVERIFIED, UNSUPPORTED_COMPLETION_CLAIM, EVIDENCE_SOURCE_UNAVAILABLE)
QA completion (review-qa): assessment written: ./qa-completion.json
```

The `--qa-completion-output` file holds the state (`state`), the reason codes, the task counts, and completion claims without support (`unsupportedClaims`) as JSON. A checked task line alone does not support completion and is recorded in `unsupportedClaims`.

### Guidance lines (`PASS:` and `QA tasks:`)

stderr carries two more kinds of line, each only when its condition holds. Both are guidance: they change neither the assessment, the AC population, nor the exit code.

- `PASS: ...`: printed when the accepted evidence has at least one `PASS` AC. `PASS` shows only that the tests mapped to the AC passed. It does not show that they cover the AC or that its expected value is right.
- `QA tasks: in the tasks file but not in the evidence (guidance only; not the AC population): ...`: lists AC ids that the tasks file has and the evidence lacks. The tasks ids are not treated as the AC population. It appears only when the audit accepts the evidence and the run has `--entry` and a readable `--artifact tasks=<file>`. The comparison works like this:
  - Only the task lines (`- [ ]` / `- [x]`) of the tasks file are read. Headings, body paragraphs, and code blocks are not.
  - Only ids with a prefix the evidence uses are compared. The prefix runs up to the number, case included (`AC-` for `AC-1`, `S3-AC-` for `S3-AC-1`, `ac-` for `ac-1`). An id with another prefix, such as `TASK-2`, is not compared.
  - A sub-id such as `AC-7.1`, `AC-7_a`, or `AC-7-a` counts as an id of its own. The exception is a letter right after `.`, which is read as an extension: `AC-7.a` is compared as `AC-7`. When the evidence has `AC-7.a` itself, it matches as is.
  - A file name loses its extensions and what follows the number (`AC-1_screenshot.png` and `AC-1_01.png` are `AC-1`), except a number after `.` (`AC-7.2.md` is `AC-7.2`). Without an extension, `AC-1-login` and `AC-1-7` are compared as one id each. `AC-7-v2`, with no extension and a word that ends in a digit, counts as having another prefix and is not listed.
  - Two or more dots separate ids (`AC-1..AC-7`). `AC-1-AC-7` is read as one word and not listed.
  - The absence of this line does not prove that the evidence covers every id in the tasks file: ids in another form, with another prefix, or inside a part replaced with `<REDACTED:…>` because it looks like a secret (such as a long path) are not compared.

The audit result and the completion assessment do not change the review findings, score, gate, or exit code (ADR-017 D2).
