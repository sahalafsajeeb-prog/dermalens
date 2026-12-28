# DermaLens

AI-based skin analysis and skincare recommendation **prototype** for Android
(final-year CS project, seven-day MVP).

> **Product boundary.** DermaLens describes simple, visible colour and contrast characteristics in a
> photo and suggests a general skincare routine from the user's own answers. It is **not** a
> diagnostic tool. It does not identify diseases, grade acne, judge skin health or infer skin
> type, age or ethnicity. Its measurements are experimental and unvalidated.

## What's in the app

| Screen | SRS ref | Notes |
|---|---|---|
| Consent / onboarding | FR-01 | Purpose, limitations, local processing; 18+ and "not medical" confirmations; "continue without photos" path |
| Home | — | One primary **Scan face** action, morning routine preview, history entry |
| Capture | FR-02 | CameraX preview, static oval guide, live plain-language lighting feedback, Android Photo Picker (no storage permission) |
| Processing | NFR | Real stage-by-stage progress, cancel at any time |
| Results | FR-03/04 | Quality-gate rejections with retake instructions, or descriptive indicators with neutral region outlines and limitations |
| Preferences | FR-05 | Skin type, sensitivity, fragrance, budget, routine length (self-reported) |
| Routine | FR-06 | AM/PM tabs, numbered steps with reasons, ingredient bottom sheet, cautions |
| Ingredient guide | FR-07 | Search, ingredients / product types, "suits my answers" filter, sample entries marked |
| History | FR-08 | Opt-in text summaries only; delete one / delete all with confirmation |
| Settings | FR-09 | Photo consent, rules-only mode (TC-05), reduce motion, delete all data |
| Disclaimer strip | FR-10 | Persistent non-diagnostic notice on every screen after onboarding |

## Tech stack

Kotlin 2.0 · Jetpack Compose + Material 3 · CameraX 1.4 · ML Kit face detection (bundled, on-device) ·
Room 2.6 · DataStore · ViewModel + coroutines + StateFlow · no backend, no network.

- `minSdk 26`, `targetSdk / compileSdk 35`, Java 17.
- No OpenCV or LiteRT: no suitable licensed, validated skin model was available for this scope, so
  the analysis uses transparent image-processing rules in plain Kotlin (see `docs/ALGORITHM.md`).

## Build and run

Requirements: Android Studio (Ladybug 2024.2 or newer, bundles JDK 17+), Android SDK 35, a physical
Android 8.0+ phone with a camera (recommended for TC-03/04/12).

1. Open the `DermaLens` folder in Android Studio (**File › Open**). Let Gradle sync; it downloads
   Gradle 8.11.1 and all dependencies once. After installation the app needs no network.
2. Run the **app** configuration on your device.

Command line (after Android Studio has generated the wrapper, or with a local Gradle 8.11+ install
run `gradle wrapper` once in this folder):

```
gradlew.bat testDebugUnitTest          # JVM unit tests (quality gate, analysis, routine rules)
gradlew.bat connectedDebugAndroidTest  # Room persistence test on a connected device
gradlew.bat assembleDebug              # APK at app/build/outputs/apk/debug/app-debug.apk
```

`gradle-wrapper.jar` and the `gradlew` scripts are not committed because they're generated binaries;
Android Studio creates them on first sync.

## Project structure

```
app/src/main/java/com/dermalens/
  ui/{onboarding,home,capture,results,routine,catalogue,history,settings,components,navigation,theme}
  domain/{quality,analysis,recommendations,models}
  data/{room,repository,catalogue}
  camera/        CameraX → Bitmap, EXIF orientation, ML Kit face locator
  privacy/       temp-file purge safety net
app/src/main/assets/catalogue.json   bundled ingredient + product-category catalogue
app/src/test/                        JVM unit tests
app/src/androidTest/                 instrumented tests
docs/                                architecture, algorithm, test report
```

## Privacy design (FR-09)

- `INTERNET` and `ACCESS_NETWORK_STATE` are **removed** from the merged manifest
  (`tools:node="remove"`), so no runtime network calls are possible, including library telemetry.
- Photos are decoded into memory, downscaled to a 1024 px working copy, and dropped when the user
  leaves the result. Nothing is written to disk; a cache purge runs at start-up as a safety net.
- Only face boxes and landmark points are computed. No face embeddings, recognition or identity.
- History stores text summaries only, and only after explicit per-save confirmation.
- `allowBackup=false` plus data-extraction rules exclude all app data from backup/transfer.
- No analytics, ads or logging of image or personal data.

## Known limitations

See `docs/ALGORITHM.md` §Limitations and `docs/TEST_REPORT.md`. In short: thresholds are
uncalibrated; results change with lighting, white balance, make-up and camera processing; the
redness-like indicator is suppressed in conditions where it is known to be unreliable; region
placement is landmark-based approximation, not segmentation; nothing has been validated across
skin tones. Test outcomes must be recorded from real device runs. None are claimed here.
