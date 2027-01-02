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
   Fishing frenzy, Kingdom, Flower hangman and Tower use recordings the owner makes in Google Flow Music (one prompt at a time): run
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
   open, with an object to pick in each compartment), Tower (a building whose floors are the options,
   with an elevator that rides between them).
   What characters say should fit who they are and the time and place they're from (a chancellor is formal, an old
   gardener is warm), but every line has to be something a real person in that role would actually say out loud, and
   make sense the first time you hear it. No riddles, no clipped half-sentences, no made-up sayings, no poetic hints.
   The round corner buttons (menu, formula sheet, sound, calculator) and the sound panel match the game's theme too, never
   the plain white circles (Kingdom's sit in its top bar, Fishing frenzy's are brass portholes).
   Games only play on a computer (`gmNoPc` in `js/games.js` blocks phones and tablets), so don't build phone layouts for them.
6. Never paste secrets (keys, tokens). The Firebase service-account JSON lives only in the GitHub secret `FIREBASE_SA`.

## Where things are
- Code: this GitHub repo. Start from the latest `main` here, not from a copy on the owner's computer.
- Planning notes: the owner's Obsidian vault is the Google Drive folder "Focus Bench code" (id `1naLW8dGif1AdIl0trutXH_1dvgvSpEgZ`),
  and the notes are in "Focus Bench notes" inside it (id `1e9HSqsriHO5u1TTWalHBRlBh1seT2HvA`). Google Drive for desktop puts it on the
  computer, on both the laptop and the PC at `G:\My Drive\Focus Bench code`, and syncs it by itself.
  - Read the notes there before starting, and update them there in the same turn as the work. A task isn't finished until they are.
  - With a computer connected, ask for that folder and edit the files in place. Without one, use the Google Drive connector: trash the
    old file first, then create the new one. Never have two files with the same name at once: Drive renames one "Games (1).md" and
    links to it break.
  - `Documents\Focus Bench` on either computer is the old place for the notes. Everything in it was merged into Drive on Dec 25; don't read or update it.
  - Never open or ask for the antigravity folder (`.gemini\antigravity\scratch\focus-bench`); it's an old copy the owner doesn't want used.
- The same Drive folder holds the code and art zips. After every merge to `main`, replace the code zip, and the art zip when art changed.
- Tower: a page of its own (`tower.html`, `js/gmtow*.js`) shown in a frame on the game stage. `js/gmtowapp.js` is the only part that
  touches the app (questions, players, the save in `fb.tower`, sound). Story levels are lines of text in `js/gmtowcities.js`. After
  cutting new art run `tools/tower-pack.py`; `tools/tower-test/build.sh <folder>` makes the private test page (at most 512 files).
  Built through Greece; Egypt, Morocco, Kenya, India, China, Japan and Australia have art but no levels yet.
- Fishing frenzy: the trip, fish table and logbook are in `js/gmfishing.js`, the aquarium in `js/gmaquarium.js`, the art script is
  `tools/fishing-art.py`. Giants and the aquarium are there to be enjoyed: they never give bonuses to the fishing.
- Chess themed modes (called "Worlds" on screen, never "themed" or "themes"; Fantasy, Superheroes, Cyberpunk, Pirates, Space): one entry per theme in `CHS_THEMES` (`js/gmchessthemes.js`: names, moves, extra rule,
  engine rules, sounds), art cut by `tools/chess-theme.py` into `assets/chess/<id>`, look at the end of `css/chess.css`. After changing how
  pieces move, compare the rules with the engine's `moves` command over random games: they must match exactly. The engine only
  slides along rook and bishop lines; nightriders, grasshoppers and cannons need `tools/stockfish-live/patch.py` extended first.
