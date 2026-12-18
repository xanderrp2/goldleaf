export const BOX_PRICE = 500;

// Original pixel sprites. Each visible character is one pixel in the palette below.
const ink = { k: "#30263b", w: "#fff2dc", p: "#ed9aa7", o: "#df793f",
  a: "#a4493c", y: "#ffd674", b: "#7f503e", l: "#adc684", g: "#669065",
  d: "#6383ab", h: "#98c5df", s: "#b59bc9", r: "#775c99", j: "#515463", x: "#9698a5" };

export const animals = [
  { id: "rabbit", name: "Clover Bun Jovi", motion: "hop", pixels: [
    ".....kk...kk....","....kwwk.kwwk...","....kwpk.kpwk...","....kwpkkkpwk...",
    ".....kwwwwwk....","....kwwwwwwwk...","...kwwkwwwkwwk..","...kppwwwwwppk..",
    "....kwwwpwwwk...","...kkwwwwwwwkk..","..kwwwwwwwwwwwk.","..kwwwwwwwwwwwk.",
    "...kwwwkkwwwk...","....kkk..kkk...."] },
  { id: "fox", name: "Ember Von Tiptoe", motion: "nod", pixels: [
    "..kk.......kk...","..kok.....kok...","..kookkkkkoook..","..kowooooowok...",
    "..kooooooooook..","..kookooookook..","..kwwwoooowwwk..","...kwwwwwwwk....",
    "....kkwkwkk.kk..","...koooooookowk.","..kaoooooookowk.","..kookoooookwwk.",
    "...kk.kkokkwwk..","........kkkkk..."] },
  { id: "duck", name: "Puddle Quackwell", motion: "waddle", pixels: [
    ".......kkkk.....","......kyyyyk....",".....kyyyyyyk...",".....kyyykyyykk.",
    ".....kyyyyyyookk","......kyyyyooook","...kkkkyyyyykkk.",
    "..kyyyyyyyyyk...","..kyyyyyyyyyk...","...kyyyyyyyk....","....kkkkkkk.....",
    ".....kok.kok....",".....kkk.kkk...."] },
  { id: "frog", name: "Moss Hopsalot", motion: "hop", pixels: [
    "....kk....kk....","...kllk..kllk...","..klklkkkkklk...",
    "..kllllllllllk..","..kgllllllllgk..","...klkppllpklk..","...kllkkkkllk...",
    "..kllllllllllk..",".kggllllllllggk.",".kgggllllllgggk.",
    "..kkkggggggkkk..",".....kkkkkk....."] },
  { id: "cat", name: "Miso Meowgi", motion: "nod", pixels: [
    "...kk.....kk....","...kdk...kdk....","...kdpkkkpdkk...","...kdddddddhk...",
    "..khddkddkddhk..","..kphddppddhpk..","...khhhhhhhhk...",
    "...kddddddddk.kk","...kdhdddddk.kdk","..kddhddddkkkdk.",
    "..kddhhdddddkk..","...kkhhkkhhk....",".....kk..kk....."] },
  { id: "hedgehog", name: "Bramble the Hedgehog", titles: "First of His Quills, Duke of the Damp Log, Earl of the Empty Box, Keeper of the Golden Acorn, Warden of the West Hedge, Inspector of Suspicious Leaves, and Supreme Snuffler of the Meadow.", motion: "waddle", pixels: [
    ".....kk.kk......","....kbkkbk.kk...","..kkbabbabkkbk..",
    ".kbbaabaababak..",".kabbabbababbk..",".kbababbbawkkk..",
    ".kbabbabwwwwk...",".kabbabwwkwwwkk.",".kbabbwwwwwwwkkk",
    "..kkbwwwwwwwwkk.","....kkwwwwwkk...",".....kkkkkk....."] },
  { id: "raccoon", name: "Bandit Bincheeks the Raccoon", motion: "waddle", pixels: [
    "..kk......kk....","..kxk....kxk....","..kwxkkkkxwk....","..kxxxxxxxxk....",
    ".kxkkxxxxkkxk...","kxkwwkxxkwwkxk..","kwwkwwwjwwkwwk..",".kkwwwwwwwwkk...",
    "...kkxxxxkk..kk.","...kxwwwxxk.kxjk","..kxwwwwxxkkxjk.","..kxxwwxxxjxjk..",
    "...kkxkxkkjkk...",".....kkk..kk...."] },
  { id: "goose", name: "Goose Springsteen", motion: "waddle", pixels: [
    "...kkkk.........","..kwwwwk........",".koywkwwk.......","kooywwwwk.......",
    ".kkkwwkk........","...kwwk.........","...kwwk.........","...kwwk....kk...",
    "...kwwwkkkwwk...","..kwwwwwwwwwk...","..kwwhhwwwwk....","...kwwwwwwk.....",
    "....kkkkkk......",".....kokok......","....kkk.kkk....."] },
  { id: "bad-news-bear", name: "Bad News Bear, Esq.", motion: "sigh", pixels: [
    "..kkk......kkk..",".kbbbk....kbbbk.",".kbabkkkkkkbabk.","..kbbbbbbbbbbk..",
    "..kbbkbbbbkbbk..","..kbkbwwwwbkbk..","..kbbwkkwwhbbk..","...kbwwkwwhbk...",
    "...kkwwkwwkk....","..kbbkkkkkkbk...","..kbwwwwwwwbk...","..kbbwwwwwbbk...",
    "...kkbbkbbkk....",".....kk.kk......"] },
  { id: "good-news-gecko", name: "Good News Gecko, PhD", motion: "hop", pixels: [
    "..kk....kk......",".kllk..kllk.....",".klklkkkklk.....",".kllllllllk.....",
    ".kgllllllgk.....","..klkwwklk......","...klkklk....kk.","....klllk...klk.",
    "..kkllylkk.klk..",".klllyyyllkllk..","..kklyylylylk...","...klllklkkk....",
    "..klk.kllk......","..kk...kk......."] },
  { id: "gnome", name: "Gnorman the Gnome", titles: "Mayor of the Moss Patch, Keeper of the Tiny Trowel, Undersecretary of Worm Affairs, Chief Inspector of Unlicensed Mushrooms, Chair of the Committee on Pebbles, Acting Commissioner of Lawn Ornaments, and Supreme Auditor of Acorns.", motion: "nod", pixels: [
    ".......kk.......","......kaak......",".....kaaaak.....",".....kaoaaak....",
    "....kaaoaaaak...","...kaaaaaaaaak..","..kkkkkkkkkkkk..","...kwwpypwwk....",
    "...kwwpypwwk....","..kwwwwwwwwwk...",".kdwwwjwwwwdk...","..kdwwwwwddk....",
    "...kddkdddk.....","...kkk.kkkk....."] },
  { id: "otter", name: "Otter von Splash", motion: "waddle", pixels: [
    ".....kk..kk.....","....kbk..kbk....","....kbbkkbbk....","...kbbbbbbbbk...",
    "...kbbkbkbbbk...","...kbbwwwwbbk...","....kwwkwwbk....",".....kwwwwk.....",
    "..k..kbwwbk..kk.",".kbk.kbwwbkkkbk.",".kbbkkbwwbbbbk..","..kkbbwwwwbkk...",
    "....kkbbbkk.....",".....kkkkk......"] },
  { id: "moth", name: "Mothra Stewart", motion: "nod", pixels: [
    "..k...k..k...k..",".k.k...kk...k.k.",".ksskk.kk.kkssk.","kssssskkkksssssk",
    "kssysskrrkssyssk","ksywyskrrksywysk","kssysskrrkssyssk",".krssskrrksssrk.",
    "..krrkkwwkkrrk..","...kskkppkksk...","....kksrrskk....",".....kkkkkk....."] },
  { id: "axolotl", name: "Axel O’Lotl", motion: "hop", pixels: [
    ".k..k.....k..k..",".kpkk.....kkpk..","..kapkkkkkpak...","k.apkpppppkpa.k.",
    "kpkkpppppppkkpk.",".kakpkppkpkak...","...kppwwppk.....","....kwwwwk......",
    "..kkkpppppkk.kk.",".kppkpppppppkppk","..kkkpppppppppk.",".....kkppppkkk..",
    "......kkkkk....."] },
  { id: "possum", name: "Count Possula", motion: "sigh", pixels: [
    ".....kk.....kk..","....kxpk...kpxk.","....kxxkkkkkxxk.","....kwwxxxxxwwk.",
    "...kwwkxxxxkwwk.","..kwwwwwwwwwk...","..kpwwwwwwwk....","...kkwwwwkk.....",
    ".....kxxxkk...k.","...kkxxxxxk..kpk","..kxxxxxxxk.kpk.","..kxxxxxxxkkpk..",
    "...kkpkpkxkkk...",".....kk.kk......"] },
  { id: "snail", name: "Shelldon Slowpoke", motion: "nod", pixels: [
    ".......kkkk.....",".....kkosookk...","....koyyysoyok..","...koykosoyyok..",
    "...koykoksoyyok.","...koykookoyyok.","..kkoykkkoyyok..",".k..koyyyyyyok..",
    ".k.k.kkoooook...",".klklkkokkkk....",".kllkllllllllk..","..kggllllllllgk.",
    "...kkkkkkkkkkk.."] },
  { id: "capybara", name: "Capy McCouch", motion: "sigh", pixels: [
    ".....kk.kk......","....kbkkbk......","...kbbbbbbkk....","..kbabbbbabbkk..",
    "..kbbbbbbbbbbk..","..kbbkbbbkbbbk..","..kbbyybbbyybk..",".kbbbyyyyyybkk..",
    ".kbbbbykkyyk....",".kbbbbbbyykk....",".kbbbbbbbkk.....","..kbbkbbbk......",
    "..kkk.kkk......."] },
  { id: "crow", name: "Edgar Allan Croak", motion: "nod", pixels: [
    ".......kkkk.....","......kjjjjkk...",".....kjxxjjjjk..",".....kjjjwkjjjk.",
    ".....kjjjkjjjkkk","......kjjjkjjook",".......kjjkkkkk.","......kjjxjk....",
    ".....kjjxxxk....","..kkkjjxxjjk....",".kjjjxjjjjk.....","..kkjjjjkk......",
    "....kkokk.......",".....kk.kk......"] }
,
  { id: "bee", name: "Buzz Aldrin", motion: "hop", pixels: [".....kk.kk......","....kwhkhwk.....","....khhkhhkkkk..","...kkkkkkkykyk..","..kykykykykykk..",".kykykykykykjk..",".kykykykykykk...","..kkkkkkkkkk....","....k..k..k....."] },
  { id: "owl", name: "Owl Pacino", motion: "nod", pixels: ["...kk....kk.....","...kbkkkkbk.....","...kbbbbbbk.....","..kbwwbbwwbk....","..kbwkbwkbbk....","..kbbbybbbbk....","..kbwwwwwbbk....","..kbwwwwwbbk....","...kbbbbbbk.....","....kkkkkk......","....yy..yy......"] },
  { id: "turtle", name: "Sir Turtley McTurnip", motion: "waddle", pixels: [".....kkkkkk.....","...kkggllggk....","..kgllggllgkk...","..kggllgglgkgkk.",".kkglggllggkglk.",".kggkkkkkkkggkk.","..kkgk...kgkk...","...kk.....kk...."] },
  { id: "bat", name: "Bat Damon", motion: "hop", pixels: ["..k.........k...",".kkk.......kkk..",".krsk.k.k.ksrk..","krrrskkkkksrrrk.","krrrrkrrrkrrrrk.","krrkkkwwkkkrrrk.","kkk..krprk..kkk.",".....krrrk......","......kkk......."] },
  { id: "llama", name: "Llama Del Rey", motion: "nod", pixels: [".........k.k....","........kwkwk...","........kwwwkk..","........kwkwkk..","........kwwwk...","........kwwk....","..kkkkkkkwwk....",".kwwwwwwwwwk....",".kwpwpwwwwwk....","..kwwwwwwkk.....","..kwkkkkwk......","..kwk..kwk......","..kkk..kkk......"] },
  { id: "skunk", name: "Stink Panther", motion: "waddle", pixels: ["..kkk...........",".kjwwk..........",".kjjwwk.........",".kjkjwwkkkk.....","..kjjjwwjjjkk...","..kjjjjwwjjjjk..","...kjjjjjjjjpk..","...kjjjjkjjkk...","....kkkkkkk.....","....kk..kk......"] }
];

