function createSeededRandom(seed) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DIRECTIONS = [
  [0, 1],   // Right
  [0, -1],  // Left
  [1, 0],   // Down
  [-1, 0],  // Up
  [1, 1],   // Down-Right
  [1, -1],  // Down-Left
  [-1, 1],  // Up-Right
  [-1, -1]  // Up-Left
];

// Directions that read left-to-right, top-to-bottom or diagonally down-right.
// Words listed as "forward only" in db.json are placed only in these directions,
// so a word like GOD can never be hidden backwards as DOG.
const FORWARD_DIRECTIONS = [
  [0, 1],   // Right
  [1, 0],   // Down
  [1, 1]    // Down-Right
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function placeWords(normalizedWords, size, rand) {
  const grid = Array.from({ length: size }, () => Array(size).fill(''));
  const placements = [];

  for (const wordObj of normalizedWords) {
    const word = wordObj.clean;
    let placed = false;
    // Fisher-Yates shuffle: the same seed always gives the same order.
    // (sort() with a random comparison does not guarantee that.)
    const shuffledDirs = [...(wordObj.forwardOnly ? FORWARD_DIRECTIONS : DIRECTIONS)];
    for (let i = shuffledDirs.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [shuffledDirs[i], shuffledDirs[j]] = [shuffledDirs[j], shuffledDirs[i]];
    }

    for (let attempt = 0; attempt < 250 && !placed; attempt++) {
      const [dr, dc] = shuffledDirs[attempt % shuffledDirs.length];
      const startR = Math.floor(rand() * size);
      const startC = Math.floor(rand() * size);

      const endR = startR + dr * (word.length - 1);
      const endC = startC + dc * (word.length - 1);

      if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;

      let canPlace = true;
      for (let i = 0; i < word.length; i++) {
        const r = startR + dr * i;
        const c = startC + dc * i;
        if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
          canPlace = false;
          break;
        }
      }

      if (canPlace) {
        const coords = [];
        for (let i = 0; i < word.length; i++) {
          const r = startR + dr * i;
          const c = startC + dc * i;
          grid[r][c] = word[i];
          coords.push({ r, c });
        }
        placements.push({
          display: wordObj.display,
          clean: word,
          coords
        });
        placed = true;
      }
    }
  }

  return { grid, placements };
}

// Every place `target` is spelled in the grid, in any of the 8 directions.
// Cells that are still empty ('') never match.
function findOccurrences(grid, target) {
  const size = grid.length;
  const found = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      for (const [dr, dc] of DIRECTIONS) {
        const endR = r + dr * (target.length - 1);
        const endC = c + dc * (target.length - 1);
        if (endR < 0 || endR >= size || endC < 0 || endC >= size) continue;
        const coords = [];
        let match = true;
        for (let i = 0; i < target.length; i++) {
          const rr = r + dr * i;
          const cc = c + dc * i;
          if (grid[rr][cc] !== target[i]) { match = false; break; }
          coords.push({ r: rr, c: cc });
        }
        if (match) found.push(coords);
      }
    }
  }
  return found;
}

function cleanWord(raw) {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase();
}

// minSize is the smallest grid; it grows to fit the longest word.
// forwardOnlyWords lists words that must always read forward (never reversed).
export function buildPuzzleGrid(puzzleId, words, minSize = 15, seedValue = null, forwardOnlyWords = []) {
  const effectiveSeed = seedValue ?? puzzleId * 9973;
  const rand = createSeededRandom(effectiveSeed);

  const forwardOnlySet = new Set(forwardOnlyWords.map(cleanWord));
  const normalizedWords = words
    .map((raw) => {
      const clean = cleanWord(raw);
      return { display: raw, clean, forwardOnly: forwardOnlySet.has(clean) };
    })
    .sort((a, b) => b.clean.length - a.clean.length);

  const size = Math.max(minSize, ...normalizedWords.map((w) => w.clean.length));
  let grid;
  let placements;

  // Strings we never want to appear by accident, e.g. DOG when GOD is a word
  const forbidden = normalizedWords
    .filter((w) => w.forwardOnly)
    .map((w) => [...w.clean].reverse().join(''))
    .filter((s) => !normalizedWords.some((w) => w.clean === s));

  // A forbidden string is fine where it is just a real word read the other way
  // round (DOG over the very cells that hold GOD), so those spots are ignored.
  const accidental = (s) =>
    findOccurrences(grid, s).filter((coords) => {
      const key = coords.map(({ r, c }) => `${r},${c}`).sort().join('|');
      return !placements.some(
        (p) => p.coords.map(({ r, c }) => `${r},${c}`).sort().join('|') === key
      );
    });

  // Start the grid again until every word has been placed (and the placed
  // words don't already spell a forbidden string by accident)
  for (let build = 0; build < 500; build++) {
    ({ grid, placements } = placeWords(normalizedWords, size, rand));
    if (
      placements.length === normalizedWords.length &&
      forbidden.every((s) => accidental(s).length === 0)
    ) {
      break;
    }
  }

  const isPlaced = Array.from({ length: size }, () => Array(size).fill(false));
  for (const p of placements) for (const { r, c } of p.coords) isPlaced[r][c] = true;

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = ALPHABET[Math.floor(rand() * ALPHABET.length)];
      }
    }
  }

  // Re-roll filler letters until no forbidden string (such as DOG) appears
  for (let pass = 0; pass < 200; pass++) {
    const offenders = forbidden.flatMap((s) => accidental(s));
    if (offenders.length === 0) break;
    for (const coords of offenders) {
      const filler = coords.filter(({ r, c }) => !isPlaced[r][c]);
      if (filler.length === 0) continue;
      const { r, c } = filler[Math.floor(rand() * filler.length)];
      grid[r][c] = ALPHABET[Math.floor(rand() * ALPHABET.length)];
    }
  }

  return { size, grid, placements };
}
