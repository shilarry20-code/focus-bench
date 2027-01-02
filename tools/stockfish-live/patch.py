"""Turns Fairy-Stockfish into the engine that reviews Focus Bench's real time and 4 player chess (see build.sh):
a 14x14 board (it stops at 12x10), pieces that rest after moving, side armies whose pawns promote at the middle files, a score
that starts level when one army faces three, no threads, no files, and one function to call instead of a command loop."""
import re, sys
R=sys.argv[1]
def rd(f): return open(R+f).read()
def wr(f,s): open(R+f,'w').write(s)
def sub(s,a,b,n=1):
    assert a in s,a[:80]; return s.replace(a,b) if n<0 else s.replace(a,b,n)
BB='''struct Bitboard {
    typedef unsigned _BitInt(256) T;
    T v;
    constexpr Bitboard() : v(0) {}
    constexpr Bitboard(uint64_t i) : v(i) {}
    struct Raw {};
    constexpr Bitboard(T x, Raw) : v(x) {}
    constexpr uint64_t w(int i) const { return (uint64_t) (v >> (64 * i)); }
    constexpr operator bool() const { return v != 0; }
    constexpr operator long long unsigned() const { return (long long unsigned) v; }
    constexpr operator unsigned() const { return (unsigned) v; }
#define BBOP(op) \\
    constexpr Bitboard operator op(const Bitboard x) const { return Bitboard(v op x.v, Raw()); }
    BBOP(|) BBOP(&) BBOP(^) BBOP(-)
#undef BBOP
    constexpr Bitboard operator-(const int x) const { return Bitboard(v - (T) x, Raw()); }
    constexpr Bitboard operator~() const { return Bitboard(~v, Raw()); }
    constexpr Bitboard operator-() const { return Bitboard(-v, Raw()); }
    constexpr Bitboard operator<<(const int n) const { return Bitboard(v << n, Raw()); }
    constexpr Bitboard operator>>(const int n) const { return Bitboard(v >> n, Raw()); }
    constexpr Bitboard operator<<(const unsigned n) const { return Bitboard(v << n, Raw()); }
    constexpr Bitboard operator>>(const unsigned n) const { return Bitboard(v >> n, Raw()); }
    constexpr bool operator==(const Bitboard y) const { return v == y.v; }
    constexpr bool operator!=(const Bitboard y) const { return v != y.v; }
    constexpr Bitboard& operator|=(const Bitboard x) { v |= x.v; return *this; }
    constexpr Bitboard& operator&=(const Bitboard x) { v &= x.v; return *this; }
    constexpr Bitboard& operator^=(const Bitboard x) { v ^= x.v; return *this; }
};
'''
# ---- types.h: 14 files, 14 ranks, 256-bit boards
s=rd('types.h'); F='ABCDEFGHIJKLMN'
i=s.index('        #if defined(__GNUC__) && defined(IS_64BIT)\ntypedef unsigned __int128'); j=s.index('constexpr int SQUARE_BITS = 7;')
s=s[:i]+BB+s[j:].replace('SQUARE_BITS = 7','SQUARE_BITS = 8',1)
i=s.index('    #ifdef LARGEBOARDS\n    SQ_A1'); j=s.index('    #else\n    SQ_A1')
s=s[:i]+'    #ifdef LARGEBOARDS\n'+''.join(f'    SQ_{f}{r},\n' for r in range(1,15) for f in F)+s[j:]
s=sub(s,'SQUARE_NB       = 120,\n    SQUARE_BIT_MASK = 127,','SQUARE_NB       = 196,\n    SQUARE_BIT_MASK = 255,')
s=sub(s,'NORTH = 12,','NORTH = 14,'); s=sub(s,'    FILE_L,\n','    FILE_L,\n    FILE_M,\n    FILE_N,\n'); s=sub(s,'    RANK_10,\n','    RANK_10,\n    RANK_11,\n    RANK_12,\n    RANK_13,\n    RANK_14,\n')
s=sub(s,'MAX_MOVES = 8192','MAX_MOVES = 1024'); wr('types.h',s)
# ---- bitboard.h
s=rd('bitboard.h')
s=sub(s,'constexpr Bitboard AllSquares = ((~Bitboard(0)) >> 8);','constexpr Bitboard AllSquares = ((~Bitboard(0)) >> 60);')
s=sub(s,'constexpr Bitboard DarkSquares =\n  (Bitboard(0xAAA555AAA555AAULL) << 64) ^ Bitboard(0xA555AAA555AAA555ULL);','constexpr Bitboard makeDark() { Bitboard b = 0; for (int i = 0; i < 196; ++i) if ((i / 14 + i % 14) % 2 == 0) b |= Bitboard(1) << i; return b; }\nconstexpr Bitboard DarkSquares = makeDark();')
s=sub(s,'constexpr Bitboard FileABB =\n  (Bitboard(0x00100100100100ULL) << 64) ^ Bitboard(0x1001001001001001ULL);','constexpr Bitboard makeFileA() { Bitboard b = 0; for (int i = 0; i < 196; i += 14) b |= Bitboard(1) << i; return b; }\nconstexpr Bitboard FileABB = makeFileA();')
s=sub(s,'constexpr Bitboard Rank1BB = 0xFFF;','constexpr Bitboard Rank1BB = 0x3FFF;')
for d in ('NORTH','(2 * NORTH)'): s=sub(s,f'? b << {d}',f'? (b << {d}) & AllSquares',-1)
for d in ('NORTH_EAST','NORTH_WEST'):
    s=re.sub(r'\? (\(b & ~\S+\)?\)?) << '+d, lambda m:f'? ({m.group(1)} << {d}) & AllSquares',s)
