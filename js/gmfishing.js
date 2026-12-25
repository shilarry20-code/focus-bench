/* ---------- Fishing frenzy ----------
   A day's fishing at one of four waters. Nothing is timed: a trip is a number of casts, and the day moves from dawn to
   night as they're used. You cast at a shadow (a right answer makes it bite, a wrong one scares it off), then bring it
   in: the rarer it is, the more right answers it takes. When a fish runs you let out line or hold on; three misses snap
   the line. A common fish can go back on the hook as bait for something better. Five right in a row starts a frenzy.
   60 kinds of fish in six rarities, each fish with its own weight, now and then a shiny or an albino one; and 12 giants
   (rarity X), which turn up on their own, take eight, and get an entrance, a name and a photo on Nell's wall.
   What lasts, in GM.rec['fishing-frenzy'] (shared by every guide): log (one entry per kind), pets (the ones you took home,
   see js/gmaquarium.js), sight (giants that got away once and will be back) and scars[guide id]: questions you missed,
   each swimming around as a scarred fish until you get it right.
   The art is cut from painted sheets by tools/fishing-art.py. The title and main menu are in js/gmtitle.js. */
const FF_DIR = 'assets/fishing/', FF_ID = 'fishing-frenzy';
// the rarities: p: how often out of 100 casts, pulls: right answers to bring it in
const FF_RAR = [
  {k: 'C', n: 'Common', p: 45, pulls: 1, c: '#66757d'}, {k: 'U', n: 'Uncommon', p: 27, pulls: 2, c: '#357f49'}, {k: 'R', n: 'Rare', p: 16, pulls: 3, c: '#2b69b4'}, {k: 'E', n: 'Epic', p: 8, pulls: 4, c: '#8245ad'},
  {k: 'L', n: 'Legendary', p: 3, pulls: 5, c: '#bd6d00'}, {k: 'M', n: 'Mythic', p: 1.2, pulls: 6, c: '#bb2b4d'}, {k: 'X', n: 'Colossal', p: 0, pulls: 8, c: '#123f63'}];
