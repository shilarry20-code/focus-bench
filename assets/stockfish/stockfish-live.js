/* Runs stockfish-live.wasm (a modified Fairy-Stockfish, GPL-3.0; how it's made: tools/stockfish-live) in a worker.
   Every message is one command; the answer comes back as {id, out}. */
const RULES = `[fblive:chess]
king = -
commoner = k
castling = false
enPassantRegion = -
pass = true
extinctionValue = loss
extinctionPieceTypes = k
extinctionPseudoRoyal = false
promotionPieceTypes = q
nMoveRule = 0
nFoldRule = 0
stalemateValue = draw
[fbfour:fblive]
maxFile = n
maxRank = 14
customPiece1 = a:mlWclFimlR2
customPiece2 = d:mrWcrFimrR2
promotedPieceType = a:q d:q
mandatoryPiecePromotion = true
promotionRegionWhite = *8 *9 *10 *11 *12 *13 *14
promotionRegionBlack = *1 *2 *3 *4 *5 *6 *7
doubleStepRegionWhite = *2
doubleStepRegionBlack = *13 b* m*`;
let E, buf, out = '';
const dec = new TextDecoder(), enc = new TextEncoder(), view = () => new DataView(E.memory.buffer);
const wasi = {
  fd_write(fd, io, n, ret){ let t = 0; for (let i = 0; i < n; i++){ const p = view().getUint32(io + 8 * i, true), l = view().getUint32(io + 8 * i + 4, true); out += dec.decode(new Uint8Array(E.memory.buffer, p, l)); t += l; } view().setUint32(ret, t, true); return 0; },
  clock_time_get(a, b, p){ view().setBigUint64(p, BigInt(Math.round(performance.now() * 1e6)), true); return 0; },
  environ_sizes_get(a, b){ view().setUint32(a, 0, true); view().setUint32(b, 0, true); return 0; }, environ_get: () => 0,
  proc_exit(c){ throw new Error('exit ' + c); }};
const cmd = s => { new Uint8Array(E.memory.buffer).set(enc.encode(s + '\0'), buf); E.fb_cmd(buf); };
const ready = (async () => {
  const mod = await WebAssembly.compile(await (await fetch('stockfish-live.wasm')).arrayBuffer()), imp = {};
  WebAssembly.Module.imports(mod).forEach(i => { imp[i.name] = wasi[i.name] || (() => 8); });   // 8: no such file
  E = (await WebAssembly.instantiate(mod, {wasi_snapshot_preview1: imp})).exports; if (E._initialize) E._initialize(); E.fb_init(); buf = E.malloc(65536); cmd('rules ' + RULES.replace(/\n/g, ';'));
})();
onmessage = async e => { const {id, cmds} = e.data; try { await ready; out = ''; cmds.forEach(cmd); postMessage({id, out}); } catch(x){ postMessage({id, dead: String(x)}); } };