s=sub(s,'? (AllSquares ^ Rank1BB) << FILE_NB * relative_rank(WHITE, s, RANK_MAX)','? ((AllSquares ^ Rank1BB) << FILE_NB * relative_rank(WHITE, s, RANK_MAX)) & AllSquares')
s=sub(s,'? (AllSquares ^ Rank1BB) << FILE_NB * (r - RANK_1)','? ((AllSquares ^ Rank1BB) << FILE_NB * (r - RANK_1)) & AllSquares')
# sliding attacks worked out from the line itself: tables for a board this size would be enormous
i=s.index('template<RiderType R>\ninline Bitboard rider_attacks_bb(Square s, Bitboard occupied) {'); j=s.index('/// attacks_bb(Square) returns the pseudo attacks')
s=s[:i]+'''extern Bitboard RayLow[4][SQUARE_NB], RayHigh[4][SQUARE_NB];
inline Square msb(Bitboard b);
inline Bitboard line_attacks(int d, Square s, Bitboard occupied) {
    Bitboard lo = occupied & RayLow[d][s], up = occupied & RayHigh[d][s], m = lo ? Bitboard(1) << msb(lo) : Bitboard(1);
    return (up ^ (up - m)) & (RayLow[d][s] | RayHigh[d][s]);
}
// nightriders (knights that keep going) and grasshoppers (over the first piece in the way, landing right behind it), step by step
inline Bitboard jump_lines(Square s, Bitboard occupied) {
    Bitboard b = 0; const int f0 = s % 14, r0 = s / 14;
    for (int i = 0; i < 8; ++i) {
        const int df = (i & 1 ? 1 : 2) * (i & 2 ? 1 : -1), dr = (i & 1 ? 2 : 1) * (i & 4 ? 1 : -1);
        for (int f = f0 + df, r = r0 + dr; f >= 0 && r >= 0 && f < 14 && r < 14; f += df, r += dr) {
            const Bitboard q = Bitboard(1) << (r * 14 + f); b |= q; if (occupied & q) break;
        }
    }
    return b;
}
inline Bitboard hop_lines(Square s, Bitboard occupied, int from, int to) {   // directions: 0 1 across, 2 3 up and down, 4 to 7 diagonal
    static constexpr int D[8][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}, {1, 1}, {1, -1}, {-1, 1}, {-1, -1}};
    Bitboard b = 0; const int f0 = s % 14, r0 = s / 14;
    for (int i = from; i < to; ++i)
        for (int f = f0 + D[i][0], r = r0 + D[i][1]; f >= 0 && r >= 0 && f < 14 && r < 14; f += D[i][0], r += D[i][1])
            if (occupied & (Bitboard(1) << (r * 14 + f))) {
                f += D[i][0]; r += D[i][1]; if (f >= 0 && r >= 0 && f < 14 && r < 14) b |= Bitboard(1) << (r * 14 + f);
                break;
            }
    return b;
}
inline Bitboard shot_lines(Square s, Bitboard occupied, int from, int to) {  // cannons: everything behind the first piece, up to the next one
    static constexpr int D[4][2] = {{1, 0}, {-1, 0}, {0, 1}, {0, -1}};
    Bitboard b = 0; const int f0 = s % 14, r0 = s / 14;
    for (int i = from; i < to; ++i) {
        bool over = false;
        for (int f = f0 + D[i][0], r = r0 + D[i][1]; f >= 0 && r >= 0 && f < 14 && r < 14; f += D[i][0], r += D[i][1]) {
            const Bitboard q = Bitboard(1) << (r * 14 + f); if (over) b |= q; if (occupied & q) { if (over) break; over = true; }
        }
    }
    return b;
}
template<RiderType R>
inline Bitboard rider_attacks_bb(Square s, Bitboard occupied) {
    if (R == RIDER_CANNON_H) return shot_lines(s, occupied, 0, 2);
    if (R == RIDER_CANNON_V) return shot_lines(s, occupied, 2, 4);
    if (R == RIDER_NIGHTRIDER) return jump_lines(s, occupied);
    if (R == RIDER_GRASSHOPPER_H) return hop_lines(s, occupied, 0, 2);
    if (R == RIDER_GRASSHOPPER_V) return hop_lines(s, occupied, 2, 4);
    if (R == RIDER_GRASSHOPPER_D) return hop_lines(s, occupied, 4, 8);
    return R == RIDER_ROOK_H ? line_attacks(0, s, occupied) : R == RIDER_ROOK_V ? line_attacks(1, s, occupied)
         : R == RIDER_BISHOP ? line_attacks(2, s, occupied) | line_attacks(3, s, occupied) : Bitboard(0);
}
inline Bitboard rider_attacks_bb(RiderType R, Square s, Bitboard occupied) {
    return R == RIDER_ROOK_H ? rider_attacks_bb<RIDER_ROOK_H>(s, occupied) : R == RIDER_ROOK_V ? rider_attacks_bb<RIDER_ROOK_V>(s, occupied)
         : R == RIDER_BISHOP ? rider_attacks_bb<RIDER_BISHOP>(s, occupied) : R == RIDER_NIGHTRIDER ? jump_lines(s, occupied)
         : R == RIDER_GRASSHOPPER_H ? hop_lines(s, occupied, 0, 2) : R == RIDER_GRASSHOPPER_V ? hop_lines(s, occupied, 2, 4)
         : R == RIDER_GRASSHOPPER_D ? hop_lines(s, occupied, 4, 8)
         : R == RIDER_CANNON_H ? shot_lines(s, occupied, 0, 2) : R == RIDER_CANNON_V ? shot_lines(s, occupied, 2, 4) : Bitboard(0);
}


'''+s[j:]
i=s.index('inline int popcount(Bitboard b) {'); j=s.index('/// least_significant_square_bb()')
s=s[:i]+'''inline int popcount(Bitboard b) {
    return __builtin_popcountll(b.w(0)) + __builtin_popcountll(b.w(1)) + __builtin_popcountll(b.w(2)) + __builtin_popcountll(b.w(3));
}
inline Square lsb(Bitboard b) {
    assert(b);
    if (uint64_t x = b.w(0)) return Square(__builtin_ctzll(x));
    if (uint64_t x = b.w(1)) return Square(64 + __builtin_ctzll(x));
    if (uint64_t x = b.w(2)) return Square(128 + __builtin_ctzll(x));
    return Square(192 + __builtin_ctzll(b.w(3)));
}
inline Square msb(Bitboard b) {
    assert(b);
    if (uint64_t x = b.w(3)) return Square(255 - __builtin_clzll(x));
    if (uint64_t x = b.w(2)) return Square(191 - __builtin_clzll(x));
    if (uint64_t x = b.w(1)) return Square(127 - __builtin_clzll(x));
    return Square(63 - __builtin_clzll(b.w(0)));
}

'''+s[j:]
# drop the magic struct
i=s.index('/// Magic holds all magic'); j=s.index('constexpr Bitboard make_bitboard() { return 0; }'); s=s[:i]+s[j:]
wr('bitboard.h',s)
# ---- bitboard.cpp
s=rd('bitboard.cpp'); s=sub(s,'#include "magic.h"\n','')
i=s.index('Magic RookMagicsH[SQUARE_NB];'); j=s.index('// Rider directions'); s=s[:i]+'Bitboard RayLow[4][SQUARE_NB], RayHigh[4][SQUARE_NB];\n\nnamespace {\n\n'+s[j:]
i=s.index('template<MovementType MT>\n#ifdef PRECOMPUTED_MAGICS'); j=s.index('template<MovementType MT>\nBitboard sliding_attack'); s=s[:i]+s[j:]
i=s.index('#ifdef PRECOMPUTED_MAGICS\n    init_magics<RIDER>'); j=s.index('    init_pieces();\n')
s=s[:i]+'''    const Direction dirs[4] = {EAST, NORTH, NORTH_EAST, NORTH_WEST};
    for (int d = 0; d < 4; ++d)
        for (Square s = SQ_A1; s <= SQ_MAX; ++s)
            for (int sg : {1, -1})
                for (Square t = Square(s + sg * dirs[d]), p = s; is_ok(t) && distance(p, t) == 1; p = t, t = Square(t + sg * dirs[d]))
                    (t > s ? RayHigh : RayLow)[d][s] |= SquareBB[t];

'''+s[j:]
i=s.index('namespace {\n\n// init_magics() computes'); s=s[:i]+'}  // namespace Stockfish\n'; wr('bitboard.cpp',s)
# ---- one thread that simply runs the search
s=rd('thread_win32_osx.h'); i=s.index('#ifndef THREAD_WIN32'); s=s[:i]+'#ifndef THREAD_WIN32_OSX_H_INCLUDED\n#define THREAD_WIN32_OSX_H_INCLUDED\n#endif\n'; wr('thread_win32_osx.h',s)
s=rd('thread.h')
for a in ('#include <condition_variable>\n','#include <mutex>\n','#include <thread>\n','    std::mutex              mutex;\n    std::condition_variable cv;\n','    NativeThread            stdThread;\n'): s=sub(s,a,'')
wr('thread.h',s)
s=rd('thread.cpp')
s=re.sub(r'    idx\(n\),\n    stdThread.*?\{\n.*?\n\}','    idx(n) {}',s,count=1,flags=re.S); s=re.sub(r'Thread::~Thread\(\) \{.*?\n\}','Thread::~Thread() {}',s,count=1,flags=re.S)
s=re.sub(r'void Thread::start_searching\(\) \{.*?\n\}','void Thread::start_searching() { search(); }',s,count=1,flags=re.S); s=re.sub(r'void Thread::wait_for_search_finished\(\) \{.*?\n\}','void Thread::wait_for_search_finished() {}',s,count=1,flags=re.S)
s=re.sub(r'void Thread::idle_loop\(\) \{.*?\n\}\n','void Thread::idle_loop() {}\n',s,count=1,flags=re.S)
s=sub(s,'    for (const auto& m : MoveList<LEGAL>(pos))\n        if ((','    for (const auto& m : MoveList<LEGAL>(pos))\n        if (!is_pass(m) && (')
wr('thread.cpp',s)
# ---- resting pieces
s=rd('position.h')
s=sub(s,'class Thread;\n','''class Thread;

// Focus Bench: a piece rests after it moves. RestLen: how many plies a piece that moved in the search has to sit out
// (0: none); RestPly[s]: the ply from which the piece standing on s at the root can move again.
extern int RestLen, RestRoot, RestPly[SQUARE_NB];
extern int EvalShift;  // added to the evaluation, seen from White, so one army against three starts level
''')
s=sub(s,'return st->rule50 < 14 ? st->key : st->key ^ make_key((st->rule50 - 14) / 8);','''return !RestLen || !st->previous ? st->key
         : st->key ^ make_key(1 + to_sq(st->move) + 256 * to_sq(st->previous->move));''')
