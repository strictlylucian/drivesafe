# DriveSafe

Independent preparation for the Great Britain category B car test. DVLA deals with licences and DVSA runs the tests. Northern Ireland has separate arrangements.

## Run locally

Use Node 22.17 or newer with npm. Run `npm ci`, then `npm run dev`. Follow the local URL printed by Vite. `npm test` runs the Node tests and `npm run build` produces a static site in `dist`. Serve that directory over HTTP with byte range support. Learners need a browser that plays H.264 MP4 video.

## GitHub Pages

[Open DriveSafe](https://strictlylucian.github.io/drivesafe/). Pushes to `main` run the tests, build the site and deploy only `dist` through [GitHub Actions](https://github.com/strictlylucian/drivesafe/actions/workflows/pages.yml). You can also run the workflow manually on `main`. The repository uses GitHub Actions as its Pages publishing source. Relative asset URLs and hash navigation support the project subdirectory.

Answers, saved questions, checklist items and results are stored in local storage under `drivesafe-v1`. Changing browser, origin or device creates a separate history. Active attempts are held in memory.

## Mind maps

Choose **Maps → New map** to start a separate map. **Maps** lets you search, open, rename or delete saved maps. Returning to Mind maps opens your most recently used map. **Map options → Duplicate map** copies the entire map, including its nested canvases, shortcuts and images. Each copy is independent. Bubble searches and shortcuts stay within the current map.

[Open the map](https://strictlylucian.github.io/drivesafe/#map) to edit the driving test example or choose **Start blank**. Use the bottom toolbar to add bubbles, text and images. You can also paste or drop an image. Drag items to arrange them. Choose **Link** and tap two items in order, or drag between their connection points. Click a link to label or delete it. The three dots on each item open its editor.

Clicking a bubble opens its own canvas. The same bubble sits at the centre, and new items there link to it automatically. Use the back arrow to retrace your visit or the breadcrumbs to follow the original parent path. Parentage is independent of connections. Repeated links, reverse links and cycles are allowed. Undo and redo apply to edits on the current canvas.

Choose **Existing** in the bottom toolbar to find a bubble from another canvas by name. Its shortcut opens the original canvas and reflects changes to the original name, colour and icon. To connect from a specific item, choose **Link**, select that item, then choose **Existing**. Moving or removing the shortcut only affects this canvas. Deleting the original removes its contents, shortcuts and related links everywhere.

The editor bundles React Flow and idb locally. It saves maps, including images, in IndexedDB under `drivesafe-mind-map`. No account or cloud sync is involved. Browser storage limits apply. Before clearing site data or switching browsers, choose **Map options → Export map** for each map you want to keep. The JSON file includes all nested canvases and images. **Import map** opens the backup as a separate map and lets you choose its name.

## Revision tools

Select a dotted abbreviation for its meaning. Search the question bank by subject or by a reference such as **Rule H2** or **Annex 7**. References identify the relevant Highway Code context. Specialist guidance is linked separately where the Code does not give the full answer. The road sign guide follows the five official sections and supports quizzes by category.

Practice saves an answer immediately. Mocks save answers only on submission or expiry and hide hints and rule links during the test. **My mistakes** keeps the latest wrong choice for each question until a correct retry. Older progress only recorded a correctness flag, so earlier mistakes have no stored choice.

Tap anywhere on an answer to choose it. Dotted abbreviations open their definitions without selecting an answer. Quick quizzes, sign quizzes and mocks give new questions and timed omissions 1.5 times the draw weight of previously answered questions. Topic practice applies the same weighting within its existing priority group of new and missed questions. Each draw is without replacement, and the mock keeps its topic and picture quotas.

When adding questions, keep the IDs and ordering stable. Add a matching reference and hint row in `driverNotes.js` or `roadNotes.js` at the same topic index. Picture and distance questions use `signNotes.js` and `references.js`.

## Practice model

The 400 original exercises include image questions using Department for Transport sign images and three questions tied to a short rendered sequence. The bank is finite. It has no connection to the live question database. Each mock draws from all 14 topics, includes five picture questions and ends with the same three-question video case. DVSA does not publish the exact distribution used here.

The hazard mock uses 14 original road sequences in random order. One has two events. The demonstration is separate from scoring. Each event has a start time in `src/road/scenarios.js` shared by the actor motion and scoring logic. The event length in `src/road/motion.js` is an author estimate. Five equal bands award 5 through 1 points. The highest valid response counts for each event. A burst of seven clicks in under 1.65 seconds or five nearly identical consecutive intervals disqualifies the clip in this practice model. These thresholds are independent approximations. A flag records the time represented by the scene on screen. Pausing and scrubbing are available during review, after submission. There is no in-test replay for hazard clips.

Road positions are in metres and speeds are in metres per second. The camera travels on the left. Scripts model an attentive driver reacting, slowing, waiting or following. They are simplified teaching scenes and have not been calibrated against licensed footage. A practice score does not predict a DVSA result.

## Driving scenes

Each clip has a route in `src/road/routes.js`. Keep its index aligned with `scenarios.js`. Road width, horizontal and vertical curves, junctions, weather and lighting vary by route. The camera uses a 16:9 frame, a 40° vertical field of view and a 1.28 m eye height. Those values are design choices. [DVSA’s published examples](https://www.gov.uk/government/news/hazard-perception-test-now-features-more-weather-conditions) informed the selection of conditions. The simulations illustrate visibility and driver response. They do not model tyre grip or calculate safe stopping distances.

The player loads one 720p video at a time from `public/clips/`. The hazard page displays the sizes of the current release, including the 16-second tutorial. Each video URL includes a hash so updated clips have a new cache key. The videos contain the animated road, weather, lights and actors. Windscreen wipers, flags, scoring and review controls follow the media clock. Model files are used during rendering only.

- [Casual Walker v1 by tevy](https://tevy.dev/models/casual-walker) supplies the [LOD1 rig](https://tevy.dev/models/casual-walker/v1/lod1.glb) in `walker.glb`. The scene uses idle and walk clips, changes clothing colours and adapts the gait for running. The crossing pedestrian is approximately 1.76 m tall.
- [Kenney Car Kit 3.1](https://kenney.nl/assets/car-kit) supplies the vehicle proxies for the motion export. The final Eevee renders use detailed tevy models. `src/road/cast.js` sizes each vehicle to a representative envelope, keeps the tyres round, changes materials and adds wheel motion, steering and lights. These stylised vehicles approximate their classes.
- [tevy](https://tevy.dev/) supplies the environmental models and tiled materials. See [scenery credits](SCENERY.md) for source versions and licences. All third-party models and scenery textures used here are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). DriveSafe builds the animated cyclist procedurally and adds stride poses to the Mint deer and sheep meshes in Blender. Three.js supplies the local geometry and texture decoders.

### Regenerate a production clip

Use the [Blender production instructions](tools/blender/README.md) to export the motion, build the editable projects and render the videos. Set the FFMPEG environment variable to the full executable path. After reviewing the web encodes, copy the approved files from `output/production/web/` to `public/clips/`. Run `node tools/clip-index.mjs`, `npm test` and `npm run build`. Commit the videos, index and source together for the Pages deployment.

### Three.js motion preview

The prototype renderer uses simpler proxy geometry. Keep its outputs separate from the released Eevee videos.

1. Run `npm run dev` and open `/tools/render.html` on the local Vite server in a Chromium browser with WebGL 2, WebCodecs and H.264 encoding. Select the scene and click **Render and download**. The renderer samples 25 frames per simulated second. Keep the downloaded name.
2. Run `node tools/package-clip.mjs path/to/drive-0.h264` with FFmpeg on the path or set the `FFMPEG` environment variable to its executable. This command replaces the matching public MP4 without re-encoding, so run it in a scratch checkout for preview work. Multiple inputs are supported. The tutorial uses `tutorial.h264`.
3. Repeat for each affected scene, including the tutorial if the first route changed.

To check a changed scene, inspect the approach, first movement and end of the scoring window, then scrub backwards to confirm the same pose. Check a narrow landscape viewport and a desktop viewport. The test suite also checks sight angles, side road placement, animation data and wheel travel.

## References and maintenance

Guidance checked on 16 December 2026. This is a static content snapshot. Before publishing an update, check the sources below and review the bank, practical copy, assessment rules and on-screen date together. Preserve question IDs when revising content since local progress refers to them.

- [Multiple choice](https://www.gov.uk/theory-test/multiple-choice-questions), [hazard perception](https://www.gov.uk/theory-test/hazard-perception-test), [pass marks](https://www.gov.uk/theory-test/pass-mark-and-result) and [official free clips](https://www.safedrivingforlife.info/free-practice-tests/hazard-perception-test/)
- [The Highway Code](https://www.gov.uk/guidance/the-highway-code), [traffic signs](https://www.gov.uk/guidance/the-highway-code/traffic-signs) and [reproduction terms](https://www.gov.uk/guidance/traffic-sign-images)
- [Practical format](https://www.gov.uk/driving-test/what-happens-during-test), [documents](https://www.gov.uk/driving-test/what-to-take), [car requirements](https://www.gov.uk/driving-test/using-your-own-car), [vehicle checks](https://www.gov.uk/government/publications/car-show-me-tell-me-vehicle-safety-questions/car-show-me-tell-me-vehicle-safety-questions), [booking changes](https://www.gov.uk/guidance/changes-to-driving-test-booking-rules-in-2026)
- [CPR and AED content](https://www.gov.uk/government/news/new-theory-test-questions-aim-to-boost-cardiac-arrest-survival-rate) and [Resuscitation Council UK adult basic life support](https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/adult-basic-life-support-guidelines)

Traffic sign images © Crown copyright. Contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/). The [DVSA revision material licence](https://www.gov.uk/guidance/make-and-sell-driving-theory-test-revision-products) is separate. No DVSA revision questions or videos are redistributed. The official practice links open external sites and scores from those sites are not imported.

[VoltAgent’s Uber-inspired DESIGN.md](https://github.com/VoltAgent/awesome-design-md/blob/main/design-md/uber/DESIGN.md) is included with its MIT licence in DESIGN-LICENSE. DriveSafe adapts its typography hierarchy, neutral controls and transport illustrations with local DM Sans and original illustrations.
