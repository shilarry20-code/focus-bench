# Stockfish

The chess games use **Stockfish 19** (lite, single-threaded WebAssembly build) from
[stockfish.js](https://github.com/nmrugg/stockfish.js) v19.0.2 by Nathan Rugg, unmodified.

- Stockfish is free software under the GNU General Public License v3 (see `COPYING.txt`).
- Stockfish source: https://github.com/official-stockfish/Stockfish
- stockfish.js source (the WebAssembly build): https://github.com/nmrugg/stockfish.js/tree/v19.0.2

Focus Desk is also GPL-3.0 (see `LICENSE` at the top of the repository).

## stockfish-live

`stockfish-live.wasm` reviews the real time and 4 player games. It's [Fairy-Stockfish](https://github.com/fairy-stockfish/Fairy-Stockfish)
(Stockfish with other rules and boards, GPL-3.0) changed for those modes: a 14x14 board, pieces that rest after moving, kings that are
taken. The changes are in `tools/stockfish-live/patch.py`, and `build.sh` there builds it from source. `stockfish-live.js` holds the rules and runs it.
