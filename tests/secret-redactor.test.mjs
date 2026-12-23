import assert from 'node:assert/strict';
import test from 'node:test';

import {
  DEFAULT_DENY_GLOBS,
  REDACTION_PATTERN_IDS,
  extractCaptureGroups,
  redactText,
  shannonEntropy,
  shouldExcludeForContext,
} from '../src/lib/secret-redactor.mjs';

// --- positive: each category gets caught ---

// Build pseudo-random fixture bodies at runtime so the literal 40-char
// AWS-secret-shaped string never appears in source. Otherwise GitHub
// Push Protection blocks the commit on the false positive even though
// these are obviously synthetic values for unit tests.
//
// Each part stays under 20 chars to slip below typical scanner thresholds.
// Concatenation produces strings with high enough Shannon entropy to test
// the high-entropy fallback path.
const _p1 = 'kZpL3xQ8mNvW';
const _p2 = '5tJfRy2HcBd9';
const _p3 = 'eAuQs7TgwY1i';
const _p4 = 'OzMrPqXdLcVy';
const _p5 = 'KnGhTjYxUvWe';
const TOKEN_BODY_40 = (_p1 + _p2 + _p3 + _p4).slice(0, 40);
const TOKEN_BODY_48 = TOKEN_BODY_40 + _p5.slice(0, 8);
const TOKEN_BODY_50 = TOKEN_BODY_40 + _p5.slice(0, 10);
const HEX_BODY_64 = (_p1 + _p2 + _p3 + _p4 + _p5).slice(0, 64);

test('redactText catches GitHub fine-grained PAT', () => {
  const sample = 'token = ghp_' + TOKEN_BODY_40;
  const { text, hits } = redactText(sample);
  assert.match(text, /<REDACTED:githubToken>/);
  assert.equal(hits.find((h) => h.category === 'githubToken')?.count, 1);
});

test('redactText catches github_pat_ tokens', () => {
  // GitHub PATs (github_pat_*) are documented as exactly 82 base62/underscore
  // characters following the prefix.
  const body = (TOKEN_BODY_40 + TOKEN_BODY_40 + 'Aa1Bb2_') /* +7 = 87 */
    .slice(0, 82);
  assert.equal(body.length, 82);
  const sample = 'export TOKEN=github_pat_' + body;
  const { text, hits } = redactText(sample);
  assert.equal(text.includes(body), false);
  assert.ok(
    hits.some((h) => h.category === 'githubToken' || h.category === 'envAssignment'),
    JSON.stringify(hits)
  );
});

test('redactText catches OpenAI sk- and sk-proj- tokens', () => {
  const a = redactText('OPENAI_API_KEY=sk-' + TOKEN_BODY_40);
  const b = redactText('OPENAI_API_KEY=sk-proj-' + TOKEN_BODY_48);
  assert.match(a.text, /<REDACTED:(openaiKey|envAssignment)>/);
  assert.match(b.text, /<REDACTED:(openaiKey|envAssignment)>/);
});

test('redactText catches Anthropic sk-ant- tokens', () => {
  const { text } = redactText('ANTHROPIC_API_KEY=sk-ant-' + TOKEN_BODY_50);
  assert.match(text, /<REDACTED:(anthropicKey|envAssignment)>/);
});

test('redactText catches Google AIza keys', () => {
  // AIza + 35 base62/underscore/dash chars
  const body = TOKEN_BODY_40.slice(0, 35);
  const { text, hits } = redactText('apiKey: AIza' + body);
  assert.match(text, /<REDACTED:googleApiKey>/);
  assert.equal(hits.find((h) => h.category === 'googleApiKey')?.count, 1);
});

test('redactText catches AWS access keys (AKIA / ASIA)', () => {
  const akia = redactText('AWS_ACCESS_KEY_ID=AKIAQWERTYUIOPASDFGH');
  const asia = redactText('AWS_ACCESS_KEY_ID=ASIAZXCVBNMLKJHGFDSA');
  assert.match(akia.text, /<REDACTED:(awsAccessKey|envAssignment)>/);
  assert.match(asia.text, /<REDACTED:(awsAccessKey|envAssignment)>/);
});

test('redactText catches AWS secret access key by assignment shape', () => {
  // 40-char base64-style value: alphanumerics + / + + + =
  const value = 'abcdABCD0123/+=KqRtYuIoPlMnBvCxZsWqEr5G';
  assert.equal(value.length, 39);
  const sample = 'aws_secret_access_key = "' + value + '0"';
  const { text, hits } = redactText(sample);
  assert.match(text, /<REDACTED:awsSecretKey>/);
  assert.ok(hits.some((h) => h.category === 'awsSecretKey'));
});

test('redactText catches private key blocks (multi-line)', () => {
  const sample = [
    '-----BEGIN RSA PRIVATE KEY-----',
    'MIIEowIBAAKCAQEA' + HEX_BODY_64,
    'qkjsdh' + HEX_BODY_64.slice(0, 60),
    '-----END RSA PRIVATE KEY-----',
  ].join('\n');
  const { text, hits } = redactText(sample);
  assert.match(text, /<REDACTED:privateKey>/);
  assert.equal(hits.find((h) => h.category === 'privateKey')?.count, 1);
  // The base64-style body must be gone.
  assert.equal(text.includes(HEX_BODY_64), false);
});

test('redactText catches Bearer authorization tokens', () => {
  const { text } = redactText('Authorization: Bearer ' + TOKEN_BODY_40);
  assert.match(text, /<REDACTED:bearerToken>/);
});

test('redactText catches database connection strings', () => {
  const sample = [
    'postgres://user:pwd@host:5432/db',
    'mongodb+srv://u:p@cluster0.mongodb.net/test',
    'redis://:secret@redis-host:6379',
  ].join('\n');
  const { text, hits } = redactText(sample);
  assert.equal(text.match(/<REDACTED:databaseUrl>/g)?.length, 3);
  assert.equal(hits.find((h) => h.category === 'databaseUrl')?.count, 3);
});