// w: water, r: rarity, len: how long it's drawn (in the painting's pixels), lb: lightest and heaviest, t: when it's out
// (a dawn, d day, s dusk, n night), wag: how much its body bends, nov: too pale already for an albino;
// giants also have e: how they come up, say: what happens just before, nell: what Nell writes under the photo
const FF_FISH = {
  bluegill: {n: 'Bluegill', w: 'pond', r: 'C', len: 86, lb: [.2, 1.1], t: 'adsn', wag: .7, d: 'As flat as a plate and never too shy to bite. It’ll go after bait bigger than its own mouth.'},
  perch: {n: 'Yellow perch', w: 'pond', r: 'C', len: 104, lb: [.3, 1.6], t: 'ads', wag: 1, d: 'Perch travel in schools, so where there’s one there are usually more.'},
  pumpkinseed: {n: 'Pumpkinseed', w: 'pond', r: 'C', len: 76, lb: [.1, .9], t: 'ads', wag: .7, d: 'A little sunfish that eats snails, shells and all.'},
  shiner: {n: 'Golden shiner', w: 'pond', r: 'C', len: 84, lb: [.1, .7], t: 'adsn', wag: 1.1, d: 'Everybody uses these for bait. Hardly anybody stops to look at how pretty they are.'},
  bass: {n: 'Largemouth bass', w: 'pond', r: 'U', len: 176, lb: [2, 9], t: 'ads', wag: 1, d: 'Waits by a sunken log, then swallows its dinner in one gulp.'},
  bullhead: {n: 'Brown bullhead', w: 'pond', r: 'U', len: 146, lb: [.8, 3], t: 'sn', wag: 1, d: 'It has no scales, and taste buds all over its skin. It finds food in the dark by taste.'},
  goldfish: {n: 'Goldfish', w: 'pond', r: 'U', len: 104, lb: [.3, 4], t: 'ads', wag: 1, d: 'Somebody let their pet go, and it did very well for itself. They get much bigger with room to grow.'},
  crappie: {n: 'Black crappie', w: 'pond', r: 'U', len: 118, lb: [.4, 3.5], t: 'asn', wag: .8, d: 'It has a mouth like paper, so go easy on the hook. No two have the same spots.'},
  carp: {n: 'Common carp', w: 'pond', r: 'R', len: 212, lb: [6, 28], t: 'ds', wag: .9, d: 'Slow, strong and clever. A carp can remember a hook for months.'},
  koi: {n: 'Koi', w: 'pond', r: 'R', len: 196, lb: [4, 26], t: 'ads', wag: .9, nov: 1, d: 'Really just a carp, bred for its colors over hundreds of years. It may outlive whoever let it go.'},
  bowfin: {n: 'Bowfin', w: 'pond', r: 'R', len: 214, lb: [2, 16], t: 'asn', wag: 1.1, d: 'The last of a family from the time of the dinosaurs. It can gulp air when the water’s bad.'},
  pike: {n: 'Northern pike', w: 'pond', r: 'E', len: 300, lb: [8, 32], t: 'asn', wag: .9, d: 'Hangs dead still in the weeds, then shoots out like an arrow.'},
  gar: {n: 'Longnose gar', w: 'pond', r: 'E', len: 316, lb: [4, 40], t: 'ds', wag: .7, d: 'Its scales are as hard as teeth. People used to make arrowheads out of them.'},
  albinocat: {n: 'Albino channel catfish', w: 'pond', r: 'L', len: 262, lb: [6, 40], t: 'sn', wag: 1, nov: 1, d: 'Hardly any live to grow up in the wild. It’s hard to hide when you’re that color.'},
  moonkoi: {n: 'The moonlight koi', w: 'pond', r: 'M', len: 258, lb: [14, 38], t: 'n', wag: .9, nov: 1, d: 'It only comes up on dark nights, and from above it looks like clouds going past the moon.'},
  snapturtle: {n: 'Alligator snapping turtle', w: 'pond', r: 'X', len: 330, lb: [90, 230], t: 'adsn', wag: .15, e: 'rise', say: 'Something with a shell the size of a table is coming up.', d: 'It lies on the bottom with its mouth open and wiggles a pink bit of tongue that looks just like a worm.', nell: 'So that’s what’s been eating my bobbers. Look at the face on it!'},
  alligator: {n: 'American alligator', w: 'pond', r: 'X', len: 520, lb: [300, 1000], t: 'adsn', wag: .7, e: 'rise', say: 'That log is looking at you.', d: 'It can hold its breath for an hour, and longer when the water’s cold.', nell: 'I’ve been swimming in that pond since I was six. I may need to sit down.'},

  grayling: {n: 'Arctic grayling', w: 'river', r: 'C', len: 124, lb: [.6, 3], t: 'adsn', wag: 1, d: 'That big back fin is mostly for showing off.'},
  chub: {n: 'Creek chub', w: 'river', r: 'C', len: 92, lb: [.1, .7], t: 'adsn', wag: 1, d: 'The male carries pebbles in his mouth, one at a time, to build a nest.'},
  darter: {n: 'Rainbow darter', w: 'river', r: 'C', len: 62, lb: [.004, .012], t: 'ads', wag: .9, d: 'About as long as your finger. It only lives in clean water, so it’s good news when you see one.'},
  whitefish: {n: 'Mountain whitefish', w: 'river', r: 'C', len: 126, lb: [.5, 4], t: 'ads', wag: 1, d: 'Trout fishers grumble when they catch one. It was here first.'},
  trout: {n: 'Brown trout', w: 'river', r: 'U', len: 150, lb: [1, 8], t: 'ads', wag: 1, d: 'Faces upstream all day and lets the river bring the food.'},
  walleye: {n: 'Walleye', w: 'river', r: 'U', len: 172, lb: [2, 11], t: 'sn', wag: 1, d: 'Its glassy eyes shine like a cat’s, and it sees better in the dark than its dinner does.'},
  smallmouth: {n: 'Smallmouth bass', w: 'river', r: 'U', len: 148, lb: [1, 8], t: 'ads', wag: 1, d: 'Half the size of its cousin in the pond, and fights twice as hard.'},
  rainbow: {n: 'Rainbow trout', w: 'river', r: 'U', len: 160, lb: [1, 14], t: 'ads', wag: 1, d: 'Some of them go to sea, come back twice the size, and get called steelhead.'},
  salmon: {n: 'Sockeye salmon', w: 'river', r: 'R', len: 214, lb: [5, 14], t: 'ad', wag: 1, d: 'Silver at sea. It turns bright red on the swim home to the stream where it hatched.'},
  eel: {n: 'American eel', w: 'river', r: 'R', len: 220, lb: [1, 7], t: 'sn', wag: 2, d: 'Born in the open ocean, grown up in the river. It’ll cross wet grass to get around a dam.'},
  flathead: {n: 'Flathead catfish', w: 'river', r: 'R', len: 262, lb: [8, 80], t: 'sn', wag: .9, d: 'It finds a hole under a log it likes and stays there for years.'},
  paddlefish: {n: 'American paddlefish', w: 'river', r: 'E', len: 340, lb: [15, 110], t: 'ads', wag: .8, d: 'That paddle can feel the tiny electric signals from the plankton it eats.'},
  muskie: {n: 'Muskellunge', w: 'river', r: 'E', len: 322, lb: [10, 55], t: 'as', wag: .9, d: 'They call it the fish of ten thousand casts. Most people give up long before that.'},
  sturgeon: {n: 'Lake sturgeon', w: 'river', r: 'L', len: 370, lb: [60, 220], t: 'adsn', wag: .8, d: 'Its kind was here before the dinosaurs died out. A female can live past a hundred.'},
  ghost: {n: 'The ghost salmon', w: 'river', r: 'M', len: 262, lb: [16, 40], t: 'an', wag: 1, nov: 1, d: 'White as fog. It swims up the river when every other salmon has already gone home.'},
  bullshark: {n: 'Bull shark', w: 'river', r: 'X', len: 440, lb: [220, 600], t: 'adsn', wag: .9, e: 'breach', say: 'Is that a fin? In a river?', d: 'One of the few sharks that can live in fresh water. They’ve been found more than a thousand miles up a river.', nell: 'A shark! In my river! I’m going to have to change the sign.'},
  stingray: {n: 'Giant freshwater stingray', w: 'river', r: 'X', len: 480, lb: [250, 660], t: 'adsn', wag: .5, e: 'rise', say: 'The whole riverbed just moved.', d: 'One of the biggest freshwater fish there is. It can be wider than a car, and most people who live by one never see it.', nell: 'You thought you were standing on a sandbar, didn’t you? Everybody does.'},

  mackerel: {n: 'Atlantic mackerel', w: 'pier', r: 'C', len: 116, lb: [.6, 3], t: 'adsn', wag: 1.1, d: 'Never stops swimming. It would sink if it did.'},
  puffer: {n: 'Porcupine pufferfish', w: 'pier', r: 'C', len: 92, lb: [1, 5], t: 'dsn', wag: .35, d: 'Gulps water until it’s a ball of spikes. Mind your fingers.'},
  sardine: {n: 'Pacific sardine', w: 'pier', r: 'C', len: 74, lb: [.1, .4], t: 'adsn', wag: 1.2, d: 'You’ll never see just one. There can be millions of them in a single school.'},
  clownfish: {n: 'Clownfish', w: 'pier', r: 'C', len: 60, lb: [.03, .2], t: 'ads', wag: .8, d: 'It lives in a stinging anemone and doesn’t mind at all. Every one of them is born male.'},
  snapper: {n: 'Red snapper', w: 'pier', r: 'U', len: 164, lb: [3, 18], t: 'ads', wag: 1, d: 'Named for its teeth, not its temper.'},
  flyingfish: {n: 'Flying fish', w: 'pier', r: 'U', len: 112, lb: [.3, 1.6], t: 'ads', wag: 1.1, d: 'It can glide farther than a football field to get away from whatever is chasing it.'},
  lionfish: {n: 'Red lionfish', w: 'pier', r: 'U', len: 110, lb: [.5, 2.6], t: 'sn', wag: .35, d: 'Every one of those pretty spines on its back is full of venom.'},
  trigger: {n: 'Queen triggerfish', w: 'pier', r: 'U', len: 136, lb: [2, 12], t: 'ds', wag: .5, d: 'It wedges itself into a crack and locks its back fin up so nobody can pull it out.'},
  mahi: {n: 'Mahi-mahi', w: 'pier', r: 'R', len: 236, lb: [8, 70], t: 'ads', wag: 1, d: 'It grows so fast you can almost watch it, and it can change color in seconds.'},
  moray: {n: 'Green moray', w: 'pier', r: 'R', len: 250, lb: [5, 60], t: 'sn', wag: .9, d: 'It isn’t really green. The skin is brown underneath a coat of yellow slime.'},
  angler: {n: 'Humpback anglerfish', w: 'pier', r: 'R', len: 116, lb: [.5, 3], t: 'n', wag: .5, d: 'It carries its own light, and its own fishing rod. This one is a long way from home.'},
  sunfish: {n: 'Ocean sunfish', w: 'pier', r: 'E', len: 190, lb: [300, 1400], t: 'ad', wag: .3, d: 'Can weigh as much as a car. It lies on its side at the surface to warm up in the sun.'},
  tuna: {n: 'Bluefin tuna', w: 'pier', r: 'E', len: 290, lb: [90, 700], t: 'ads', wag: .8, d: 'Warm-blooded, and fast enough to pass a boat.'},
  swordfish: {n: 'Swordfish', w: 'pier', r: 'L', len: 400, lb: [120, 900], t: 'sn', wag: .7, d: 'It slashes with that bill. It doesn’t stab with it, whatever the stories say.'},
  coelacanth: {n: 'Coelacanth', w: 'pier', r: 'M', len: 290, lb: [60, 200], t: 'n', wag: .6, d: 'Everybody thought these died out with the dinosaurs, until one turned up in a net in 1938.'},
  greatwhite: {n: 'Great white shark', w: 'pier', r: 'X', len: 540, lb: [1500, 4500], t: 'adsn', wag: .9, e: 'breach', say: 'The gulls have all left.', d: 'It swims up from underneath so fast that all of it, two tons and more, can leave the water.', nell: 'I heard you yelling from inside the shop. I would’ve yelled too.'},
  hammerhead: {n: 'Great hammerhead', w: 'pier', r: 'X', len: 470, lb: [500, 1200], t: 'adsn', wag: 1, e: 'breach', say: 'There’s a very odd shape down there.', d: 'With eyes that far apart it can see all the way around itself, above and below.', nell: 'Who designed that head? I love it. I wouldn’t change a thing.'},
  whaleshark: {n: 'Whale shark', w: 'pier', r: 'X', len: 820, lb: [20000, 45000], t: 'adsn', wag: .6, e: 'rise', say: 'You thought that was the sea floor. It’s moving.', d: 'The biggest fish in the world, and it only eats tiny things. Its spots are as unique as a fingerprint.', nell: 'Biggest fish in the world, and gentle as a cow. Did you see it look at you?'},
  orca: {n: 'Orca', w: 'pier', r: 'X', len: 580, lb: [6000, 12000], t: 'adsn', wag: .7, e: 'breach', say: 'Something out there just took a breath.', d: 'Really the biggest dolphin there is. Every family has its own calls, and they stay together for life.', nell: 'It let you catch it. I’m sure of it. They’re smarter than the both of us.'},
  bluewhale: {n: 'Blue whale', w: 'pier', r: 'X', len: 1080, lb: [200000, 330000], t: 'adsn', wag: .5, e: 'breach', say: 'The whole horizon is rising.', d: 'The biggest animal that has ever lived. Its heart alone weighs about as much as a motorcycle.', nell: 'I don’t have words. I don’t have a frame big enough, either.'},

  smelt: {n: 'Rainbow smelt', w: 'ice', r: 'C', len: 78, lb: [.1, .4], t: 'adsn', wag: 1.1, d: 'A fresh one smells like cucumber. Nobody believes it until they try.'},
  sculpin: {n: 'Fourhorn sculpin', w: 'ice', r: 'C', len: 96, lb: [.2, 1], t: 'adn', wag: .7, d: 'All head. It hops along the bottom on those fins more than it swims.'},
  cisco: {n: 'Cisco', w: 'ice', r: 'C', len: 114, lb: [.3, 3.5], t: 'adsn', wag: 1, d: 'It lives way down where it’s cold and comes up at night to eat.'},
  stickleback: {n: 'Ninespine stickleback', w: 'ice', r: 'C', len: 58, lb: [.002, .009], t: 'ads', wag: 1, d: 'About as long as your thumb, with nine little spines along its back.'},
  char: {n: 'Arctic char', w: 'ice', r: 'U', len: 166, lb: [2, 11], t: 'ads', wag: 1, d: 'Lives farther north than any other freshwater fish.'},
  burbot: {n: 'Burbot', w: 'ice', r: 'U', len: 186, lb: [2, 12], t: 'sn', wag: 1.4, d: 'A cod that moved to fresh water. It’s busiest in the dead of winter.'},
  lumpfish: {n: 'Lumpfish', w: 'ice', r: 'U', len: 122, lb: [1, 14], t: 'adsn', wag: .35, d: 'It has a suction cup on its belly, so it can hang on to a rock and stay put.'},
  cod: {n: 'Arctic cod', w: 'ice', r: 'U', len: 116, lb: [.1, 1.2], t: 'adsn', wag: 1, d: 'It has a kind of antifreeze in its blood. Seals, whales and birds all live on it.'},
  laketrout: {n: 'Lake trout', w: 'ice', r: 'R', len: 252, lb: [8, 42], t: 'ads', wag: .9, d: 'Grows slowly in the cold. A big one may be older than you are.'},
  icefish: {n: 'Crocodile icefish', w: 'ice', r: 'R', len: 216, lb: [1, 7], t: 'asn', wag: .8, nov: 1, d: 'Its blood is clear. It’s the only animal with a backbone that gets by without the red stuff.'},
  wolffish: {n: 'Atlantic wolffish', w: 'ice', r: 'R', len: 236, lb: [6, 45], t: 'sn', wag: 1.1, d: 'Those teeth crush crabs and sea urchins all day. It grows a new set every year.'},
  taimen: {n: 'Siberian taimen', w: 'ice', r: 'E', len: 322, lb: [20, 110], t: 'as', wag: .9, d: 'The biggest trout in the world, more or less. Big ones have been known to eat ducks.'},
  opah: {n: 'Opah', w: 'ice', r: 'E', len: 200, lb: [60, 200], t: 'ds', wag: .3, d: 'The first fish anybody found that keeps its whole body warm. It’s as big around as a car tire.'},
  oarfish: {n: 'Giant oarfish', w: 'ice', r: 'L', len: 560, lb: [100, 600], t: 'sn', wag: 1.6, d: 'The longest bony fish there is. If you’ve ever heard a story about a sea serpent, it was probably this.'},
  frostpike: {n: 'The frost pike', w: 'ice', r: 'M', len: 392, lb: [55, 90], t: 'n', wag: .8, d: 'Folks here say it’s been under this ice longer than the hut has been on top of it.'},
  greenland: {n: 'Greenland shark', w: 'ice', r: 'X', len: 560, lb: [900, 2200], t: 'adsn', wag: .7, e: 'spy', say: 'Something very old is coming up, and it’s in no hurry.', d: 'It can live for three or four hundred years. This one may be older than the lighthouse.', nell: 'That shark was swimming around before there was a shop. Before there was a town!'},
  narwhal: {n: 'Narwhal', w: 'ice', r: 'X', len: 520, lb: [1800, 3500], t: 'adsn', wag: .6, e: 'spy', say: 'Something is poking at the ice from underneath.', d: 'That isn’t a horn. It’s a tooth that grows right out through its lip, up to ten feet long.', nell: 'My grandmother told me about these and I thought she was making it up. Sorry, Grandma.'},
  beluga: {n: 'Beluga whale', w: 'ice', r: 'X', len: 460, lb: [1500, 3000], t: 'adsn', wag: .6, nov: 1, e: 'spy', say: 'Can you hear that? Something’s singing.', d: 'Sailors called it the canary of the sea, because they could hear it chirping through the hull.', nell: 'It smiled at you. Don’t tell me it didn’t, I can see it right there in the picture.'},
};
const FF_IDS = Object.keys(FF_FISH);
const ffRi = k => FF_RAR.findIndex(r => r.k === FF_FISH[k].r), ffR = k => FF_RAR[ffRi(k)], ffBig = k => FF_FISH[k].r === 'X';
FF_IDS.forEach(k => { FF_FISH[k].pulls = ffR(k).pulls; });
// W, H: the painting's size; surf: its waterline; at: where the angler stands; swim: left, right, top and bottom of the
// open water; need: kinds of fish in the logbook before it opens; hole: ice fishing goes straight down
const FF_WATERS = [
  {k: 'pond', n: 'Willow Pond', need: 0, W: 1584, H: 672, surf: 296, at: [532, 207], swim: [640, 1500, 350, 560], moon: [820, 70], water: [30, 98, 108]},
  {k: 'river', n: 'Birch River', need: 6, W: 1376, H: 768, surf: 396, at: [452, 262], swim: [560, 1290, 452, 670], moon: [720, 52], water: [34, 104, 84]},
  {k: 'pier', n: 'Lighthouse Pier', need: 16, W: 1584, H: 672, surf: 322, at: [558, 252], swim: [670, 1500, 376, 580], moon: [760, 70], lamp: [563, 84, 60], water: [18, 78, 140]},
  {k: 'ice', n: 'Frost Lake', need: 28, W: 1408, H: 768, surf: 328, at: [396, 298], swim: [330, 1330, 440, 690], hole: 520, moon: [700, 66], lamp: [299, 236, 70], water: [20, 92, 112]},
];
const ffW = k => FF_WATERS.find(w => w.k === k) || FF_WATERS[0];
const ffRec = () => GM.rec[FF_ID] || (GM.rec[FF_ID] = {plays: 0});
const ffLog = () => { const r = ffRec(); return r.log || (r.log = {}); };
const ffScars = gid => { const r = ffRec(); r.scars = r.scars || {}; return r.scars[gid] || (r.scars[gid] = {}); };
const ffKinds = () => FF_IDS.filter(k => ffLog()[k]).length;
const ffOpen = w => ffKinds() >= w.need;
const ffLb = x => x >= 4000 ? (x / 2000).toFixed(x < 20000 ? 1 : 0) + ' tons' : x >= 100 ? Math.round(x).toLocaleString() + ' lb' : x >= .995 ? x.toFixed(1) + ' lb' : x * 16 >= 1 ? (x * 16).toFixed(1) + ' oz' : (x * 16).toFixed(2) + ' oz';
// how big it is for its kind, from its weight; a huge one is heavier than its kind is supposed to get
const ffU = (k, lb) => { const [a, b] = FF_FISH[k].lb; return (lb - a) / (b - a); };
const ffSize = (k, lb) => { const u = ffU(k, lb); return ffBig(k) ? '' : u > 1.001 ? 'Huge' : u > .8 ? 'Big' : u < .01 ? 'Tiny' : ''; };
const FF_VAR = {shiny: 'Shiny', albino: 'Albino'};
const ffChips = (k, lb, v) => `<span class="ff-chips"><i style="--rc:${ffR(k).c}">${ffR(k).n}</i>${v ? `<i class="v ${v}">${FF_VAR[v]}</i>` : ''}${lb && ffSize(k, lb) ? `<i class="z">${ffSize(k, lb)}</i>` : ''}</span>`;
const ffDate = t => new Date(t).toLocaleDateString(undefined, {month: 'long', day: 'numeric', year: 'numeric'});
const ffImg = (p, c = '') => `<img class="${c}" alt="" draggable="false" src="${FF_DIR}${p}.webp">`;
const FF_NAMES = ['Old Hook', 'Lefty', 'Biscuit', 'Captain', 'Slippery Jim', 'Duchess', 'Grumbles', 'Patches', 'Houdini', 'Marlow', 'Dodger', 'Nibbles', 'The Judge', 'Whiskey', 'Pearl', 'Chester'];
const ffLow = n => /^(Arctic|Atlantic|American|Pacific|Siberian|Greenland|The )/.test(n) ? n.replace(/^The /, 'the ') : n.toLowerCase();   // a fish's name in the middle of a sentence
const ffHash = t => [...String(t)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const ffPlainA = it => it.ans || it.word || (it.q && it.q.ch ? it.q.ch[it.q.ok] : it.q && it.q.answer) || '';

/* ---- a fish on a canvas, for the trip and the aquarium ---- */
// its picture in its own colors, golden or pale, with a little of the water's color over it
function ffSkin(im, v, water, tint){
  const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d', {willReadFrequently: !!v}); x.drawImage(im, 0, 0);
  if (v){ const d = x.getImageData(0, 0, c.width, c.height), p = d.data; for (let i = 0; i < p.length; i += 4){ if (!p[i + 3]) continue; const l = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255;
      if (v === 'albino'){ const q = Math.min(1, .3 + l * .9); p[i] = p[i] * .16 + 255 * q * .84; p[i + 1] = p[i + 1] * .12 + 236 * q * .88; p[i + 2] = p[i + 2] * .12 + 222 * q * .88; }
      else { const q = Math.min(1, l * 1.5); const g = .84 * Math.min(1, l * 3); p[i] = p[i] * .16 + (96 + 159 * q) * g; p[i + 1] = p[i + 1] * .16 + (48 + 158 * q) * g; p[i + 2] = p[i + 2] * .16 + (4 + 74 * q * q * q) * g; } }
    x.putImageData(d, 0, 0); }
  if (water && tint){ x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgba(${water.join()},${tint})`; x.fillRect(0, 0, c.width, c.height); }
  return c;
}
// drawn around 0,0 in upright slices that ripple from the head to the tail, so the body bends as it swims
function ffStrip(T, im, w, h, n, ph, wag, amp){
  const long = wag > 1.3; for (let i = 0; i < n; i++){ const u = (i + .5) / n, b = Math.pow(1 - u, long ? .7 : 1.7), dy = Math.sin(ph + u * (long ? 5.5 : 2.8)) * b * amp; T.drawImage(im, i * im.width / n, 0, im.width / n, im.height, -w / 2 + i * w / n, -h / 2 + dy, w / n + .7, h); }
}
// glints on a shiny one, and the anglerfish's own light
function ffExtras(T, sp, v, w, h, t){
  if (v === 'shiny') for (let i = 0; i < 4; i++){ const q = (t * .55 + i * .27) % 1, a = Math.sin(q * Math.PI), s = h * .15 * a, n = Math.floor(t * .55 + i * .27) * 7 + i * 13, x = (((n * 37) % 70) / 100 - .35) * w, y = (((n * 53) % 50) / 100 - .28) * h; T.fillStyle = `rgba(255,250,214,${a})`; T.beginPath(); T.moveTo(x, y - s); T.quadraticCurveTo(x, y, x + s, y); T.quadraticCurveTo(x, y, x, y + s); T.quadraticCurveTo(x, y, x - s, y); T.quadraticCurveTo(x, y, x, y - s); T.fill(); }
  if (sp === 'angler'){ const x = (FF_LURE[0] - .5) * w, y = (FF_LURE[1] - .5) * h, r = h * (.5 + .08 * Math.sin(t * 2.4)), g = T.createRadialGradient(x, y, 0, x, y, r); T.save(); T.globalCompositeOperation = 'lighter'; g.addColorStop(0, 'rgba(255,244,170,.95)'); g.addColorStop(.18, 'rgba(255,226,130,.5)'); g.addColorStop(1, 'rgba(120,220,220,0)'); T.fillStyle = g; T.fillRect(x - r, y - r, r * 2, r * 2); T.restore(); }
}
const FF_LURE = [.93, .26];

/* ---- the ones you took home: GM.rec['fishing-frenzy'].pets, by id. w: the tank ('hall' for giants), nm: its name ---- */
const FF_CAP = 15, ffPets = () => { const r = ffRec(); return r.pets || (r.pets = {}); };
const ffTank = w => Object.entries(ffPets()).filter(([, p]) => p.w === w && FF_FISH[p.f]).map(([id, p]) => ({id, ...p})).sort((a, b) => a.t - b.t);
function ffHome(o){ const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6); ffPets()[id] = {w: ffBig(o.f) ? 'hall' : FF_FISH[o.f].w, t: Date.now(), ...o, lb: Math.round(o.lb * 1e4) / 1e4}; gmSave(); return id; }
const ffFPic = (k, v, c = '') => `<img class="${c}${v ? ' v-' + v : ''}" alt="" draggable="false" src="${FF_DIR}fish/${k}.webp">`;
// the photo you took when a giant came up
const ffPhoto = p => `<figure class="ff-photo"><div class="ff-shot ${p.day || 'd'}" style="background-image:url(${FF_DIR}bg/${FF_FISH[p.f].w}.webp)">${ffFPic(p.f, p.v, 'gi ' + FF_FISH[p.f].e)}${ffImg('angler/cheer', 'me')}</div><figcaption><b>${esc(p.nm || FF_FISH[p.f].n)}</b><small>${esc(FF_FISH[p.f].n)}, ${ffLb(p.lb)}</small></figcaption></figure>`;
function ffWall(){
  const l = ffTank('hall').reverse(); return `<div class="ff-wall"><h2>Nell’s wall</h2>${l.length ? `<div>${l.map(p => `<section>${ffPhoto(p)}<p>“${FF_FISH[p.f].nell}”</p><small>${ffDate(p.t)}</small></section>`).join('')}</div>` : '<p class="ff-none">There’s nothing up here yet. Catch something so big that nobody would believe you without a picture.</p>'}</div>`;
}

/* ---- the logbook: a page of kinds per water on the left, the one you're reading about on the right ---- */
function ffBook(w, f){
  const L = ffLog(), W = w === 'giants' ? {k: 'giants', n: 'Giants'} : ffW(w), big = W.k === 'giants', ids = FF_IDS.filter(k => big ? ffBig(k) : FF_FISH[k].w === W.k && !ffBig(k)).sort((a, b) => ffRi(a) - ffRi(b)); f = f && ids.includes(f) ? f : ids.find(k => L[k]) || ids[0]; const F = FF_FISH[f], e = L[f], R = ffR(f), away = GMR ? ffScarList(GMR.gid).length : 0;
  const pic = (k, c) => `<img class="${c}${L[k] ? '' : ' dark'}" alt="" draggable="false" src="${FF_DIR}fish/${k}.webp">`, shot = big && e && ffTank('hall').filter(p => p.f === f).pop();
  const when = {a: 'Look for it at dawn', d: 'Look for it in daylight', s: 'Look for it around sunset', n: 'It only comes out at night'}[F.t.length > 3 ? 'x' : F.t === 'n' ? 'n' : F.t.includes('a') && !F.t.includes('d') ? 'a' : F.t.includes('d') ? 'd' : 's'] || 'It could be out at any time of day';
  const facts = e && `<dl><div><dt>Heaviest</dt><dd>${ffLb(e.best)}</dd></div>${e.low && e.n > 1 ? `<div><dt>Lightest</dt><dd>${ffLb(e.low)}</dd></div>` : ''}<div><dt>Caught</dt><dd>${e.n}</dd></div></dl>${e.v ? `<p class="ff-vs">${Object.keys(FF_VAR).filter(v => e.v[v]).map(v => `<span>${ffFPic(f, v)}${FF_VAR[v]}</span>`).join('')}</p>` : ''}${e.q ? `<div class="ff-with"><small>Caught with</small><p>${qInline(e.q)}</p><p><b>${qInline(e.a || '')}</b></p></div>` : ''}`;
  return `<div class="ff-book${big ? ' giants' : ''}" data-w="${W.k}" data-f="${f}"><div class="ff-pgl"><div class="ff-tabs">${[...FF_WATERS, {k: 'giants', n: 'Giants'}].map(x => `<button class="${x.k === W.k ? 'on' : ''}" data-ffb="${x.k}">${esc(x.n)}</button>`).join('')}</div>
      <div class="ff-kinds">${ids.map(k => `<button class="${k === f ? 'on' : ''}" data-ffb="${W.k}:${k}" style="--rc:${ffR(k).c}" title="${L[k] ? esc(FF_FISH[k].n) : 'Not caught yet'}" aria-label="${L[k] ? esc(FF_FISH[k].n) : 'Not caught yet'}, ${ffR(k).n}">${pic(k, '')}</button>`).join('')}</div><p class="ff-count"><span>${ffKinds()} of ${FF_IDS.length} caught</span>${away ? `<button data-ffx="away">${away} got away</button>` : ''}</p></div>
    <div class="ff-pgr">${shot ? ffPhoto(shot) : pic(f, 'ff-bigf')}${e ? `<h3>${esc(F.n)}</h3>${ffChips(f)}<p class="ff-note">${F.d}</p>${facts}`
      : `<h3>Not caught yet</h3>${ffChips(f)}<p class="ff-note">${big ? `Somebody saw it at ${esc(ffW(F.w).n)}. Nobody has a picture.` : `${when}.`}</p>`}</div></div>`;
}
// another page: the book itself stays where it is and only what changed is swapped (no fading, no moving)
function ffTurn(box, w, f){
  const t = document.createElement('div'); t.innerHTML = ffBook(w, f); const n = t.firstElementChild, same = box.dataset.w === n.dataset.w; box.querySelector('.ff-pgr').replaceWith(n.querySelector('.ff-pgr'));
  if (same) box.querySelectorAll('.ff-kinds button').forEach(b => b.classList.toggle('on', b.dataset.ffb === n.dataset.w + ':' + n.dataset.f));
  else { box.querySelectorAll('.ff-tabs button').forEach(b => b.classList.toggle('on', b.dataset.ffb === n.dataset.w)); box.querySelector('.ff-kinds').replaceWith(n.querySelector('.ff-kinds')); }
  box.classList.toggle('giants', n.classList.contains('giants')); box.dataset.w = n.dataset.w; box.dataset.f = n.dataset.f;
}
const ffScarList = gid => Object.values(ffScars(gid)).sort((a, b) => b.t - a.t);
function ffAway(gid){
  const l = ffScarList(gid); if (!l.length) return '<p class="gt-ps">Nothing’s got away from you yet.</p>';
  return `<ul class="ff-away">${l.map(s => `<li>${ffImg('fish/' + s.f)}<div><b>${esc(s.name)}</b><small>${esc(FF_FISH[s.f].n)} · last seen at ${esc(ffW(FF_FISH[s.f].w).n)}</small><p>${qInline(s.q.q)}</p>${s.q.review ? `<p class="gm-rev">Review: ${qInline(s.q.review)}</p>` : ''}</div></li>`).join('')}</ul>`;
}
function ffOverlay(t, h, cls){
  ffOverlayOff(); const st = $('#gmStage'); if (!st) return;
  st.insertAdjacentHTML('beforeend', `<div class="ff-over ${cls || ''}" role="dialog" aria-label="${esc(t)}"><div class="ff-overin">${h}</div><button class="ff-btn ff-close" data-ffx="close">Close</button></div>`);
  st.querySelector('.ff-close').focus({preventScroll: true});
}
function ffOverlayOff(){ const o = document.querySelector('.ff-over'); if (o) o.remove(); return !!o; }
document.addEventListener('click', e => {
  if (!GMR || GMR.id !== FF_ID) return;
  const b = e.target.closest('[data-ffb]'); if (b){ const box = b.closest('.ff-book'), [w, f] = b.dataset.ffb.split(':'); ffTurn(box, w, f); gsPlay('card'); return; }
  const x = e.target.closest('[data-ffx]'); if (!x) return; const a = x.dataset.ffx;
  if (a === 'close'){ ffOverlayOff(); gsPlay('card'); } else if (a === 'book'){ ffOverlay('Logbook', ffBook(ffHere()), 'book'); gsPlay('card'); }
  else if (a === 'away') ffOverlay('The ones that got away', `<div class="gtr-page gtr-away"><h2>The ones that got away</h2><div class="gtr-in">${ffAway(GMR.gid)}</div></div>`);
  else if (a === 'wall'){ ffOverlay('Nell’s wall', ffWall(), 'wall'); gsPlay('card'); } else if (a === 'aq'){ if (GMR.at === 'play') gtFade(() => { gmStart(guideById(GMR.gid), FF_ID, false, 'setup'); FFA.open(); }); else gtFade(() => FFA.open(x.dataset.v)); }
  else if (a === 'shop') gtFade(() => gmStart(guideById(GMR.gid), FF_ID, false, 'setup'));
  else if (a === 'nell') ffSay($('.ff-words') ? null : ffTalk(guideById(GMR.gid)), 0); else if (a === 'how') ffSay(FF_HOW, 1); else if (a === 'next'){ const [l, i] = GMR.talk || [FF_HOW, 0]; ffSay(l, i + 1); if (i + 1 >= l.length && l === FF_HOW){ GM.opt[FF_ID + ':met'] = 1; gmSave(); } }
});
// Esc closes the logbook before anything else hears it (this file loads before gmtitle.js)
window.addEventListener('keydown', e => { if (e.key === 'Escape' && GMR && GMR.id === FF_ID && !document.querySelector('#gtPause') && document.querySelector('.ff-over')){ e.preventDefault(); e.stopImmediatePropagation(); ffOverlayOff(); } }, true);
const ffHere = () => { const w = ffW(GM.opt[FF_ID + ':water'] || 'pond'); return ffOpen(w) ? w.k : 'pond'; };

/* =========================================================================================
   The trip
   ========================================================================================= */
GB[FF_ID] = (() => {
  let R, S, C, X, IM = {}, SP = {}; const AH = 144, TC = document.createElement('canvas'), AU = document.createElement('canvas');
  const $s = q => S.querySelector(q), rnd = (a, b) => a + Math.random() * (b - a), cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
  // the angler's poses: size, where the feet are and where the rod ends (in the picture's own pixels)
  const POSE = {wait: [541, 549, 92, 537, 3], back: [419, 569, 296, 2, 3], cast: [506, 631, 126, 501, 4], reel: [506, 631, 126, 501, 4], fight: [367, 629, 131, 363, 17], cheer: [246, 600, 139, 5, 57], snap: [261, 545, 138, 5, 4]};
  const load = p => IM[p] || (IM[p] = new Promise(ok => { const i = new Image(); i.onload = i.onerror = () => ok(i); i.src = FF_DIR + p + '.webp'; }).then(i => (IM[p] = i)));

  /* ---- a fish's picture, tinted by the water, as a dark shape, or with the scars of an old fight ---- */
  function sprite(id, kind, v){
    const key = R.w.k + id + kind + (v || ''); if (SP[key]) return SP[key]; const im = IM['fish/' + id]; if (!im || !im.width) return null;
    const wc = R.w.water; let c;
    if (kind === 'dark'){ const pad = 14; c = document.createElement('canvas'); c.width = im.width + pad * 2; c.height = im.height + pad * 2; const x = c.getContext('2d'); x.filter = 'blur(5px)'; x.drawImage(im, pad, pad); x.filter = 'none'; x.globalCompositeOperation = 'source-atop'; x.fillStyle = `rgb(${wc.map(v => Math.round(v * .3)).join()})`; x.fillRect(0, 0, c.width, c.height); c.pad = pad; return SP[key] = c; }
    c = ffSkin(im, v, wc, kind === 'scar' ? .3 : kind === 'under' ? .6 : .15); c.pad = 0;
    if (kind === 'scar'){ const x = c.getContext('2d'); x.globalCompositeOperation = 'source-atop'; x.lineCap = 'round'; const w = im.width, h = im.height;
      [[.42, .36, .50, .58], [.47, .34, .55, .55], [.62, .42, .66, .6]].forEach(([a, b, d, e]) => { x.strokeStyle = 'rgba(70,20,20,.55)'; x.lineWidth = h * .035; x.beginPath(); x.moveTo(a * w, b * h); x.lineTo(d * w, e * h); x.stroke(); x.strokeStyle = 'rgba(255,214,196,.9)'; x.lineWidth = h * .016; x.stroke(); }); }
    return SP[key] = c;
  }
  function drawFish(f){
    const F = FF_FISH[f.sp], im = sprite(f.sp, f.look, f.look === 'dark' ? '' : f.v2); if (!im || f.a <= 0) return; const L = F.len * f.k, k = L / (im.width - im.pad * 2), h = im.height * k, w = im.width * k, n = Math.max(12, Math.min(44, Math.round(w / 7)));
    // a dark shape is see-through, so its slices are put together on a spare canvas first (overlapping, they'd show stripes)
    const dark = f.look === 'dark', al = f.a * (dark ? ffBig(f.sp) ? .8 : .62 : 1), amp = L * .05 * F.wag * (GT.still ? .3 : 1) * (1 + f.fast * .8), m = Math.ceil(amp * 1.2 + 4), q = al < 1 ? 2 : 1; let T = X;
    if (al < 1){ T = TC.getContext('2d'); TC.width = Math.ceil((w + 4) * q); TC.height = Math.ceil((h + m * 2) * q); T.setTransform(q, 0, 0, q, (w / 2 + 2) * q, (h / 2 + m) * q); }
    X.save(); X.translate(f.x, f.y); X.rotate(f.rot || 0); X.scale(f.turn, 1); ffStrip(T, im, w, h, n, f.ph, F.wag, amp);
    if (al < 1){ X.globalAlpha = al; X.drawImage(TC, -w / 2 - 2, -h / 2 - m, TC.width / q, TC.height / q); }
    if (!dark) ffExtras(X, f.sp, f.v2, w, h, R.t + f.id);
    X.restore();
    if (f.look === 'scar'){ const m = mouth(f); X.save(); X.globalAlpha = f.a; X.strokeStyle = 'rgba(230,235,235,.8)'; X.lineWidth = 1; X.beginPath(); X.moveTo(m[0], m[1]); X.quadraticCurveTo(m[0] - f.dir * 8, m[1] + 16, m[0] - f.dir * (26 + Math.sin(f.ph) * 4), m[1] + 20); X.stroke(); X.restore(); }
  }
  const mouth = f => { const l = FF_FISH[f.sp].len * f.k * .48, r = f.rot || 0; return [f.x + Math.cos(r) * l * f.turn, f.y + Math.sin(r) * l * f.turn + (f.sp === 'puffer' || f.sp === 'sunfish' ? 0 : 3)]; };

  /* ---- who's in the water ---- */
  const part = () => { const t = R.used / R.len; return t < .2 ? 'a' : t < .6 ? 'd' : t < .8 ? 's' : 'n'; };
  // the rarity first, then a kind of that rarity: right answers in a row and bait both bring in better fish
  function species(o = {}){
    const p = part(), lo = o.min || 0, hi = o.max == null ? 5 : o.max, luck = R.fz ? 1 : Math.min(6, R.streak) * .3 + (o.luck || 0), all = FF_IDS.filter(k => FF_FISH[k].w === R.w.k && !ffBig(k) && ffRi(k) >= lo && ffRi(k) <= hi); let l = all.filter(k => FF_FISH[k].t.includes(p)); if (!l.length) l = all;
    const pick = (a, w) => { const t = a.map(w); let x = Math.random() * t.reduce((m, n) => m + n, 0); return a.find((_, i) => (x -= t[i]) <= 0) || a[0]; };
    const ri = pick([...new Set(l.map(ffRi))], i => FF_RAR[i].p * (1 + luck * i * .3));
    // a kind that isn't in the logbook yet turns up a bit more often
    return pick(l.filter(k => ffRi(k) === ri), k => (ffLog()[k] ? 1 : 1.6) * (R.fish.some(f => f.sp === k) ? .4 : 1));
  }
  // how heavy this one is: most are small to middling, a few are tiny, and one in 25 is heavier than its kind should get
  function heft(sp){ const [a, b] = FF_FISH[sp].lb; if (ffBig(sp)){ const u = Math.pow(Math.random(), 1.4); return {lb: a + (b - a) * u, k: .94 + u * .12}; }
    if (Math.random() < .04){ const u = Math.random(); return {lb: b * (1.15 + u * .85), k: 1.32 + u * .16}; } const u = Math.pow(Math.random(), 1.8); return {lb: a + (b - a) * u, k: .8 + u * .4}; }
  function add(sp, o = {}){
    const w = R.w.swim, F = FF_FISH[sp], left = R.w.hole ? Math.random() < .5 : false, H = heft(sp), vr = Math.random(), L = F.len, seen = rnd(Math.max(w[0], R.cam || 0), Math.min(w[1], (R.cam || 0) + (R.view ? R.view.vw : 900)));
    // big ones keep to the deeper water, and nobody swims on top of anybody else
    const lanes = Array.from({length: 7}, () => lerp(w[2], w[3], cl(rnd(F.pulls > 5 ? .6 : F.pulls > 2 ? .35 : 0, 1), 0, 1))).sort((a, b) => room(b) - room(a)); function room(y){ return Math.min(999, ...R.fish.map(f => Math.abs(f.y - y))); }
    const f = {id: ++R.fid, sp, ...H, v2: ffBig(sp) || F.nov && vr > .02 ? '' : vr < .02 ? 'shiny' : vr < .032 ? 'albino' : '', x: o.in ? (R.fz ? rnd(R.w.at[0] + 120, reach()) : seen) : left ? w[0] - 260 - L : w[1] + 200 + L, y: cl(lanes[0], w[2], w[3] - 10), dir: o.in ? (Math.random() < .5 ? 1 : -1) : left ? 1 : -1, v: rnd(16, 34), ph: rnd(0, 6), a: o.in ? 0 : 1, fast: 0, st: 'swim', look: 'dark', rot: 0, come: o.in ? 0 : 1, ...o};
    f.turn = f.dir; f.y0 = f.y; R.fish.push(f); return f;
  }
  function stock(){
    // a couple move on, others arrive; now and then one that got away before
    const here = R.fish.filter(f => f.st === 'swim'); if (here.length >= 5) here.slice(0, 2).forEach(leave);
    const n = () => R.fish.filter(f => f.st === 'swim').length;
    const old = ffScarList(R.gid).filter(s => FF_FISH[s.f].w === R.w.k && s.t < R.t0 && !R.fish.some(f => f.scar === s) && !R.met.has(s.k));
    if (old.length && (R.used === 0 || R.used % 2 === 0)){ const s = old[Math.floor(Math.random() * old.length)]; R.met.add(s.k); const f = add(s.f, {scar: s, look: 'scar', in: 1}); f.k *= 1.08; gmLater(() => tip('scar'), 1500); }
    if (R.bait) add(species({min: 2, luck: 1}));
    while (n() < 5) add(species());
  }
  /* ---- a giant: about one cast in a hundred, sooner if one got away from you here before ---- */
  function giant(){
    const r = R, sight = ffRec().sight || {}, l = FF_IDS.filter(k => ffBig(k) && FF_FISH[k].w === r.w.k), seen = l.filter(k => sight[k]); if (r.big || r.used < 1 || left() < 1 || ffKinds() < 3) return null;
    if (Math.random() > (seen.length ? .05 : .009) * (1 + Math.min(6, r.streak) * .15)) return null;
    const w = l.map(k => sight[k] ? 8 : ffLog()[k] ? 1 : 4); let x = Math.random() * w.reduce((a, b) => a + b, 0); return l.find((k, i) => (x -= w[i]) <= 0) || l[0];
  }
  // everything else clears out, a huge shadow goes past, and then it stays to have a look at you
  async function visit(k){
    const r = R; r.big = k; await load('fish/' + k); if (GMR !== r || r.done) return;   // its picture may be from another water
    const sw = r.w.swim, F = FF_FISH[k]; r.col = 1; r.ph = 'wait'; tipOff(); r.fish.forEach(f => flee(f, rnd(260, 480))); cap(F.say, 5); sfx('deep');
    after(2.2, () => { const L = F.len, f = add(k, {in: 1, a: 1, x: r.cam + r.view.vw + L * .6, y: lerp(sw[2], sw[3], .55), dir: -1, st: 'cross', v: 190 + L * .12}); f.y0 = f.y; f.turn = -1; r.wob = .5; });
  }
  function settle(f){ const r = R; f.st = 'swim'; f.dir = 1; f.v = 26; f.x = r.w.hole ? 60 : r.w.at[0] + 40; f.a = 0; f.come = 0; f.y0 = f.y; r.ph = 'look'; hud(); tip('giant'); }
  function cap(t, s = 4){ const b = $s('#ffCap'); b.innerHTML = `<p style="animation-duration:${s}s">${esc(t)}</p>`; }
  function leave(f){ f.st = 'go'; f.dir = f.x > (R.w.swim[0] + R.w.swim[1]) / 2 || !R.w.hole ? 1 : -1; f.v = 80; }
  function flee(f, v = 420){ f.st = 'go'; f.dir = f.x > (R.lure ? R.lure.x : R.cam + R.view.vw / 2) || !R.w.hole ? 1 : -1; f.v = v; f.fast = 1.4; }

  /* ---- starting ---- */
  async function start(r, st){
    R = r; S = st; r.w = ffW(ffHere()); r.len = r.len || 10; Object.assign(r, {used: 0, tod: 0, fish: [], fid: 0, bits: [], q2: [], haul: [], streak: 0, strands: 3, bait: null, met: new Set(), pose: 'wait', lure: null, cam: null, px: matchMedia('(pointer:coarse)').matches ? .5 : .3, t: 0, ph: 'wait', wob: 0, slot: Math.max(0, gmSources(guideById(r.gid)).findIndex(s => gmSel(guideById(r.gid)).includes(s.key))) % 8});
    st.innerHTML = `<div class="ff-trip" data-w="${r.w.k}"><div class="ff-view" id="ffV"><canvas id="ffC" aria-label="${esc(r.w.n)}"></canvas><div class="ff-spots" id="ffSpots"></div></div>
      <div class="ff-hud"><button class="ff-btn wood" data-gb="pack">Pack up</button><span class="ff-tag" id="ffCasts"></span><span class="ff-tag" id="ffLb"></span><span class="ff-bobs" id="ffBobs" role="img"></span></div>
      <div class="ff-strands" id="ffStr" hidden></div><div class="ff-turn" id="ffTurn" hidden></div><div class="ff-ask" id="ffAsk" hidden></div><div id="ffRar" aria-live="polite"></div><div id="ffCap" aria-live="polite"></div><div id="ffTip"></div><div id="ffCard"></div><div class="ff-toasts" id="ffToasts" aria-live="polite"></div><div id="ffFlash"></div><div class="ff-end" id="gbMain" hidden></div></div>`;
    C = $s('#ffC'); X = C.getContext('2d'); r.mood = () => r.fz ? 'frenzy' : r.col ? 'giant' : r.w.k; hud();
    await Promise.all([load('bg/' + r.w.k), ...FF_IDS.filter(k => FF_FISH[k].w === r.w.k).map(k => load('fish/' + k)), ...Object.keys(POSE).map(p => load('angler/' + p)), load('items/bobber'), load('items/lure' + r.slot)]);
    if (GMR !== r) return;
    r.view = {}; size(); r.ro = new ResizeObserver(size); r.ro.observe($s('#ffV')); r.timers.push(() => r.ro.disconnect());
    let last = performance.now(); const loop = now => { if (GMR !== r || r.stop) return; const dt = Math.min(.05, (now - last) / 1000); last = now; if (!document.getElementById('gtPause')) tick(dt); draw(); r.raf = requestAnimationFrame(loop); }; r.raf = requestAnimationFrame(loop); r.timers.push(() => cancelAnimationFrame(r.raf));
    for (let i = 0; i < 4; i++) add(species(), {in: 1}); look();
    // the two songs that start all of a sudden are fetched ahead of time
    if (GSFX.on) gmLater(() => ['frenzy', 'giant'].forEach(k => fetch(GM_MUSIC[FF_ID][k].file).then(r => r.blob()).catch(() => {})), 4000);
  }
  function size(){
    const v = $s('#ffV'); if (!v) return; const w = v.clientWidth, h = v.clientHeight, d = Math.min(1.75, devicePixelRatio || 1); if (!w || !h) return; C.width = Math.round(w * d); C.height = Math.round(h * d);
    const W = R.w, k = Math.max(w / W.W, h / W.H), vw = w / k, vh = h / k; Object.assign(R.view, {w, h, d, k, vw, vh, y: cl(W.surf - vh * .45, 0, W.H - vh), wide: S.querySelector('.ff-trip').clientWidth > v.clientHeight && matchMedia('(min-width:821px)').matches});
    if (R.cam == null) R.cam = cl(W.at[0] - vw * .2, 0, W.W - vw);
  }
  // things that happen after a moment, on the game's own clock (so a pause holds them too)
  const after = (s, fn) => R.q2.push({at: R.t + s, fn});

  /* ---- the frame-by-frame world ---- */
  function tick(dt){
    const r = R, W = r.w, sw = W.swim, v0 = r.view; r.t += dt; r.tod += (r.used / r.len - r.tod) * Math.min(1, dt * .6);
    r.q2.filter(q => q.at <= r.t).forEach(q => { r.q2.splice(r.q2.indexOf(q), 1); q.fn(); });
    r.fish.forEach(f => {
      f.ph += dt * (5 + f.fast * 9 + (f.st === 'swim' ? f.v * .06 : 4)); f.a = Math.min(1, f.a + dt * 1.5);
      if (f.st === 'swim'){ const a = r.fz ? r.w.at[0] + 90 : sw[0], b = r.fz && v0.wide ? reach() + 60 : sw[1]; if (f.come && f.x > a && f.x < b - 40) f.come = 0; f.x += f.v * (f.come ? 5 : 1) * f.dir * dt; f.y = f.y0 + Math.sin(r.t * .5 + f.id) * 7; if (f.x > b && f.dir > 0 || f.x < a && f.dir < 0) f.dir *= -1; f.fast *= 1 - dt * 2; }
      else if (f.st === 'go'){ f.x += f.v * f.dir * dt; if (f.sink){ f.y += 46 * dt; f.a = Math.max(0, f.a - dt * 2.2); } f.rot *= 1 - dt * 3; if (f.x > W.W + 700 || f.x < -700) f.st = 'out'; }
      else if (f.st === 'cross'){ f.x += f.v * f.dir * dt; f.y = f.y0 + Math.sin(r.t * .8) * 10; if (f.x < r.cam - FF_FISH[f.sp].len * .6) settle(f); }
      else if (f.st === 'up') breachTick(f, dt);
      else if (f.st === 'nose'){ const L = FF_FISH[f.sp].len * f.k, tx = r.lure.x - f.dir * (L * .5 + 34 + Math.sin(r.t * 1.6) * 7), ty = r.lure.y + Math.sin(r.t * 1.1) * 4; f.x += (tx - f.x) * Math.min(1, dt * 2.4); f.y += (ty - f.y) * Math.min(1, dt * 2.4); f.rot *= 1 - dt * 4; }
      else if (f.st === 'hook'){ // pulled toward the angler as it comes in, and always fighting
        const g = f.goal, run = f.run ? 1 : 0; f.hx += (g[0] - f.hx) * Math.min(1, dt * (run ? 2.6 : 1.5)); f.hy += (g[1] - f.hy) * Math.min(1, dt * 1.5);
        f.fast = lerp(f.fast, run ? 1.3 : .7, dt * 3); const home = !W.hole || f.hx > W.hole ? -1 : 1; f.dir = run ? -home : home; const T = GT.still ? .25 : 1;
        f.x = f.hx + Math.sin(r.t * 2.3) * 13 * T + Math.sin(r.t * 5.1) * 4 * T; f.y = f.hy + Math.sin(r.t * 3.1 + 1) * 8 * T; f.rot = Math.sin(r.t * 3.7) * .1 * T; }
      else if (f.st === 'leap'){ f.lt += dt / f.ld; const t = Math.min(1, f.lt); f.x = lerp(f.from[0], f.to[0], t); f.y = lerp(f.from[1], f.to[1], t) - Math.sin(t * Math.PI) * f.hi; f.rot = lerp(-.7, .5, t) * f.dir; f.fast = 1; if (t >= 1){ f.st = 'out'; if (f.then) f.then(); } }
      f.turn += (f.dir - f.turn) * Math.min(1, dt * 6); if (Math.abs(f.turn) < .12) f.turn = f.dir * .12;
    });
    r.fish = r.fish.filter(f => f.st !== 'out');
    // the lure in the air, then sinking
    const l = r.lure; if (l){ if (l.st === 'fly'){ l.t += dt / .75; const t = Math.min(1, l.t); l.x = lerp(l.from[0], l.to, t); l.y = lerp(l.from[1], W.surf, t) - Math.sin(t * Math.PI) * (W.hole ? 30 : 90); if (t >= 1){ l.st = 'sink'; l.bob = l.to; splash(l.to, 10); sfx('plop'); l.on(); } }
      else if (l.st === 'sink') l.y += (l.deep - l.y) * Math.min(1, dt * 2.2); if (l.dip > 0) l.dip -= dt; }
    // the camera follows the pointer while you look around, and the line while you fish
    const v = r.view, foc = (r.hook || r.mark || {}).x || (l && l.x); let to = r.ph === 'look' || r.fz ? (W.W - v.vw) * r.px : Math.min((foc || W.at[0]) - v.vw * (v.wide ? .36 : .56), W.at[0] - (v.wide ? 120 : 70)); to = cl(to, 0, W.W - v.vw); r.cam += (to - r.cam) * Math.min(1, dt * (r.ph === 'look' ? 1.6 : 2.4));
    // drops, bubbles, leaves and snow
    if (Math.random() < dt * (r.fz ? 26 : .9)) r.bits.push({k: 'bub', x: r.fz ? rnd(sw[0], sw[1]) : rnd(0, W.W), y: rnd(sw[2] + 60, sw[3]), v: rnd(24, 60), s: rnd(1.2, 3.4), l: 9});
    if (r.fz && !GT.still && Math.random() < dt * 5) splash(rnd(sw[0], sw[1]), 5);
    if (W.k === 'ice' && Math.random() < dt * 20) r.bits.push({k: 'snow', x: rnd(r.cam - 60, r.cam + v.vw + 60), y: v.y - 6, v: rnd(26, 52), s: rnd(1, 2.7), ph: rnd(0, 6), l: 20});
    if (W.k === 'river' && Math.random() < dt * .35) r.bits.push({k: 'leaf', x: rnd(-20, W.W * .8), y: rnd(-10, 60), v: rnd(22, 34), s: rnd(4, 7), ph: rnd(0, 6), c: ['#d9822b', '#e0a53a', '#b9502a'][Math.random() * 3 | 0], l: 40});
    if ((W.k === 'pier' && Math.random() < dt * .1 || r.fz && r.bits.filter(b => b.k === 'gull').length < 9 && Math.random() < dt * 5) && W.k !== 'ice') r.bits.push({k: 'gull', x: r.cam - rnd(30, 420), y: rnd(v.y + 20, W.surf - 120), v: rnd(60, 110), s: rnd(6, 13), ph: rnd(0, 6), l: 30});
    r.bits.forEach(b => { b.l -= dt; if (b.k === 'bub'){ b.y -= b.v * dt; b.x += Math.sin(b.y * .08) * .3; if (b.y < W.surf + 4) b.l = 0; } else if (b.k === 'drop'){ b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 520 * dt; if (b.y > W.surf + 3 && b.vy > 0) b.l = 0; }
      else if (b.k === 'ice'){ b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 520 * dt; b.ph += dt * 5; if (b.y > W.surf - 10 && b.vy > 0) b.l = 0; } else if (b.k === 'ring') b.r += dt * 42; else if (b.k === 'snow'){ b.y += b.v * dt; b.x += Math.sin(r.t + b.ph) * .5; if (b.y > W.surf - 36) b.l = 0; } else if (b.k === 'gull'){ b.x += b.v * dt; b.y += Math.sin(r.t * 1.3 + b.ph) * .35; if (b.x > r.cam + v.vw + 60) b.l = 0; }
      else if (b.k === 'leaf'){ if (b.y < W.surf - 4){ b.y += b.v * dt; b.x += Math.sin(r.t * 1.5 + b.ph) * .9; } else b.x += 22 * dt; if (b.x > W.W + 20) b.l = 0; } });
    r.bits = r.bits.filter(b => b.l > 0); if (r.wob > 0) r.wob -= dt;
    $s('.ff-trip').classList.toggle('busy', !$s('#ffAsk').hidden || !$s('#ffTurn').hidden || r.ph === 'cast');
    spots();
  }
  // how far out the line goes: never so far that the question would cover the fish
  const reach = () => cl(cl(R.w.at[0] - (R.view.wide ? 120 : 70), 0, R.w.W - R.view.vw) + R.view.vw * (R.view.wide ? .5 : .86) - 30, R.w.at[0] + 240, R.w.W - 80);
  function splash(x, n){ const y = R.w.surf; R.bits.push({k: 'ring', x, y: y + 2, r: 4, l: 1.1}, {k: 'ring', x, y: y + 2, r: 0, l: 1.5}); for (let i = 0; i < n; i++) R.bits.push({k: 'drop', x: x + rnd(-6, 6), y, vx: rnd(-70, 70), vy: rnd(-210, -70), s: rnd(1.2, 3), l: 2}); }
  // a button over each fish while you're choosing, so it can be clicked, tapped or tabbed to
  function spots(){
    const box = $s('#ffSpots'), v = R.view; if (R.ph !== 'look'){ if (box.children.length) box.innerHTML = ''; return; }
    const live = R.fish.filter(f => f.st === 'swim'); [...box.children].forEach(b => { if (!live.some(f => f.id === +b.dataset.f)) b.remove(); });
    live.forEach(f => { let b = box.querySelector(`[data-f="${f.id}"]`); const F = FF_FISH[f.sp], L = F.len * f.k, im = IM['fish/' + f.sp];
      if (!b){ b = document.createElement('button'); b.className = 'ff-spot'; b.dataset.f = f.id; b.dataset.gb = 'fish' + f.id; b.setAttribute('aria-label', f.scar ? `Cast at ${f.scar.name}` : `Cast at a ${ffBig(f.sp) ? 'colossal' : L < 95 ? 'tiny' : L < 150 ? 'small' : L < 220 ? 'medium' : L < 300 ? 'big' : 'huge'} shadow`); box.appendChild(b); }
      const w = Math.max(52, L * v.k), h = Math.max(48, L * im.height / im.width * v.k), x = (f.x - R.cam) * v.k; b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.transform = `translate(${x - w / 2}px,${(f.y - v.y) * v.k - h / 2}px)`; b.tabIndex = x < 0 || x > v.w ? -1 : 0; });
  }

  /* ---- painting it ---- */
  const LIGHT = [[0, [255, 219, 198], [214, 218, 224]], [.2, [255, 250, 244], [252, 253, 255]], [.56, [255, 255, 255], [255, 255, 255]], [.7, [255, 186, 138], [222, 178, 178]], [.84, [104, 112, 168], [122, 142, 186]], [1, [70, 84, 146], [104, 126, 178]]];
  function light(t){ let i = 1; while (i < LIGHT.length - 1 && LIGHT[i][0] < t) i++; const a = LIGHT[i - 1], b = LIGHT[i], u = cl((t - a[0]) / (b[0] - a[0]), 0, 1); return [1, 2].map(n => a[n].map((v, j) => Math.round(lerp(v, b[n][j], u)))); }
  function tipOf(){ const [w, h, fx, tx, ty] = POSE[R.pose], k = AH / 520, a = R.w.at; return [a[0] + (tx - fx) * k, a[1] - (h - ty) * k]; }
  function draw(){
    const r = R, W = r.w, v = r.view, bg = IM['bg/' + W.k]; if (!v.k || !bg.width) return; const s = v.k * v.d, sh = r.wob > 0 && !GT.still ? Math.sin(r.t * 60) * 2.5 * r.wob : 0;
    X.setTransform(s, 0, 0, s, -r.cam * s + sh * s, -v.y * s); X.drawImage(bg, 0, 0, W.W, W.H);
    // sunbeams that come and go
    if (!GT.still){ X.save(); X.globalCompositeOperation = 'screen'; for (let i = 0; i < 6; i++){ const x = W.swim[0] + i * (W.swim[1] - W.swim[0]) / 6 + Math.sin(r.t * .13 + i) * 26, a = (.035 + .035 * Math.sin(r.t * .5 + i * 1.9)) * (1 - cl((r.tod - .5) * 2.4, 0, .85)); const g = X.createLinearGradient(0, W.surf, 0, W.H - 60); g.addColorStop(0, `rgba(205,255,240,${a})`); g.addColorStop(1, 'rgba(205,255,240,0)'); X.fillStyle = g; X.beginPath(); X.moveTo(x, W.surf + 4); X.lineTo(x + 34, W.surf + 4); X.lineTo(x - 40, W.H - 60); X.lineTo(x - 130, W.H - 60); X.fill(); } X.restore(); }
    const inWater = r.fish.filter(f => f.st !== 'leap' && f.st !== 'up').sort((a, b) => (a === r.hook) - (b === r.hook) || a.y - b.y); inWater.forEach(drawFish);
    r.bits.filter(b => b.k === 'bub').forEach(b => { X.strokeStyle = 'rgba(225,250,250,.55)'; X.lineWidth = .9; X.beginPath(); X.arc(b.x, b.y, b.s, 0, 7); X.stroke(); });
    angler(); line();
    r.fish.filter(f => f.st === 'leap').forEach(drawFish); r.fish.filter(f => f.st === 'up').forEach(drawUp);
    r.bits.forEach(b => { if (b.k === 'drop'){ X.fillStyle = 'rgba(232,250,252,.9)'; X.beginPath(); X.ellipse(b.x, b.y, b.s * .8, b.s * 1.2, 0, 0, 7); X.fill(); }
      else if (b.k === 'ring'){ X.strokeStyle = `rgba(240,252,252,${cl(b.l, 0, 1) * .75})`; X.lineWidth = 1.5; X.beginPath(); X.ellipse(b.x, b.y, b.r, b.r * .2, 0, 0, 7); X.stroke(); }
      else if (b.k === 'ice'){ X.save(); X.translate(b.x, b.y); X.rotate(b.ph); X.fillStyle = 'rgba(226,246,252,.95)'; X.strokeStyle = 'rgba(120,180,205,.8)'; X.lineWidth = 1; X.beginPath(); X.moveTo(-b.s, -b.s * .4); X.lineTo(b.s * .3, -b.s * .7); X.lineTo(b.s, b.s * .2); X.lineTo(-b.s * .2, b.s * .6); X.closePath(); X.fill(); X.stroke(); X.restore(); }
      else if (b.k === 'leaf'){ X.save(); X.translate(b.x, b.y); X.rotate(Math.sin(r.t * 1.4 + b.ph)); X.fillStyle = b.c; X.beginPath(); X.moveTo(-b.s, 0); X.quadraticCurveTo(0, -b.s * .7, b.s, 0); X.quadraticCurveTo(0, b.s * .7, -b.s, 0); X.fill(); X.restore(); } });
    // the time of day lies over all of it
    const [sky, sea] = light(r.tod); X.save(); X.globalCompositeOperation = 'multiply'; const g = X.createLinearGradient(0, W.surf - 30, 0, W.surf + 40); g.addColorStop(0, `rgb(${sky})`); g.addColorStop(1, `rgb(${sea})`); X.fillStyle = g; X.fillRect(r.cam - 20, v.y - 20, v.vw + 40, v.vh + 40); X.restore();
    const night = cl((r.tod - .72) * 6, 0, 1); if (night > 0) nightSky(night);
    r.bits.forEach(b => { if (b.k === 'snow'){ X.fillStyle = 'rgba(255,255,255,.88)'; X.beginPath(); X.arc(b.x, b.y, b.s, 0, 7); X.fill(); }
      else if (b.k === 'gull'){ const f = Math.sin(r.t * 7 + b.ph) * b.s * .55, y = b.y; X.strokeStyle = night > .5 ? '#c3cbe2' : '#fdfdfb'; X.lineWidth = b.s * .24; X.lineCap = 'round'; X.beginPath(); X.moveTo(b.x - b.s * 1.5, y - f); X.quadraticCurveTo(b.x - b.s * .6, y - b.s * .5 - f * .3, b.x, y); X.quadraticCurveTo(b.x + b.s * .6, y - b.s * .5 - f * .3, b.x + b.s * 1.5, y - f); X.stroke(); X.fillStyle = X.strokeStyle; X.beginPath(); X.ellipse(b.x + b.s * .15, y + b.s * .08, b.s * .55, b.s * .2, 0, 0, 7); X.fill(); } });
  }
  function glow(x, y, rad, c, a){ const g = X.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(${c},${a})`); g.addColorStop(1, `rgba(${c},0)`); X.fillStyle = g; X.fillRect(x - rad, y - rad, rad * 2, rad * 2); }
  function nightSky(a){
    const W = R.w, m = W.moon, t = R.t; X.save(); X.globalCompositeOperation = 'screen';
    if (W.k === 'ice'){ // northern lights
      // worked out small and drawn large, so the curtains stay soft
      const c = AU.getContext('2d'); AU.width = 180; AU.height = 60; [['70,255,170', 0, 1], ['90,170,255', 1.7, .7], ['190,110,255', 3.1, .45]].forEach(([k, p, q], n) => { for (let i = 0; i < 180; i++){ const x = i * 7.8, y = 27 + n * 4 + Math.sin(x * .008 + t * .22 + p) * 7.5 + Math.sin(x * .021 - t * .15 + p) * 3, h = 20 + Math.sin(x * .03 + t * .5 + p) * 6, al = Math.max(0, a * q * (.3 + .2 * Math.sin(x * .017 + t * .35 + p))); const g = c.createLinearGradient(0, y - h, 0, y + 4); g.addColorStop(0, `rgba(${k},0)`); g.addColorStop(.8, `rgba(${k},${al})`); g.addColorStop(1, `rgba(${k},0)`); c.fillStyle = g; c.fillRect(i, y - h, 1, h + 4); } });
      X.imageSmoothingQuality = 'high'; X.drawImage(AU, 0, 0, W.W, 215); }
    glow(m[0], m[1], 130, '190,205,255', .34 * a); if (W.lamp) glow(W.lamp[0], W.lamp[1], W.lamp[2] * (1.9 + Math.sin(t * 5) * .04), '255,196,110', .8 * a); X.restore();
    X.globalAlpha = a; X.fillStyle = '#f3f1dc'; X.beginPath(); X.arc(m[0], m[1], 21, 0, 7); X.fill(); X.fillStyle = 'rgba(190,192,190,.5)'; [[-6, -5, 5], [7, 3, 4], [-2, 9, 3]].forEach(([x, y, q]) => { X.beginPath(); X.arc(m[0] + x, m[1] + y, q, 0, 7); X.fill(); }); X.globalAlpha = 1;
  }
  function angler(){
    const r = R, im = IM['angler/' + r.pose], [w, h, fx] = POSE[r.pose], k = AH / 520, a = r.w.at; if (!im.width) return; const st = GT.still ? 0 : 1, hard = r.pose === 'fight' || (r.pose === 'reel' && r.hook);
    X.fillStyle = 'rgba(20,20,24,.2)'; X.beginPath(); X.ellipse(a[0] + 2, a[1] - 1, 29, 4, 0, 0, 7); X.fill();
    X.save(); X.translate(a[0], a[1]); X.rotate(st * (hard ? Math.sin(r.t * 9) * .012 : Math.sin(r.t * 1.1) * .007)); X.scale(1, 1 + st * Math.sin(r.t * 1.7) * .006); X.drawImage(im, -fx * k, -h * k, w * k, h * k); X.restore();
  }
  function line(){
    const r = R, l = r.lure, W = r.w; if (!l) return; const t = tipOf(), f = r.hook, end = f ? mouth(f) : [l.x, l.y]; X.strokeStyle = 'rgba(245,250,250,.85)'; X.lineWidth = 1.1; X.beginPath(); X.moveTo(t[0], t[1]);
    if (l.st === 'fly'){ X.quadraticCurveTo((t[0] + l.x) / 2, Math.min(t[1], l.y) - 26, l.x, l.y); X.stroke(); lureAt(l.x, l.y, .5); return; }
    const by = W.surf + 1 + (GT.still ? 0 : Math.sin(r.t * 1.8) * 1.6) + (l.dip > 0 ? Math.sin(l.dip * 14) * 9 + 8 : 0);
    if (f){ const cx = W.hole || lerp(t[0], end[0], (W.surf - t[1]) / Math.max(1, end[1] - t[1])); X.lineTo(cx, W.surf); X.lineTo(end[0], end[1]); X.stroke(); if (Math.random() < .06) R.bits.push({k: 'ring', x: cx, y: W.surf + 2, r: 2, l: .8}); return; }
    X.quadraticCurveTo((t[0] + l.bob) / 2 + 6, (t[1] + by) / 2 + 26, l.bob, by - 8); X.stroke(); X.strokeStyle = 'rgba(235,248,248,.45)'; X.beginPath(); X.moveTo(l.bob, by + 6); X.quadraticCurveTo(l.bob, (by + l.y) / 2, l.x, l.y - 12); X.stroke();
    const b = IM['items/bobber']; X.save(); X.translate(l.bob, by); X.rotate(-.24 + (GT.still ? 0 : Math.sin(r.t * 1.3) * .08)); X.drawImage(b, -7, -13, 15, 26); X.restore();
    if (r.hung){ const im = sprite(r.hung, 'real'), F = FF_FISH[r.hung], q = 48; X.save(); X.translate(l.x, l.y); X.rotate(Math.sin(r.t * 2) * .1); X.drawImage(im, -q * .9, -q * im.height / im.width / 2, q, q * im.height / im.width); X.restore(); } else lureAt(l.x, l.y, 0);
  }
  function lureAt(x, y, rot){ const im = IM['items/lure' + R.slot]; if (!im.width) return; const h = 34, w = h * im.width / im.height; X.save(); X.translate(x, y); X.rotate(rot + (GT.still ? 0 : Math.sin(R.t * 2.1) * .14)); X.drawImage(im, -w / 2, -12, w, h); X.restore(); }

  /* ---- sounds ---- */
  const FX = {plop: () => { gsTone(420, 'sine', 0, .12, .25, 150); gsNoise(.02, .25, .2, 1100, .8, 'bandpass', 500); }, whip: () => gsNoise(0, .28, .22, 900, .8, 'bandpass', 3600), bite: () => { gsTone(300, 'sine', 0, .09, .3, 120); gsNoise(0, .35, .3, 900, .7, 'bandpass', 400); }, zip: () => { for (let k = 0; k < 12; k++) gsNoise(k * .035, .025, .12, 3000 + k * 60, 4); },
    crank: () => { for (let k = 0; k < 8; k++) gsNoise(k * .07, .03, .1, 2300, 5); }, fray: () => { gsTone(1700, 'triangle', 0, .12, .14, 700); gsNoise(0, .06, .15, 4200, 2); }, snap: () => { gsTone(2200, 'triangle', 0, .18, .25, 300); gsNoise(0, .1, .35, 3500, 1); gsNoise(.1, .5, .2, 700, .7, 'bandpass', 300); },
    deep: () => { gsTone(62, 'sine', 0, 2.4, .5, 40); gsTone(93, 'sine', .5, 2, .25, 58); gsNoise(0, 2.2, .12, 200, .7, 'bandpass', 90); }, burst: () => { gsTone(70, 'sine', 0, 1.2, .5, 34); gsNoise(0, 1.6, .5, 700, .5, 'bandpass', 2600); gsNoise(.9, 1.4, .35, 1500, .6, 'bandpass', 350); }, shutter: () => { gsNoise(0, .03, .4, 5200, 2); gsNoise(.07, .04, .3, 3000, 2); }, rare: () => [523, 659, 784, 1047, 1319].forEach((f, k) => gsTone(f, 'sine', k * .07, .5, .13)),
    leap: () => { gsNoise(0, .5, .35, 1000, .6, 'bandpass', 3000); gsNoise(.35, .4, .25, 1600, .7, 'bandpass', 500); }, gulls: () => { [0, .22, .5, .95].forEach((a, i) => { gsTone(1500 + i * 90, 'triangle', a, .2, .09, 900); gsTone(1900, 'sine', a + .05, .14, .04, 1200); }); }, big: () => [392, 523, 659, 784].forEach((f, k) => gsTone(f, 'triangle', k * .1, .28, .2))};
  const sfx = k => { try { FX[k](); } catch(e){} };

  /* ---- the words and counters around the water ---- */
  const left = () => R.len - R.used;
  function hud(){
    const r = R, lb = r.haul.reduce((a, h) => a + (ffBig(h.sp) ? 0 : h.lb), 0); $s('#ffCasts').innerHTML = `<b>${left()}</b> cast${left() === 1 ? '' : 's'} left`; $s('#ffLb').innerHTML = `${lb ? `<b>${ffLb(lb)}</b> caught today` : 'Nothing caught yet'}`;
    const n = r.fz ? 5 : Math.min(5, r.streak); const b = $s('#ffBobs'); b.innerHTML = [0, 1, 2, 3, 4].map(k => ffImg('items/bobber', k < n ? 'on' : '')).join(''); b.classList.toggle('hot', !!r.fz); b.setAttribute('aria-label', `${n} right in a row`);
    const st = $s('#ffStr'); st.hidden = !r.hook; st.innerHTML = `<span>Line</span>${[...Array(r.max || 3).keys()].map(k => `<i class="${k < r.strands ? '' : 'cut'}"></i>`).join('')}`; st.setAttribute('aria-label', `Line: ${r.strands} of ${r.max || 3} strands left`);
  }
  function toast(h){ const b = $s('#ffToasts'); b.insertAdjacentHTML('beforeend', `<div class="ff-toast">${h}</div>`); const e = b.lastElementChild; gmLater(() => e.remove(), 2600); }
  // Nell has a word the first time something comes up
  const TIPS = {
    look: 'See those shadows? Every one’s a different fish. Pick the one you want and you’ll cast right to it. You won’t know what it is till it bites!',
    turn: 'You’ve hooked a good one! Keep reeling and it’ll come in bit by bit. If you’re feeling sure of yourself, reel hard. It comes in twice as fast, but the question’s tougher.',
    run: 'Whoa, it’s making a run for it! Give it some line and it’ll tire itself out. You can hold on instead and gain a lot of ground, but if you miss, your line takes it twice as bad.',
    fray: 'Careful, your line’s starting to fray. Three misses and it’ll snap on you.',
    bait: 'That one’s pretty common around here. You can put it back on your hook as bait, and something a lot less common might come looking for it.',
    scar: 'Look, that one with the scars got away from you before. It’s still got your question on it. Get it right this time and it’s yours.',
    frenzy: 'Look at those gulls! That’s a feeding frenzy! Every question you get right now is another fish, so don’t stop!',
    giant: 'Do you see that? Oh my goodness. Don’t rush it. Cast when you’re ready, take your time with every question, and I’ll be right here with the camera.',
    home: 'You know I’ve got an aquarium under the shop? Take that one home if you like it. You can go see it any time, and even give it a name.',
    streak: ''};
  function tip(k){ if (GM.opt[FF_ID + ':tip:' + k] || !$s('#ffTip') || R.done) return; GM.opt[FF_ID + ':tip:' + k] = 1; gmSave(); $s('#ffTip').innerHTML = `<div class="ff-tip" role="status"><i></i><div><b>Nell</b><p>${TIPS[k]}</p></div><button class="ff-btn" data-gb="tip">Got it</button></div>`; }
  const tipOff = () => { $s('#ffTip').innerHTML = ''; };

  /* ---- a cast ---- */
  function look(){
    const r = R; r.hook = r.mark = null; r.lure = null; r.hung = null; r.pose = 'wait'; r.strands = 3; $s('#ffCard').innerHTML = ''; $s('#ffAsk').hidden = $s('#ffTurn').hidden = true; r.max = 3; r.miss2 = 0;
    if (r.col && r.fish.some(f => ffBig(f.sp) && f.st === 'swim') && left() > 0){ r.ph = 'look'; hud(); return; }
    r.col = 0;
    if (r.fzNext && !r.done){ hud(); return frenzy(); }
    if (left() <= 0) return finish();
    const g = giant(); if (g){ r.ph = 'wait'; return visit(g); }
    stock(); r.ph = 'look'; hud(); tip('look');
  }
  function castAt(id){
    const r = R, f = r.fish.find(x => x.id === id); if (r.ph !== 'look' || !f || f.st !== 'swim') return;
    tipOff(); r.ph = 'cast'; r.mark = f; r.used++; hud(); r.pose = 'back'; r.hung = r.bait;
    const to = r.w.hole || cl(f.x - 20, r.w.at[0] + 130, reach()); r.lure = null;
    // it comes over for a look, from whichever side it's on
    after(.5, () => { r.pose = 'cast'; sfx('whip'); const t = tipOf(); r.lure = {st: 'fly', t: 0, from: t, x: t[0], y: t[1], to, deep: f.y0, dip: 0, on: () => { r.pose = 'wait'; f.dir = f.x < to ? 1 : -1; after(.7, () => ask(f)); }}; });
    f.st = 'swim'; f.v *= .3; after(1.2, () => { if (f.st === 'swim') f.st = 'nose'; });
  }
  // what a question looks like out here: on sailcloth, with the way on underneath once it's answered
  function show(it, tag, done, go){
    $s('#ffCap').innerHTML = ''; const h = $s('#ffAsk'); h.hidden = false; h.innerHTML = `<div class="ff-in">${tag ? `<p class="ff-who">${tag}</p>` : ''}<div id="ffQ"></div><div id="ffFb" aria-live="polite"></div></div>`; h.classList.remove('in'); void h.offsetWidth; h.classList.add('in'); $s('#ffTurn').hidden = true;
    gfShow($s('#ffQ'), it, res => { R.last = it; mark(res.ok); if (!res.ok) scar(it); const then = done(res); if (then === 'auto'){ after(1.1, go); h.classList.add('done'); return; }
      $s('#ffFb').innerHTML = `<div class="ff-fb">${res.fb || ''}</div><button class="ff-btn navy" data-gnext>${typeof then === 'string' ? then : 'Go on'}</button>`; R.go = go; const b = $s('#ffFb .ff-btn'); b.focus({preventScroll: true}); b.scrollIntoView({block: 'nearest'}); });
  }
  function mark(ok){ const r = R; r.streak = ok ? r.streak + 1 : 0; if (r.streak === 5 && !r.fz){ r.fzNext = true; } hud(); }
  // a question you missed swims off with the hook in it, and waits for another day
  function scar(it){
    const q = it.q, r = R; if (!q || !q.ch || q.ok == null || q.scar) return; const S2 = ffScars(r.gid), k = normAns(gmPlain(q.q)).slice(0, 160); if (!k || S2[k]) { if (S2[k]) S2[k].t = Date.now(); return; }
    let f = (r.hook || r.mark || {}).sp; if (!f || ffRi(f) > 2) f = species({max: 2}); const  used = Object.values(S2).map(s => s.name), nm = FF_NAMES.filter(n => !used.includes(n)), names = nm.length ? nm : FF_NAMES;
    S2[k] = {k, f, t: Date.now(), name: names[ffHash(k) % names.length], q: {q: q.q, ch: q.ch, ok: q.ok, why: q.why || '', wn: q.wn || null, review: q.review || '', tag: q.tag || ''}};
    const all = ffScarList(r.gid); all.slice(16).forEach(s => { delete S2[s.k]; }); gmSave();
  }
  function ask(f){
    const r = R; r.ph = 'ask'; let it, tag = '';
    if (f.scar){ const s = f.scar, live = r.pool.find(q => normAns(gmPlain(q.q)).slice(0, 160) === s.k); it = {fmt: 'pick', q: {...gmShuffleQ(live || s.q), scar: 1}}; if (it.q.ch.length === 2 && /^true$/i.test(gmPlain(it.q.ch[0]))) it = {fmt: 'tf', real: true, q: it.q}; tag = esc(s.name); }
    else it = gfMake(Math.random() < .25 ? 'tf' : 'pick');
    show(it, tag, res => { r.bait = null;
      if (res.ok){ bite(f); return f.scar || FF_FISH[f.sp].pulls === 1 ? 'Reel it in' : 'Set the hook'; }
      if (ffBig(f.sp) && !r.miss2){ r.miss2 = 1; r.again = 1; toast('It’s still there! You get one more try.'); return 'Try again'; }
      flee(f); r.mark = null; r.fish.filter(x => x.st === 'swim' && Math.abs(x.x - f.x) < 200).forEach(x => { x.fast = 1; x.dir = f.dir; }); sfx('zip'); if (r.hung) toast(`The ${ffLow(FF_FISH[r.hung].n)} got loose`); r.hung = null; return left() ? 'Reel in and try again' : 'Reel in'; },
      () => { if (r.again){ r.again = 0; return ask(f); } if (!r.hook){ if (ffBig(f.sp)) spotted(f.sp); return look(); } if (f.scar){ delete ffScars(r.gid)[f.scar.k]; gmSave(); return land(); } r.need = FF_FISH[f.sp].pulls; r.full = r.need; if (r.need === 1) reel('steady'); else turn(); });
  }
  function bite(f){ const r = R; r.hook = f; r.hung = null; f.look = f.scar ? 'scar' : 'real'; f.st = 'hook'; f.hx = f.x; f.hy = f.y; f.goal = [f.x, f.y]; r.lure.dip = .7; splash(r.lure.bob, 14); sfx('bite'); r.wob = .3; r.pose = 'fight'; r.strands = r.max = ffBig(f.sp) ? 5 : 3; r.home = [f.x, f.y]; hud(); shine(f); }
  // the moment you find out what it is
  function shine(f){ const c = f.scar ? null : ffR(f.sp), b = $s('#ffRar'); if (!c || (ffRi(f.sp) < 2 && !f.v2)) return; b.innerHTML = `<b style="--rc:${c.c}">${f.v2 ? FF_VAR[f.v2] + ' ' : ''}${ffRi(f.sp) < 2 ? esc(FF_FISH[f.sp].n) : c.n + '!'}</b>`; gmLater(() => { if ($s('#ffRar')) $s('#ffRar').innerHTML = ''; }, 2200); if (ffRi(f.sp) > 2 || f.v2) sfx('rare'); }
  function spotted(k){ const r = ffRec(); (r.sight = r.sight || {})[k] = Date.now(); gmSave(); toast('It got away, but now you know it’s out here.'); }
  // where the hooked fish is: closer with every pull
  function place(){ const r = R, W = r.w, f = r.hook, u = cl(r.need / r.full, 0, 1.15), near = W.hole ? [W.hole, W.swim[2] - 20] : [W.at[0] + 150, W.surf + 52]; f.goal = [cl(lerp(near[0], Math.max(r.home[0], near[0] + (W.hole ? 0 : 160)), u), 60, reach() + 40), lerp(near[1], r.home[1], u)]; }

  /* ---- bringing it in ---- */
  function turn(){
    const r = R, f = r.hook, name = FF_FISH[f.sp].n; r.ph = 'turn'; $s('#ffAsk').hidden = true; f.run = !r.ran && Math.random() < .36; r.ran = f.run;
    if (f.run){ sfx('zip'); r.wob = .5; r.pose = 'fight'; f.goal = [r.w.hole && f.hx < r.w.hole ? Math.max(120, f.goal[0] - 120) : Math.min(reach() + 60, f.goal[0] + 120), Math.min(r.w.swim[3], f.goal[1] + 40)]; } else { place(); r.pose = 'reel'; }
    const b = $s('#ffTurn'); b.hidden = false; b.innerHTML = `<p>${f.run ? 'It’s running!' : r.need === r.full ? (ffBig(f.sp) ? `You’ve hooked ${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${esc(ffLow(name))}!` : ffLog()[f.sp] ? /^The /.test(name) ? `It’s ${esc(ffLow(name))}!` : `${/^[AEIOU]/.test(name) ? 'An' : 'A'} ${esc(ffLow(name))}!` : 'You haven’t seen one of these before.') : r.need <= 1 ? 'It’s nearly in.' : ffBig(f.sp) ? `It’s coming. ${Math.ceil(r.need)} to go.` : 'It’s coming.'}</p>${r.need === r.full && !f.run ? ffChips(f.sp, 0, f.v2) : ''}<div>${f.run ? '<button class="ff-btn green" data-gb="slack">Let it run</button><button class="ff-btn red" data-gb="hold">Hold on</button>' : '<button class="ff-btn navy" data-gb="steady">Reel</button><button class="ff-btn red" data-gb="hard">Reel hard</button>'}</div>`;
    b.querySelector('button').focus({preventScroll: true}); hud(); tip(f.run ? 'run' : 'turn');
  }
  function reel(how){
    const r = R; tipOff(); r.ph = 'ask'; r.pose = how === 'steady' ? 'reel' : 'fight';
    if (how === 'slack'){ r.hook.run = false; r.need = Math.min(r.full, r.need + .5); sfx('zip'); place(); $s('#ffTurn').hidden = true; after(1, turn); return; }
    const gain = how === 'steady' ? 1 : 2, hurt = how === 'hold' ? 2 : 1, fmt = how === 'hard' ? ['match', 'build', 'order', 'spot'][Math.random() * 4 | 0] : Math.random() < .3 ? 'tf' : 'pick';
    show(gfMake(fmt), '', res => { r.hook.run = false;
      if (res.ok){ r.need -= gain; sfx('crank'); place(); return r.need <= 0 ? 'Land it' : 'Keep reeling'; }
      r.strands -= hurt; sfx(r.strands <= 0 ? 'snap' : 'fray'); r.wob = .4; hud(); if (r.strands <= 0){ gone(); return 'Reel in'; } after(.4, () => tip('fray')); return 'Keep reeling'; },
      () => { if (!r.hook) look(); else if (r.need <= 0) land(); else if (r.full === 1) reel('steady'); else turn(); });
  }
  function gone(){ const r = R, f = r.hook; if (ffBig(f.sp)) spotted(f.sp); r.hook = r.mark = null; r.pose = 'snap'; splash(r.lure.bob, 8); flee(f, 520); r.lure = null; hud(); }
  function keep(f, it){
    const r = R, L = ffLog(), e = L[f.sp], lb = Math.round(f.lb * 1e4) / 1e4, h = {sp: f.sp, lb, v: f.v2 || '', isNew: !e, best: !e || lb > e.best, was: e && e.best}; r.haul.push(h);
    h.q = it ? gmPlain(it.prompt || (it.q && it.q.q) || '') : ''; h.a = it ? gmPlain(ffPlainA(it)) : ''; h.day = part();
    const v = {...((e && e.v) || {})}; if (h.v) v[h.v] = (v[h.v] || 0) + 1;
    L[f.sp] = {n: (e ? e.n : 0) + 1, best: Math.max(e ? e.best : 0, lb), low: Math.min(e && e.low || lb, lb), t: Date.now(), q: h.q || (e && e.q) || '', a: h.q ? h.a : (e && e.a) || ''}; if (Object.keys(v).length) L[f.sp].v = v; gmSave(); return h;
  }
  const pet = h => ({f: h.sp, lb: h.lb, day: h.day, ...(h.v ? {v: h.v} : {}), ...(h.q ? {q: h.q, a: h.a} : {})});
  function land(){
    const r = R, f = r.hook, was = FF_WATERS.filter(ffOpen).length; if (ffBig(f.sp)) return breach(f, was); r.ph = 'land'; $s('#ffAsk').hidden = $s('#ffTurn').hidden = true; const m = mouth(f); r.hook = null; r.lure = null; f.look = f.scar ? 'scar' : 'real'; f.rot = 0; sfx('leap'); splash(r.w.hole || m[0], 22);
    const h = keep(f, r.last); hud(); if (h.isNew || FF_FISH[f.sp].pulls > 3) after(.5, () => sfx('big'));
    Object.assign(f, {st: 'leap', lt: 0, ld: .95, from: [f.x, r.w.surf + 10], to: [r.w.at[0] + 70, r.w.at[1] - 40], hi: 110, dir: -1, then: () => { r.pose = 'cheer'; card(f, h, was); }});
  }
  const fresh = was => { const o = FF_WATERS.filter(ffOpen); return o.length > was ? `<p class="ff-fresh">Word gets around. You can fish at <b>${esc(o[o.length - 1].n)}</b> now.</p>` : ''; };
  // where this one falls between the lightest and the heaviest of its kind
  function scale(h){ const u = cl(ffU(h.sp, h.lb), 0, 1), big = ffSize(h.sp, h.lb) === 'Huge', L = ffLog()[h.sp], b = cl(ffU(h.sp, L.best), 0, 1); return `<div class="ff-scale${big ? ' over' : ''}" aria-hidden="true"><i style="left:${u * 100}%"></i>${L.n > 1 && !h.best ? `<u style="left:${b * 100}%"></u>` : ''}<small>${ffLb(FF_FISH[h.sp].lb[0])}</small><small>${ffLb(FF_FISH[h.sp].lb[1])}</small></div>`; }
  function card(f, h, was){
    const r = R, F = FF_FISH[f.sp], bait = F.pulls === 1 && !f.scar && !h.v && left() > 0 && !r.fzNext, sz = ffSize(f.sp, h.lb), full = ffTank(F.w).length >= FF_CAP, want = h.isNew || h.v || sz === 'Huge' || !ffTank(F.w).some(p => p.f === f.sp); r.ph = 'card'; r.caught = f; r.held = h;
    $s('#ffCard').innerHTML = `<div class="ff-card${ffRi(f.sp) > 3 || h.v ? ' glow' : ''}" style="--rc:${ffR(f.sp).c}">${ffFPic(f.sp, h.v)}<h3>${esc(f.scar ? f.scar.name + ', at last' : F.n)}</h3>${ffChips(f.sp, h.lb, h.v)}<p class="ff-wt">${ffLb(f.lb)}</p>${scale(h)}<p class="ff-sub">${h.isNew ? 'A new one for your logbook' : sz === 'Huge' ? 'They aren’t supposed to get this big!' : h.best ? 'Your heaviest yet.' + (ffLb(h.was) === ffLb(h.lb) ? '' : ` The last best was ${ffLb(h.was)}`) : `Your best is ${ffLb(ffLog()[f.sp].best)}`}</p>${fresh(was)}
      <div>${bait ? '<button class="ff-btn green" data-gb="bait">Use it as bait</button>' : ''}<button class="ff-btn" data-gb="keep">Let it go</button><button class="ff-btn navy" data-gb="home">Take it home</button></div></div>`;
    $s(`#ffCard [data-gb="${want && !full ? 'home' : 'keep'}"]`).focus({preventScroll: true}); if (want && !GM.opt[FF_ID + ':tip:home']) tip('home'); else if (bait) tip('bait');
  }
  // the tank for this water is full: who goes back?
  function swap(){
    const r = R, h = r.held, W = ffW(FF_FISH[h.sp].w); $s('#ffCard').innerHTML = `<div class="ff-card ff-swap"><h3>The tank’s full</h3><p class="ff-sub">There’s room for ${FF_CAP} fish from ${esc(W.n)}. Pick one to let go, and this one takes its place.</p><ul>${ffTank(W.k).map(p => `<li><button data-gb="out:${p.id}">${ffFPic(p.f, p.v)}<b>${esc(p.nm || FF_FISH[p.f].n)}</b><small>${ffLb(p.lb)}</small></button></li>`).join('')}</ul><div><button class="ff-btn" data-gb="keep">Let this one go instead</button></div></div>`; $s('#ffCard button').focus({preventScroll: true});
  }

  /* ---- a giant comes up: the line goes slack, the water bulges, and there it is ---- */
  function breach(f, was){
    const r = R; r.ph = 'land'; $s('#ffAsk').hidden = $s('#ffTurn').hidden = true; tipOff(); r.hook = null; r.lure = null; r.pose = 'fight'; $s('.ff-trip').classList.add('show'); cap('The line’s gone slack.', 3);
    Object.assign(f, {st: 'go', v: 60, dir: 1, sink: 1}); sfx('deep');
    after(2.6, () => { r.fish = []; r.wob = .8; const vx = r.w.hole || cl(r.w.at[0] + r.view.vw * .4, 0, r.w.W - r.view.vw * .3); r.upx = vx; for (let i = 0; i < 4; i++) after(i * .3, () => splash(vx + rnd(-120, 120), 8)); });
    after(4, () => { const e = FF_FISH[f.sp].e, vw = r.view.vw, wide = r.view.wide, L = e === 'spy' ? Math.min(420, r.view.vh * .85) : Math.min(FF_FISH[f.sp].len * 1.2, vw * (f.sp === 'bluewhale' ? 1.05 : .74)); sfx('burst'); r.wob = 1; splash(r.upx, 46); if (r.w.hole) shards(r.upx);
      r.fish = [f]; Object.assign(f, {st: 'up', look: 'real', e, k: L / FF_FISH[f.sp].len, L, bt: 0, x: r.upx, dir: r.w.hole ? 1 : -1, turn: r.w.hole ? 1 : -1, a: 1, rot: 0, fast: .3, snap: 0, h: null, was, wide}); });
  }
  function shards(x){ for (let i = 0; i < 26; i++) R.bits.push({k: 'ice', x: x + rnd(-60, 60), y: R.w.surf - 6, vx: rnd(-190, 190), vy: rnd(-420, -140), s: rnd(5, 17), ph: rnd(0, 6), l: 3}); }
  function breachTick(f, dt){
    const r = R, S0 = r.w.surf, T = {breach: 3.6, rise: 5.2, spy: 5}[f.e]; f.bt += dt * (f.e === 'breach' && f.bt > .9 && f.bt < 1.9 ? .55 : 1); const t = f.bt / T, up = Math.sin(cl(t, 0, 1) * Math.PI);
    if (f.e === 'breach'){ f.y = S0 + f.L * .42 - up * (f.L * .42 + Math.min(f.L * .2, r.view.vh * .17)); f.rot = -f.dir * lerp(.95, -.5, cl(t, 0, 1)); f.x = r.upx + f.dir * lerp(-f.L * .16, f.L * .2, t); }
    else if (f.e === 'rise'){ const q = ease(cl(Math.min(t * 3.2, (1 - t) * 3.2), 0, 1)); f.y = S0 + f.L * .24 - q * (f.L * .22 + (f.sp === 'whaleshark' ? 0 : 14)) + Math.sin(r.t * 1.4) * 4; f.rot = -f.dir * .1 * q; f.x = r.upx + f.dir * t * 60; if (Math.random() < dt * 5) splash(f.x + rnd(-.4, .4) * f.L, 2); }
    else { const q = ease(cl(Math.min(t * 3, (1 - t) * 3), 0, 1)); f.y = S0 + f.L * .55 - q * f.L * .5 + Math.sin(r.t * 1.6) * 5; f.rot = -f.dir * (1.42 + Math.sin(r.t * 1.1) * .04); f.x = r.upx; }
    if (!f.snap && t > .5){ f.snap = 1; r.pose = 'cheer'; sfx('shutter'); $s('#ffFlash').classList.add('on'); gmLater(() => { if ($s('#ffFlash')) $s('#ffFlash').classList.remove('on'); }, 500); }
    if (f.e === 'breach' && !f.down && t > .86){ f.down = 1; splash(f.x, 60); splash(f.x - 80, 30); splash(f.x + 80, 30); sfx('burst'); r.wob = 1; }
    if (t >= 1){ f.st = 'out'; const h = keep(f, r.last); hud(); r.col = 0; const s = ffRec().sight; if (s) delete s[f.sp]; after(.7, () => { sfx('big'); photo(f, h); }); }
  }
  // above the water it's all there; below, only its shape
  function drawUp(f){ const S0 = R.w.surf + 6, v = R.view; X.save(); X.beginPath(); X.rect(R.cam - 50, v.y - 50, v.vw + 100, S0 - v.y + 50); X.clip(); drawFish(f); X.restore(); X.save(); X.beginPath(); X.rect(R.cam - 50, S0, v.vw + 100, v.vh); X.clip(); f.look = 'under'; drawFish(f); f.look = 'real'; X.restore();
    // foam where it breaks the surface
    const c = Math.abs(Math.cos(f.rot)), w = f.L * .5 * (f.e === 'spy' ? .3 : Math.max(.3, c)), h = Math.abs(f.y - R.w.surf) < f.L * .5 ? 1 : 0; if (h){ X.fillStyle = 'rgba(244,253,253,.85)'; for (let i = 0; i < 22; i++){ const u = i / 21 * 2 - 1; X.beginPath(); X.ellipse(f.x + u * w, S0 + Math.sin(R.t * 5 + i * 1.7) * 2.5, 13 + 6 * Math.sin(i * 2.3 + R.t * 3), 3.4 + 2 * Math.sin(i * 3.1 + R.t * 4), 0, 0, 7); X.fill(); } if (Math.random() < .4) splash(f.x + rnd(-w, w), 3); } }
  const GNAMES = ['Old Thunder', 'Duchess', 'Big Marge', 'The Admiral', 'Harold', 'Queenie', 'Boulder', 'Professor', 'Moonlight', 'Tiny', 'Ophelia', 'Grandpa'];
  function photo(f, h){
    const r = R, F = FF_FISH[f.sp], used = ffTank('hall').map(p => p.nm), nm = GNAMES.filter(n => !used.includes(n)); r.ph = 'card'; r.caught = f; r.held = h; r.pid = ffHome({...pet(h), nm: ''}); $s('.ff-trip').classList.remove('show');
    $s('#ffCard').innerHTML = `<div class="ff-card ff-gphoto" style="--rc:${ffR(f.sp).c}"><div class="ff-gl">${ffPhoto({f: f.sp, lb: h.lb, v: h.v, day: h.day})}</div><div class="ff-gr"><h3>You caught ${/^[AEIOU]/.test(F.n) ? 'an' : 'a'} ${esc(ffLow(F.n))}!</h3><p class="ff-note">${F.d}</p><p class="ff-sub">It’s going to live in the Great Hall under the shop, and Nell’s already looking for a frame. What are you going to call it?</p><label>Its name<input id="ffNm" maxlength="24" autocomplete="off" placeholder="${esc(nm[Math.random() * nm.length | 0] || 'Biggie')}"></label>${fresh(f.was)}<div><button class="ff-btn navy" data-gb="hang">Hang up the photo</button></div></div></div>`;
    const i = $s('#ffNm'); i.focus({preventScroll: true}); i.addEventListener('input', () => { const p = $s('.ff-photo b'); p.textContent = i.value || F.n; }); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') act('hang'); });
  }

  /* ---- the frenzy: every right answer is another fish, until you miss or the school moves on ---- */
  function frenzy(){
    const r = R; r.fzNext = false; r.fz = 1; r.fzN = 0; r.ph = 'fz'; r.pose = 'wait'; sfx('gulls'); hud(); r.fish.forEach(leave);
    for (let i = 0; i < 9; i++) add(species({max: 2}), {in: 1, look: 'real', v: rnd(70, 130), fast: .8}); $s('.ff-trip').classList.add('fz'); toast('<b>Feeding frenzy!</b>'); tip('frenzy'); after(1.4, fzAsk);
  }
  function fzAsk(){
    const r = R; if (r.fzN >= 8 || r.done) return fzEnd();
    show(gfMake(Math.random() < .3 ? 'tf' : 'pick'), '', res => {
      if (!res.ok) return 'The school moves on';
      r.fzN++; const l = r.fish.filter(f => f.st === 'swim' && f.x > r.cam && f.x < r.cam + r.view.vw), f = l[Math.random() * l.length | 0] || add(species({max: 2}), {in: 1, look: 'real'}), h = keep(f, r.last), T0 = ffTank(r.w.k); if (T0.length < FF_CAP && (h.v || !T0.some(p => p.f === f.sp))) ffHome(pet(h)); splash(f.x, 18); sfx('leap'); r.pose = 'cheer';
      Object.assign(f, {st: 'leap', lt: 0, ld: 1, from: [f.x, r.w.surf + 10], to: [r.w.at[0] + 40, r.w.at[1] - 30], hi: 150, dir: -1, then: () => { hud(); }}); toast(`${ffFPic(f.sp, h.v)}<b>${esc(FF_FISH[f.sp].n)}</b> ${ffLb(f.lb)}${h.isNew ? ' · new!' : ''}`); add(species({max: 2}), {look: 'real', v: 100, fast: .8}); return 'auto'; },
      () => { r.pose = 'wait'; if (r.streak === 0) fzEnd(); else fzAsk(); });
  }
  function fzEnd(){ const r = R; r.fz = 0; r.streak = 0; tipOff(); $s('.ff-trip').classList.remove('fz'); $s('#ffAsk').hidden = true; r.fish.forEach(leave); for (let i = 0; i < 3; i++) add(species(), {in: 1}); after(.8, look); r.ph = 'wait'; hud(); }

  /* ---- the end of the day ---- */
  function finish(){
    const r = R; if (r.done) return; r.done = true; r.ph = 'end'; tipOff(); $s('#ffToasts').innerHTML = ''; $s('#ffAsk').hidden = $s('#ffTurn').hidden = true; $s('#ffCard').innerHTML = ''; r.pose = r.haul.length ? 'cheer' : 'wait'; r.lure = r.hook = null; r.used = r.len;
    const day = r.haul.filter(h => !ffBig(h.sp)), lb = day.reduce((a, h) => a + h.lb, 0), rec = ffRec(), prev = rec.day || 0, big = r.haul.find(h => ffBig(h.sp)), top = Object.values(r.haul.reduce((o, h) => { const k = h.sp + h.v, q = o[k]; if (!q) o[k] = {...h, x: 1}; else { q.x++; q.lb = Math.max(q.lb, h.lb); q.isNew = q.isNew || h.isNew; } return o; }, {})).sort((a, b) => ffRi(b.sp) - ffRi(a.sp) || b.lb - a.lb), nw = [...new Set(r.haul.filter(h => h.isNew).map(h => h.sp))].length; gmRec(FF_ID, x => { x.day = Math.max(x.day || 0, Math.round(lb * 10) / 10); x.fish = (x.fish || 0) + r.haul.length; });
    const m = $s('#gbMain'); m.hidden = false; $s('.ff-trip').classList.add('end');
    gbResult(S, r, {medal: r.haul.length, cls: '', title: !r.haul.length ? 'Not a single one' : big ? `The day you caught ${/^[AEIOU]/.test(FF_FISH[big.sp].n) ? 'an' : 'a'} ${ffLow(FF_FISH[big.sp].n)}` : lb > prev && prev ? 'Your best day yet' : nw ? `${nw} new kind${nw === 1 ? '' : 's'} of fish` : 'A good day out', sub: r.haul.length ? `${day.length} fish, ${ffLb(lb)} altogether${prev && lb <= prev ? ` · your best day: ${ffLb(prev)}` : ''}` : 'They weren’t biting for you today.', again: 'Fish again',
      extra: `${top.length ? `<ul class="ff-haul">${top.map(h => `<li style="--rc:${ffR(h.sp).c}">${ffFPic(h.sp, h.v)}<b>${esc(FF_FISH[h.sp].n)}</b><small>${h.x > 1 ? `${h.x} caught, best ` : ''}${ffLb(h.lb)}${h.isNew ? ' · new' : ''}</small></li>`).join('')}</ul>` : ''}<div class="ff-endb"><button class="ff-btn" data-ffx="book">Logbook</button><button class="ff-btn" data-ffx="aq">Aquarium</button><button class="ff-btn" data-ffx="shop">Back to Nell’s</button></div>`});
  }
  function act(a){
    const r = R; if (!r || GMR !== r || r.done) return;
    if (a.startsWith('fish')) return castAt(+a.slice(4));
    if (a === 'tip') return tipOff();
    if (a === 'go'){ const g = r.go; r.go = null; if (g){ tipOff(); $s('#ffAsk').hidden = true; g(); } return; }
    if (a === 'pack'){ if (r.ph === 'look' || r.ph === 'card' || r.ph === 'wait') finish(); else gtPause(); return; }
    if (r.ph === 'turn' && /^(steady|hard|slack|hold)$/.test(a)) return reel(a);
    if (r.ph === 'card' && a === 'hang'){ const i = $s('#ffNm'), p = ffPets()[r.pid]; if (p){ p.nm = (i && i.value.trim()) || (i && i.placeholder) || ''; gmSave(); toast(`<b>${esc(p.nm)}</b> is in the Great Hall`); } a = 'keep'; }
    if (r.ph === 'card' && a === 'home'){ if (ffTank(FF_FISH[r.held.sp].w).length >= FF_CAP) return swap(); ffHome({...pet(r.held), ...(r.caught.scar ? {nm: r.caught.scar.name} : {})}); toast('It’s in the aquarium'); a = 'keep'; }
    if (r.ph === 'card' && a.startsWith('out:')){ delete ffPets()[a.slice(4)]; ffHome(pet(r.held)); toast('It’s in the aquarium'); a = 'keep'; }
    if (r.ph === 'card' && (a === 'keep' || a === 'bait')){ tipOff(); if (a === 'bait') r.bait = r.caught.sp; r.fish = r.fish.filter(f => f !== r.caught); r.ph = 'wait'; look(); }
  }
  // looking around: the view follows the mouse, or a finger dragged across the water
  document.addEventListener('pointermove', e => { if (!R || GMR !== R || !R.view || !e.target.closest || !e.target.closest('.ff-view')) return; const b = $s('#ffV').getBoundingClientRect();
    if (e.pointerType === 'mouse') R.px = cl((e.clientX - b.left) / b.width * 1.3 - .15, 0, 1); else if (R.dx != null){ R.px = cl(R.px - (e.clientX - R.dx) * 1.4 / Math.max(80, R.w.W * R.view.k - b.width), 0, 1); R.dx = e.clientX; } });
  document.addEventListener('pointerdown', e => { if (R && GMR === R && e.pointerType !== 'mouse' && e.target.closest('.ff-view')) R.dx = e.clientX; }); ['pointerup', 'pointercancel'].forEach(n => document.addEventListener(n, () => { if (R) R.dx = null; }));
  return {start, act, visit, giant, answer(){}, next(){ act('go'); }, get R(){ return R; }, risk: () => R && GMR === R && !R.done && R.ph !== 'look' ? 'If you leave now, you’ll lose the fish on your line. The ones you’ve caught are already in your logbook.' : ''};
})();
GM_PLAYS[FF_ID] = () => GB[FF_ID];
GM_LEN[FF_ID] = [['A snack', 5], ['Lunch', 10], ['All day', 16]];

