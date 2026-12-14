Review the commit below for defects. You have no tools; judge only from the material given.

Report real defects the commit introduces or leaves in the code it changes: wrong behavior, missed call sites, boundary errors, contract mismatches. Do not report style, naming or documentation wording. If you find no defect, report an empty list. Do not invent findings.

Your reply must be exactly one JSON object and nothing else:

{"findings":[{"ruleId":"review","file":"<repo-relative path>","line":<integer>,"severity":"critical|major|minor|info","message":"<one sentence stating the defect>","evidence":"<why, citing code>"}]}

The material: the commit's diff with whole-function context for src/ and scripts/ (tests and generated dist are left out), then the call sites of the exported functions it declares.

{{BUNDLE}}
