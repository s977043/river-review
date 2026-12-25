# Known Limitations

River Review is currently in the stage of establishing its OSS foundation. This page lists the limitations to know before adopting it. It is the canonical list of limitations.

## Execution paths and LLMs

- Local execution (`river run`) is primarily for "preview/verification" purposes (supports `--dry-run` and fallback when API key is missing).
- `river run` and the GitHub Action can call only OpenAI-compatible Chat Completions APIs. Setting only `ANTHROPIC_API_KEY` or `GOOGLE_API_KEY` does not call an LLM; the result comes from deterministic heuristics only (`src/lib/review-engine.mjs`). Claude and Gemini are available through the Plugin (the host agent's model) and `river skills` (see the [Adopter Playbook](../guides/adopter-playbook.en.md)).
- The GitHub Action defaults to `dry_run: true` and does not call an LLM until you pass `dry_run: false` and an API key.
- `river review verify` is not implemented yet and currently returns exit code 3 ([#802](https://github.com/s977043/river-review/issues/802)). `review plan` and `review exec --plan` are available ([review scope](../explanation/review-scope.en.md)).

## Distribution

- No npm package is published (`package.json` has `private: true`). Run the CLI from a clone of the repository or through the launcher bundled with the plugin since v1.142.0 (see [Getting the CLI](../guides/adopter-playbook.en.md#getting-the-cli)).
- Since breaking changes may occur, we recommend pinning GitHub Actions to a release tag (e.g., `@v1.22.0`).

## Cost estimation and measurement

- `--estimate` does not measure the real prompt; it is a rough figure from the diff token estimate and the number of skills. The pricing model is read only from `OPENAI_MODEL` / `RIVER_OPENAI_MODEL` and falls back to `gpt-4-turbo` when unset (see [cost estimation](../guides/cost-estimation.en.md)).
- Usage telemetry (`RIVER_USAGE_TELEMETRY=1`) records only the `river skills` path; runs of `river run` and the GitHub Action are not recorded.
- Amounts for models missing from the pricing table (such as `gemini-*`) are computed at `gpt-4-turbo` rates.

## Skills and review criteria

- Skills are a mix of samples and production-ready ones. Adjust them for your project as needed.
- `.river/rules.md` is read from the working tree under review, with no mechanism to pin it to the base or detect tampering (see [security model](../explanation/security-model.en.md#where-the-review-criteria-come-from)).
- River Review does not replace static analysis. It assumes dedicated tools handle deterministic checks of syntax, types, style, and known patterns.

See `ROADMAP.md` for the roadmap.