/* ---- the start scene: Nell's bait shop. Your quizzes hang on the board as lures, the frame shows the waters, the lunch
   on the counter is how long you'll stay out ---- */
GM_MENU[FF_ID] = g => {
  const src = gmSources(g), sel = gmSel(g), len = GM.opt[FF_ID] || 10, qs = src.filter(s => s.kind === 'quiz'), all = qs.length && qs.every(s => sel.includes(s.key)), here = ffHere(), n = ffKinds();
  const LUNCH = [['Just a snack', 'lunch0'], ['A proper lunch', 'lunch1'], ['The whole basket', 'lunch2']];
  return `<div class="ff-shop"><button class="ff-btn wood ff-leave" data-gx="leave">Back</button><div class="ff-land"><div class="ff-bg" aria-hidden="true"></div>
    <div class="ff-board" id="gsSrc">${qs.length > 1 ? `<button class="ff-all" data-gsall data-on="Hang them back up" data-off="Take them all">${all ? 'Hang them back up' : 'Take them all'}</button>` : ''}<div class="ff-lures${src.length > 4 ? ' many' : ''}">${src.length ? src.map((s, i) => `<label class="gs-src ff-lure${sel.includes(s.key) ? ' on' : ''}" title="${esc(s.title)}"><input type="checkbox" data-gssrc="${esc(s.key)}" ${sel.includes(s.key) ? 'checked' : ''}>${ffImg('items/lure' + i % 8)}<b>${esc(s.title)}</b></label>`).join('') : '<p class="ff-bare">Nothing on the board yet. Import a quiz in Practice quizzes, or add glossary terms (Term :: meaning) to the guide.</p>'}</div></div>
    <div class="ff-map">${FF_WATERS.map(w => { const o = ffOpen(w); return `<button class="${w.k === here ? 'on' : ''}${o ? '' : ' shut'}" ${o ? `data-gsx="water" data-v="${w.k}"` : 'disabled'} aria-pressed="${w.k === here}"><i style="background-image:url(${FF_DIR}bg/${w.k}.webp)"></i><span><b>${o ? esc(w.n) : '?'}</b>${o ? '' : `<small>${w.need - n} more kind${w.need - n === 1 ? '' : 's'}</small>`}</span></button>`; }).join('')}</div>
    <div class="ff-lunch">${GM_LEN[FF_ID].map(([, v], i) => `<button class="${v === len ? 'on' : ''}" data-gslen="${v}" aria-pressed="${v === len}">${ffImg('items/' + LUNCH[i][1])}<b>${LUNCH[i][0]}</b><small>${v} casts</small></button>`).join('')}</div>
    <button class="ff-bookb" data-ffx="book" aria-label="Open the logbook"><b>Logbook</b></button>
    <div class="ff-start"><button class="ff-btn navy big" data-gsgo>Head out</button><small id="gsN" data-unit="questions in your tackle box" data-few="Take a few more lures first"></small></div>
    <button class="ff-down" data-ffx="aq">${ffImg('deco/helmet')}<b>Aquarium</b></button>${ffTank('hall').length ? `<button class="ff-snaps" data-ffx="wall" aria-label="Nell’s wall of photos">${ffTank('hall').slice(-3).map(ffPhoto).join('')}</button>` : ''}
    <button class="ff-nell" data-ffx="nell" aria-label="Talk to Nell">${ffImg('nell')}</button></div></div>`;
};
GM_MENU[FF_ID].upd = st => { if (!GM.opt[FF_ID + ':met'] && !GMR.greeted){ GMR.greeted = true; ffSay(FF_HOW, 0); } };
const FF_HOW = [
  'Well, hello! Haven’t seen you around here before. I’m Nell, this is my shop. You here to fish? Good, I’ll get you set up.',
  'Those lures on the board are your quizzes. Take whichever ones you want to work on. The picture on the wall is where you’ll be fishing.',
  'Then grab a lunch off the counter. An apple won’t keep you out there long, but with the whole basket you can stay till dark. Some fish only come out at night, you know.',
  'When you’re out there, pick a shadow and cast at it. Get the question right and it’ll bite. Then you reel it in, one question at a time. The big ones take a few.',
  'If one gets away, don’t feel too bad. It’ll still be out there next time with the same question, and you can have another go at it.',
  'And if you catch one you really like, bring it back here. I’ve got an aquarium in the cellar with plenty of room. Now get out there!'];
