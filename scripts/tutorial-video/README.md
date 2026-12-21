# Tutorial video recorder

Records the tutorial screencast of the userscript
(Commons: `File:Source_Verifier_tutorial.webm`) from the real `main.js`
running on a live Wikipedia article in headless Chromium.

```bash
cd scripts/tutorial-video
CAPTURE=1 node record.js       # live take: fills the caches (~15-20 min, mostly the Verify All run)
node record.js                 # recording take: replays the cached answers, writes frames/ (~5 min)
RUN_SPEED=8 node encode.js     # frames -> source-verifier-tutorial.webm (VP9) and .mp4
```

- **Wikipedia is fetched from Node, once, and cached** (`wikicache.js`),
  with a descriptive user agent per Wikimedia's policy. Headless Chromium's
  own requests are answered "429 Too many requests"; don't change the
  browser's user agent to get around that.
- **The source proxy and the model are recorded and replayed**
  (`apicache.js`): the live take stores every answer, later takes replay
  them, so a retake doesn't spend shared Lift Wing capacity and shows the
  same real verdicts. The cache key leaves out the date in the verdict
  prompt, so a later day still replays. Delete `apicache/` to record fresh
  answers; the captions that describe a specific verdict (citations [14]
  and [5], the lead's "Grangemouth side" sentence) then need checking:
  the examples a tutorial shows have to be verdicts that are right.
- **Nothing is logged**: `/log` and `/feedback` to the Worker and
  Wikimedia's analytics beacons are answered locally.
- The caption bar, cursor and title cards are an overlay (`overlay.js`);
  the script under test is not modified. Scenes and captions are in
  `record.js`; `encode.js` speeds up the Verify All wait by `RUN_SPEED`.
- Frames come from the DevTools screencast at 1280x720 CSS px, device
  scale 1.5, so the output is a sharp 1920x1080.

Needs Playwright with its Chromium and `ffmpeg` (libvpx-vp9, libx264).
