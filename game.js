import { clues, items, LEGACY_CLUE_COUNT } from "./catalog.js";
import { animals, BOX_PRICE } from "./meadow.js";

export const PICK_COUNT = 3;
export const BOARD_SIZE = 9;
export const ROUND_COUNT = 5;
export const RETRY_PRICE = 150;
export const rarityValues = { junk: 0, common: 1, uncommon: 10, rare: 20, legendary: 100 };
const rarityRanks = ["junk", "common", "uncommon", "rare", "legendary"];
const streakRates = [100, 120, 144, 173, 200];
const packCount = clues.length / ROUND_COUNT;
const legacyPackCount = LEGACY_CLUE_COUNT / ROUND_COUNT;
const newPackCount = packCount - legacyPackCount;
const launchDay = Date.parse("2026-12-14") / 86400000;
const mod = (value, size) => ((value % size) + size) % size;

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(values, next) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function randomSeed() {
  return crypto.getRandomValues(new Uint32Array(1))[0];
}

export function dateKey(now = new Date()) {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");
}

function dailyPack(key) {
  const day = Math.floor(Date.parse(key) / 86400000);
  const daysSinceLaunch = day - launchDay;
  if (daysSinceLaunch < 0) return mod(day, legacyPackCount);
  if (daysSinceLaunch < newPackCount) return legacyPackCount + daysSinceLaunch;
  return mod(daysSinceLaunch - newPackCount, packCount);
}

function newTicket(key, pack = dailyPack(key), replay = false, firstFree = null) {
  return { key, pack, replay, firstFree, study: true, free: [], startedPuzzle: false, answers: [], round: 0, dismissed: false, scratch: null };
}

function payout(relic, rarity, rate = 100) {
  return { relic, rarity, coins: Math.round(rarityValues[rarity] * rate / 100) };
}

function prizeKey(prize) {
  return [prize.relic, prize.rarity, prize.coins].join("-");
}

export function prizeName({ relic, rarity }) {
  const name = items[relic].name;
  if (rarity === "legendary" && relic === "key") return "Moonlit Key";
  const prefixes = { uncommon: "Copper ", rare: "Sapphire ", legendary: "Solstice " };
  return (prefixes[rarity] ?? "") + name;
}

function savedPrize(prize) {
  return prize && Object.hasOwn(items, prize.relic) && Object.hasOwn(rarityValues, prize.rarity) &&
    Number.isSafeInteger(prize.coins) && prize.coins >= 0;
}

function savedPicks(picks, maximum) {
  return Array.isArray(picks) && picks.length <= maximum && picks.every(pick =>
    Number.isInteger(pick?.index) && pick.index >= 0 && pick.index < BOARD_SIZE && savedPrize(pick.prize)
  );
}

function savedRetry(ticket) {
  const retry = ticket.retry;
  if (retry === undefined) return true; // Saves made before retries existed.
  return retry && ticket.round === ROUND_COUNT && !ticket.replay &&
    Number.isInteger(retry.round) && retry.round >= 0 && retry.round < ROUND_COUNT &&
    ticket.answers[retry.round]?.prize.rarity !== "legendary" &&
    typeof retry.closed === "boolean" && (!retry.closed || retry.pick !== null) &&
    (retry.pick === null || savedPicks([retry.pick], 1)) &&
    (retry.scratch === null || (
      retry.pick === null && Number.isInteger(retry.scratch?.index) &&
      retry.scratch.index >= 0 && retry.scratch.index < BOARD_SIZE && Array.isArray(retry.scratch.cells)
    ));
}

function playableSave(stored) {
  const ticket = stored?.ticket;
  return stored?.version === 1 && ticket && /^\d{4}-\d{2}-\d{2}$/.test(ticket.key) &&
    Number.isInteger(ticket.pack) && ticket.pack >= 0 && ticket.pack < packCount &&
    Number.isInteger(ticket.round) && ticket.round >= 0 && ticket.round <= ROUND_COUNT &&
    savedPicks(ticket.free, PICK_COUNT) && savedPicks(ticket.answers, ROUND_COUNT) && savedRetry(ticket) &&
    ticket.answers.length >= ticket.round && ticket.answers.length <= ticket.round + 1 &&
    (ticket.firstFree === null || savedPicks(ticket.firstFree, PICK_COUNT)) &&
    (ticket.scratch === null || (
      Number.isInteger(ticket.scratch?.index) && ticket.scratch.index >= 0 &&
      ticket.scratch.index < BOARD_SIZE && Array.isArray(ticket.scratch.cells)
    )) && Number.isSafeInteger(stored.seed) && Number.isSafeInteger(stored.wallet) &&
    stored.wallet >= 0 && Array.isArray(stored.prizes) && stored.prizes.every(savedPrize);
}

