# Focus Desk (repo: focus-bench): notes for Claude

## How changes ship
1. New branch from the latest `main` → commit → PR → merge to `main` (the owner wants finished changes merged to
   `main` so they go live; a squash-merged PR can be reverted if the old version is needed).
2. Every shipped change gets a `SYNC_VER` bump in `js/sync.js`. (The "What's new" page was removed; don't add one back.)
3. Small changes (including small visual ones) don't need approval first; only big or complex updates do.
4. Every game that gets reworked also gets its own music track in `GM_MUSIC` (`js/gmmusic.js`). Write it in this order so
   no two games sound alike: say what the game is trying to be, pick words that describe its music, then write the track
   from those words (its own instruments, mode, meter and drums), and keep the words in a comment above the track.
   No two games share an instrument: each game owns its own set (the list is at the top of `js/gmmusic.js`); a new
   game gets new ones, adding voices to the engine when needed. Don't stop at one song: every reworked game gets several, one for each place (region, level, screen) and moment
   (battle, boss, final stretch) that feels different, each written the same way. Battle music should stay clear
   enough to think over, not fast and busy.
   Chess is the exception: the owner wants no music in it, only sound effects during the match.
   Fishing frenzy, Kingdom and Flower hangman use recordings the owner makes in Google Flow Music (one prompt at a time): run
   `tools/loop-song.py song.mp3 out.mp3 --whole` (songs play in full, never cut into a loop) and give the track `file`, `to` and
   `fileVol`. Its written notes stay as the backup for when the file can't load.
   Flow Music prompts: short, and start with a real genre and era ("1960s Brazilian bossa nova"). A game's songs should
   share a theme (one family of styles, a few of the same instruments, the same kind of recording) with a different lead
   or groove for each place; the owner doesn't want them too different from each other. Games should differ from each
   other. Don't reuse stock lines ("calm and uncluttered, steady volume, soft ending") or long "no" lists: the owner found
   that songs made from those all sound the same.
5. A game that gets reworked also gets its own start menu set in the game's world (like Kingdom's cartographer's table),
   instead of the shared start card. Its options (length, extra options, which quizzes and terms) become things in that
   scene, and a character from the game explains how to play. Design it from what the game is trying to be. Only do this
   as part of a rework: games aren't redone just for their menu.
   Kingdom and Monster battle also get a real title screen, main menu and pause menu in front of that scene: add the game
   to `GM_TITLE` in `js/gmtitle.js` (styles in `css/title.css`). The setup scene is then what "new game" opens.
   Every game's main menu needs its own format, not just its own art: a different layout, a different kind of thing to
   pick and a different way of opening. Don't fall back on "logo at the top left, a row of items along the bottom".
   Used so far: Kingdom (a row of banners hanging from a pole), Flower hangman (one giant flower whose petals are the
   options, with the name in its middle), Fishing frenzy (a tackle box that swings
   open, with an object to pick in each compartment).
   What characters say should fit who they are and the time and place they're from (a chancellor is formal, an old
   gardener is warm), but every line has to be something a real person in that role would actually say out loud, and
   make sense the first time you hear it. No riddles, no clipped half-sentences, no made-up sayings, no poetic hints.
   The round corner buttons (menu, formula sheet, sound, calculator) and the sound panel match the game's theme too, never
   the plain white circles (Kingdom's sit in its top bar, Fishing frenzy's are brass portholes).
   Games only play on a computer (`gmNoPc` in `js/games.js` blocks phones and tablets), so don't build phone layouts for them.
6. Never paste secrets (keys, tokens). The Firebase service-account JSON lives only in the GitHub secret `FIREBASE_SA`.

## Where things are
- Code: this GitHub repo. Start from the latest `main` here, not from a copy on the owner's computer.
- Planning notes: the "Focus Bench" folder (an Obsidian vault) in the owner's Documents folder
  (`Documents\Focus Bench`; the user name differs per computer, so check which one is connected). Never open or ask for
  the antigravity folder (`.gemini\antigravity\scratch\focus-bench`); it's an old copy the owner doesn't want used.
  Update the notes in Documents as features ship.
- Google Drive keeps the owner's computers in sync, and they must never be behind each other. The Drive folder "Focus Bench code"
  (id `1naLW8dGif1AdIl0trutXH_1dvgvSpEgZ`) holds the code and art zips, and inside it "Focus Bench notes"
  (id `1e9HSqsriHO5u1TTWalHBRlBh1seT2HvA`) holds every planning note as its own .md file.
  - Before working from the notes: compare the connected computer's folder with Drive, note by note. Bring newer notes down to the
    computer, and send up any that are newer on the computer or missing in Drive. If both changed, merge them; never drop lines.
  - After changing any note: upload it to Drive in the same turn (create the new file, then trash the old one, keeping one file
    per note). Do this even when no code changed. A task isn't finished until Drive matches.
  - After every merge to `main`: replace the code zip, and the art zip when art changed.
- Fishing frenzy: the trip, fish table and logbook are in `js/gmfishing.js`, the aquarium in `js/gmaquarium.js`, the art script is
  `tools/fishing-art.py`. Giants and the aquarium are there to be enjoyed: they never give bonuses to the fishing.
- Chess themed modes (called "Worlds" on screen, never "themed" or "themes"; Fantasy, Superheroes, Cyberpunk, Pirates, Space): one entry per theme in `CHS_THEMES` (`js/gmchessthemes.js`: names, moves, extra rule,
  engine rules, sounds), art cut by `tools/chess-theme.py` into `assets/chess/<id>`, look at the end of `css/chess.css`. After changing how
  pieces move, compare the rules with the engine's `moves` command over random games: they must match exactly. The engine only
  slides along rook and bishop lines; nightriders, grasshoppers and cannons need `tools/stockfish-live/patch.py` extended first.
