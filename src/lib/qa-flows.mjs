// The QA Flows (ADR-017 D6). Kept free of imports so the parse layer and the Markdown summary can
// tell a QA Flow apart without loading the Flow runner (`qa-flow-wiring.mjs` imports it).

/** The Flows the QA completion capability may be injected into. */
export const QA_FLOW_IDS = Object.freeze(['qa-only-review', 'qa-review']);

/** QA Only: no code review, so `river run` selects no skill and reviews nothing. */
export const QA_ONLY_FLOW_ID = 'qa-only-review';
