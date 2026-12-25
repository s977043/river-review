# Documentation Writing Guide

This guide defines the style standards for writing documentation for the River Review project.

## Language Policy

- The Japanese version (`.md`) is the source of truth.
- When adding an English version, place a `.en.md` file with the same name in the same directory.
- If the two versions diverge, the Japanese version takes precedence.
- Give the English term alongside technical terms where helpful (for example, 重要度—severity).

## Writing Style

- In Japanese, write body text (paragraphs and explanations) in the polite **desu/masu** form.
- In Japanese, write list items in the plain **de aru** form.
- Avoid critical or aggressive wording.

## Markdown Formatting

### Headings

- Use a single `#` for the page title, then `##` / `###` according to the hierarchy.
- When a heading contains a separating dash, use an em-dash (—) with no spaces around it (for example, `Overview—Background`).

### Lists

- Use `-` for bullets (do not use `*` or `+`).
- Nest at most two levels.

### Code Blocks

- Always add a language tag to a code block.

```bash
npm run fix:dashes
```

```text
(Use this form for output samples and fixed text)
```

- Wrap inline code in single backquotes (for example, `npm install`).
- Do not use bare backquote fences (fences without a language tag).

### Links

- Write internal links as relative paths (for example, `[CONTRIBUTING.md](CONTRIBUTING.md)`).
- Always give external links display text.

### Notes for MDX Files

- Do not use `<` or `{` outside code blocks (the JSX parser fails on them).

## Dashes

The authoritative contribution and writing rules are in the GitHub repository's `.github/CONTRIBUTING.md`, section "ドキュメントスタイル（ダッシュ）" (documentation style: dashes). The key points are repeated below.

- Use an em-dash (—) to separate parts of a sentence, with no spaces around it.
- Use an en-dash (–) for numeric ranges (for example, `0.0–1.0`).
- Automatic conversion does not apply to code blocks or YAML values.
- To fix dashes locally, run `npm run fix:dashes`.

## Accuracy

- Check the code or the actual behavior before describing technical content.
- Mark unimplemented or future features explicitly as "planned" or "to be supported".
- Base screenshots and output samples on actual behavior.

## Accessibility

- Give images alternative text (the `alt` attribute).
- Give tables a header row.
- Explain an abbreviation at its first use.

## Review and Quality Checks

Before submitting a PR, check the following.

- Japanese body text uses the desu/masu form and list items use the de aru form.
- Code blocks have language tags.
- Dash types are correct (you have run `npm run fix:dashes`).
- Internal links point to the correct paths.
- The Japanese and English versions (where both exist) match.

## Contribution

Contributions to improve this guide are welcome. If you have suggestions or feedback, please create an Issue or submit a Pull Request.

---

**Last Updated**: June 3, 2026.
