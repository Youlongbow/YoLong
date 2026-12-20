# HEAT teaching revision — 21 December 2026

Release: `2026-12-21.1`. This release completes a bilingual teaching sample for module 01 and updates the shared learning interaction. Modules 02–11 retain their existing subject explanations and facilitator exercises; they have not been rebuilt to the sample's instructional depth.

## Completed

- Remove the repeated independent task and self-declared “studied” checkbox from all 80 units, including the progress counter and task text in source bodies.
- Remove the unvalidated 30-hour course claim from the public introduction. Record actual delivery time when the selected teaching, discussion and practice are delivered.
- Module 01 provides three evolving scenes, nine evidence documents, a location schematic, spoken-message demonstrations and six decisions with feedback for every option. Two decisions accept more than one justified choice. The teaching states which alternative the subsequent demonstration follows.
- Expand all eight module-01 method explanations, retain stable skill anchors, and provide an immediately useful takeaway card. Supplies, diagrams and booking messages are provided within the lesson; learners need no partner or invented personal itinerary.
- Put facilitator notes and optional personal reference records in separate disclosures. Ordinary learners can complete the guided case independently.
- Replace module 01's 20 questions (15 practice, five assessment), including five rigid sequence items, with condition-based questions. Independent tasks can be performed in parallel. The overall bilingual bank remains 200 questions: 105 scenario practice questions, 45 sequence practice questions and 50 transfer assessment questions.
- All practice modules now offer per-question explanations before the end-of-round summary. Changing a choice clears stale feedback. Assessment explanations remain hidden until submission.
- Persist scene choices and the current chapter locally across language changes. A reset clears only the sample's choices. These are navigation and reflection records, not a claim of competence.

## Validation and limits

Schema and DOM checks cover bilingual alignment, removed homework/checklists, complete evidence and feedback, multiple supported choices, corrupt stored state, local storage failure, changing an answer, practice/assessment separation, printing and application boot. The existing live HEAT workflow checks the public bilingual course, guided choices, state restoration and mobile layout after deployment.

Automated tests establish software behaviour and content structure. They do not establish learning effectiveness. The sample needs representative learner trials to check comprehension, points requiring prompting, decisions in a new scenario and retention. Remaining modules should use teaching media appropriate to each skill rather than mechanically copying this sample's layout. Practical medical skills retain qualified instruction and supervised practice.
