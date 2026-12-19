# HEAT curriculum release — 19 December 2026

The public course teaches awareness, experience-based judgement and practical personal skills for travel, study, business trips, living abroad and field activities. Organisational support is optional; methods include solo travellers and people using a trusted contact, accommodation staff or local assistance. The course is not specific to mining.

## Learning design

- Ten topic modules, each containing eight skill units; a separate integrated exercise module retains route `11`.
- Every skill has an explanation, a worked situation with action and rationale, and a distinct task to practise.
- Each topic has a practical exercise, four observable assessment criteria and an editable action card.
- Suggested blended delivery totals 30 hours: 10 self-study, 12 guided practice, 3 module checks and 5 integrated exercises. This is a proposed delivery schedule, not measured browser seat time.
- Practical criteria use not observed / prompted / independent performance. Instructors record context, evidence and date. First-aid practical instruction requires appropriately qualified instructors and training equipment.
- Scenarios use fictional details. Public storage is browser-local, versioned, and optional. No personal exercise notes are sent to a server by this feature.

## Assessment

The bilingual bank has 200 aligned records: 100 scenario decisions, 50 sequencing exercises and 50 separate transfer questions. Each topic supplies 15 practice questions and five integrated questions. The 50 transfer items use plausible competing actions, including delayed verification, incomplete handovers and applying an earlier decision after conditions change. Question and option presentation are shuffled; scoring uses the underlying option identity. Every question links to a taught skill and includes an explanation.

Knowledge self-assessment requires 80% overall and 60% in every topic (3/5). The UI keeps knowledge results distinct from observed practical competence. It does not issue an accredited certificate or claim third-party course accreditation. Existing external quiz links in the learning content are replaced by integrated practice on the main site; the separate quiz subdomain is not modified by this release.

## Integration

`assets/heat-course.mjs` supplies the overview, searchable module directory, skill units, local progress, action cards, assessments, feedback and printing. Existing bilingual course URLs and legacy source IDs remain intact. Language switching retains assessment mode and skill anchors. Versioned renderer and course JSON filenames are generated with the main build to prevent mixed releases.

## Validation

- `node scripts/test-heat-course.mjs`: schema, bilingual mappings, complete coverage, grading boundaries, per-topic minimums, incomplete submissions, attempt restoration, question selection, escaping and linked skill IDs.
- `node scripts/test-heat-tables.mjs`: all 22 bilingual module tables and the existing safe table parser.
- `node scripts/test-heat-dom.mjs` with jsdom 26.1.0: no browser/network simulation of search, local progress and notes, language continuity, print preparation, incomplete-submit guard, grading, feedback, review, retake, storage failure and full application boot. Set `HEAT_TEST_MODULE_ROOT` to a directory with jsdom installed, or install it in the repository's test environment.
- Existing CI browser table checks updated for the new observable-criteria tables. These checks are separate from editorial acceptance and do not certify real-world performance.

## Technical and editorial references

References and verified URLs are included in both course JSON files. They cover ISO's travel-risk management overview, GISF practical learning, ProtectUK civilian response, CISA suspicious items, Red Cross first response, CDC environmental hazards, Safe Korea crowd guidance, WHO psychological first aid and FCDO detention assistance. The latter is nationality-specific; learners use their own applicable consular service. Examples, drills and questions are original course material. No external endorsement or standards certification is asserted.

Future changes should update the course version, preserve aligned question IDs and review the question-to-skill mapping before publication. Reassess practical content when source guidance, local conditions or equipment changes.
