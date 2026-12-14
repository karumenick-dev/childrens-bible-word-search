import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPuzzleGrid } from './gridGenerator.js';

test('buildPuzzleGrid places every normalized word and is deterministic for a given seed', () => {
  const words = ['Self-control', 'Good Samaritan', 'James - Zebedee'];
  const runA = buildPuzzleGrid(1, words, 15, 424242);
  const runB = buildPuzzleGrid(1, words, 15, 424242);

  assert.equal(runA.placements.length, words.length);
  assert.deepEqual(runA.grid, runB.grid);
  assert.deepEqual(runA.placements, runB.placements);

  for (const p of runA.placements) {
    const spelled = p.coords.map(({ r, c }) => runA.grid[r][c]).join('');
    assert.equal(spelled, p.clean);
  }
});

test('buildPuzzleGrid expands grid size when a word is longer than minSize', () => {
  const longWord = 'LLANFAIRPWLLGWYNGYLL'; // 20 letters
  const result = buildPuzzleGrid(2, [longWord], 15, 100);
  assert.ok(result.size >= longWord.length);
  assert.equal(result.placements.length, 1);
});

test('words listed as forward only are never placed backwards', () => {
  const words = ['Christ', 'God', 'King', 'Lamb', 'Lion', 'Messiah', 'Rabbi', 'Savior', 'Shepherd', 'Son'];
  const allowed = new Set(['0,1', '1,0', '1,1']); // right, down, down-right
  for (let seed = 1; seed <= 500; seed++) {
    const { grid, placements } = buildPuzzleGrid(15, words, 12, seed, ['God']);
    assert.equal(placements.length, words.length);
    const god = placements.find((p) => p.clean === 'GOD');
    assert.equal(god.coords.map(({ r, c }) => grid[r][c]).join(''), 'GOD');
    const dr = god.coords[1].r - god.coords[0].r;
    const dc = god.coords[1].c - god.coords[0].c;
    assert.ok(allowed.has(`${dr},${dc}`), `seed ${seed}: GOD runs ${dr},${dc}`);
  }
});

test('no accidental DOG anywhere: the only one is GOD itself read backwards', () => {
  const words = ['Christ', 'God', 'King', 'Lamb', 'Lion', 'Messiah', 'Rabbi', 'Savior', 'Shepherd', 'Son'];
  const dirs = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const countOf = (grid, target) => {
    const n = grid.length;
    let count = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) for (const [dr, dc] of dirs) {
      let ok = true;
      for (let i = 0; i < target.length && ok; i++) {
        const rr = r + dr * i, cc = c + dc * i;
        ok = rr >= 0 && rr < n && cc >= 0 && cc < n && grid[rr][cc] === target[i];
      }
      if (ok) count++;
    }
    return count;
  };
  for (let seed = 1; seed <= 1000; seed++) {
    const { grid } = buildPuzzleGrid(15, words, 12, seed, ['God']);
    assert.equal(countOf(grid, 'DOG'), 1, `seed ${seed}: an extra DOG appears in the grid`);
  }
});
