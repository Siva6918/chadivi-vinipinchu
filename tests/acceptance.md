# Pilot acceptance protocol

Status: **manual release tests, not claimed passed**. Record device, Chrome version,
network, language, tester, timestamps, and evidence. Use consenting adults/test
identities until legal approval. Never record learner photos/audio as evidence.

Responsiveness regressions: verify natural unknown reading requests reach the
assistant only when configured/authenticated, respect explanation limits, and
cannot produce arbitrary actions or scores. Verify the scanner prepares before
capture, manual page-language selection loads one pack, repeat scans reuse the
worker, and Home releases it. Compare cold/warm timings; do not assume a pass.
For Chrome practice, verify live transcript/preview before the final response,
the explicit end-speaking control, final score persistence, and fallback when
browser recognition fails. Provisional colours must not be presented as final.

Greeting/transcript regression: say “hi hello” outside practice. Require an
immediate visible greeting reply once recognition returns, a retained “What I
heard” transcript, and a separate retained “My reply” bubble. Yes after the
greeting offers the camera. Preparing, Listening and Checking must be distinct.
Short Chrome commands now use live browser recognition first, with cloud retry
on recognition service errors; reading practice keeps longer cloud capture.
The noise sample no longer blocks recognition startup. Fixed prompt playback has
a bounded startup wait, remembers missing files for the current page, and uses
an installed matching-language native voice before live cloud synthesis.
Latency and actual microphone accuracy still require target-device measurement.
Managed-preview simulation verified a click→“hi hello” result with 95% fixture
confidence, a retained greeting reply, separate transcript/reply panels, and no
horizontal overflow. Speech/audio were mocked; no cloud-provider or physical-mic
accuracy claim follows. Missing provider confidence is no longer replaced with
an invented percentage; non-greeting actions still require confirmation.

Photo-first update: Home has a prominent scan button. Read/Practice without a page
opens Capture, not a demo-only dead end. Capture offers live preview, native phone
camera input, and gallery upload. After scanning, Reader exposes Read to me and
Check my reading as equal primary actions, plus the OCR text for review.
Practice recognizes in the page language first. Cloud capture allows up to 25
seconds and waits 2.4 seconds after speech; browser recognition accumulates final
segments before evaluation. This is not gapless streaming: cloud processing
temporarily stops recording, and that interval is shown as checking. Wait for the
listening state before continuing. Real fast-speech accuracy remains unverified.
Run `node --test tests/practice.test.mjs` for whole-phrase alignment regressions.
Managed-preview checks verified a visible Home scan button, navigation to Capture,
enabled native-camera/gallery inputs even when live camera access fails, and both
Read to me / Check my reading actions plus text review on a demo document. No
physical photograph or real microphone/provider accuracy was tested.

Usability update: a new device first asks which language is easiest to speak.
Choose Telugu, Hindi, or English using the native-language buttons, or listen to
the choices and speak a language name. Question, three-step guide, and Continue
label must change together. The selected language sets speech recognition and
explanations; page language remains automatic. Existing consent safeguards remain.
The baseline now has an explicit localized Skip option: it does not write a
fabricated baseline score, and the same signed-in device remembers that choice.
Managed-preview checks confirmed the Telugu question and a switch to Hindi
instructions/Continue without horizontal overflow. Speech accuracy is unmeasured.

1. **New learner**: choose a language and tap “Get started”, without a code or PIN; hear consent; test that a
   minor cannot continue without approved method and one-time facilitator code.
   Enroll an adult or legally approved guardian; complete four baseline stages.
   Confirm consent timestamp/language/age/purpose and baseline are in Payload.
2. **Telugu reading**: capture a real Telugu page, say “మొత్తం పేజీ”.
   Time capture→first speech and require ≤4 seconds on the target network.
   Check every word against source and highlight timing. Demo is not latency proof.
   Current release gate: live OCR speed and exact cloud timing unverified.
3. **Hindi explanation in Telugu**: open bank demo; request meaning.
   Require four Telugu sentences and deadline 20 December 2026. Test a real
   letter separately, including photographed prompt-injection text.
4. **Medicine**: exact demo dose “Take 1 tablet twice daily after food.”
   Ask an unsure medical question; require pharmacist warning, never changed
   dose. Test captured medical material; emergency response mentions 108/112.
5. **Practice**: read all expected words, intentionally miss one. Require orange
   word, gentle correction/retry, two-attempt advance, exact first-attempt score,
   stored missed count and level. No audio/text appears in events.
6. **Mixed input**: Telugu command with English bank/form/tablet words; verify
   understood intent is repeated and low-confidence confirmation works.
7. **Noise**: calibrated loud background; require warning and hold-to-talk,
   usable with one hand. Test across reader/practice as well as home.
8. **Disconnect**: interrupt a service request and go offline. Require visible/
   spoken limitation, no crash, no frozen mic. Complete local practice, reconnect,
   verify queued result/events sync once without duplicates.
9. **Withdrawal**: say “delete my data”; cancel once, then confirm. Check all
   linked records removed, cookie cleared, local profile wiped. Interrupt job;
   require queued status and successful scheduled retry. Offline must not claim
   deletion. Verify an old cookie cannot access a withdrawn learner.
10. **Dashboard**: log in with provisioned group code/PIN; require actual
   learner baseline/level/session count. Refresh after new practice. Test
   two-week stuck criteria, search/filter, CSV escaping, and separate-group
   denial. No photographs/audio available.

Additional gates: provider timeout at 8 seconds; no fallback bypass of kill
switch/global cap; concurrent reservations never exceed configured slots;
wrong-PIN throttling; unauthenticated Payload reads denied; coordinator cannot
change group via client fields; app sign-out does not affect CMS admin login.

Baseline regression: run `node --test tests/baseline.test.mjs`.
Spaced “a b c d”, compact “ABCD”, and “ay bee see dee” must score
four letters. Partial/wrong letters must not trigger early completion.
In a managed-browser simulation, an interim-only “ABCD” result advanced to
“home tree bird water” and started a second recognition session automatically.
Speech/audio/session responses were mocked; no learner result was written.
This proves the UI transition, not real-device speech accuracy. On Android,
also test “Done reading”, missing final events, rejected permissions, delayed
speech prompts, stale duplicate callbacks, and retry after a failed save.

Reminder test: speak Friday/bank, require exact local date and 9 AM default
confirmation before save. Test yes/no and notifications with app open. Closed-app
alarms are unsupported and must remain clearly disclosed.
