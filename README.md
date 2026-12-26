# LearnIT

A free learning app. The first module is Excel: Getting started. SQL and Data Analysis are outlined.

Live site: https://thetechguydev.github.io/LearnIT/

It is a static site with no build step. Each push to `main` deploys it to GitHub Pages.

- `lessons.js`: written lessons, quizzes (10 questions each), practicals, theory and YouTube sections
- `videos.js`: scripts for the animated videos. Index 0 is the welcome video
- `player.js`: draws the animated lessons in time with `audio/` and `timing.js`
- `sheet.js`: the practice spreadsheet, its formula engine and answer checking
- `app.js`: screens, routing, progress (saved in the browser) and the certificate
- `tools/serve.js`: local server. `tools/test.js`: full browser test. `tools/voice.py` and `tools/lexicon.py`: narration (Kokoro voice through sherpa-onnx)

A lesson unlocks when the quiz before it is passed with 8 out of 10. Change `PASS` in `app.js` to adjust that.

If you change a `say` line in `videos.js`, record that video again with `tools/voice.py`, then run `tools/timing.js`. YouTube videos belong to their channels and play through YouTube's own player.