function ffTalk(g){
  const n = ffKinds(), s = ffScarList(g.id), nx = FF_WATERS.find(w => !ffOpen(w)); if (!n) return FF_HOW;
  if (s.length) return [s.length === 1 ? `${s[0].name} is still out there, you know. Somebody saw it over at ${ffW(FF_FISH[s[0].f].w).n} yesterday. Go get it!` : `You’ve got ${s.length} fish out there that got away from you. ${s[0].name} was over at ${ffW(FF_FISH[s[0].f].w).n} yesterday, looking very pleased with itself.`];
  if (nx) return [`${n} kind${n === 1 ? '' : 's'} of fish so far, not bad! Bring me ${nx.need - n} more and I’ll tell you where I fish when I want some peace and quiet.`];
  if (n >= FF_IDS.length) return ['Every single one of them. Even the frost pike! I’ve been trying to catch that thing for thirty years. I’m not jealous. I’m a little jealous.'];
  const hall = ffTank('hall'); if (hall.length && Math.random() < .5) return [`I went down to see ${hall[hall.length - 1].nm || 'your giant'} this morning, before I opened up. I just sat on the bench for a while. It’s so quiet down there.`];
  return ['Ever been up to Frost Lake after dark? Bundle up. There’s something big under that ice, and it doesn’t come out in the daytime.'];
}
function ffSay(lines, i){
  const st = $('#gmStage'), old = st && st.querySelector('.ff-words'); if (old) old.remove(); if (!st || !lines || i >= lines.length || !st.querySelector('.ff-shop')) return;
  st.querySelector('.ff-shop').insertAdjacentHTML('beforeend', `<div class="ff-words" role="status"><b>Nell</b><p>${esc(lines[i])}</p><div>${lines === FF_HOW ? '' : '<button class="ff-btn" data-ffx="how">How does this work?</button>'}<button class="ff-btn navy" data-ffx="next">${i + 1 < lines.length ? 'Go on' : 'Thanks, Nell'}</button></div></div>`); GMR.talk = [lines, i];
}