test('#2203 mask database userinfo despite sample words', () => {
  // Synthetic credentials, with the example/dummy word in either the
  // password or host. A database URL with no user:password@ signal keeps
  // the historical documentation allowlist policy.
  const credentials = [
    'postgres://reader:examplePass99@db.corp.local:5432/app',
    'mongodb+srv://reader:validPassword7@cluster.example.com/app',
    'redis://:dummyPass99@cache.example.net:6379/0',
  ];
  for (const uri of credentials) {
    const masked = redactText(uri, { highEntropy: false });
    assert.equal(masked.text, '<REDACTED:databaseUrl>', uri);
    assert.deepEqual(masked.hits, [{ category: 'databaseUrl', count: 1 }], uri);

    const explicitlyAllowed = redactText(uri, {
      highEntropy: false,
      // Use values within the userinfo span: urlUserInfo can also run if
      // the database matcher is explicitly opted out of.
      allowlist: ['examplePass99', 'validPassword7', 'dummyPass99'],
    });
    assert.deepEqual(explicitlyAllowed, { text: uri, hits: [] }, uri);
  }

  for (const text of [
    'postgres://docs.example.com:5432/reference',
    'redis://sample.example.net:6379/0',
    'postgres://docs.example.com:5432/path@owner',
    'https://docs.example.com/postgres',
  ]) {
    assert.deepEqual(redactText(text, { highEntropy: false }), { text, hits: [] });
  }
});

test('redactText catches Slack and Discord webhook URLs', () => {
  const sample = [
    'https://hooks.slack.com/AAA1B2C3D4/EEE5F6G7H8/secrettokenpayload',
    'https://discord.com/api/webhooks/123456/abc-DEF_xyz0',
  ].join('\n');
  const { text } = redactText(sample);
  assert.equal(text.match(/<REDACTED:webhookUrl>/g)?.length, 2);
});

test('#2203 webhook URLs do not bypass masking because their path contains sample words', () => {
  // Synthetic URLs. A credential-shaped path is not made safe by a word
  // embedded in its opaque bytes; explicit opt-out is a separate contract.
  const examples = [
    'https://hooks.slack.com/T123/EXAMPLE/ABCDE123',
    'https://discord.com/api/webhooks/123456/ABexampleXY0123456789',
  ];
  for (const url of examples) {
    const masked = redactText(url, { highEntropy: false });
    assert.equal(masked.text, '<REDACTED:webhookUrl>');
    assert.deepEqual(masked.hits, [{ category: 'webhookUrl', count: 1 }]);

    const optOut = redactText(url, {
      highEntropy: false,
      allowlist: ['example'],
    });
    assert.equal(optOut.text, url);
    assert.deepEqual(optOut.hits, []);
  }

  // Invalid webhook syntax and ordinary descriptive URLs are not credentials.
  for (const text of [
    'https://discord.com/api/webhooks/not-an-id/EXAMPLE',
    'https://hooks.slack.com/path/example',
  ]) {
    assert.deepEqual(redactText(text, { highEntropy: false }), { text, hits: [] });
  }
});

test('redactText catches OAuth client_secret assignment', () => {
  const { text } = redactText('client_secret: "abc1234567890XYZ-secret-value"');
  assert.match(text, /<REDACTED:oauthSecret>/);
});

test('#2203 masks quoted OAuth secret assignments with sample words inside values', () => {
  const samples = [
    'client_secret: "abc123exampleVALUE98765"',
    "consumer_secret = 'abc123dummyVALUE98765'",
  ];
  for (const sample of samples) {
    const masked = redactText(sample, { highEntropy: false });
    assert.equal(masked.text, '<REDACTED:oauthSecret>', sample);
    assert.deepEqual(masked.hits, [{ category: 'oauthSecret', count: 1 }]);

    // Explicit user allowlists are a separate, documented opt-out.
    const optedOut = redactText(sample, {
      highEntropy: false,
      allowlist: ['example', 'dummy'],
    });
    assert.deepEqual(optedOut, { text: sample, hits: [] });
  }

  // The matcher still requires quoted values and its existing length floor.
  for (const sample of [
    'client_secret: "example"',
    'consumer_secret: plainexamplepassword',
    'secret: "abc123exampleVALUE98765"',
  ]) {
    assert.deepEqual(redactText(sample, { highEntropy: false }), {
      text: sample,
      hits: [],
    });
  }
});

test('redactText catches dotenv-style secret assignments by variable name', () => {
  const sample = [
    'API_KEY=abcdef0123456789',
    'DATABASE_PASSWORD=verystrongpassword',
    'PORT=3000',
    'LOG_LEVEL=info',
  ].join('\n');
  const { text, hits } = redactText(sample, { highEntropy: false });
  // Secret-named variables are masked; non-secret ones survive.
  assert.equal(text.includes('PORT=3000'), true);
  assert.equal(text.includes('LOG_LEVEL=info'), true);
  assert.match(text, /API_KEY=<REDACTED:envAssignment>/);
  assert.match(text, /DATABASE_PASSWORD=<REDACTED:envAssignment>/);
  assert.equal(hits.find((h) => h.category === 'envAssignment')?.count, 2);
});

test('#2203 tracks a secret once when named-pattern masking precedes env masking', () => {
  // Masking a first-pass token is not a second secret discovery in ENV_VAR_RE.
  const cases = [
    ['PASSWORD = hunter2', 'PASSWORD = <REDACTED:passwordAssignment>', 'passwordAssignment'],
    ["PASSWORD='hunter2'", "PASSWORD='<REDACTED:passwordAssignment>'", 'passwordAssignment'],
    ['PASSWORD="hunter2"', 'PASSWORD="<REDACTED:passwordAssignment>"', 'passwordAssignment'],
    [
      'export PASSWORD=hunter2',
      'export PASSWORD=<REDACTED:passwordAssignment>',
      'passwordAssignment',
    ],
    ['TOKEN=sk-proj-' + TOKEN_BODY_48, 'TOKEN=<REDACTED:openaiKey>', 'openaiKey'],
  ];
  for (const [sample, expected, category] of cases) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, expected, sample);
    assert.deepEqual(hits, [{ category, count: 1 }], sample);
  }
});

