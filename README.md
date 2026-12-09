# Children's Bible Word Search — Interactive 3D Book Edition

An interactive web app that presents Bible word search puzzles for kids as a 3D book, based on the *Children's Bible Crossword* puzzle book. Built with plain HTML, CSS, and JavaScript (ES modules), with no build step.

## Features

- **25 puzzles in 4 categories:** Old Testament, Life of Jesus, Acts & Letters, and Spirit & Revelation, with category pills to filter them (or show `All`).
- **3D page turning:** Use the `PREVIOUS` / `NEXT` pills, the left and right arrow keys, or tap the left page (back) or the margins of the right page (forward).
- **Drag to highlight:** Works with a mouse, trackpad, or finger. Words can run horizontally, vertically, or diagonally, in either direction, on a grid of at least 12 × 12 that grows to fit long words.
- **Hints:** `😉 HINT` marks one letter of a word you haven't found and names the word.
- **Reshuffles:** Rearrange each puzzle's grid up to 10 times, and step back and forth between versions. Each version keeps its own found words.
- **Progress tracking:** A progress bar and word list show what you've found.
- **7 highlighter colours, 3 interface modes (Light, Dark, Sepia) and 4 page backgrounds.**
- **Responsive layout:** The book pages stack vertically on screens 860px wide or narrower.

## Saved Progress

Found words, their highlight colours, and your reshuffles are saved in the browser's `localStorage`. They stay on that browser and device.

## Running Locally

The app loads ES modules and fetches `db.json`, so it must be served over HTTP. With [Node.js](https://nodejs.org/) installed, run `npm start` in the project folder, or use the VS Code Live Server extension. Run the tests with `npm test`.

## Project Structure

| File | Purpose |
| --- | --- |
| `index.html` | Page layout and controls |
| `style.css` | Themes, book design, animations, and responsive layout |
| `main.js` | App state: navigation, word matching, hints and reshuffles |
| `ui.js` | Rendering and user interaction |
| `api.js` | Loads puzzle data and saves progress |
| `gridGenerator.js` | Builds each letter grid from a seed |
| `db.json` | Puzzle titles, categories and word lists |

## License

Copyright (c) 2026 karumenick-dev. All rights reserved. This is not open-source software: you may not copy, modify, or reuse the code without written permission. See [LICENSE](LICENSE).
