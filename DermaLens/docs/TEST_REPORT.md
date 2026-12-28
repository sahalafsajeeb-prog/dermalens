# Test report

**Status: not yet run.** Fill this in from real runs. Do not copy expected results into the
"Observed" column. Record failures as they happened.

Device: ____________ Android version: ____ Build: `app-debug.apk` version 0.1.0 Date: ________

## Automated tests

| Suite | Command | Covers | Observed |
|---|---|---|---|
| `QualityGateTest` | `gradlew testDebugUnitTest` | TC-02 dark / bright / blur / shadow / face count / size / pose | |
| `AnalysisEngineTest` | `gradlew testDebugUnitTest` | abstain paths, indicator output, spot measure | |
| `RoutineEngineTest` | `gradlew testDebugUnitTest` | TC-06 fragrance & active exclusion, default routine, cautions, no invented categories | |
| `HistoryPersistenceTest` | `gradlew connectedDebugAndroidTest` | TC-08 insert / delete one / delete all | |

## Manual test cases (SRS §08)

| ID | Procedure | Expected | Observed | Pass? |
|---|---|---|---|---|
| TC-01 | Deny camera; cancel the photo picker; background and resume the app | No crash; no forced permission; questionnaire still usable | | |
| TC-02 | Blurred photo; dark room; bright window behind; two people in frame | Rejected with the matching retake instruction | | |
| TC-03 | Same protocol across several volunteers' skin tones and 3 lighting setups | Record rejection rate and indicator bands per condition; note inconsistencies | | |
| TC-04 | 5 captures, same person, same position and light | Record indicator values; report spread | | |
| TC-05 | Settings › Rules-only mode | Home shows "Rules-only mode"; scan hidden; routine works | | |
| TC-06 | Answer "Sometimes reacts" + any skin type | No "contains-fragrance" category in routine | | |
| TC-07 | Search "retinol" in Ingredient guide | "Isn't in the local catalogue" message; no invented facts | | |
| TC-08 | Save a summary, restart app, delete it, delete all | Persists only after opt-in; deletions survive restart | | |
| TC-09 | Airplane mode after install; run full flow | All features work | | |
| TC-10 | `adb shell run-as com.dermalens ls -R` ; logcat during a scan; check merged manifest has no INTERNET | No image files; no image/personal data in logs; no network permission | | |
| TC-11 | TalkBack on; font size max; small-screen device or emulator | All controls labelled and reachable; text not clipped | | |
| TC-12 | Install APK on target device | Installs and runs | | |

## Calibration log

Record any threshold changes made after device testing (old value → new value, reason, evidence).

| Date | Threshold | Old | New | Reason |
|---|---|---|---|---|
| | | | | |

## Acceptance demo checklist

- [ ] Consent → capture → quality check → descriptive result
- [ ] One rejected image with retake guidance
- [ ] Preference-driven routine
- [ ] Ingredient detail sheet
- [ ] Delete a history entry / delete all
