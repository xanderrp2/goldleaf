import { items } from "./catalog.js";
import { GoldleafGame, PICK_COUNT, ROUND_COUNT, RETRY_PRICE, rarityValues, prizeName } from "./game.js";
import { animals, animalSprite, boxSprite, BOX_PRICE } from "./meadow.js";
import { drawSprite, paintFoil, wireScratch } from "./scratch.js";

const root = document.querySelector("#app");
const announcements = document.querySelector("#announce");
const storageKey = "goldleaf.web.v1:" + new URL(".", document.baseURI).pathname;
const practiceEnabled = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
const formatCoins = new Intl.NumberFormat();
const formatDate = new Intl.DateTimeFormat("en-CA", { weekday: "short", month: "short", day: "numeric" });
let storage = null;
try { storage = window.localStorage; } catch { /* Privacy settings can disable persistent storage. */ }
let daily = new GoldleafGame({ storage, key: storageKey });
daily.dismissReceipt();
let game = daily;
let page = "game";
let viewedOption = null;
let justRevealed = null;
let recapDismissedFor = null;
let boxArrival = null;

function escape(text) {
  return String(text).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}

const coins = amount => formatCoins.format(amount);
const label = key => key[0].toUpperCase() + key.slice(1);
const date = () => formatDate.format(new Date(game.ticket.key + "T12:00:00"));
const sprite = relic => `<canvas class="sprite" data-sprite="${escape(relic)}" aria-hidden="true"></canvas>`;
const divider = () => '<hr class="divider">';
const action = (type, text, { primary = false, wide = false, disabled = false, key = "" } = {}) =>
  `<button type="button" class="action${primary ? " primary" : ""}${wide ? " wide" : ""}" data-action="${type}" data-key="${escape(key)}"${disabled ? " disabled" : ""}>${escape(text)}</button>`;

function header() {
  const subtitle = game.practice ? "Practice " + (game.practiceIndex + 1) : date();
  const onReceipt = page === "receipt" || (page === "game" && game.stage === "receipt");
  const button = game.practice ? action("exit-practice", "Exit practice")
    : page === "meadow" ? action("open-vault", "Back to Vault")
    : page === "vault" ? action("return-to-game", "Back") : onReceipt ? "" : action("open-vault", "Vault");
  return `<header class="header">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">◆</span>
      <div><div class="brand-name">Goldleaf</div><div class="eyebrow">${escape(subtitle)}</div></div>
    </div>
    ${button}
  </header>`;
}

function tile({ index, prize, revealed, silhouette, selected = false, inspect = false }) {
  const scratchable = !revealed && game.scratchable(index);
  const className = [
    "tile", scratchable ? "scratchable" : "", selected ? "selected" : "",
    !revealed && !scratchable ? "locked" : "", revealed ? "data-revealed" : "",
    revealed && justRevealed === index ? "fresh-reveal" : ""
  ].filter(Boolean).join(" ");
  const tileLabel = revealed
    ? prize.learned ? `Learned ${items[prize.relic].name}` : `${prizeName(prize)}, ${label(prize.rarity)}, ${prize.coins} coins`
    : prize.learned ? `Tile ${index + 1}, covered silhouette` : `${items[silhouette].name} silhouette`;
  const children = [
    sprite(prize.relic),
    revealed ? "" : '<canvas class="foil" aria-hidden="true"></canvas>',
    revealed && !prize.learned ? `<span class="value" aria-hidden="true">${coins(prize.coins)}</span>` : "",
    selected ? '<span class="check" aria-hidden="true">✓</span>' : ""
  ].join("");
  return `<button type="button" class="${className}" data-tile="${index}"
    data-silhouette="${escape(silhouette)}" data-rarity="${escape(prize.rarity)}"
    aria-label="${escape(tileLabel)}"${scratchable ? ' aria-describedby="scratch-instructions"' : ""}
    ${inspect ? 'data-action="inspect" aria-pressed="' + (viewedOption === index) + '"' : ""}
    ${!scratchable && !inspect ? "disabled" : ""}>${children}</button>`;
}

