# Real-device checklist

## Current audit: managed desktop preview

Environment: managed preview reports Chrome 158 on Windows; **not an Android
device**. Automated logic tests use Node. No real learner records, consent, or
dashboard accounts were created or deleted for this audit.

Run repeatable logic checks with `node --test tests/modules.test.mjs`.
These do not test microphones, cameras, provider accuracy, or Android installation.

| Area / module | Status | Evidence / remaining work |
|---|---|---|
| Code-free learner entry | PASS (preview only) | “Get started” visible; no `#pilot-code` input. Supersedes the old pilot-code test. |
| Layout at current preview viewport | PASS (limited) | Document width does not exceed viewport; other widths/zoom still need testing. |
| API health and session | PASS (limited) | Both GET endpoints returned 200. Not proof of database/provider health. |
| Dashboard and progress authorization | PASS (signed-out case) | Both private GET endpoints returned 401 without an app session. |
| STT, TTS, OCR, explanation authorization | PASS (signed-out case) | All four POST endpoints returned 401. Provider success/fallback not exercised. |
| Prerecorded Telugu welcome | **FAIL** | `/audio/te/welcome.wav` returned 404. Fixed-prompt offline playback cannot pass yet. |
| Language tables | AUTOMATED | Unit suite checks matching keys/nonempty strings for Telugu/Hindi/English. It does not certify wording or all call sites. |
| Storage | PARTIAL | Suite checks unavailable-storage error paths; close/reopen persistence and profile isolation require browser/device testing. |
| State navigation | UNVERIFIED | Full Home→Capture→Reader→Practice and cancellation flow needs interaction testing. |
| STT and child/accent recognition | UNVERIFIED | Requires consenting speakers, provider access, microphone and measured transcripts. |
| TTS and exact word timing | NOT RELEASE-READY | Cloud highlights are proportional to time, not certified word timestamps. Android voices/boundaries unmeasured. |
| Commands, mixed languages, confidence retries | PARTIAL | Keyword/variant matcher exists; semantic coverage and retry-chain behavior need spoken testing. |
| Noise and silence | UNVERIFIED | Need controlled background levels, microphone permission and timing evidence. |
| Camera/steady capture/bad photos | UNVERIFIED | Need physical camera tests, lighting variation and retake checks. |
| OCR and script detection | UNVERIFIED | Need real tel/hin/eng documents, word-box inspection and confidence measurements. |
| Underline/highlight/numbered lines | UNVERIFIED | Heuristic detection needs multiple real-page fixtures and fallback interaction tests. |
| Read aloud within four seconds | UNVERIFIED | No target-phone capture-to-first-word measurement; warm demos are not proof. |
| Explanation/medicine/injection safety | UNVERIFIED | Templates and safeguards exist; no provider/model adversarial test was run. |
| Practice correction and score | PARTIAL | Fuzzy matching is unit-tested; full retry/scoring/persistence flow needs spoken testing. |
| Reminders | PARTIAL | Date parsing is unit-tested. Confirm/save/notification/speech timing not tested. Closed-app alarms unsupported. |
| Progress and parent summary | PARTIAL | Weekly arithmetic is unit-tested; spoken duration and backend sync unverified. |
| Helpful feedback / analytics | UNVERIFIED | Need authenticated session and independent record inspection; no personal text should be logged. |
| Provider timeout, kill switch, cost cap | UNVERIFIED | Need authorized failure/concurrency tests. Product policy must distinguish cloud-disable from fallback-disable. |
| PWA install/offline reopening | UNVERIFIED | Manifest/SW exist; real Android install and airplane-mode reload not performed. |
| Offline event queue | UNVERIFIED | Need disconnect/reconnect and independent idempotency checks. |
| Consent, child approval, baseline | UNVERIFIED | Legal method remains a release gate; do not invent guardian verification during testing. |
| Erasure / no stored media | UNVERIFIED | Needs approved test identity, job execution and independent backend/storage inspection. |
| Authenticated teacher dashboard / CSV | UNVERIFIED | No volunteer PIN provisioned for this audit. Test real group-scoped records and export. |
| Low RAM / slow network / regional accents | UNVERIFIED | Requires target devices and representative consenting users. |
| Telugu/Hindi native review | UNVERIFIED | Requires human reviewers, especially consent and medicine wording. |

“PASS (limited)” is intentionally narrower than a module acceptance pass. The ten
MVP acceptance tests remain open until their end-to-end evidence is recorded.

## Field execution record

Copy this row for every run; do not replace missing measurements with assumptions.

| Module / acceptance ID | Pass / Fail / Blocked | Device + RAM | OS / Chrome | Language / accent | Network | Timestamp | Evidence / notes | Tester |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

## Android and field checklist

- [ ] 2GB and 3GB Android devices; Android/Chrome versions recorded.
- [ ] 360px/390px/800px/1024px/1280px; no clipped controls; 200% text zoom.
- [ ] Tap targets ≥44px, TalkBack names, keyboard focus, sunlight contrast.
- [ ] Telugu/Hindi native-speaker text and audio review signed off.
- [ ] Guardian verification and deletion procedure approved by legal advisor.
- [ ] Cold/warm install, Add to Home Screen, service-worker update/recovery.
- [ ] Cold/warm 3G/4G, latency/loss, mid-upload disconnect, airplane mode.
- [ ] App shell + all generated fixed prompts available after offline reload.
- [ ] No photos/audio/credentials in IndexedDB, cache, logs, or bundles.
- [ ] Camera denied, mic denied, no installed TTS voice, unsupported codecs.
- [ ] Dark/blurry/tilted pages, multiple scripts, marks in different colours.
- [ ] Peak RAM and tab eviction during three-pack Tesseract model loading.
- [ ] Capture→speech p50/p95 ≤4 seconds; exact highlighting checked manually.
- [ ] Accents, code-switching, quiet/loud rooms, three-second pauses.
- [ ] Shared-device profile isolation; volunteer/learner/CMS sessions separated.
- [ ] Offline sync, low disk, duplicate retries, expired auth, queue overflow.
- [ ] Notification denied/allowed, overdue reminders, Android tab suspension.
- [ ] Quota concurrency, feature flags, kill switch, provider invoice comparison.
- [ ] Erasure success/retry verified independently; worker schedule operational.
- [ ] Two-group dashboard isolation and CSV formula injection reviewed.

Do not launch if any safeguarding/privacy gate is open. Measure performance
rather than treating a development build or a demo page as device-test evidence.