export class GoldleafGame {
  constructor({ storage = null, key = "goldleaf.web.v1", now = new Date(), seed = randomSeed(), practice = false } = {}) {
    this.storage = practice ? null : storage;
    this.key = key;
    this.practice = practice;
    this.practiceIndex = 0;
    this.storageAvailable = Boolean(storage);
    this.data = { version: 1, seed, wallet: 0, prizes: [], ticket: newTicket(dateKey(now)) };

    if (practice) {
      const next = random(seed);
      const expanded = Array.from({ length: packCount - 2 }, (_, i) => i + 2);
      this.practiceDeck = [...shuffled(expanded, next), ...shuffled([0, 1], next)];
      this.data.ticket = newTicket(dateKey(now), this.practiceDeck[0]);
    } else if (this.storage) {
      try {
        const stored = JSON.parse(this.storage.getItem(this.key));
        if (playableSave(stored)) this.data = stored;
      } catch {
        // Leave the starting ticket usable if storage is restricted or the saved JSON is unreadable.
      }
      this.refresh(now);
      if (this.stage === "free" && !this.ticket.study) {
        // A partially played reward board cannot become a study board without moving picks.
        const { key, pack, replay, firstFree } = this.ticket;
        this.data.ticket = newTicket(key, pack, replay, firstFree);
        this.save();
      }
    }
    // Older saves have no collection. Ignore unknown IDs without resetting other progress.
    this.data.animals = Array.isArray(this.data.animals)
      ? this.data.animals.filter(id => animals.some(animal => animal.id === id)) : [];
  }

  get ticket() { return this.data.ticket; }
  get completed() { return this.ticket.round === ROUND_COUNT; }
  get roundResolved() { return this.ticket.answers.length > this.ticket.round; }
  get wallet() { return this.data.wallet; }
  get freeRemaining() { return PICK_COUNT - this.ticket.free.length; }
  get originals() { return this.ticket.firstFree ?? this.ticket.free; }
  get earned() {
    return [...this.ticket.free, ...this.ticket.answers].reduce((total, { prize }) => total + prize.coins, 0);
  }
  get vaultValue() { return this.data.prizes.reduce((total, prize) => total + prize.coins, 0); }
  get bestCount() { return this.ticket.answers.filter(answer => answer.prize.rarity === "legendary").length; }
  get meadow() { const counts = new Map();
    for (const id of this.data.animals) counts.set(id, (counts.get(id) ?? 0) + 1);
    return [...counts].map(([id, count]) => ({ ...animals.find(animal => animal.id === id), count })); }
  get canOpenBox() { return !this.practice && this.wallet >= BOX_PRICE; }
  get retryOptions() {
    if (this.practice || !this.completed || this.ticket.replay || this.ticket.retry) return [];
    return this.ticket.answers.flatMap(({ prize }, round) => prize.rarity === "legendary" ? [] : [{
      round, question: clues[this.ticket.pack * ROUND_COUNT + round].question
    }]);
  }
  get scratchState() { return this.stage === "retry" ? this.ticket.retry.scratch : this.ticket.scratch; }
  get stage() {
    if (this.completed) {
      if (this.ticket.retry && !this.ticket.retry.closed) return this.ticket.retry.pick ? "retry-result" : "retry";
      return this.ticket.dismissed ? "return" : "receipt";
    }
    return this.ticket.startedPuzzle ? "puzzle" : "free";
  }
  get currentClue() {
    const round = this.stage === "retry" || this.stage === "retry-result" ? this.ticket.retry.round : this.ticket.round;
    return clues[this.ticket.pack * ROUND_COUNT + round];
  }
  get streakRate() {
    let consecutive = 0;
    for (let i = this.ticket.round - 1; i >= 0; i--) {
      if (this.ticket.answers[i].prize.rarity !== "legendary") break;
      consecutive++;
    }
    return streakRates[Math.min(consecutive, streakRates.length - 1)];
  }
  get ticketSeed() {
    if (this.practice) return this.data.seed + this.practiceIndex * 1849271;
    return Number(this.ticket.key.replaceAll("-", "")) + (this.ticket.replay ? 1849271 : 0);
  }
  get freeBoard() {
    const next = random(this.ticketSeed + this.data.seed + 221);
    const start = this.ticket.pack * ROUND_COUNT;
    const questions = clues.slice(start, start + ROUND_COUNT);
    const answers = new Set(questions.map(question => question.options[0].relic));
    const otherRelics = new Set(questions.flatMap(question => question.options
      .filter(({ relic, rarity }) => rarityValues[rarity] > 0 && !answers.has(relic))
      .map(({ relic }) => relic)));
    const extras = shuffled(otherRelics, next).slice(0, BOARD_SIZE - answers.size);
    return shuffled([...answers, ...extras], next).map(relic => ({
      relic, rarity: "common", coins: 0, learned: true
    }));
  }
  get silhouettes() {
    const retry = this.stage === "retry" || this.stage === "retry-result";
    const round = retry ? this.ticket.retry.round : this.ticket.round;
    return shuffled(this.currentClue.options, random(this.ticketSeed + round + (retry ? 9511 : 17)));
  }
  get vault() {
    const entries = new Map();
    for (const prize of this.data.prizes) {
      const key = prizeKey(prize);
      const entry = entries.get(key);
      if (entry) entry.quantity++;
      else entries.set(key, { key, prize, quantity: 1 });
    }
    return [...entries.values()].sort((a, b) =>
      rarityRanks.indexOf(b.prize.rarity) - rarityRanks.indexOf(a.prize.rarity) ||
      prizeName(a.prize).localeCompare(prizeName(b.prize)) || b.prize.coins - a.prize.coins
    );
  }