function row(prize, reference, suffix = "") {
  const subtext = prize.learned ? reference : [reference, label(prize.rarity)].filter(Boolean).join(" · ");
  return `<li class="row">
    <span class="row-icon" data-rarity="${escape(prize.rarity)}">${sprite(prize.relic)}</span>
    <span class="row-item">${escape(prizeName(prize))}<small>${escape(subtext)}</small></span>
    ${prize.learned ? "" : suffix || `<span class="row-coins">${coins(prize.coins)}</span>`}
  </li>`;
}

function drawRows(draws) {
  const rows = draws.map(({ index, prize }) => row(prize, "Tile " + (index + 1))).join("");
  return `<ul class="rows drawn">${rows}</ul>`;
}

function freeTicket() {
  const title = game.practice ? "Practice scratch" : game.ticket.replay ? "Replay scratch" : "Daily scratch";
  const remaining = game.freeRemaining;
  const startLabel = game.practice || game.ticket.replay ? "Start puzzle" : "Try daily questions";
  const tiles = game.freeBoard.map((prize, index) => tile({
    index, prize, silhouette: prize.relic, revealed: game.ticket.free.some(pick => pick.index === index)
  })).join("");
  const pips = Array.from({ length: PICK_COUNT }, (_, i) => `<span class="pip${i < PICK_COUNT - remaining ? " filled" : ""}"></span>`).join("");
  return `<section class="ticket">
    <div class="ticket-heading">
      <h1 tabindex="-1">${title}</h1>
      ${remaining
        ? `<p>Scratch any 3 silhouettes to learn their names before the puzzle.</p>
           <span class="sr-only" id="scratch-instructions">Drag across the foil, or activate a tile with the keyboard.</span>`
        : action("start-puzzle", startLabel, { primary: true, wide: true })}
    </div>
    <div class="grid">${tiles}</div>
    ${divider()}
    ${remaining ? `<div class="progress"><span data-scratch-progress>${remaining} ${remaining === 1 ? "scratch" : "scratches"} left</span><span class="pips" aria-hidden="true">${pips}</span></div>` : ""}
    ${game.ticket.free.length ? drawRows(game.ticket.free) : ""}
  </section>`;
}

function scratchRecap() {
  if (page !== "game" || game.stage !== "free" || game.freeRemaining !== 0 ||
      recapDismissedFor === game.ticket) return "";
  return `<dialog class="ticket receipt scratch-recap" aria-labelledby="recap-title" aria-describedby="recap-next">
    <div class="ticket-heading">
      <p class="eyebrow">Scratch recap · ${PICK_COUNT} / ${PICK_COUNT}</p>
      <h2 id="recap-title" tabindex="-1">Silhouettes learned</h2>
      <p id="recap-next">Next: five questions. Scratch one item per question to make your pick.</p>
    </div>
    ${divider()}
    ${drawRows(game.ticket.free)}
    ${divider()}
    ${action("start-puzzle", "Continue to questions", { primary: true, wide: true })}
    <button type="button" class="recap-back" data-action="dismiss-scratch-recap">Back to board</button>
  </dialog>`;
}

function dismissScratchRecap(dialog) {
  recapDismissedFor = game.ticket;
  dialog.close();
  root.querySelector('main [data-action="start-puzzle"]')?.focus();
}

function explanation(options) {
  const picked = game.ticket.answers[game.ticket.round].prize;
  const best = game.currentClue.options[0];
  const option = options[viewedOption] ?? best;
  return `<div class="earnings" data-rarity="${escape(picked.rarity)}">${escape(prizeName(picked))} · ${coins(picked.coins)} coins</div>
    <div class="explanation" aria-live="polite">
      <h2>${option.relic === best.relic ? "Best pick" : label(option.rarity)} · ${escape(items[option.relic].name)}</h2>
      <p>${escape(option.explanation)}</p>
    </div>
    <p class="hint">Tap a tile to compare the answers.</p>`;
}

