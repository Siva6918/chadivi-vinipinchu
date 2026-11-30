# Pilot acceptance protocol

Status: **manual release tests, not claimed passed**. Record device, Chrome version,
network, language, tester, timestamps, and evidence. Use consenting adults/test
identities until legal approval. Never record learner photos/audio as evidence.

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

Reminder test: speak Friday/bank, require exact local date and 9 AM default
confirmation before save. Test yes/no and notifications with app open. Closed-app
alarms are unsupported and must remain clearly disclosed.
