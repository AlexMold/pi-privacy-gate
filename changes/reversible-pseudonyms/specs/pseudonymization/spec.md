## ADDED Requirements

### Requirement: [R1] Redacted spans become stable pseudonym tokens
While the gate is active, the system SHALL replace every redact-category span in a tool
result or user message with a pseudonym token `<LABEL_n>` instead of `[REDACTED_category]`.
The label prefix SHALL be `PERSON` for `private_person`, `EMAIL` for `private_email`,
`PHONE` for `private_phone`, `ADDRESS` for `private_address`, `URL` for `private_url`,
`DATE` for `private_date`, `ACCOUNT` for `account_number`, `SECRET` for `secret`, and
`OTHER` for `other_pii` or any other validated label. Within one session, a token SHALL be
reused for the same `(label, exact span text)` pair; a new pair of that label SHALL receive
the next integer for that label, counted from 1, in left-to-right first-appearance order.
The returned text SHALL contain no original span text for those spans.

#### Scenario: [R1.S1] tool result and user message spans masked as tokens (source: user)
- **WHEN** a text contains `Иван Петров` as `private_person` and `ivan@example.com` as `private_email` and is masked by the session pseudonymizer
- **THEN** the returned text contains `<PERSON_1>` and `<EMAIL_1>`, and neither original span remains

#### Scenario: [R1.S2] same entity reuses its token (source: user)
- **WHEN** `Иван Петров` as `private_person` is masked, then masked again later in the same session
- **THEN** both returned texts contain `<PERSON_1>` and the `PERSON` counter remains at 1

#### Scenario: [R1.S3] numbering follows left-to-right first appearance (source: user)
- **WHEN** one text contains `Анна` then `Борис`, both as `private_person`
- **THEN** the returned text contains `<PERSON_1>` for `Анна` and `<PERSON_2>` for `Борис`

#### Scenario: [R1.S4] same text with different labels gets separate tokens (source: user)
- **WHEN** `Иван Петров` occurs once as `private_person` and once as `other_pii`
- **THEN** the returned text contains `<PERSON_1>` and `<OTHER_1>`, and both tokens restore to `Иван Петров`

#### Scenario: [R1.S5] label table and unknown labels (source: user)
- **WHEN** one span of each label `private_phone`, `private_address`, `private_url`, `private_date`, `account_number`, `secret`, `other_pii`, and an unknown label `custom_label` is masked one at a time
- **THEN** the tokens are `<PHONE_1>`, `<ADDRESS_1>`, `<URL_1>`, `<DATE_1>`, `<ACCOUNT_1>`, `<SECRET_1>`, `<OTHER_1>`, and `<OTHER_2>` respectively

### Requirement: [R2] Both hooks share one per-session map while privacy_analyze stays unchanged
The `tool_result` hook and the `context` hook SHALL use the same pseudonymizer for the same
session id, so the same `(label, exact text)` receives the same token in both paths. A new
session id or a new process SHALL start with an empty map and counters at 1. On every
`session_start` (any reason, including `startup`), the extension SHALL set the current session
id and reset that session's map with a fresh epoch. The
`privacy_analyze` answer re-scan and `diffMask` SHALL keep the existing
`[REDACTED_category]` and `[REDACTED_verbatim]` forms. Withhold, pass, allowlist, image and
detector_down paths SHALL keep their existing outputs.

#### Scenario: [R2.S1] same person in tool result and user message shares the token (source: user)
- **WHEN** a tool result containing `Иван Петров` as `private_person` is processed, then a user message containing `Иван Петров` is processed in the same session
- **THEN** the tool result returned to context and the masked user message both contain `<PERSON_1>`

#### Scenario: [R2.S2] new session starts with fresh counters (source: user)
- **WHEN** `Иван Петров` as `private_person` was masked in session `sess-a`, then the same span is masked in a session with a different id
- **THEN** the second result contains `<PERSON_1>`, and a session restart with the same id also returns `<PERSON_1>` from an empty map

