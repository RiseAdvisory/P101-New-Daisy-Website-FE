# Video tutorial test fixture

`explainers/` is a cut-down copy of the Explainers repo (`RiseAdvisory/Daisy-System-Explainers`, branch `automation/nightly`, 7 December 2026), in the same folder layout, for the tests of `scripts/sync-video-tutorials.mjs` and the course pages:

- `courses/onboarding-receptionist`: `course.yaml` and every chapter storyboard as they are. `video.yaml` keeps only the joined take (its length and chapter starts) and adds a **made-up** `published` block, because no course was published yet.
- `courses/onboarding-staff`: `course.yaml` as it is, and a `video.yaml` with no `published` block, so the sync leaves it out.
- `courses/basics`: the shared chapters, as they are.
- `videos/`: two short videos the receptionist course reuses (`create-an-appointment`, and `go-to-another-day-on-your-calendar` through a basics chapter), with `video.yaml` cut to the published take.
- `youtube.yaml`: the two topics the fixture uses.

Every narration line is copied word for word. Never edit a `say` line here to make a test pass.