function puzzleTicket() {
  const options = game.silhouettes;
  const pick = game.ticket.answers[game.ticket.round];
  const tiles = options.map(({ relic, rarity }, index) => tile({
    index, prize: pick?.index === index ? pick.prize : { relic, rarity, coins: rarityValues[rarity] },
    silhouette: relic, revealed: Boolean(pick), selected: pick?.index === index, inspect: Boolean(pick)
  })).join("");
  const next = game.ticket.round === ROUND_COUNT - 1 ? "See receipt" : "Next question";
  return `<section class="ticket">
    <div class="ticket-heading">
      <div class="question-head"><span class="eyebrow">Question ${game.ticket.round + 1} / ${ROUND_COUNT}</span><span class="eyebrow">Streak ${game.streakRate / 100}×</span></div>
      <h1 class="clue" tabindex="-1">${escape(game.currentClue.question)}</h1>
      <p data-scratch-progress>${pick ? "Answer revealed" : "Drag to scratch one silhouette."}</p>
      <span class="sr-only" id="scratch-instructions">Drag across the foil, or activate a tile with the keyboard.</span>
    </div>
    <div class="grid">${tiles}</div>
    ${pick ? divider() + explanation(options) + action("next-question", next, { primary: true, wide: true }) : ""}
  </section>`;
}

function retryOffer() {
  if (game.stage === "retry" || game.stage === "retry-result") {
    return `<section class="retry-offer">
      <p>You have a retry in progress.</p>
      ${action("return-to-game", "Resume retry", { primary: true, wide: true })}
    </section>`;
  }
  const options = game.retryOptions;
  if (!options.length) return "";
  const short = RETRY_PRICE - game.wallet;
  const choices = options.map(({ round, question }) =>
    `<option value="${round}">Q${round + 1} · ${escape(question)}</option>`).join("");
  return `<section class="retry-offer" aria-labelledby="retry-heading">
    <h2 id="retry-heading">Retry one missed question</h2>
    <p>One retry today. Keep your original score and play for another prize.</p>
    <label for="retry-round">Choose a question</label>
    <select id="retry-round">${choices}</select>
    ${action("buy-retry", `Retry for ${coins(RETRY_PRICE)} coins`, { primary: true, wide: true, disabled: short > 0 })}
    <p class="eyebrow">${short > 0 ? `${coins(short)} more ${short === 1 ? "coin" : "coins"} needed in your wallet. Sell prizes in the Vault.` : `Wallet · ${coins(game.wallet)} coins`}</p>
  </section>`;
}

function retryTicket() {
  const options = game.silhouettes;
  const pick = game.ticket.retry.pick;
  const tiles = options.map(({ relic, rarity }, index) => tile({
    index, prize: pick?.index === index ? pick.prize : { relic, rarity, coins: rarityValues[rarity] },
    silhouette: relic, revealed: Boolean(pick), selected: pick?.index === index
  })).join("");
  return `<section class="ticket">
    <div class="ticket-heading">
      <p class="eyebrow">Second chance · Question ${game.ticket.retry.round + 1}</p>
      <h1 class="clue" tabindex="-1">${escape(game.currentClue.question)}</h1>
      <p data-scratch-progress>${pick ? "Retry complete" : "Same question, shuffled tiles. Scratch one."}</p>
      <span class="sr-only" id="scratch-instructions">Drag across the foil, or activate a tile with the keyboard.</span>
    </div>
    <div class="grid">${tiles}</div>
    ${pick ? divider() + `<div class="explanation">
      <h2>${pick.prize.rarity === "legendary" ? "Best pick!" : "Not the best pick"}</h2>
      <p>${pick.prize.rarity === "junk" ? "No prize from this retry." : `${escape(prizeName(pick.prize))} added to your Vault.`}</p>
      <p>The original score stays the same.</p>
    </div>` + action("close-retry", "Done", { primary: true, wide: true }) : ""}
  </section>`;
}