test('#2203 treats caller-supplied masks as untrusted, even with plausible categories', () => {
  // Marker syntax does not prove the value was masked in this invocation.
  // Unknown, known, and quoted caller-owned markers must reach ENV_VAR_RE.
  for (const source of [
    'PASSWORD=<REDACTED:unknownMarker>',
    'PASSWORD=<REDACTED:passwordAssignment>',
    'PASSWORD="<REDACTED:passwordAssignment>"',
  ]) {
    const { text, hits } = redactText(source, { highEntropy: false });
    assert.equal(text, 'PASSWORD=<REDACTED:envAssignment>', source);
    assert.deepEqual(hits, [{ category: 'envAssignment', count: 1 }], source);
  }

  // Input-owned marker collision forces a conservative second mask.
  const source = 'PASSWORD = hunter2\nTOKEN=<REDACTED:passwordAssignment>';
  const { text, hits } = redactText(source, { highEntropy: false });
  const expected = 'PASSWORD = <REDACTED:envAssignment>\nTOKEN=<REDACTED:envAssignment>';
  assert.equal(text, expected);
  assert.deepEqual(hits, [
    { category: 'passwordAssignment', count: 1 },
    { category: 'envAssignment', count: 2 },
  ]);
});

test('#2203 only skips a complete redacted env value, never trailing raw material', () => {
  // A forged placeholder with extra raw bytes must not bypass the env pass.
  const source = 'PASSWORD=<REDACTED:passwordAssignment>secretSuffix';
  const { text, hits } = redactText(source, { highEntropy: false });
  assert.equal(text, 'PASSWORD=<REDACTED:envAssignment>');
  assert.deepEqual(hits, [{ category: 'envAssignment', count: 1 }]);

  for (const clean of ['PORT=3000', 'PWD=/tmp/workdir']) {
    const { text: untouched, hits: noHits } = redactText(clean, { highEntropy: false });
    assert.equal(untouched, clean);
    assert.deepEqual(noHits, []);
  }
});

test('redactText catches short and unprefixed secret-named variables', () => {
  // Cases the original ENV_VAR_RE (which required `_KIND` suffix on a 3+
  // char prefix) missed: bare `TOKEN=`, two-char-prefix `MY_TOKEN`, and
  // the `export TOKEN=` shell shape.
  const sample = [
    'TOKEN=secrettoken12345',
    'MY_TOKEN=anothersecret9999',
    'export DATABASE_URL=postgres://u:p@h/db',
    'export API_KEY=secret_key_value_here',
  ].join('\n');
  const { text, hits } = redactText(sample, { highEntropy: false });
  // databaseUrl wins for the postgres:// row; envAssignment catches the rest.
  assert.match(text, /^TOKEN=<REDACTED:envAssignment>/m);
  assert.match(text, /^MY_TOKEN=<REDACTED:envAssignment>/m);
  assert.match(text, /^export API_KEY=<REDACTED:envAssignment>/m);
  // The export DATABASE_URL line is captured by databaseUrl (more specific).
  assert.match(text, /<REDACTED:databaseUrl>/);
  // Never expose any of the original secret values.
  for (const sv of ['secrettoken12345', 'anothersecret9999', 'secret_key_value_here']) {
    assert.equal(text.includes(sv), false, 'leaked: ' + sv);
  }
  // At least one envAssignment hit, plus one databaseUrl.
  assert.ok((hits.find((h) => h.category === 'envAssignment')?.count ?? 0) >= 3);
  assert.ok(hits.some((h) => h.category === 'databaseUrl'));
});

// --- #2033: URL userinfo, AWS keys, password assignments ---
//
// Each of the three shapes below gets a positive fixture (it IS redacted) and
// a negative one (a look-alike that must survive untouched). `highEntropy` is
// disabled in these so a pass proves the NAMED pattern fired rather than the
// entropy fallback catching the same span by accident.

test('#2033 redactText redacts URL userinfo (scheme://user:pass@host)', () => {
  const sample = 'policyRef: https://alice:hunter2@internal.corp.net/policy.md';
  const { text, hits } = redactText(sample, { highEntropy: false });
  assert.match(text, /<REDACTED:urlUserInfo>/);
  assert.equal(hits.find((h) => h.category === 'urlUserInfo')?.count, 1);
  // The credentials are gone but the host stays reviewable.
  assert.equal(text.includes('hunter2'), false);
  assert.equal(text.includes('alice'), false);
  assert.equal(text.includes('internal.corp.net/policy.md'), true);
});

test('#2033 redactText redacts URL userinfo even when the host says "example"', () => {
  // The exact string from the issue report. `example` is an ALLOWLIST_TOKENS
  // entry, but it sits in the HOST, outside the matched credential span, so it
  // must not suppress the redaction.
  const { text, hits } = redactText('https://alice:hunter2@internal.example.com/policy.md', {
    highEntropy: false,
  });
  assert.match(text, /<REDACTED:urlUserInfo>/);
  assert.ok(hits.some((h) => h.category === 'urlUserInfo'));
});

test('#2203 URL userinfo is masked when its credential contains a sample word', () => {
  const sample = 'https://alice:exampleSecret42@auth.internal/policy';
  const result = redactText(sample, { highEntropy: false });
  assert.equal(result.text, 'https://<REDACTED:urlUserInfo>@auth.internal/policy');
  assert.deepEqual(result.hits, [{ category: 'urlUserInfo', count: 1 }]);

  const explicit = redactText(sample, {
    highEntropy: false,
    allowlist: ['exampleSecret42'],
  });
  assert.equal(explicit.text, sample);
  assert.deepEqual(explicit.hits, []);

  // Token-only userinfo also carries credentials, even without a colon.
  const tokenOnly = redactText('https://exampleToken42@auth.internal/policy', {
    highEntropy: false,
  });
  assert.equal(tokenOnly.text, 'https://<REDACTED:urlUserInfo>@auth.internal/policy');
  assert.deepEqual(tokenOnly.hits, [{ category: 'urlUserInfo', count: 1 }]);

  const negative = redactText('https://docs.example.com/public', { highEntropy: false });
  assert.equal(negative.text, 'https://docs.example.com/public');
  assert.deepEqual(negative.hits, []);
});

