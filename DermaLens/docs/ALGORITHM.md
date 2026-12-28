# Algorithm description, licences and limitations

Algorithm version: `img-rules-0.1`. Rule set: `rules-1.0`.

**Mode: experimental image-processing and rule-based prototype. No machine-learning skin model is
used.** ML Kit face detection locates the face and landmarks only; it is not a skin classifier.

## 1. Model and data provenance

| Component | Source | Licence | Role |
|---|---|---|---|
| Face detection | Google ML Kit `com.google.mlkit:face-detection` (bundled model) | ML Kit Terms of Service | face boxes, eye/cheek/mouth landmarks, head angles |
| Skin indicators | Hand-written Kotlin in `domain/analysis` | project code | colour and contrast measurements |
| Catalogue | `assets/catalogue.json`, written for this prototype | project content | general cosmetic ingredient descriptions |

No training data was collected and no model was trained. Accordingly, no accuracy, sensitivity or
fairness figures exist, and none are claimed.

## 2. Quality gate (abstain rather than guess)

All thresholds live in `QualityThresholds` and are **starting values chosen for a prototype**. They
must be calibrated on the target phone and recorded in the test report.

| Check | Rule | Issue |
|---|---|---|
| Image size | shorter side < 240 px after decode | UNSUPPORTED_IMAGE |
| Face count | 0 → NO_FACE; > 1 → MULTIPLE_FACES | |
| Face size | width < 22 % of image or < 160 px | FACE_TOO_SMALL |
| Framing | > 8 % of face box outside the image | FACE_CUT_OFF |
| Pose | \|yaw\| > 18° or \|roll\| > 15° | NOT_FACING_CAMERA |
| Landmarks | either eye missing | LANDMARKS_UNAVAILABLE |
| Exposure | mean face luma < 70 | TOO_DARK |
| Exposure | mean > 205 or > 12 % of pixels ≥ 250 | OVEREXPOSED |
| Shadow | outer-third brightness differs by > 30 % | UNEVEN_LIGHTING |
| Sharpness | variance of Laplacian < 30 on a ~256 px-wide face crop (only checked when exposure is OK) | BLURRY |

## 3. Region placement

Three rectangles are placed from landmarks (`RegionPlanner`), scaled by inter-eye distance *d*:

- **Forehead**: centred above the eyes, from 1.05 *d* to 0.55 *d* above the eye line, clipped to
  the face box with a 4 % margin for the hairline.
- **Cheeks**: 0.44 *d* squares at the ML Kit cheek landmark (or 0.75 *d* below each eye), kept below
  the lower eyelid and above the mouth corners.

Eyes, brows, nose, lips and most hair are avoided **as far as landmarks permit**. This is not skin
segmentation; hair, glasses, beards, make-up or shadows can still fall inside a region. A region
whose mean L* differs by more than 18 from the median region is excluded as a likely
hair/shadow/glare area. With fewer than two valid regions, all indicators are reported as
unavailable.

## 4. Indicators

Pixels are converted from sRGB (D65) to CIELAB.

| Indicator | Measurement | Bands (Less / Some / More) |
|---|---|---|
| Colour variation | P90 of ΔE between small blocks (≈1/10 of region side) and the region mean, with ΔL* weighted 0.5 to reduce curvature shading; median across regions | < 4 / < 8 / ≥ 8 |
| Redness-leaning difference | P90 of block a* rise above region mean; median across regions | < 3 / < 6 / ≥ 6 |
| Spot-like contrast | share of pixels whose 3×3-smoothed L* is > 5 below a local mean (radius ≈ 1/8 of region side) | < 1.5 % / < 4 % / ≥ 4 % |

Bands are relative descriptions of one photo, not severity grades. The raw value is shown with an
"uncalibrated" label so nothing is hidden.

**Redness-leaning suppression.** This measure is sensitive to light colour, white balance and skin
tone. It is reported only when the measured face L* is between 40 and 85 **and** both cheeks were
measured **and** their values agree (difference ≤ max(2, 60 % of the larger)). Otherwise it is shown
as "Not reported" with the reason.

Wording is deliberately descriptive ("visible colour variation", "spot-like contrast"). No
diagnostic terms (acne, pigmentation disorder, rosacea, inflammation) and no confidence percentages
appear anywhere.

## 5. Recommendation rules (`rules-1.0`)

- Driven by self-reported answers only. The photo result never changes the routine.
- Default: AM gentle cleanser → moisturiser → broad-spectrum SPF 30+; PM gentle cleanser → moisturiser.
- Standard length adds an AM hydrating serum and, unless "often reacts", an optional PM niacinamide serum.
- Fragrance is excluded if the user asks for fragrance-free **or** reports any sensitivity.
- "Active" categories are excluded for users whose skin often reacts.
- Every routine carries patch-test, one-product-at-a-time, stop-if-irritated and clinician-referral cautions.
- Only generic product categories are shown; no brands, because current brand formulations are not verified.

## 6. Ingredient source notes

Each catalogue entry carries a source note stating it is a prototype summary of general cosmetic
function, not clinician-reviewed, to be checked against the product's INCI list and an authoritative
reference such as the European Commission CosIng database. Entries flagged `isSample` are
illustrative items (e.g. scented products) included only to demonstrate filtering.

## 7. Limitations

- Thresholds are uncalibrated and have not been evaluated on any dataset.
- Results depend heavily on lighting, white balance, exposure, camera processing (beauty modes,
  HDR, sharpening), make-up, distance and angle. Repeat photos can disagree.
- Behaviour across skin tones is **unknown**. Colour-based measures in particular can behave
  differently on deeper or lighter skin and under coloured light. Small informal tests cannot
  establish fairness.
- ML Kit landmark accuracy varies with pose, occlusion and image quality.
- The app cannot detect or rule out any skin condition. Users are directed to a clinician for
  persistent, changing, painful or worrying findings.
