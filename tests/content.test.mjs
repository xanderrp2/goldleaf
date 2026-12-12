import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { clues, items, LEGACY_CLUE_COUNT } from "../catalog.js";
import { GoldleafGame, ROUND_COUNT, RETRY_PRICE } from "../game.js";
import { animals, animalSprite, BOX_PRICE } from "../meadow.js";

const localDay = (month, date) => new Date(2026, month - 1, date, 12);
const storage = saved => {
  let data = saved ? JSON.stringify(saved) : null;
  return { getItem: () => data, setItem: (_, value) => { data = value; } };
};
const makeGame = (now, store = null) => new GoldleafGame({ now, seed: 92, storage: store });
const scratch = (game, i) => {
  assert.ok(game.beginScratch(i));
  assert.ok(game.finishScratch(i));
};

test("launch serves 31 fresh five-question tickets on consecutive local dates", () => {
  const first = LEGACY_CLUE_COUNT / ROUND_COUNT;
  const seen = new Set(clues.slice(0, LEGACY_CLUE_COUNT).map(clue => clue.question));
  assert.equal(seen.size, LEGACY_CLUE_COUNT);
  for (let i = 0; i < 31; i++) {
    const game = makeGame(localDay(12, 14 + i));
    assert.equal(game.ticket.pack, first + i);
    assert.equal(game.freeBoard.length, 9);
    for (let j = 0; j < 3; j++) scratch(game, j);
    assert.ok(game.startPuzzle());
    for (let j = 0; j < ROUND_COUNT; j++) {
      const clue = game.currentClue;
      assert.ok(clue.question && !seen.has(clue.question), clue.question);
      seen.add(clue.question);
      assert.equal(game.silhouettes.length, 9);
      assert.equal(new Set(clue.options.map(option => option.relic)).size, 9);
      assert.deepEqual(clue.options.map(option => option.rarity),
        ["legendary", "rare", "uncommon", "common", "junk", "junk", "junk", "junk", "junk"]);
      for (const option of clue.options) {
        assert.ok(Object.hasOwn(items, option.relic), option.relic);
        assert.ok(option.explanation && !option.explanation.includes("undefined"));
      }
      scratch(game, game.silhouettes.findIndex(option => option.rarity === "legendary"));
      assert.ok(game.nextQuestion());
    }
    assert.equal(game.stage, "receipt");
    assert.equal(game.earned, 737);
  }
  assert.equal(seen.size, clues.length);
  assert.equal(makeGame(new Date(2027, 0, 14, 12)).ticket.pack, 0);
});

test("pre-launch tickets keep their original packs; old saves retain progress", () => {
  const now = localDay(12, 13);
  const legacy = makeGame(now);
  assert.equal(legacy.ticket.pack, (Date.parse("2026-12-13") / 86400000) % 8);
  scratch(legacy, 0);
  assert.ok(legacy.beginScratch(1));
  legacy.recordScratch(1, [5, 6]);
  const oldIds = ["rabbit", "fox", "duck", "frog", "cat", "hedgehog", "raccoon", "goose",
    "bad-news-bear", "good-news-gecko", "gnome"];
  const oldPrize = { relic: "key", rarity: "legendary", coins: 100 };
  const wallet = (animals.length - oldIds.length) * 500;
  const save = storage({ ...legacy.data, wallet, prizes: [oldPrize], animals: oldIds });
  const sameDay = makeGame(now, save);
  assert.deepEqual(sameDay.ticket, legacy.ticket);
  assert.equal(sameDay.vaultValue, 100);
  assert.equal(sameDay.wallet, wallet);
  assert.deepEqual(sameDay.meadow.map(animal => animal.id), oldIds);
  const nextDay = makeGame(localDay(12, 14), save);
  assert.equal(nextDay.ticket.pack, 8);
  assert.equal(nextDay.freeRemaining, 3);
  assert.equal(nextDay.vaultValue, 100);
  const drawn = [];
  while (nextDay.canOpenBox) drawn.push(nextDay.openAnimalBox().id);
  assert.equal(drawn.length, 7);
  assert.equal(new Set(drawn).size, 7);
  assert.ok(drawn.every(id => !oldIds.includes(id)));
  assert.equal(nextDay.wallet, 0);
  assert.equal(makeGame(localDay(12, 14), save).meadow.length, 18);
  assert.equal(BOX_PRICE, 500);
  assert.equal(RETRY_PRICE, 150);
});

test("animal sprites fit the Meadow and all new assets are available offline", () => {
  assert.equal(new Set(animals.map(animal => animal.id)).size, animals.length);
  assert.equal(new Set(animals.map(animal => animal.name)).size, animals.length);
  for (const animal of animals) {
    assert.ok(animal.pixels.length <= 15);
    assert.ok(animal.pixels.every(row => /^[.kwpoayblgdhsrjx]{16}$/.test(row)), animal.id);
    assert.match(animalSprite(animal), /<path /);
  }
  assert.match(readFileSync(new URL("../sw.js", import.meta.url), "utf8"), /"\.\/new-clues\.js"/);
});
