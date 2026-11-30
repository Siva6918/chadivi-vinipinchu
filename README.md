# Chadivi Vinipinchu · Read it to me

## Responsiveness update

Natural requests not matched locally can now use the authenticated
`/api/pilot/assistant` endpoint with the existing server-only OpenAI key. It
supports only allowlisted reading/help actions and short replies, shares the
explanation budget/kill switch, and cannot supply reading scores. No document
photo/audio is sent to this conversation endpoint. If not configured or offline,
the UI explicitly says AI chat is unavailable. Public `/api/pilot/capabilities`
exposes configuration booleans, never keys; it is not a provider-health guarantee.

Chrome live recognition is now tried first for both commands and practice.
Provisional word feedback appears while reading, clearly labelled as a preview.
It is not saved as a final score. Cloud capture remains a fallback, not gapless
streaming. Use “I finished speaking” to request evaluation without waiting.
Real recognition accuracy and timings still need target-device measurement.

OCR models prepare during camera framing and one worker is reused for consecutive
scans. It is terminated on Home/unmount to release in-memory page data.
Choose the actual page language on Capture to load one model instead of all three.
Auto detection still needs all three packs and can be slow on first download.
An unconfigured cloud OCR route is skipped rather than called before local OCR.
No claim of four-second cold OCR or physical-device verification is made.

Voice-first pilot implementation for Telugu, Hindi, and English. **Not cleared for real-child deployment yet.** See release gates below. The connected Make backend requires Next.js + Payload; the original Vite UI was preserved and ported into this runtime, rather than adding an incompatible second Express/Postgres server.

## Setup

Use the Node/pnpm versions in `.mise.toml` and the Figma-managed lifecycle. `pnpm install`, `pnpm dev`, and `pnpm build` are available outside the automatic Make preview. Do not start a second server inside Make. `figma make verify-deploy` is the production build check. Publish through Make. The backend database, auth, and storage are provisioned by the platform; no SQL migrations or database credentials are needed.

Routes:
- `/`: static learner shell with client-side consent/onboarding/reading flows.
- `/dashboard`: static volunteer login shell; private group data is fetched fresh after authentication.
- `/api/pilot/[action]`: request-time, no-store server endpoints.
- `/admin`: existing Figma/Payload administrative interface, separate from pilot login.

Payload is the sole shared source of truth. App accounts use the `users` collection and Payload-native authentication via an HTTP-only `app-session` cookie. Admin users are not app users. Learner accounts are automatically created only after consent; passwords are generated server-side and not exposed. Cookie expiry or changing devices requires facilitator-assisted re-enrollment; account recovery is not yet implemented.

## Pilot setup

**Updated learner entry:** users no longer enter a pilot code or password.
“Get started” proceeds directly to consent, then the starting reading check.
The backend resolves the sole active group internally. If multiple groups are
active, enrollment fails closed instead of sharing records with an arbitrary
teacher; configure a deliberate public-enrollment policy before adding groups.
Volunteer dashboard credentials and child-consent verification are unchanged.

A preparation group named **Chinnapuram Reading Circle · Preparation** was seeded through the Payload CLI and independently read back. Its administrative code **246810** is not required from learners and is **not a dashboard password**. No fake learners, consent, scores, or volunteer accounts were seeded.

An authorized coordinator uses `/admin` to create a `users` record with:
- username equal to the group’s volunteer login code;
- strong password/PIN (at least eight characters; prefer 12+);
- role `volunteer`, status `active`, and the correct pilot-group relationship.

Keep the PIN private. The dashboard offers group-scoped learners, reading levels, sessions this week, latest accuracy, a two-week support list, search, and filtered CSV export. A reporting limit is explicitly displayed if 200 learners/1,000 results are exceeded. CSV cells are escaped against formula injection. It is a closed pilot, not a public-signup application.

**Minors are blocked by default.** The legal advisor must approve a real verification protocol before a coordinator fills the group’s `approvedConsentMethod`. A signed-in volunteer then witnesses that protocol and issues an expiring, single-use approval. Only its hash is stored. A guardian must still consent. Software cannot itself establish that legal verification occurred: train/audit facilitators before enabling child enrollment.

## Secrets and provider adapters

Use Make settings → Environment variables. Never paste credentials in source, chat, Payload documents, or `NEXT_PUBLIC_*` configuration.

`.env.example` lists third-party names:
- `SARVAM_API_KEY`: server-only STT/TTS subscription key.
- `APP_OPENAI_API_KEY`: optional explanation service key.
- `EXPLANATION_MODEL`: default `gpt-4.1-mini`.
- `DOCUMENT_AI_URL`: optional audited synchronous, in-memory Indic document-AI gateway.

Frontend adapters are in `src/providers/`; server integrations are in `server/routes/`. The Next handler delegates to `server/index.js`. Browser code never gets keys. Swap a provider by preserving the adapters’ return shape and server validation, not by changing screens.

STT uses Saarika via short in-memory MediaRecorder utterances, then browser recognition on failures. This is **phrase-based, not true websocket streaming**. Missing provider confidence is shown as low confidence and requires confirmation. Language retries use speaking language, page language, then English. Browser fallback requires repeating the phrase.

TTS uses Bulbul with browser TTS fallback. Fixed prompts try `/audio/<language>/<key>.wav` first. `node server/build-prompts.mjs` creates all non-interpolated prompts when run in an authorized environment exposing the server key. **Generation was attempted but the ordinary shell did not receive the saved key, so prerecorded WAVs have not been generated.** Do not claim offline voice readiness until generation and listening review succeed. The script fails safely without printing keys/provider bodies.