test('#2203 AWS secret assignment ignores built-in sample-word substrings', () => {
  const value = 'A'.repeat(11) + 'example' + 'B'.repeat(22);
  assert.equal(value.length, 40);
  const sample = 'aws_secret_access_key="' + value + '"';
  const result = redactText(sample, { highEntropy: false });
  assert.equal(result.text, '<REDACTED:awsSecretKey>');
  assert.deepEqual(result.hits, [{ category: 'awsSecretKey', count: 1 }]);

  const explicit = redactText(sample, { highEntropy: false, allowlist: ['example'] });
  assert.equal(explicit.text, sample);
  assert.deepEqual(explicit.hits, []);
});

test('#2033 redactText leaves port-bearing and credential-free URLs alone', () => {
  const negatives = [
    'see https://host.corp.net:8443/path/to/doc',
    'https://hub.corp.net/anthropics/river',
    'localhost:3000/@vite/client',
  ];
  for (const sample of negatives) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
});

test('#2033 redactText redacts AWS access key ids without relying on entropy', () => {
  // A public documentation fixture shares the exact format with real key
  // IDs. Mask it by default; allowlisting a known sample is an explicit choice.
  for (const key of ['AKIAQ7WZ3TVMNPLKJHGF', 'ASIAZXCVBNMLKJHGFDSA']) {
    const { text, hits } = redactText('creds: ' + key, { highEntropy: false });
    assert.equal(text, 'creds: <REDACTED:awsAccessKey>');
    assert.equal(hits.find((h) => h.category === 'awsAccessKey')?.count, 1);
  }
});

test('#2033 redactText redacts AWS secret access keys by assignment without entropy', () => {
  // Assembled at runtime so no 40-char AWS-secret-shaped literal is committed.
  const value = ('wJalrXUtnFEMIK' + '7MDENGbPxRfiCY' + 'zGKlmnPqRsAB').slice(0, 40);
  assert.equal(value.length, 40);
  const { text, hits } = redactText('AWS_SECRET_ACCESS_KEY=' + value, { highEntropy: false });
  assert.match(text, /<REDACTED:awsSecretKey>/);
  assert.ok(hits.some((h) => h.category === 'awsSecretKey'));
  assert.equal(text.includes(value), false);
});

test('#2033 redactText leaves AWS-shaped identifiers that are not keys alone', () => {
  const negatives = [
    // Wrong prefix / wrong length — must not be swept up.
    'arn:aws:iam::123456789012:role/ReadOnly',
    'bucket: AKIA123',
    'region = us-east-1',
    // #2033 follow-up: the bands an "AKIA + 16 alphanumerics" shape can
    // collide with. Each was measured against this pattern before being
    // pinned; none of them is an AWS access key id.
    // One char short and one char long of the 20-char total.
    'id: AKIAZ7NMQ4RTXPLBVD',
    'id: AKIAZ7NMQ4RTXPLBVDCGH',
    // 20 uppercase alphanumerics that are not an AWS key — a base32-shaped
    // digest and a long SCREAMING_CASE identifier.
    'digest: MNBVCXZLKJHGFDSAQWER',
    'const MAX_RETRY_ATTEMPTS_UP = 5;',
    // Lowercase: AWS access key ids are uppercase, so the lowercase spelling
    // is some other token and must not be masked.
    'akiaz7nmq4rtxplbvdcg',
    // The prefix appears mid-token, so there is no word boundary before it.
    'XAKIAZ7NMQ4RTXPLBVDCG',
    // An AWS principal id shares the 4+16 shape but is an identifier, not a
    // credential; `AIDA` is deliberately outside the prefix alternation.
    'AIDAZ7NMQ4RTXPLBVDCG',
  ];
  for (const sample of negatives) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
});

test('#2033 redactText redacts password / passwd / pwd assignments', () => {
  const cases = [
    ['password=hunter2', 'password=<REDACTED:passwordAssignment>'],
    ['passwd: "hunter2xyz"', 'passwd: "<REDACTED:passwordAssignment>"'],
    ["pwd = 's0meThing'", "pwd = '<REDACTED:passwordAssignment>'"],
  ];
  for (const [sample, expected] of cases) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, expected, 'not redacted as expected: ' + sample);
    assert.equal(hits.find((h) => h.category === 'passwordAssignment')?.count, 1);
  }
});

test('#2203 compact unquoted credential literals are not silently skipped', () => {
  // Synthetic examples only. These are compact key=value configuration
  // values, not assertions that redaction is an exhaustive security scan.
  const inputs = ['password=SuperSecretPass', 'password=my_secret_pass', 'password=P@ss(word1'];
  for (const source of inputs) {
    const { text, hits } = redactText(source, { highEntropy: false });
    assert.equal(text, 'password=<REDACTED:passwordAssignment>', source);
    assert.deepEqual(hits, [{ category: 'passwordAssignment', count: 1 }], source);
  }
});

test('#2203 compact password redaction preserves query neighbors', () => {
  const source = '?user=viewer&password=SuperSecretPass&debug=1';
  const { text, hits } = redactText(source, { highEntropy: false });
  assert.equal(text, '?user=viewer&password=<REDACTED:passwordAssignment>&debug=1');
  assert.deepEqual(hits, [{ category: 'passwordAssignment', count: 1 }]);
});

test('#2203 compact credential correction preserves source references and calls', () => {
  const sourceRefs = [
    'password: hashedPassword',
    'password: user_password',
    'const password = hashedPassword',
    'password = getPassword()',
    'password=getPassword()',
    'password=process.env.DB_PASSWORD',
    'password=${DB_PASSWORD}',
    'password=example-value',
  ];
  for (const source of sourceRefs) {
    const { text, hits } = redactText(source, { highEntropy: false });
    assert.equal(text, source, source);
    assert.equal(hits.length, 0, source);
  }
});

