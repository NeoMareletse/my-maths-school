# My Maths School

A personal roadmap for the South African Grade 12 CAPS Mathematics rewrite. All eight diagnostic topics link to lessons with worked examples. Match the lesson topic to the diagnostic topic exactly. Use optional `concept` and `example` fields for explanations and worked examples, following the escaped KaTeX delimiters in the existing lessons.

## Run locally

From the repository root, run `python3 -m http.server 8000 --bind 127.0.0.1` (on Windows use `py` in place of `python3`). Visit http://127.0.0.1:8000/ and select a linked topic. Press Ctrl+C to stop.

Opening HTML directly from disk can block the fetch request for lesson data. Any static HTTP server works. No build or package installation is needed.

## Add a lesson

1. Copy an object in `data/lessons.json` into the same array. Separate objects with commas and omit the final trailing comma.
2. Give it a unique lowercase, hyphenated `id`, for example `fractions`. Edit `phase`, `topic`, `title` and the strings in `learningGoals`.
3. Leave `videoUrl` empty or set it to a relative path such as `media/fractions.mp4`. Leave `resourceLinks` empty or add entries such as `{"label":"Worksheet","url":"resources/fractions.pdf"}`. Paths are relative to lesson.html. Keep `questions` as `[]` in version 1.
4. In the appropriate phase of `index.html`, replace the plain topic or add a list item such as `<li><a href="lesson.html?id=fractions">Fractions</a></li>`. Match the ID exactly.
5. Reload the roadmap and check the new link and goals.
