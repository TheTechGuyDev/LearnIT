# LearnIT

A free learning app with three courses, Excel, SQL and Data Analysis, from beginner to advanced: 28 modules and 116 lessons. Every lesson has a narrated animated video, YouTube videos, written steps and a 10-question quiz. Most have practice in the app: a small spreadsheet or a real SQLite database. Modules end with theory questions and a practical, and each level ends with a project and a certificate.

Live site: https://thetechguydev.github.io/LearnIT/

It is a static site. Each push to `main` deploys it to GitHub Pages.

- `course.js`: the order of courses, levels and modules
- `content/mNN.js`: the lessons of module NN. `tools/AUTHORING.md` explains the format
- `content/tNN.js` and `index.js`: made by `node tools/build.js`, which also checks every formula, query, quiz and video script. Do not edit them by hand
- `media/yt.json`: YouTube videos for each lesson. `media/times.json`: when each sentence is spoken
- `app.js`: screens, routing and progress (saved in the browser)
- `cert.js`: draws the certificates and saves them as images (`signature.png` is the signature)
- `player.js`: draws the animated lessons in time with `audio/`
- `sheet.js` and `engine.js`: the practice spreadsheet and its formulas. `sqlpad.js` and `lib/`: SQL practice with sql.js
- `tools/serve.js`: local server. `tools/test.js`: browser tests. `tools/voice.py` and `tools/lexicon.py`: narration (Kokoro voice through sherpa-onnx)

A lesson unlocks when the quiz before it is passed with 8 out of 10. Change `PASS` in `app.js` to adjust that. The first lesson of each course is always open.

After changing a lesson, run `node tools/build.js`. If a spoken line changed, it asks for a new recording of that lesson. YouTube videos belong to their channels and play through YouTube's own player.