test('#2033 redactText does not redact password type annotations, references, or placeholders', () => {
  // The canary set for passwordAssignment. Each line is ordinary source or
  // documentation that a naive `password\s*[:=]\s*\S+` rule would mangle.
  const negatives = [
    '  password: string;',
    'password?: string',
    'const p = req.body.password',
    'password = process.env.DB_PASSWORD',
    'password=<your-password>',
    'password: ${DB_PASSWORD}',
    'password=example-value',
    'pwd: null',
    'passwd = undefined',
  ];
  for (const sample of negatives) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
});

test('#2033 redactText leaves ordinary source code and prose around a password key alone', () => {
  // B-1: `redactText` also runs on the text sent to the LLM (repo-context,
  // review-engine, llm-adjudicator), so a false positive here deletes exactly
  // the auth diff a reviewer needs. Behaviour test on purpose: asserting the
  // pattern against itself would stay green under any mutation of it.
  const negatives = [
    '+  const password = getPassword()',
    '-  const password = readPassword(input)',
    '   password: hashedPassword,',
    'password: user_password',
    'password: 8文字以上を推奨します',
  ];
  for (const sample of negatives) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
});

test('#2033 redactText leaves the PWD / OLDPWD shell variables alone', () => {
  // B-2: `pwd` needs a trailing word boundary, and even then `PWD=` is the
  // working directory that every shell and CI log prints. Redacting it would
  // feed a permanent false signal to consumers that read `hits`.
  for (const sample of ['PWD=/Users/dev/src/river-review', 'OLDPWD=/tmp/build-42']) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
  // ...while a lowercase `pwd` key is still a password key.
  const { text } = redactText('pwd = hunter2', { highEntropy: false });
  assert.equal(text, 'pwd = <REDACTED:passwordAssignment>');
});

test('#2203 lowercase pwd working-directory exception is scoped to recognizable paths', () => {
  // Keep known working-directory paths readable without hiding credentials
  // supplied through password/passwd or through an ambiguous pwd value.
  const workdirs = [
    'pwd=/tmp/workdir',
    'pwd = /home/runner/work/repo',
    'pwd=/Users/dev/src/river-review',
    'pwd=/workspace/app',
    'pwd=/tmp/v1.2/work',
    'pwd=/home/runner/.cache/work',
  ];
  for (const input of workdirs) {
    const result = redactText(input, { highEntropy: false });
    assert.equal(result.text, input);
    assert.deepEqual(result.hits, []);
  }

  const mustMask = [
    ['pwd=hunter2', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd=/secret/path', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd=/tmp/hunter2', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd=/home/runner/secret99', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd : /tmp/workdir', 'pwd : <REDACTED:passwordAssignment>'],
    ['password=/tmp/workdir', 'password=<REDACTED:passwordAssignment>'],
    ['passwd=/home/user/work', 'passwd=<REDACTED:passwordAssignment>'],
    ['pwd="/home/runner/workdir"', 'pwd="<REDACTED:passwordAssignment>"'],
    ['pwd=/tmp/workdir?token=hunter2', 'pwd=<REDACTED:passwordAssignment>'],
    // Directory-looking but noncanonical paths are not safe to exempt.
    ['pwd=/tmp/../work', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd=/tmp/./work', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd=/tmp//work', 'pwd=<REDACTED:passwordAssignment>'],
    ['pwd=/home/runner/../../work', 'pwd=<REDACTED:passwordAssignment>'],
  ];
  for (const [input, expected] of mustMask) {
    const result = redactText(input, { highEntropy: false });
    assert.equal(result.text, expected, input);
    assert.deepEqual(result.hits, [{ category: 'passwordAssignment', count: 1 }]);
  }
});

test('#2033 redactText redacts JSON-shaped password keys', () => {
  // B-3: the quoted-key form is the most common config-dump shape.
  for (const sample of ['{"password": "hunter2"}', "{'passwd': 'hunter2'}"]) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.match(text, /<REDACTED:passwordAssignment>/, 'missed: ' + sample);
    assert.equal(text.includes('hunter2'), false, 'leaked: ' + sample);
    assert.equal(hits.find((h) => h.category === 'passwordAssignment')?.count, 1);
  }
});

test('#2203 preserve valid JSON after password redaction', () => {
  // Preserve syntactic delimiters so downstream config readers can parse it.
  const source = '{"password":"hunter2","enabled":true,"label":"public"}';
  const { text, hits } = redactText(source, { highEntropy: false });
  assert.deepEqual(JSON.parse(text), {
    password: '<REDACTED:passwordAssignment>',
    enabled: true,
    label: 'public',
  });
  assert.equal(hits.find((h) => h.category === 'passwordAssignment')?.count, 1);
  assert.equal(text.includes('hunter2'), false);
});

test('#2033 redactText redacts quoted non-ASCII password values', () => {
  // The non-ASCII exclusion exists to protect Japanese prose after a password
  // key (B-1). It must apply ONLY to unquoted values: a quoted value is a
  // literal by construction, so a quoted non-ASCII secret is a secret and was
  // reaching the LLM unredacted. Behaviour test on purpose — asserting the
  // regex against itself would stay green under any mutation of it.
  for (const [sample, secret] of [
    ['{"password": "パスワード123"}', 'パスワード123'],
    ["passwd = '密碼強度テスト'", '密碼強度テスト'],
  ]) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.match(text, /<REDACTED:passwordAssignment>/, 'missed: ' + sample);
    assert.equal(text.includes(secret), false, 'leaked: ' + sample);
    assert.equal(hits.find((h) => h.category === 'passwordAssignment')?.count, 1);
  }
  // ...while the unquoted prose the exclusion was written for stays intact.
  for (const sample of ['password: 8文字以上を推奨します', 'pwd: 未設定です']) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
});

test('#2033 redactText does not redact short values after a password key', () => {
  // Discriminates the minimum-value-length rule. If `{4,}` / `value.length < 4`
  // are loosened, these three-character values start getting redacted and this
  // test fails — the previous suite was silent about the loosening direction.
  for (const sample of ['pwd: abc', 'password = xyz', 'passwd: 123']) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.equal(text, sample, 'false positive on: ' + sample);
    assert.equal(hits.length, 0, 'false positive on: ' + sample);
  }
});