function receipt() {
  const subtitle = game.practice ? "Practice ticket " + (game.practiceIndex + 1)
    : (game.ticket.replay ? "Replay ticket" : "Daily ticket") + " · " + date();
  const answers = game.ticket.answers.map(({ prize }, i) => row(prize, "Round " + (i + 1))).join("");
  const controls = game.practice
    ? action("next-practice", "Next practice ticket", { primary: true, wide: true })
    : action("open-vault", "Go to vault", { primary: true, wide: true });
  return `<section class="ticket receipt">
    <div class="ticket-heading"><h1 tabindex="-1">All scratched</h1><p class="eyebrow">${escape(subtitle)}</p></div>
    ${divider()}
    <h2 class="eyebrow">${game.ticket.study ? "Silhouettes learned" : "Free scratches"}</h2>
    ${drawRows(game.ticket.free)}
    ${divider()}
    <h2 class="eyebrow">Puzzle · ${game.bestCount} / ${ROUND_COUNT} best picks</h2>
    <ul class="rows">${answers}</ul>
    ${divider()}
    <div class="total"><span>Total earned</span><strong>${coins(game.earned)} coins</strong></div>
    <div class="actions">${controls}</div>
    ${retryOffer()}
    ${game.practice ? "" : meadowLink()}
  </section>`;
}

function returnTicket() {
  return `<section class="ticket return">
    <div class="ticket-heading"><h1 tabindex="-1">Come back tomorrow</h1></div>
    ${retryOffer()}
    <h2 class="eyebrow">${game.originals.some(({ prize }) => prize.learned) ? "Today’s learned silhouettes" : "Today’s free scratches"}</h2>
    ${drawRows(game.originals)}
    <div class="actions">${action("view-receipt", "View receipt")}</div>
    ${meadowLink()}
  </section>`;
}

function vault() {
  const entries = game.vault.map(({ key, prize, quantity }) =>
    row(prize, quantity > 1 ? "×" + quantity : "", action("sell", "Sell " + coins(prize.coins), { key }))
  ).join("");
  return `<section class="ticket vault">
    <div class="ticket-heading"><h1 tabindex="-1">Vault</h1></div>
    <div class="balances">
      <div class="balance"><span class="eyebrow">Vault value</span><span class="amount">${coins(game.vaultValue)}</span></div>
      <div class="balance"><span class="eyebrow">Wallet</span><span class="amount">${coins(game.wallet)}</span></div>
    </div>
    ${practiceEnabled ? `<div class="practice">${action("practice", "Practice", { wide: true })}<p class="eyebrow">Free tickets with separate progress</p></div>` : ""}
    ${retryOffer()}
    ${meadowLink()}
    ${entries ? `<ul class="rows">${entries}</ul>` : "<p>Your prizes will appear here.</p>"}
  </section>`;
}

function meadowLink() {
  const count = daily.meadow.length;
  const short = Math.max(0, BOX_PRICE - daily.wallet);
  const message = count === animals.length ? "You’ve met every species. Your Meadow can still grow!"
    : short > 0 ? `${coins(short)} more ${short === 1 ? "coin" : "coins"} to your next animal box`
    : "You have enough coins for an animal box!";
  return `<section class="meadow-link">
    <p>${escape(message)}</p>
    ${action("open-meadow", "Visit Meadow", { wide: true })}
  </section>`;
}

