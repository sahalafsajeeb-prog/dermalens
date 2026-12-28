# Architecture and data flow

## Layers

```
UI (Compose screens)  ──►  ViewModels (StateFlow)  ──►  Repositories  ──►  Room / DataStore / assets
                                   │
                                   └──►  AnalysisPipeline (Android) ──► AnalysisEngine (pure Kotlin)
                                                │                          ├─ FaceGate
                                                └─ MlKitFaceLocator        ├─ QualityGate
                                                                           ├─ RegionPlanner
                                                                           ├─ FeatureExtractor
                                                                           └─ Summariser
```

- **domain/** has no Android dependencies except `AnalysisPipeline` (Bitmap I/O). Everything in
  `domain/quality`, `domain/analysis` (engine parts) and `domain/recommendations` is unit-tested
  on the JVM with synthetic images.
- **AppContainer** is a small manual DI container created in `DermaLensApp`.
- **AnalysisViewModel** is activity-scoped so the processing and results screens share the
  in-memory result; all other ViewModels are scoped to their navigation entries.

## Analysis data flow

```
Consent ─► capture (CameraX, in-memory ImageProxy → Bitmap, rotation + front-camera mirror)
        └► or Photo Picker URI ─► decode with inSampleSize ─► EXIF orientation correction
   ─► AnalysisPipeline (Dispatchers.Default, cancellable)
        1 PREPARING        downscale to ≤1024 px working copy, reject if < 240 px
        2 LOCATING_FACE    ML Kit (bundled, accurate mode, landmarks, no contours)
        3 FaceGate         0 faces / >1 face / too small / cut off / turned / no eye landmarks → abstain
        4 CHECKING_QUALITY exposure, clipping, side shadow, Laplacian sharpness → abstain
        5 MEASURING        forehead + two cheek patches from landmarks → CIELAB features
        6 SUMMARISING      outlier-region exclusion, consistency checks, descriptive bands
   ─► Results (descriptive indicators or retake guidance)
   ─► Routine (from questionnaire answers only, never from the photo)
   ─► optional: save text summary to Room (explicit confirmation)
```

Cancellation: the coroutine is cancelled from the processing screen; `ensureActive()` checkpoints
run between pipeline steps and between regions. Bitmaps are recycled when a photo is rejected; the
working copy is dropped when the results screen leaves the back stack.

## Recommendation flow

```
Preferences (Room, single row) + catalogue (assets/catalogue.json → Room at start-up)
   ─► RoutineEngine.generate()
        hard filters: fragrance (if fragrance-free requested OR any sensitivity), actives (if very sensitive)
        scoring: skin-type tag +3, fragrance-free +2, sensitive-friendly +2, budget +1
        steps: AM cleanser → [hydrating serum] → moisturiser → SPF 30+ ; PM cleanser → [niacinamide] → moisturiser
   ─► GeneratedRoutine (shown live; a text copy is stored in the `routines` table on save)
```

If no compatible catalogue category exists for a step, the step is shown with a generic title and
`category = null`. The app never invents a product.

## Room schema (version 1)

| Table | Columns |
|---|---|
| `preferences` | id, selfReportedSkinType, sensitivity, fragrancePreference, budgetBand, routineLength |
| `analysis_summaries` | id, timestamp, qualityStatus, indicatorValues, limitations, algorithmVersion |
| `ingredients` | id, name, aliases, cosmeticPurpose, cautions, sourceNote, isSample |
| `product_categories` | id, name, role, description, ingredientIds, preferenceTags, sourceNote, isSample |
| `routines` | id, preferenceId, morningSteps, eveningSteps, ruleVersion, generatedAt |

No raw photos, pixels, face boxes or landmarks are ever stored. Future schema changes must add a
Room `Migration` (no destructive fallback is configured).

## Settings (DataStore)

`onboarding_complete`, `photo_analysis_allowed`, `adult_confirmed`, `rules_only_mode`,
`reduce_motion`. "Delete all data" clears Room user tables and DataStore, which returns the app to
the consent screen.