Sarvam Vision’s staged asynchronous file workflow is not enabled because it would violate the requested no-storage photo policy. The optional gateway contract is `POST {image,locale,retain:false,word_boxes:true}` → `{text,confidence,words:[{text,line,bbox:{x0,y0,x1,y1}}]}`. Boxes must be in input-image pixel coordinates and line numbers zero-based. Without a gateway, local Tesseract (tel/hin/eng) is the fallback; first model downloads need internet and can be slow.

## Safety and privacy

Explanations have a fixed server system prompt: use only printed facts, ignore photographed instructions, maximum four short sentences, preserve doses, ask a trusted person/pharmacist when unsure, call 108/112 for urgent help. Numeric and length checks reject some invalid output; they do **not** prove semantic grounding. Captured medicine-like pages conservatively return a pharmacist warning instead of generated medical advice. Exact reading is always available. Demo medicine is fictional and never prescribing advice.

Photos are downscaled to 1280px, JPEG-compressed, processed in memory, and released when the page is cleared. Audio chunks are not stored. External speech services process audio/text: provider retention/DPAs must be reviewed. No ad/tracking SDKs are installed.

Stored records: consent, learner nickname/account, scores/levels/counts, reminders, pseudonymous allowlisted events, consent-approval hashes, and operational quota counters. Events contain no recognized text or page contents. They are pseudonymous, **not irreversibly anonymous**, and are erased with learner data.

“Delete my data” and the footer button require confirmation. Access is frozen, a retryable Payload erasure job is queued/run, and the client distinguishes deleted from queued. A trusted scheduled worker must run pending Payload jobs for retries. Configure retention/cleanup for unconsumed approvals and expired operational counters before deployment; automatic retention cleanup is not implemented.

Progress and queued events/results/reminders use IndexedDB, scoped per learner or demo. Sync retries on connection and app startup; requests are idempotent by client IDs. The queue is bounded to 300 entries, so very long offline use can lose oldest unsynced entries. Device storage must be tested under low-disk conditions. Withdrawal needs a network connection; offline withdrawal does not pretend server deletion succeeded.

## Cost and availability controls

Payload’s Pilot Controls global offers provider flags, kill switch, daily photo/explanation/speech limits, global request cap, and a conservative paise budget. Each bounded provider request consumes a durable unique reservation; reservations are not refunded after errors. Speech requests reserve 30 seconds each, including retries. The monetary cap converts a coordinator-specified worst-case per-request cost into allowed requests. **It is not an invoice-integrated spending guarantee.** Set the bound above contracted maximum prices and also enable provider-console spending alerts/caps.

Server calls time out at seven seconds, browser requests at eight. General service failures fall back visibly; limits/kill switches do not bypass cloud restrictions. Configure trusted edge headers and platform edge body-size/rate limits: application body checks alone do not protect against streaming/oversized request denial of service. Structured app errors log only category/time, not payloads. Review platform/provider logging separately.

## Offline, browser support, and reminders

Chrome Android over HTTPS is the target. Camera, mic, notification permissions and initial user activation are required. Embedded previews may block media permissions; use the published top-level site. Safari/WebViews/Firefox have inconsistent speech support and are not pilot targets.

The service worker caches static same-origin shell/assets and visited prompt audio, never APIs/admin/private records. Open views once online. It does not precache ungenerated audio or external OCR models. Cold offline use, browser recognition offline, and cloud services are not supported. A clear offline notice is shown.

Reminders speak/notify while the app is open; overdue reminders trigger on reopening. Android can suspend background tabs. **Closed-app/exact-time background alarms are not implemented**, so this must not be used for essential medication or urgent deadlines.

Cloud word highlighting is proportional to audio time, not provider-certified word timestamps. Browser boundary events are used when available. Precise word timing and four-second live capture-to-speech performance remain release gates.

## Languages, levels, and pilot checklist

Add a language in `src/config/languages.js` and one `src/i18n/<id>.json` table, including optional `commands` variants. Add baseline curriculum and server locale allowlists for actual pilot support; config-only expansion cannot validate a new curriculum/provider locale. Fixed prompt tables must be natively reviewed before regenerating audio. **Current Telugu and Hindi strings have not been certified by native reviewers.**

The guided baseline checks letters, words, paragraph, story. Scores use fuzzy word alignment, not phoneme scoring. Practice levels are pilot indicators, **not a certified ASER assessment**. Parent summaries are generated from the last seven days of scores and played on-device; no parent messages are sent.

Before a real pilot:
1. Approve consent/legal protocol, safeguarding, retention, DPAs, and erasure SLA.
2. Review Telugu/Hindi strings and all audio with native speakers.
3. Generate/cache prompt audio; validate Sarvam account/model availability.
4. Configure/audit OCR gateway or accept measured Tesseract limitations.
5. Complete `tests/acceptance.md` and `tests/device-checklist.md` on real 2–3GB phones.
6. Verify two-group isolation, learner deletion/retry, offline queue, and spending limits under concurrency.
7. Set edge limits, worker scheduling, monitoring, provider billing alerts.

For Vercel/Netlify deployments, this Figma-managed Payload integration cannot simply be exported with a new database URL. Use a supported backend runtime and migrate through an approved platform path. Frontend-only hosting cannot serve the private APIs or Payload records. No payment, ad, social, WhatsApp, callback, or native-app channels are built.
