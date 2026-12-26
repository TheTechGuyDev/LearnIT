# How to write a module

Each file `content/mNN.js` calls `M(NN, { t, lessons, theory, project, final? })`. `final` is the level project and belongs in the last module of a level.
Run `node tools/build.js NN` to check it (`V=1` prints every formula result). Order of work: write, check, record (`tools/voice.py`), build again, test.

**Lesson:** `{ t, goal, body: [[heading, text]], steps: [], mistake, quiz: [10 x [question, right, wrong, wrong, wrong, why]], practice | file, video }`
Text uses `**bold**`, backticks for code, blank lines between blocks, `- ` and `1. ` lists, and ``` blocks.

**Sheet practice** (also project, final): `{ intro, data: 'Item,Cost|Rent,500', cols, rows, fill: 1 (2 adds Copy right), fmtbar, sort, names: {Rate:'F1'}, fmt: {B2:'$'}, tasks: [{ q, c, eq, use, hint, c2, eq2, is, fmt, free }] }`
`free` allows a formula without cell addresses. Dates are written 2027-04-03.
**SQL practice:** `{ intro, db: 'shop' | 'app', tables: [], setup, tasks: [{ q, sql, hint, use, probe }] }`. `probe` is a query that shows the change made by INSERT, UPDATE and so on.
**Checklist:** `{ t, intro, todo: [], file }`. **File:** `{ n: 'name.csv', rows: [[...]] or () => rows }`.

**Video:** `{ data, cols, rows, nf: { B: '$', C2: '%' }, names, rib, db, setup, steps }`. 26 to 30 steps and 480 to 600 spoken words, so it lasts 3 to 4 minutes. Formula and query results are worked out for you.
- `T(say, big, sub, bg)` title, `C(say, heading, ...cards)`, `Q(say, heading, ...cards)` a pause to think, `B(say, heading, [[label, number]])`
- `S(say, { type: ['B4', '=SUM(B2:B3)'], set, reset: 'A,B|1,2', sel, mark, down: 'D2:D5', hi: 'colB|row3|bar|name|tabs|handle', press: 'Data', note, panel: { t, items, on } })`
- `X(say, code, 1)` runs the SQL and shows the result (`n` rows). `X(say, code, table)` shows a given table, `D(say, heading, table, [highlighted rows])` a table alone
- `G(say, heading, { type: 'cols|line|pie|scatter', l: [], v: [], v2, names, hl, fit, x, y })`
- `H('Section', step)` starts a named section.
`say` is spoken: write numbers and symbols in words, but function names and cell addresses as they are (SUMIFS, B2).