s=sub(s,'''inline Bitboard Position::promotion_zone(Color c) const {''','''// The side armies' pawns (custom pieces 1 and 2) promote at the middle files
inline Bitboard Position::promotion_zone(Color c, PieceType pt) const {
    if (var->maxFile == FILE_N && (pt == CUSTOM_PIECE_1 || pt == CUSTOM_PIECE_2)) {
        Bitboard b = 0; for (int f = pt == CUSTOM_PIECE_1 ? 7 : 0; f < (pt == CUSTOM_PIECE_1 ? 14 : 7); ++f) b |= file_bb(File(f)); return b;
    }
    return var->promotionRegion[c];
}
inline Bitboard Position::promotion_zone(Color c) const {''')
s=sub(s,'    Bitboard           promotion_zone(Color c) const;','    Bitboard           promotion_zone(Color c) const;\n    Bitboard           promotion_zone(Color c, PieceType pt) const;'); wr('position.h',s)
s=rd('position.h'); s=sub(s,'    // Pawns on back ranks\n    if (pt == PAWN)','    // Pawns on back ranks, a variant\'s own kind of pawn too\n    if (pt == PAWN || (var->promotionPawnTypes[c] & piece_set(pt)))'); wr('position.h',s)
s=rd('position.cpp')
s=sub(s,'bool Position::legal(Move m) const {\n','''int RestLen = 0, RestRoot = 0, RestPly[SQUARE_NB] = {}, EvalShift = 0;

bool Position::legal(Move m) const {

    if (RestLen && !is_pass(m))
    {
        const int ply = gamePly - RestRoot;
        if (ply < RestPly[from_sq(m)])
            return false;
        const StateInfo* p = st;
        for (int k = 1; k <= ply && k < RestLen && p; ++k, p = p->previous)
            if (!(k & 1) && p->move != MOVE_NULL && !is_pass(p->move) && to_sq(p->move) == from_sq(m))
                return false;
    }
''')
s=s.replace('0x7fff','0x1ffff').replace('cuckoo[65536]','cuckoo[131072]').replace('cuckooMove[65536]','cuckooMove[131072]')
i=s.index('// Handle the case where a mandatory piece promotion/demotion is not taken'); s=s[:i]+s[i:].replace('(promotion_zone(us) &','(promotion_zone(us, type_of(pc)) &',1); wr('position.cpp',s)
s=rd('movegen.cpp'); s=sub(s,'promotion_zone = pos.promotion_zone(Us);\n        PieceType promPt','promotion_zone = pos.promotion_zone(Us, Pt);\n        PieceType promPt'); wr('movegen.cpp',s)
s=rd('evaluate.cpp'); s=sub(s,'v = (pos.side_to_move() == WHITE ? v : -v) + 80','v = (pos.side_to_move() == WHITE ? v + EvalShift : -v - EvalShift) + 80'); s=sub(s,'            Bitboard zone = pos.promotion_zone(Us);','            Bitboard zone = pos.promotion_zone(Us, Pt);'); wr('evaluate.cpp',s)
# ---- no threads anywhere: locks that do nothing
wr('nolock.h','''#ifndef NOLOCK_H
#define NOLOCK_H
namespace Stockfish { struct NoMutex { void lock() {} void unlock() {} }; struct NoLock { template<class T> NoLock(T&) {} }; }
#endif
''')
for f,a in (('misc.cpp','static std::mutex m;'),('xboard.cpp',None),('xboard.h',None),('syzygy/tbprobe.cpp',None)):
    s=rd(f); s=s.replace('#include <mutex>','').replace('std::lock_guard<std::mutex>','NoLock').replace('std::scoped_lock<std::mutex>','NoLock').replace('std::unique_lock<std::mutex>','NoLock').replace('std::mutex','NoMutex')
    s=('#include "../nolock.h"\n' if '/' in f else '#include "nolock.h"\n')+s; wr(f,s)