// What Fishing frenzy is: a quiet day by the water that turns wild when the fish start biting.
// The title, in words: first light, mist, nobody else up, a lone harmonica at the end of the dock; a slow harmonica tune
//   over long accordion breaths and a single slide guitar answering, D major, barely moving, no drums.
// Nell's shop, in words: friendly, creaky floorboards, coffee on, a porch tune while you pick your lures; a rolling banjo
//   with spoons and a washtub bass, G major, an easy walk.
// Willow Pond, in words: lazy, warm, green, feet in the water; a harmonica that takes its time over soft banjo rolls,
//   C major, slow two-beat, a boot tapping now and then.
// Birch River, in words: clear, cold, golden, always moving; a slide guitar singing over banjo that runs like water, A
//   dorian flavor (A minor with a bright D), steady, no drums but the spoons.
// Lighthouse Pier, in words: salt air, wide open, rolling swell, an old sailors' waltz; an accordion tune in 3/4 with
//   chords on two and three, E minor to G major.
// Frost Lake, in words: vast, still, breath hanging in the air, a little lonely; a lone slide guitar over a held
//   accordion, B minor, very slow, nothing else.
// The frenzy, in words: gulls everywhere, water boiling, hands full, laughing; a banjo breakdown with harmonica over it,
//   stomps and spoons, G major, lively but clear enough to think over.
// A giant on the line, in words: the whole lake holding its breath, enormous, slow, your heart in your ears; a boot
//   stomping like a heartbeat under a low washtub, accordion held underneath and a slide guitar climbing, E minor.
// The aquarium, in words: closing time, warm lamps, pipes ticking, fish drifting by; banjo picked one note at a time over
//   a soft accordion, a harmonica that only looks in now and then, F major, slow three.
// The Great Hall, in words: blue, huge, nobody else here, something old going past; long slide notes far apart over the
//   lowest accordion, D dorian, hardly any pulse at all.
GM_MUSIC[FF_ID] = {
title: {   // recorded: "Morning Mist", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/title.mp3', from: 0.8, to: 117.60, fileVol: .5,
  bpm: 66, lead: 'harmonica', leadVol: .62, vol: .9, pad: .8, padV: 'accordion', bassType: 'tub', bass: [[0, 0, 8]],
  chords: ['D', 'G', 'D', 'A', 'Bm', 'G', 'A', 'A', 'D', 'G', 'Bm', 'F#m', 'G', 'A', 'D', 'D'],
  mel: ['r:4 A4:4 D5:8', 'B4:12 r:4', 'r:4 A4:4 F#5:8', 'E5:14 r:2', 'r:4 F#5:4 D5:8', 'B4:6 D5:2 G5:8', 'E5:16', 'r:16',
    'r:4 A4:4 D5:4 F#5:4', 'G5:10 F#5:2 D5:4', 'F#5:14 r:2', 'r:4 A5:4 F#5:8', 'G5:6 F#5:2 E5:8', 'C#5:8 E5:8', 'D5:16', 'r:16'],
},
menu: {   // recorded: "Bait Shop Morning", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/shop.mp3', from: 0.25, to: 118.19, fileVol: .42,
  bpm: 96, lead: 'banjo', leadVol: .9, vol: .85, bassType: 'tub', bass: [[0, 0, 4], [8, 7, 4]], arp: {at: [2, 6, 10, 14], lo: 55, v: .035, voice: 'banjo', up: 1}, drums: {p: '....x.......x.x.', e: 'x.......x.......'}, drumVol: .45,
  chords: ['G', 'G', 'C', 'G', 'Em', 'C', 'D', 'D7', 'G', 'G', 'C', 'G', 'Em', 'D', 'G', 'G'],
  mel: ['G4:2 B4:2 D5:4 B4:2 D5:2 E5:4', 'D5:6 B4:2 G4:8', 'E5:2 G5:2 E5:4 C5:4 E5:4', 'D5:12 r:4', 'G5:2 E5:2 B4:4 E5:4 G5:4', 'E5:4 C5:4 A4:8', 'A4:2 D5:2 F#5:4 E5:4 D5:4', 'C5:4 A4:4 F#4:8',
    'G4:2 B4:2 D5:4 G5:4 D5:4', 'E5:2 D5:2 B4:4 G4:8', 'C5:2 E5:2 G5:4 E5:4 C5:4', 'B4:4 D5:4 G5:8', 'E5:4 G5:2 E5:2 B4:8', 'A4:4 D5:4 F#4:8', 'G4:12 r:4', 'r:16'],
},
pond: {   // recorded: made in Google Flow Music (Dec 24) from the same words, the whole song, prepared with tools/loop-song.py
  file: FF_DIR + 'music/pond.mp3', from: 0, to: 171.76, fileVol: .52,
  bpm: 76, lead: 'harmonica', leadVol: .5, vol: .85, bassType: 'tub', bass: [[0, 0, 5], [8, 7, 5]], arp: {at: [2, 4, 6, 10, 12, 14], lo: 52, v: .034, voice: 'banjo'}, drums: {e: 'x...............'}, drumVol: .3,
  chords: ['C', 'F', 'C', 'G', 'Am', 'F', 'C|G', 'C', 'F', 'C', 'Am', 'G', 'F', 'C', 'G7', 'C'],
  mel: ['r:4 E5:4 G5:8', 'A5:6 G5:2 F5:8', 'E5:12 r:4', 'D5:10 r:6', 'r:4 C5:4 E5:8', 'F5:4 A5:4 G5:8', 'E5:6 C5:2 D5:8', 'C5:12 r:4', 'r:16', 'r:4 G5:4 E5:8', 'C5:10 r:6', 'r:4 D5:4 G5:8', 'A5:8 F5:8', 'E5:10 r:6', 'r:4 D5:4 B4:8', 'C5:14 r:2'],
},
river: {   // recorded too: "Golden Birch", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/river.mp3', from: 0.25, to: 211.29, fileVol: .52,
  bpm: 92, lead: 'slide', leadVol: .72, vol: .82, bassType: 'tub', bass: [[0, 0, 6], [10, 7, 4]], arp: {at: [0, 2, 3, 5, 6, 8, 10, 11, 13, 14], lo: 57, v: .03, voice: 'banjo', up: 1}, drums: {p: '....x.......x...'}, drumVol: .3,
  chords: ['Am', 'Am', 'D', 'D', 'G', 'C', 'Am', 'Em', 'Am', 'G', 'D', 'D', 'C', 'G', 'Am', 'Am'],
  mel: ['r:4 A4:4 C5:4 E5:4', 'E5:12 r:4', 'F#5:8 A5:8', 'F#5:10 r:6', 'r:4 G5:4 D5:8', 'E5:8 C5:8', 'A4:14 r:2', 'r:16', 'r:4 A5:4 E5:8', 'D5:8 B4:8', 'A4:6 D5:2 F#5:8', 'A5:12 r:4', 'G5:8 E5:8', 'D5:8 B4:8', 'A4:16', 'r:16'],
},
pier: {   // recorded: "Pier Waltz", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/pier.mp3', from: 0.4, to: 116.98, fileVol: .52,
  bpm: 100, n: 12, lead: 'accordion', leadVol: .62, vol: .82, bassType: 'tub', bass: [[0, 0, 4]], comp: [4, 8], compV: 'accordion',
  chords: ['Em', 'Em', 'G', 'D', 'Em', 'C', 'D', 'Em', 'G', 'G', 'D', 'Am', 'Em', 'B7', 'Em', 'Em'],
  mel: ['E4:4 G4:4 B4:4', 'E5:8 D5:4', 'B4:4 G4:4 B4:4', 'A4:8 F#4:4', 'G4:4 B4:4 E5:4', 'G5:4 E5:4 C5:4', 'D5:4 A4:4 F#4:4', 'E4:12', 'B4:4 D5:4 G5:4', 'G5:8 D5:4', 'F#5:4 D5:4 A4:4', 'C5:8 A4:4', 'B4:4 E5:4 G5:4', 'F#5:4 D#5:4 B4:4', 'E5:12', 'r:12'],
},
ice: {   // recorded: "Frozen Lake", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/ice.mp3', from: 0.7, to: 157.23, fileVol: .48,
  bpm: 54, lead: 'slide', leadVol: .66, vol: .82, pad: .75, padV: 'accordion', bassType: 'tub', bass: [[0, 0, 8]],
  chords: ['Bm', 'G', 'D', 'A', 'Bm', 'Em', 'F#', 'Bm', 'G', 'D', 'Em', 'Bm', 'G', 'F#', 'Bm', 'Bm'],
  mel: ['r:8 F#5:8', 'D5:14 r:2', 'r:8 A4:8', 'C#5:12 r:4', 'r:4 D5:4 F#5:8', 'G5:8 E5:8', 'C#5:14 r:2', 'r:16', 'r:8 B4:8', 'D5:6 A5:10', 'G5:8 E5:8', 'F#5:14 r:2', 'r:8 D5:8', 'C#5:8 A#4:8', 'B4:16', 'r:16'],
},
frenzy: {   // recorded: "Feeding Frenzy", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/frenzy.mp3', from: 0.2, to: 89.57, fileVol: .52, fresh: 1,
  bpm: 116, lead: 'harmonica', leadVol: .5, vol: .85, bassType: 'tub', bass: [[0, 0, 3], [4, 7, 3], [8, 0, 3], [12, 7, 3]], arp: {at: [0, 2, 4, 6, 8, 10, 12, 14], lo: 55, v: .045, voice: 'banjo', up: 1}, drums: {e: 'x.......x.......', p: '....x.......x...'}, drumVol: .6,
  chords: ['G', 'G', 'C', 'G', 'G', 'Em', 'D', 'D', 'C', 'C', 'G', 'G', 'C', 'D', 'G', 'G'],
  mel: ['D5:4 G5:4 B5:4 G5:4', 'A5:2 G5:2 E5:4 D5:8', 'E5:4 G5:4 C6:4 G5:4', 'B5:8 G5:8', 'D5:4 G5:4 B5:4 G5:4', 'E5:4 G5:4 B5:8', 'A5:4 F#5:4 D5:4 F#5:4', 'A5:12 r:4', 'C6:4 G5:4 E5:8', 'G5:4 E5:4 C5:8', 'B5:4 G5:4 D5:8', 'G5:12 r:4', 'E5:4 G5:4 C6:8', 'B5:4 A5:4 F#5:8', 'G5:14 r:2', 'r:16'],
},
giant: {   // recorded: "Deep Catch", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/giant.mp3', from: 0, to: 117.54, fileVol: .56, fresh: 1,
  bpm: 72, lead: 'slide', leadVol: .6, vol: .85, pad: .9, padV: 'accordion', bassType: 'tub', bass: [[0, 0, 3], [3, 0, 5], [8, 0, 3], [11, 7, 5]], drums: {e: 'x..x....x..x....'}, drumVol: .55,
  chords: ['Em', 'Em', 'C', 'D', 'Em', 'Em', 'Am', 'B7', 'C', 'G', 'Am', 'Em', 'C', 'D', 'Em', 'Em'],
  mel: ['r:16', 'r:8 E4:4 G4:4', 'G4:14 r:2', 'F#4:8 A4:8', 'B4:16', 'r:16', 'C5:8 E5:8', 'D#5:14 r:2', 'E5:8 G5:8', 'D5:12 B4:4', 'C5:8 A4:8', 'B4:14 r:2', 'E5:8 G5:8', 'A5:8 F#5:8', 'E5:16', 'r:16'],
},
aquarium: {   // recorded: "Glowing Tank", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/aquarium.mp3', from: 0, to: 159.89, fileVol: .5,
  bpm: 84, n: 12, lead: 'harmonica', leadVol: .3, vol: .8, pad: .5, padV: 'accordion', bassType: 'tub', bass: [[0, 0, 6]], arp: {at: [0, 4, 6, 8], lo: 53, v: .05, voice: 'banjo', up: 1},
  chords: ['F', 'F', 'Bb', 'F', 'Dm', 'Bb', 'C', 'C', 'F', 'Am', 'Bb', 'F', 'Gm', 'C7', 'F', 'F'],
  mel: ['r:12', 'r:12', 'r:4 D5:8', 'C5:12', 'r:12', 'r:4 F5:4 D5:4', 'C5:12', 'r:12', 'r:12', 'r:4 E5:4 C5:4', 'D5:8 Bb4:4', 'A4:12', 'r:4 Bb4:4 D5:4', 'E5:8 C5:4', 'F5:12', 'r:12'],
},
hall: {   // recorded: "Deep Glass", Google Flow Music (Dec 24)
  file: FF_DIR + 'music/hall.mp3', from: 1.0, to: 162.03, fileVol: .46,
  bpm: 48, lead: 'slide', leadVol: .5, vol: .8, pad: 1, padV: 'accordion', bassType: 'tub', bass: [[0, 0, 12]],
  chords: ['Dm', 'Dm', 'G', 'G', 'Dm', 'F', 'C', 'Dm', 'Bb', 'F', 'G', 'Dm', 'Am', 'G', 'Dm', 'Dm'],
  mel: ['r:16', 'r:8 A4:8', 'B4:16', 'r:16', 'r:8 D5:8', 'C5:16', 'r:8 G4:8', 'A4:16', 'r:16', 'r:8 C5:8', 'B4:12 D5:4', 'A4:16', 'r:8 E5:8', 'D5:8 B4:8', 'D5:16', 'r:16'],
}};