#### Scenario: [R2.S3] privacy_analyze output format unchanged (source: user)
- **WHEN** a `privacy_analyze` answer over a withheld text echoes `daniels@meridiancap.com` and a verbatim numeric run from the entry
- **THEN** the returned answer contains `[REDACTED_PRIVATE_EMAIL]` and `[REDACTED_verbatim]`, not `<EMAIL_1>`

#### Scenario: [R2.S4] non-redact paths unchanged (source: code)
- **WHEN** a tool result is withheld, passes clean, or is allowlisted
- **THEN** its returned content and notice match the existing A-1/A-3/pass expectations and no pseudonymizer counter is incremented

### Requirement: [R3] Assistant answer displays originals locally
Pi's rendered assistant answer SHALL replace each known pseudonym token with its original
exact text through the markdown transformer registered for `messageType` `assistant`, using
the current session's map. The transformer SHALL NOT change user messages or
`assistant-thinking` markdown, SHALL leave unknown tokens unchanged, and SHALL NOT mutate
stored session messages or context sent to the cloud model. Each session map SHALL carry an
epoch (its creation time, a number from `Date.now()`); the transformer SHALL restore tokens
only for messages created at or after that epoch. The transformer receives `context.timestamp`
(an ISO string for persisted entries, `undefined` for live rendering); `restore` SHALL compare
`Date.parse(messageTimestamp)` against the numeric epoch. A persisted message whose parsed
timestamp predates the current map epoch SHALL render unchanged even if its token string has
since been reassigned to a different original. With an empty map, tokens SHALL render unchanged.

#### Scenario: [R3.S1] known token restored in assistant answer (source: user)
- **WHEN** the assistant answer markdown contains `mail <PERSON_1>` and the session map maps `<PERSON_1>` to `Иван Петров`
- **THEN** the rendered transformer output is `mail Иван Петров`, and the stored message text still contains `<PERSON_1>`

#### Scenario: [R3.S2] only assistant answer text is transformed (source: user)
- **WHEN** the transformer receives markdown containing `<PERSON_1>` with `messageType` `user` or `assistant-thinking`
- **THEN** it returns the markdown unchanged

#### Scenario: [R3.S3] unknown tokens stay literal (source: code)
- **WHEN** the assistant answer contains `<PERSON_9>` and the session map has no entry for it
- **THEN** the rendered transformer output still contains `<PERSON_9>`

#### Scenario: [R3.S4] multiple occurrences are replaced (source: user)
- **WHEN** the assistant answer contains `<PERSON_1>` twice, including inside a code span
- **THEN** both occurrences in the rendered transformer output are `Иван Петров`

#### Scenario: [R3.S5] empty map after restart leaves tokens (source: user)
- **WHEN** an assistant message containing `<PERSON_1>` is rendered after a new process or session with an empty map
- **THEN** the rendered output still contains `<PERSON_1>`

#### Scenario: [R3.S6] resume repopulation does not rewrite old history (source: user)
- **WHEN** session `sess-a` mapped `<PERSON_1>` to `Иван Петров`, then a resume creates a fresh map (new numeric epoch) that assigns `<PERSON_1>` to `Анна`, and a persisted assistant message from before the resume carries an ISO `timestamp` that `Date.parse` resolves earlier than the new epoch and contains `<PERSON_1>`
- **THEN** the rendered output of that old message still contains `<PERSON_1>` (not `Анна`), while a new assistant message whose ISO `timestamp` parses at or after the new epoch and contains `<PERSON_1>` renders `Анна`

### Requirement: [R4] README documents pseudonymization
The README SHALL state that redacted spans are shown to the model as stable pseudonyms
(`<PERSON_1>`, `<EMAIL_1>`, ...), that the assistant answer shows originals locally while
session history and cloud requests keep tokens, and that the mapping is memory-only per
session.

#### Scenario: [R4.S1] README covers pseudonym behavior and limits (source: code)
- **WHEN** the README is read
- **THEN** it contains a section describing stable pseudonym tokens, the display-only
  restoration in assistant answers, and the memory-only per-session limit