function meadow() {
  const collection = daily.meadow;
  const full = collection.length === animals.length;
  const short = Math.max(0, BOX_PRICE - daily.wallet);
  const residents = collection.map(animal => `<li class="resident ${animal.motion}${boxArrival?.id === animal.id ? " new-resident" : ""}">
    <span class="resident-art">${animalSprite(animal)}</span>
    <span class="resident-name">${escape(animal.name)}</span>
    ${animal.count > 1 ? `<span class="resident-count" aria-label="${animal.count} of this species">×${coins(animal.count)}</span>` : ""}
    ${animal.titles ? `<details class="resident-titles"><summary>Royal titles</summary><p>${escape(animal.titles)}</p></details>` : ""}
  </li>`).join("");
  return `<section class="ticket meadow">
    <div class="ticket-heading">
      <h1 tabindex="-1">Meadow</h1>
      <p class="eyebrow">${collection.length} / ${animals.length} species · ${coins(collection.reduce((sum, animal) => sum + animal.count, 0))} residents</p>
    </div>
    <div class="meadow-field">
      ${residents ? `<ul class="meadow-residents" aria-label="Your animals">${residents}</ul>`
        : '<p class="meadow-empty">It’s quiet here. Open a box to meet your first animal.</p>'}
    </div>
    ${boxArrival ? `<p class="meadow-arrival" tabindex="-1">${boxArrival.count > 1 ? "Another arrival" : "New arrival"}: <strong>${escape(boxArrival.name)}</strong>!${boxArrival.count > 1 ? ` You now have ${coins(boxArrival.count)}.` : ""}</p>` : ""}
    <div class="meadow-shop">
      <div class="meadow-shop-heading">${boxSprite(Boolean(boxArrival))}<div><h2>Animal box</h2><p class="eyebrow">Wallet · ${coins(daily.wallet)} coins</p></div></div>
      ${full ? `<p>You’ve found all ${animals.length} species. Boxes can still grow your groups!</p>` : `<p>Each box can bring a new species or a friend for one you already have.</p>`}
        ${action("open-animal-box", `Open a box · ${coins(BOX_PRICE)} coins`, { primary: true, wide: true, disabled: !daily.canOpenBox })}
        ${short ? `<p>${coins(short)} more ${short === 1 ? "coin" : "coins"} needed. Sell prizes in the Vault to add to your wallet.</p>` : ""}
    </div>
  </section>`;
}

function render({ heading = false, focus = null } = {}) {
  const content = page === "meadow" ? meadow() : page === "vault" ? vault() : page === "receipt" ? receipt()
    : ({ free: freeTicket, puzzle: puzzleTicket, receipt, return: returnTicket, retry: retryTicket, "retry-result": retryTicket })[game.stage]();
  const notice = !game.practice && !game.storageAvailable
    ? '<p class="notice">Your browser is keeping progress for this tab only.</p>' : "";
  root.innerHTML = header() + '<main>' + content + notice + '</main>' + scratchRecap();
  root.querySelectorAll("[data-sprite]").forEach(canvas => drawSprite(canvas, canvas.dataset.sprite));
  wireBoard();
  justRevealed = null;
  const recap = root.querySelector(".scratch-recap");
  if (typeof recap?.showModal === "function") {
    recap.addEventListener("cancel", event => {
      event.preventDefault();
      dismissScratchRecap(recap);
    });
    recap.showModal();
    recap.querySelector("#recap-title")?.focus({ preventScroll: true });
    return;
  }
  if (heading) {
    window.scrollTo(0, 0);
    root.querySelector("h1")?.focus({ preventScroll: true });
  } else if (focus) {
    root.querySelector(focus)?.focus({ preventScroll: true });
  }
}

function wireBoard() {
  const tiles = [...root.querySelectorAll("[data-tile]")];
  const status = root.querySelector("[data-scratch-progress]");
  for (const tileButton of tiles) {
    const foil = tileButton.querySelector(".foil");
    if (!foil) continue;
    const index = Number(tileButton.dataset.tile);
    const previous = game.scratchState?.index === index ? game.scratchState.cells : [];
    paintFoil(foil, tileButton.dataset.silhouette, previous);
    if (tileButton.disabled) continue;
    const update = percent => {
      if (status) status.textContent = `Foil scratched · ${percent}%`;
    };
    if (previous.length) update(Math.floor(previous.length * 100 / 1296));
    wireScratch(tileButton, foil, {
      previous,
      lock() {
        if (!game.beginScratch(index)) return false;
        for (const other of tiles) {
          if (other === tileButton || !other.querySelector(".foil")) continue;
          other.disabled = true;
          other.classList.add("locked");
          other.classList.remove("scratchable");
        }
        return true;
      },
      progress: update,
      store: cells => game.recordScratch(index, cells),
      reveal(keyboard) {
        const prize = game.finishScratch(index);
        if (!prize) return;
        justRevealed = index;
        viewedOption = null;
        announcements.textContent = prize.learned
          ? `Learned ${items[prize.relic].name}.`
          : `${prizeName(prize)}, ${label(prize.rarity)}, ${prize.coins} coins`;
        render({ focus: keyboard ? '[data-action="next-question"], [data-action="start-puzzle"], [data-action="close-retry"], .scratchable' : null });
        if (!root.querySelector('.scratch-recap[open]')) {
          root.querySelector('main [data-action="start-puzzle"]')?.scrollIntoView({ block: "nearest" });
        }
      }
    });
  }
}