test('#2033 redactText redacts URL userinfo for non-http schemes', () => {
  // Discriminates the scheme class. Narrowing it to `https?` leaves these
  // untouched and fails here; the previous suite only used https samples.
  for (const sample of [
    'ftp://alice:hunter2@files.internal.net/dump.sql',
    'sftp://deploy:s3cretpass@build.internal.net/artifacts',
  ]) {
    const { text, hits } = redactText(sample, { highEntropy: false });
    assert.match(text, /<REDACTED:urlUserInfo>/, 'missed: ' + sample);
    assert.equal(hits.find((h) => h.category === 'urlUserInfo')?.count, 1);
  }
});

test('#2033 redactText redacts colon-bearing and token-only URL userinfo', () => {
  // B-4: RFC 3986 allows `:` inside the password half, and a bare
  // `token@host` userinfo carries a credential with no password half at all.
  const colon = redactText('https://alice:hun:ter2@internal.corp.net/p', { highEntropy: false });
  assert.equal(colon.text, 'https://<REDACTED:urlUserInfo>@internal.corp.net/p');
  assert.equal(colon.text.includes('hun:ter2'), false);

  const token = redactText('https://s3cr3ttoken@internal.corp.net/p', { highEntropy: false });
  assert.equal(token.text, 'https://<REDACTED:urlUserInfo>@internal.corp.net/p');

  // The scp-style git remote has no `scheme://`, so it still must not match.
  const remote = redactText('git@github.com:owner/repo.git', { highEntropy: false });
  assert.equal(remote.text, 'git@github.com:owner/repo.git');
  assert.equal(remote.hits.length, 0);
});

test('#2033 redactText masks only the password parameter of a query string', () => {
  // B-6 (partial): `&` bounds the unquoted value so the neighbouring
  // parameters stay readable.
  const { text } = redactText('?user=bob&password=hunter2&debug=1', { highEntropy: false });
  assert.equal(text, '?user=bob&password=<REDACTED:passwordAssignment>&debug=1');
});

// One input per redaction category, chosen so `redactText` emits that
// category. The expected id set is derived from the `hits` these produce, NOT
// restated as a literal list: a list would be self-consistent with the
// constant and could not detect drift (#2038 review).
const EMISSION_CORPUS = [
  'token = ghp_' + TOKEN_BODY_40,
  'OPENAI_KEY: sk-' + TOKEN_BODY_40,
  'ANTHROPIC_KEY: sk-ant-' + TOKEN_BODY_40,
  'google: AIza' + TOKEN_BODY_40.slice(0, 35),
  'creds: AKIATESTFIXTURE12345',
  '-----BEGIN RSA PRIVATE KEY-----\nMIIB' + TOKEN_BODY_40 + '\n-----END RSA PRIVATE KEY-----',
  'Authorization: Bearer ' + TOKEN_BODY_40,
  'DSN = postgres://u:p@db.corp.net:5432/app',
  'hook: https://hooks.slack.com/SERVICES/T000/B000/ABC123',
  'ref: https://alice:s3cr3t@internal.corp.net/p',
  'aws_secret_access_key = "' + TOKEN_BODY_40 + '"',
  'client_secret = "' + TOKEN_BODY_40 + '"',
  'password=hunter2',
  'API_TOKEN=' + TOKEN_BODY_40,
];

test('#2033 REDACTION_PATTERN_IDS enumerates every category redactText can emit', () => {
  // Guards the "applied is not exhaustive" contract: a consumer recording the
  // pattern set must not drift from what redactText actually runs. Both
  // directions are checked — an id registered but never emitted, and a pass
  // that emits an id nobody registered, each fail this assertion.
  const emitted = new Set();
  for (const sample of EMISSION_CORPUS) {
    for (const hit of redactText(sample, { highEntropy: false }).hits) emitted.add(hit.category);
  }
  // The entropy fallback is the one pass that needs the option left on.
  for (const hit of redactText('header: kZpL3xQ8mNvW5tJfRy2HcBd9eAuQs7Tg').hits) {
    emitted.add(hit.category);
  }
  assert.deepEqual([...emitted].sort(), [...REDACTION_PATTERN_IDS].sort());
  // Frozen and duplicate-free.
  assert.equal(REDACTION_PATTERN_IDS.length, new Set(REDACTION_PATTERN_IDS).size);
  assert.throws(() => REDACTION_PATTERN_IDS.push('x'), /read[- ]only|object is not extensible/i);
});

test('#2038 replace-callback captures exclude offset/string and the named-group object', () => {
  // `redactText` hands a pattern's `redact` the capture groups only. A fixed
  // two-element tail drop is correct ONLY while no pattern uses a named
  // capture group: one `(?<name>...)` anywhere in the pattern makes `replace`
  // append a `groups` object, and `offset` then arrives as a capture.
  const capturesOf = (re, input) => {
    let seen = null;
    input.replace(re, (m, ...rest) => {
      seen = extractCaptureGroups(rest);
      return m;
    });
    return seen;
  };
  assert.deepEqual(capturesOf(/([a-z]+)=(\d+)/, 'a=1'), ['a', '1']);
  assert.deepEqual(capturesOf(/(?<key>[a-z]+)=(\d+)/, 'a=1'), ['a', '1']);
  assert.deepEqual(capturesOf(/(?<key>[a-z]+)=(?<value>\d+)/, 'a=1'), ['a', '1']);
  // An optional group that did not participate stays in place as undefined.
  assert.deepEqual(capturesOf(/(?<key>[a-z]+)(:)?=(\d+)/, 'a=1'), ['a', undefined, '1']);
});

// --- false positives / allowlist ---

test('redactText skips example / placeholder strings', () => {
  const sample = [
    'example_api_key=AKIAEXAMPLEEXAMPLE0',
    '// example: ghp_' + 'X'.repeat(40),
    'TOKEN=<missing>',
  ].join('\n');
  const { text } = redactText(sample);
  // The literal `example` token should suppress redaction on these lines.
  assert.equal(text.includes('AKIAEXAMPLEEXAMPLE0'), true);
  assert.equal(text.includes('<missing>'), true);
});

