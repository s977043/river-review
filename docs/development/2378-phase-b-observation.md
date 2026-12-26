# Phase B candidate inventory (#2378)

The [evaluation contract](2378-human-attention-evaluation-contract.md) remains authoritative.
The existing label-triggered midstream PR job projects its saved record before expiry.
Dispatch has no PR pair. No new trigger, model call, token scope or gate is involved.
The PR controls this code and its inputs. Treat every output as untrusted telemetry.
Never execute downloaded files or use these counts as an approval, human timing or independent reviewer evidence.

## Retention and collection

Each attempt stores a separate `phase-b-PR-RUN-ATTEMPT/observation.json` for up to
30 days subject to repository limits. No shared mutable index. The original
`river-review-run-PR-RUN` debug ZIP still expires after 7 days. Only the projection
survives that window. It cannot reconstruct findings or either renderer's input.

Before raw expiry, check the run and attempt against GitHub. Verify the PR
base and head against the checkout parents. Confirm the original artifact ID. Compare the ZIP SHA-256 with
`rawDigest` and the single JSON file SHA-256 with `recordSha256`. Verify both
renderers can use that same record without inventing missing risk, blind spot or
provenance data. Keep restricted originals under existing access and retention
rules. Do not post them to issues. Exclude expired, unverifiable, reserved or
non-consented samples. Count a PR once even when multiple strata overlap.

For a local inventory, use an empty directory with one subdirectory per downloaded
observation artifact from this repository. For example, for each selected run use
`gh run download RUN_ID -R s977043/river-review -p 'phase-b-*' -D observations`.
Check the resulting paths. The following shortlist keeps the newest run and attempt
per PR, including any newer rejection. Confirm the current head separately.

```sh
jq -s '
  map(select(.version == 1)) | group_by(.pr) |
  map(max_by([.run,.attempt])) |
  {held: map(select(.reason != null)) | length,
   cases: [ .[] | select(.reason == null) | . as $r |
     .cases[] | {stratum: ., pr: $r.pr} ] |
     group_by(.stratum) | map({stratum: .[0].stratum, prs: map(.pr) | unique})}
' observations/*/observation.json
```

## Signals

- `no-finding` requires zero findings and auto-approve. `advisory-only` requires
  minor or info findings only. Every required unit must complete.
  Exclude failures, human requirements and recorded blocks. Also exclude
  suppressed or overflowing findings.
- `blocking` means critical or major. `human-review-required` uses the stored
  decision, escalation or required risk action. File-only risk can be absent.
- `partial` uses the checked coverage status. `timeout-or-failed` uses unit
  statuses, never job failures. A failed unit may include skipped work.
- `multi-review` requires distinct completed reviewer roles, not repeated chunks.
  `mixed` requires two of blocking, human requirement and incomplete execution.

A missing or ambiguous record, failed source upload, static-only record, empty
selection or inconsistent coverage does not supply a clean case. Follow the
reason code and Actions step outcomes. A cancelled job or unavailable collector
may leave no observation. Wait for the next normal run. Do not rerun a model
to fill a quota. Keep human measurements and DAT paired tasks separate.
