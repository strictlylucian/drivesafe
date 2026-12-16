# DriveSafe

Independent preparation for the Great Britain category B car test. DVLA deals with licences and DVSA runs the tests. Northern Ireland has separate arrangements.

## Run locally

Use Node 22.17 or newer with npm. Run `npm ci`, then `npm run dev`. Follow the local URL printed by Vite. `npm test` runs the Node tests and `npm run build` produces a static site in `dist`. Serve that directory over HTTP. The 3D exercises need WebGL 2.

## GitHub Pages

[Open DriveSafe](https://strictlylucian.github.io/drivesafe/). Pushes to `main` run the tests, build the site and deploy only `dist` through [GitHub Actions](https://github.com/strictlylucian/drivesafe/actions/workflows/pages.yml). You can also run the workflow manually on `main`. The repository uses GitHub Actions as its Pages publishing source. Relative asset URLs and hash navigation support the project subdirectory.

Answers, saved questions, checklist items and results are stored in local storage under `drivesafe-v1`. Changing browser, origin or device creates a separate history. Active attempts are held in memory.

## Revision tools

Select a dotted abbreviation for its meaning. Search the question bank by subject or by a reference such as **Rule H2** or **Annex 7**. References identify the relevant Highway Code context. Specialist guidance is linked separately where the Code does not give the full answer. The road sign guide follows the five official sections and supports quizzes by category.

Practice saves an answer immediately. Mocks save answers only on submission or expiry and hide hints and rule links during the test. **My mistakes** keeps the latest wrong choice for each question until a correct retry. Older progress only recorded a correctness flag, so earlier mistakes have no stored choice.

When adding questions, keep the IDs and ordering stable. Add a matching reference and hint row in `driverNotes.js` or `roadNotes.js` at the same topic index. Picture and distance questions use `signNotes.js` and `references.js`.

## Practice model

The 400 original exercises include image questions using Department for Transport sign images and three questions tied to a short rendered sequence. The bank is finite. It has no connection to the live question database. Each mock draws from all 14 topics, includes five picture questions and ends with the same three-question video case. DVSA does not publish the exact distribution used here.

The hazard mock uses 14 original road sequences in random order. One has two events. The demonstration is separate from scoring. Each event has a start time in `src/road/scenarios.js` shared by the actor motion and scoring logic. The event length in `src/road/motion.js` is an author estimate. Five equal bands award 5 through 1 points. The highest valid response counts for each event. A burst of seven clicks in under 1.65 seconds or five nearly identical consecutive intervals disqualifies the clip in this practice model. These thresholds are independent approximations. A flag records the time represented by the scene on screen. Pausing and scrubbing are available during review, after submission. There is no in-test replay for hazard clips.

Road positions are in metres and speeds are in metres per second. The camera travels on the left. Scripts model an attentive driver reacting, slowing, waiting or following. They are simplified teaching scenes and have not been calibrated against licensed footage. A practice score does not predict a DVSA result.

## References and maintenance

Guidance checked on 16 December 2026. This is a static content snapshot. Before publishing an update, check the sources below and review the bank, practical copy, assessment rules and on-screen date together. Preserve question IDs when revising content since local progress refers to them.

- [Multiple choice](https://www.gov.uk/theory-test/multiple-choice-questions), [hazard perception](https://www.gov.uk/theory-test/hazard-perception-test), [pass marks](https://www.gov.uk/theory-test/pass-mark-and-result) and [official free clips](https://www.safedrivingforlife.info/free-practice-tests/hazard-perception-test/)
- [The Highway Code](https://www.gov.uk/guidance/the-highway-code), [traffic signs](https://www.gov.uk/guidance/the-highway-code/traffic-signs) and [reproduction terms](https://www.gov.uk/guidance/traffic-sign-images)
- [Practical format](https://www.gov.uk/driving-test/what-happens-during-test), [documents](https://www.gov.uk/driving-test/what-to-take), [car requirements](https://www.gov.uk/driving-test/using-your-own-car), [vehicle checks](https://www.gov.uk/government/publications/car-show-me-tell-me-vehicle-safety-questions/car-show-me-tell-me-vehicle-safety-questions), [booking changes](https://www.gov.uk/guidance/changes-to-driving-test-booking-rules-in-2026)
- [CPR and AED content](https://www.gov.uk/government/news/new-theory-test-questions-aim-to-boost-cardiac-arrest-survival-rate) and [Resuscitation Council UK adult basic life support](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines)

Traffic sign images © Crown copyright. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). The [DVSA revision material licence](https://www.gov.uk/guidance/make-and-sell-driving-theory-test-revision-products) is separate. No DVSA revision questions or videos are redistributed. The official practice links open external sites and scores from those sites are not imported.

[VoltAgent’s Uber-inspired DESIGN.md](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/uber/DESIGN.md) is included with its MIT licence in DESIGN-LICENSE. DriveSafe adapts its typography hierarchy, neutral controls and transport illustrations with local DM Sans and original illustrations.