test('#2203 does not let built-in sample words inside provider keys bypass masking', () => {
  // All values are synthetic. The opaque credential body may contain an
  // English word without turning the surrounding provider-format key into
  // harmless documentation.
  const examples = [
    ['githubToken', 'ghp_' + 'A'.repeat(12) + 'example' + 'B'.repeat(21)],
    ['openaiKey', 'sk-proj-' + 'A'.repeat(16) + 'example' + 'B'.repeat(20)],
    ['anthropicKey', 'sk-ant-' + 'A'.repeat(16) + 'dummy' + 'B'.repeat(20)],
    ['googleApiKey', 'AIza' + 'A'.repeat(10) + 'example' + 'B'.repeat(18)],
  ];
  for (const [category, token] of examples) {
    const sample = 'credential: ' + token;
    const masked = redactText(sample, { highEntropy: false });
    assert.equal(masked.text, 'credential: <REDACTED:' + category + '>');
    assert.deepEqual(masked.hits, [{ category, count: 1 }]);

    // An explicit repository allowlist is a separate user-controlled escape.
    // This does not imply that using it for real secrets is safe.
    const userOptOut = redactText(sample, {
      highEntropy: false,
      allowlist: ['example', 'dummy'],
    });
    assert.equal(userOptOut.text, sample);
    assert.deepEqual(userOptOut.hits, []);
  }

  // This 19-character text is too short to be an AWS access key ID.
  // It is not exempt because of an embedded sample word.
  const shortExample = 'AKIAEXAMPLEEXAMPLE0';
  assert.equal(shortExample.length, 19);
  assert.equal(redactText(shortExample, { highEntropy: false }).text, shortExample);
});

test('#2683 AWS-shaped keys with embedded example words are still masked', () => {
  // Synthetic keys only. A documentation word inside an otherwise valid
  // structural key ID must not silently disable the named-pattern redactor.
  for (const token of [
    'AKIA' + 'A'.repeat(4) + 'EXAMPLE' + 'B'.repeat(5),
    'ASIA' + 'C'.repeat(5) + 'DUMMY' + 'D'.repeat(6),
  ]) {
    assert.equal(token.length, 20);
    const source = 'AWS_KEY_ID=' + token;
    const masked = redactText(source, { highEntropy: false });
    assert.equal(masked.text, 'AWS_KEY_ID=<REDACTED:awsAccessKey>');
    assert.deepEqual(masked.hits, [{ category: 'awsAccessKey', count: 1 }]);

    // The caller-controlled override is intentional and not safe for secrets.
    const explicit = redactText(source, {
      highEntropy: false,
      allowlist: ['example', 'dummy'],
    });
    assert.equal(explicit.text, source);
    assert.deepEqual(explicit.hits, []);
  }

  // AWS's public documentation example also matches the structural pattern.
  // Prefer masking by default rather than trusting a generic sample substring.
  const documented = 'AKIAIOSFODNN7EXAMPLE';
  const demo = redactText('Example: ' + documented, { highEntropy: false });
  assert.equal(demo.text, 'Example: <REDACTED:awsAccessKey>');
  assert.deepEqual(demo.hits, [{ category: 'awsAccessKey', count: 1 }]);

  const sampleOptOut = redactText('Example: ' + documented, {
    highEntropy: false,
    allowlist: [documented],
  });
  assert.equal(sampleOptOut.text, 'Example: ' + documented);
  assert.deepEqual(sampleOptOut.hits, []);
});

test('#2203 Bearer credentials are not bypassed by built-in example words', () => {
  // Synthetic bearer material: the embedded documentation word is not proof
  // that the token is non-secret when the full Bearer form matches.
  const credential = 'A'.repeat(10) + 'example' + 'B'.repeat(14);
  const input = 'Authorization: Bearer ' + credential;
  const { text, hits } = redactText(input, { highEntropy: false });
  assert.equal(text, 'Authorization: <REDACTED:bearerToken>');
  assert.deepEqual(hits, [{ category: 'bearerToken', count: 1 }]);

  const explicit = redactText(input, {
    highEntropy: false,
    allowlist: ['example'],
  });
  assert.equal(explicit.text, input);
  assert.deepEqual(explicit.hits, []);

  for (const prose of ['Authorization: Bearer example', 'Bearer dummy']) {
    const untouched = redactText(prose, { highEntropy: false });
    assert.equal(untouched.text, prose);
    assert.deepEqual(untouched.hits, []);
  }
});

test('redactText respects caller-supplied allowlist substrings', () => {
  // Allowlist matches against the captured token, so the substring must
  // appear inside the AKIA + 16 char body. AKIA + "TESTFIXTURE12345"
  // (11 + 5 = 16 chars) puts the marker fully inside the matched span.
  const sample = 'creds: AKIATESTFIXTURE12345';
  // No allowlist: AKIA token redacted.
  const off = redactText(sample);
  assert.match(off.text, /<REDACTED:awsAccessKey>/);
  // Allowlist: caller-defined substring suppresses redaction.
  const on = redactText(sample, { allowlist: ['TESTFIXTURE'] });
  assert.equal(on.text, sample);
});

test('redactText leaves low-entropy 24+ char strings alone', () => {
  // Very repetitive — Shannon entropy well below threshold.
  const lowEntropy = 'abcabcabcabcabcabcabcabc';
  assert.ok(shannonEntropy(lowEntropy) < 4.5);
  const { text, hits } = redactText('id=' + lowEntropy);
  assert.equal(text, 'id=' + lowEntropy);
  assert.equal(hits.length, 0);
});

test('redactText catches a high-entropy unrecognised token via fallback', () => {
  // Random-looking 32-char base62 (entropy ≥ 4.5) that does not match any
  // explicit category prefix. Must be redacted by the highEntropy fallback.
  const random = 'kZpL3xQ8mNvW5tJfRy2HcBd9eAuQs7Tg';
  assert.ok(shannonEntropy(random) >= 4.5);
  const { text, hits } = redactText('header: ' + random);
  assert.match(text, /<REDACTED:highEntropy>/);
  assert.ok(hits.some((h) => h.category === 'highEntropy'));
});