  scratchable(index) {
    if (!Number.isInteger(index) || index < 0 || index >= BOARD_SIZE) return false;
    if (this.scratchState && this.scratchState.index !== index) return false;
    if (this.stage === "retry") return true;
    if (this.stage === "free") {
      return this.freeRemaining > 0 && !this.ticket.free.some(pick => pick.index === index);
    }
    return this.stage === "puzzle" && !this.roundResolved;
  }

  beginScratch(index) {
    if (!this.scratchable(index)) return false;
    const target = this.stage === "retry" ? this.ticket.retry : this.ticket;
    target.scratch ??= { index, cells: [] };
    this.save();
    return true;
  }

  recordScratch(index, cells) {
    if (this.scratchState?.index !== index) return;
    this.scratchState.cells = [...cells];
    this.save();
  }

  finishScratch(index) {
    if (this.scratchState?.index !== index || !this.scratchable(index)) return null;
    if (this.stage === "retry") {
      const { relic, rarity } = this.silhouettes[index];
      const prize = payout(relic, rarity);
      this.ticket.retry.pick = { index, prize };
      this.ticket.retry.scratch = null;
      if (rarity !== "junk") this.data.prizes.push(prize);
      this.save();
      return prize;
    }
    let prize;
    if (this.stage === "free") {
      prize = this.freeBoard[index];
      this.ticket.free.push({ index, prize });
    } else {
      const { relic, rarity } = this.silhouettes[index];
      prize = payout(relic, rarity, this.streakRate);
      this.ticket.answers.push({ index, prize });
    }
    this.ticket.scratch = null;
    if (!prize.learned && prize.rarity !== "junk") this.data.prizes.push(prize);
    this.save();
    return prize;
  }

  startPuzzle() {
    if (this.stage !== "free" || this.freeRemaining !== 0) return false;
    this.ticket.startedPuzzle = true;
    this.save();
    return true;
  }

  nextQuestion() {
    if (this.stage !== "puzzle" || !this.roundResolved) return false;
    this.ticket.round++;
    this.save();
    return true;
  }

  dismissReceipt() {
    if (this.practice || this.stage !== "receipt") return false;
    this.ticket.dismissed = true;
    this.save();
    return true;
  }

  sell(key) {
    const index = this.data.prizes.findIndex(prize => prizeKey(prize) === key);
    if (this.practice || index < 0) return false;
    const [prize] = this.data.prizes.splice(index, 1);
    this.data.wallet += prize.coins;
    this.save();
    return true;
  }

  buyRetry(round) {
    if (this.wallet < RETRY_PRICE || !this.retryOptions.some(option => option.round === round)) return false;
    this.data.wallet -= RETRY_PRICE;
    this.ticket.retry = { round, pick: null, scratch: null, closed: false };
    this.save();
    return true;
  }

  closeRetry() {
    if (this.stage !== "retry-result") return false;
    this.ticket.retry.closed = true;
    this.save();
    return true;
  }

  openAnimalBox() {
    if (!this.canOpenBox) return null;
    const owned = new Set(this.data.animals);
    const fresh = animals.filter(animal => !owned.has(animal.id));
    const repeats = animals.filter(animal => owned.has(animal.id));
    const available = !repeats.length || (fresh.length && randomSeed() / 4294967296 < .65) ? fresh : repeats;
    const animal = available[Math.floor(randomSeed() / 4294967296 * available.length)];
    this.data.wallet -= BOX_PRICE;
    this.data.animals.push(animal.id);
    this.save();
    return { ...animal, count: this.data.animals.filter(id => id === animal.id).length };
  }

  nextPractice() {
    if (!this.practice || !this.completed) return false;
    this.practiceIndex++;
    const pack = this.practiceDeck[this.practiceIndex % this.practiceDeck.length];
    this.data.ticket = newTicket(this.ticket.key, pack);
    this.data.prizes = [];
    return true;
  }

  refresh(now = new Date()) {
    const key = dateKey(now);
    if (this.practice || this.ticket.key === key) return false;
    this.data.ticket = newTicket(key);
    this.save();
    return true;
  }

  save() {
    if (!this.storage) return;
    try {
      this.storage.setItem(this.key, JSON.stringify(this.data));
      this.storageAvailable = true;
    } catch {
      this.storageAvailable = false;
    }
  }
}