root.addEventListener("click", event => {
  const element = event.target.closest("[data-action]");
  if (!element) return;
  const actionName = element.dataset.action;
  let changed = true;
  let keepScroll = false;
  switch (actionName) {
    case "open-vault":
      daily.dismissReceipt();
      page = "vault";
      break;
    case "return-to-game":
      page = "game";
      break;
    case "dismiss-scratch-recap":
      dismissScratchRecap(element.closest("dialog"));
      return;
    case "start-puzzle":
      changed = game.startPuzzle();
      break;
    case "next-question":
      changed = game.nextQuestion();
      viewedOption = null;
      break;
    case "inspect":
      viewedOption = Number(element.dataset.tile);
      keepScroll = true;
      break;
    case "view-receipt":
      page = "receipt";
      break;
    case "sell": {
      const entry = daily.vault.find(prize => prize.key === element.dataset.key);
      changed = daily.sell(element.dataset.key);
      keepScroll = true;
      if (changed && entry) announcements.textContent = `Sold ${prizeName(entry.prize)}. Wallet: ${coins(daily.wallet)} coins.`;
      break;
    }
    case "buy-retry": {
      const select = root.querySelector("#retry-round");
      changed = Boolean(select?.value) && game.buyRetry(Number(select.value));
      if (changed) {
        page = "game";
        announcements.textContent = `Retry purchased for ${coins(RETRY_PRICE)} coins.`;
      }
      break;
    }
    case "close-retry":
      changed = game.closeRetry();
      break;
    case "open-meadow":
      if (game.practice) return;
      boxArrival = null;
      page = "meadow";
      break;
    case "open-animal-box":
      if (page !== "meadow" || game.practice) return;
      boxArrival = daily.openAnimalBox();
      changed = Boolean(boxArrival);
      keepScroll = true;
      if (changed) announcements.textContent = `${boxArrival.name} joined your Meadow. You have ${boxArrival.count} of this species. Wallet: ${coins(daily.wallet)} coins.`;
      break;
    case "practice":
      if (!practiceEnabled) return;
      game = new GoldleafGame({ practice: true });
      page = "game";
      viewedOption = null;
      break;
    case "exit-practice":
      game = daily;
      page = "vault";
      break;
    case "next-practice":
      changed = game.nextPractice();
      viewedOption = null;
      break;
    default:
      changed = false;
  }
  if (changed) {
    const focus = actionName === "open-animal-box" ? ".meadow-arrival"
      : actionName === "inspect" ? `[data-tile="${viewedOption}"]`
      : actionName === "sell" ? '[data-action="sell"], [data-action="return-to-game"]' : null;
    render({ heading: !keepScroll, focus });
  }
});

function refreshDay() {
  if (!daily.refresh() || game.practice) return;
  if (page === "receipt") page = "game";
  viewedOption = null;
  render();
}

document.addEventListener("visibilitychange", () => {
  if (game.practice) return;
  if (document.hidden) {
    if (daily.dismissReceipt()) render();
  } else refreshDay();
});
window.addEventListener("focus", refreshDay);
window.addEventListener("storage", event => {
  if (event.key !== storageKey) return;
  const viewingDaily = !game.practice;
  daily = new GoldleafGame({ storage, key: storageKey });
  if (viewingDaily) {
    game = daily;
    if (page === "receipt" && !daily.completed) page = "game";
    render();
  }
});
setInterval(refreshDay, 60000);

render();
if ("serviceWorker" in navigator && window.isSecureContext && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => {
    // The page remains playable when its host or browser disallows offline caching.
  });
}