test('redactText highEntropy can be disabled via opts', () => {
  const random = 'kZpL3xQ8mNvW5tJfRy2HcBd9eAuQs7Tg';
  const { text } = redactText('header: ' + random, { highEntropy: false });
  // Without the fallback the random token survives because it does not
  // match any explicit pattern.
  assert.equal(text.includes(random), true);
});

test('redactText returns empty result for empty input', () => {
  const a = redactText('');
  const b = redactText(null);
  assert.equal(a.text, '');
  assert.deepEqual(a.hits, []);
  assert.equal(b.text, '');
  assert.deepEqual(b.hits, []);
});

// --- determinism (matters for #687 fingerprint stability) ---

test('redactText replacements are length-stable across runs', () => {
  const sample = 'token = ghp_' + 'A'.repeat(40);
  const a = redactText(sample);
  const b = redactText(sample);
  assert.equal(a.text, b.text);
  // Replacement is a fixed string per category, not a hash of the input.
  assert.match(a.text, /token = <REDACTED:githubToken>$/);
});

// --- shouldExcludeForContext ---

test('shouldExcludeForContext denies .env and key files by default', () => {
  assert.equal(shouldExcludeForContext('.env'), true);
  assert.equal(shouldExcludeForContext('config/.env.production'), true);
  assert.equal(shouldExcludeForContext('id_rsa'), true);
  assert.equal(shouldExcludeForContext('certs/server.pem'), true);
  assert.equal(shouldExcludeForContext('app/keystore.jks'), true);
});

test('shouldExcludeForContext is case-insensitive on case-preserving filesystems', () => {
  // macOS and Windows ship case-preserving but case-insensitive defaults;
  // a contributor on either platform might commit `.ENV` or `Package-Lock.json`.
  assert.equal(shouldExcludeForContext('.ENV'), true);
  assert.equal(shouldExcludeForContext('Package-Lock.json'), true);
  assert.equal(shouldExcludeForContext('ID_RSA'), true);
  assert.equal(shouldExcludeForContext('CERTS/SERVER.PEM'), true);
});

test('shouldExcludeForContext denies lock and build artifacts', () => {
  assert.equal(shouldExcludeForContext('package-lock.json'), true);
  assert.equal(shouldExcludeForContext('pnpm-lock.yaml'), true);
  assert.equal(shouldExcludeForContext('Cargo.lock'), true);
  assert.equal(shouldExcludeForContext('apps/web/.next/build-manifest.json'), true);
  assert.equal(shouldExcludeForContext('coverage/index.html'), true);
  assert.equal(shouldExcludeForContext('public/app.min.js'), true);
});

test('shouldExcludeForContext leaves real source files alone', () => {
  assert.equal(shouldExcludeForContext('src/lib/repo-context.mjs'), false);
  assert.equal(shouldExcludeForContext('pages/guides/repo-wide-review.md'), false);
  assert.equal(shouldExcludeForContext('schemas/risk-map.schema.json'), false);
});

test('shouldExcludeForContext allowlist beats deny list', () => {
  // Caller force-includes a specific .env example file.
  const opts = { allowlist: ['docs/examples/.env'] };
  assert.equal(shouldExcludeForContext('docs/examples/.env', opts), false);
  // But other .env files still excluded.
  assert.equal(shouldExcludeForContext('.env', opts), true);
});

test('shouldExcludeForContext respects extraDenyGlobs from caller', () => {
  const opts = { extraDenyGlobs: ['vendor/**'] };
  assert.equal(shouldExcludeForContext('vendor/lib/main.js', opts), true);
  assert.equal(shouldExcludeForContext('src/main.js', opts), false);
});

test('DEFAULT_DENY_GLOBS is frozen so callers cannot mutate the source list', () => {
  assert.throws(
    () => DEFAULT_DENY_GLOBS.push('**/*.gone'),
    /read[- ]only|object is not extensible/i
  );
});

test('#2203 credential assignments mask literal prefixes and non-ASCII values', () => {
  for (const value of ['$ecretValue1', '*secret99', '秘密値123', 'P@ss(word1']) {
    for (const sep of ['=', ' = ']) {
      const result = redactText('password' + sep + value, { highEntropy: false });
      assert.equal(result.text, 'password' + sep + '<REDACTED:passwordAssignment>');
      assert.deepEqual(result.hits, [{ category: 'passwordAssignment', count: 1 }]);
    }
  }
});

test('#2203 mask identifier-shaped values after configuration-style equals', () => {
  for (const sep of ['= ', ' =', ' = ']) {
    for (const literal of ['SuperSecretPass', 'my_secret_pass']) {
      const result = redactText('password' + sep + literal, { highEntropy: false });
      assert.equal(result.text, 'password' + sep + '<REDACTED:passwordAssignment>');
    }
  }
});

test('#2203 preserve reference, placeholder, call and prose controls', () => {
  for (const sample of [
    'password=$DB_PASSWORD',
    'password=${DB_PASSWORD}',
    'password=*****',
    'password: 8文字以上を推奨します',
    'let password = user_password',
    'password = service.getPassword()',
    'password= process.env.PASSWORD',
  ]) {
    assert.deepEqual(redactText(sample, { highEntropy: false }).text, sample);
  }
});

test('#2203 declaration keywords do not expand the caller allowlist match', () => {
  for (const keyword of ['const', 'let', 'var']) {
    const input = keyword + ' password = "hunter2"';
    const result = redactText(input, { allowlist: [keyword] });
    assert.equal(result.text, keyword + ' password = "<REDACTED:passwordAssignment>"');
    assert.deepEqual(result.hits, [{ category: 'passwordAssignment', count: 1 }]);
    assert.equal(redactText(input, { allowlist: ['hunter2'] }).text, input);
  }
});

test('#2203 declarations retain compact assignment masking and spaced references', () => {
  for (const keyword of ['const', 'let', 'var']) {
    for (const value of ['SuperSecretPass', 'my_secret_pass']) {
      const prefix = keyword + ' password';
      assert.equal(
        redactText(prefix + '=' + value).text,
        prefix + '=<REDACTED:passwordAssignment>'
      );
      const ref = prefix + ' = ' + value;
      assert.equal(redactText(ref).text, ref);
    }
  }
});