export function animalSprite(animal) {
  const pixels = animal.pixels.flatMap((row, y) => [...row].map((pixel, x) =>
    ink[pixel] ? '<path fill="' + ink[pixel] + '" d="M' + x + ' ' + (y + Math.max(0, 14 - animal.pixels.length)) + 'h1v1H' + x + 'z"/>' : ""
  )).join("");
  const svg = (body, box) => '<svg class="animal-sprite" viewBox="' + box + '" shape-rendering="crispEdges" aria-hidden="true" focusable="false">' + body + '</svg>';
  if (!(animal.count > 1)) return svg(pixels, "0 0 16 15");
  const buddy = (pose, transform) => '<g transform="' + transform + '"><g class="' + pose + '">' + pixels + '</g></g>';
  return svg((animal.count > 2 ? buddy("animal-buddy-back", "translate(9 0) scale(.7)") : "") +
    buddy("animal-buddy-left", "translate(0 2) scale(.75)") +
    buddy("animal-buddy-front", "translate(11 5) scale(.85)"), "0 0 25 19");
}

export function boxSprite(open) {
  return `<svg class="animal-box${open ? " is-open" : ""}" viewBox="0 0 26 22" shape-rendering="crispEdges" aria-hidden="true" focusable="false">
    <g class="box-lid">
      <path fill="#4b2b28" d="M3 5h2V3h16v2h2v7H3z"/>
      <path fill="#b77943" d="M5 6h2V5h12v1h2v5H5z"/>
      <path fill="#f5c36a" d="M8 5h2v6H8zM16 5h2v6h-2z"/>
    </g>
    <path fill="#4b2b28" d="M3 11h20v8h-2v2H5v-2H3z"/>
    <path fill="#985534" d="M5 13h16v6H5z"/>
    <path fill="#d0944e" d="M5 13h16v2H5z"/>
    <path fill="#f5c36a" d="M8 13h2v6H8zM16 13h2v6h-2zM11 10h4v5h-4z"/>
    <path fill="#4b2b28" d="M12 12h2v2h-2z"/>
  </svg>`;
}