s=rd('tt.cpp'); s=s.replace('#include <thread>\n',''); i=s.index('void TranspositionTable::clear() {'); j=s.index('\n}\n',i)
s=s[:i]+'void TranspositionTable::clear() { std::memset(&table[0], 0, clusterCount * sizeof(Cluster));'+s[j:]; wr('tt.cpp',s)
wr('main.cpp','''// Focus Bench: the engine without a command loop. fb_cmd() takes one line at a time and prints the answer.
#include <iostream>
#include <sstream>
#include "bitboard.h"
#include "endgame.h"
#include "evaluate.h"
#include "piece.h"
#include "position.h"
#include "psqt.h"
#include "search.h"
#include "syzygy/tbprobe.h"
#include "thread.h"
#include "tt.h"
#include "uci.h"
#include "variant.h"
#include "xboard.h"
using namespace Stockfish;
static StateListPtr states(new std::deque<StateInfo>(1));
static Position pos;
extern "C" void fb_init() {
    std::cout.setf(std::ios::unitbuf);
    pieceMap.init(); variants.init(); UCI::init(Options); Tune::init();
    PSQT::init(variants.find(Options["UCI_Variant"])->second); Bitboards::init(); Position::init(); Bitbases::init(); Endgames::init();
    Options["Use NNUE"] = std::string("false"); Threads.set(1); Search::clear();
}
extern "C" void fb_cmd(const char* line) {
    std::istringstream is(line); std::string t; is >> t;
    if (t == "rules") { std::string s, l; is >> std::ws; while (std::getline(is, l, ';')) s += l + "\\n"; std::stringstream ss(s); variants.parse_istream<false>(ss); Options["UCI_Variant"].set_combo(variants.get_keys()); }
    else if (t == "variant") { is >> t; Options["UCI_Variant"] = t; Search::clear(); }
    else if (t == "fen") {            // fen <fen>, after which every piece may move
        std::string f; is >> std::ws; std::getline(is, f); states = StateListPtr(new std::deque<StateInfo>(1));
        pos.set(variants.find(Options["UCI_Variant"])->second, f, false, &states->back(), Threads.main());
        RestLen = 0; RestRoot = pos.game_ply(); EvalShift = 0; for (int& r : RestPly) r = 0;
    }
    else if (t == "rest") { is >> RestLen; int s, p; while (is >> s >> p) RestPly[s] = p; }   // square (a1 = 0, row by row) and plies left
    else if (t == "skill") { is >> t; Options["Skill Level"] = t; }   // 0 to 20
    else if (t == "level") { EvalShift = 0; Value v = Eval::evaluate(pos); EvalShift = pos.side_to_move() == WHITE ? -v : v; }
    else if (t == "d") std::cout << pos << std::endl;
    else if (t == "moves") { for (const auto& m : MoveList<LEGAL>(pos)) std::cout << (is_pass(m) ? "pass" : UCI::move(pos, m)) << " "; std::cout << std::endl; }
    else if (t == "go") {             // go <depth> <nodes> <how many moves> [moves]
        Search::LimitsType lim; int k; lim.startTime = now(); is >> lim.depth >> lim.nodes >> k; while (is >> t) { Move m = UCI::to_move(pos, t); if (m) lim.searchmoves.push_back(m); }
        Options["MultiPV"] = std::to_string(k); TT.clear(); Threads.start_thinking(pos, states, lim, false); states = StateListPtr(new std::deque<StateInfo>(1));
        pos.set(variants.find(Options["UCI_Variant"])->second, pos.fen(), false, &states->back(), Threads.main());
    }
}
#ifndef __wasm__
int main() { fb_init(); std::string l; while (std::getline(std::cin, l)) fb_cmd(l.c_str()); }
#endif
''')
wr('nofile.h','''// The browser build has no files: anything that opens one simply finds nothing
#ifdef __wasm__
#include <fstream>
#include <sstream>
namespace std {
struct NoIn : istringstream { NoIn() {} template<class T, class... A> explicit NoIn(T, A...) { setstate(failbit); } template<class... A> void open(A...) { setstate(failbit); } bool is_open() const { return false; } void close() {} };
struct NoOut : ostringstream { NoOut() {} template<class T, class... A> explicit NoOut(T, A...) { setstate(failbit); } template<class... A> void open(A...) { setstate(failbit); } bool is_open() const { return false; } void close() {} };
}
#define ifstream NoIn
#define ofstream NoOut
#endif
''')
s=rd('main.cpp'); s=s.replace('#ifndef __wasm__\nint main','#ifdef __wasm__\nextern "C" int __cxa_thread_atexit(void (*)(void*), void*, void*) { return 0; }\n#else\nint main'); wr('main.cpp',s)
s=rd('variant.cpp'); i=s.rindex('}  // namespace Stockfish'); s=s[:i]+'template void VariantMap::parse_istream<false>(std::istream& file);\n'+s[i:]; wr('variant.cpp',s)
s=rd('main.cpp'); s=s.replace('void*) { return 0; }\n#else','void*) { return 0; }\nextern "C" int madvise(void*, size_t, int) { return 0; }\n#else'); wr('main.cpp',s)
