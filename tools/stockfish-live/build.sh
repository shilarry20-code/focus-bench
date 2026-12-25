#!/bin/sh
# Builds assets/stockfish/stockfish-live.wasm: Fairy-Stockfish with patch.py applied. Needs git, python3 and "pip install ziglang".
set -e
HERE=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); cd "$W"
git clone -q https://github.com/fairy-stockfish/Fairy-Stockfish fsf; git -C fsf checkout -q 4779441312a5ddfbee5e340ce46a6b95d23cd421
cp -r fsf/src src; python3 "$HERE/patch.py" "$W/src/"; cd src
F="-target wasm32-wasi -std=c++17 -O2 -DNDEBUG -DLARGEBOARDS -DNNUE_EMBEDDING_OFF -Xclang -fexperimental-max-bitint-width=256 -fno-exceptions -include nofile.h -w -mbulk-memory -msign-ext -D_WASI_EMULATED_MMAN -D_WASI_EMULATED_SIGNAL"
for f in benchmark bitbase bitboard endgame evaluate main material misc movegen movepick pawns position psqt search thread timeman tt uci ucioption tune syzygy/tbprobe nnue/evaluate_nnue nnue/features/half_ka_v2 partner parser piece variant xboard nnue/features/half_ka_v2_variants; do python3 -m ziglang c++ $F -c $f.cpp -o "$W/$(basename $f).o"; done
python3 -m ziglang c++ -target wasm32-wasi -O2 -mexec-model=reactor "$W"/*.o -o "$HERE/../../assets/stockfish/stockfish-live.wasm" -Wl,--export=fb_init -Wl,--export=fb_cmd -Wl,--export=malloc -Wl,-z,stack-size=33554432 -lwasi-emulated-mman -s
