"""Makes a generated song loop: python3 tools/loop-song.py song.mp3 out.mp3 [--find | --whole] [from to] [quiet-until lift-db]
   --whole keeps the entire song, real ending included, and it starts over after a short breath.
   --find lists pairs of spots that sound alike (needs librosa). With from and to (seconds) it blends the end of the loop
   into what comes just before its start and cuts off the ending. quiet-until and lift-db bring up a soft opening.
   It prints the from and to for GM_MUSIC (js/gmmusic.js: file, from, to, fileVol)."""
import sys, subprocess, numpy as np, soundfile as sf
src, out, *a = sys.argv[1:]; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-ar', '48000', '/tmp/song.wav'], check=True); y, r = sf.read('/tmp/song.wav')
if '--find' in a:
    import librosa
    m = librosa.resample(y.mean(1), orig_sr=r, target_sr=22050); hop = 512; _, b = librosa.beat.beat_track(y=m, sr=22050, hop_length=hop); t = librosa.frames_to_time(b, sr=22050, hop_length=hop)
    C = librosa.util.sync(librosa.feature.chroma_cqt(y=librosa.effects.harmonic(m), sr=22050, hop_length=hop), b, aggregate=np.median).T; M = librosa.power_to_db(librosa.feature.melspectrogram(y=m, sr=22050, hop_length=hop, n_mels=40)); M = librosa.util.sync((M - M.mean(1, keepdims=True)) / (M.std(1, keepdims=True) + 1e-6), b).T
    F = np.hstack([C / np.linalg.norm(C, axis=1, keepdims=True), .75 * M / np.linalg.norm(M, axis=1, keepdims=True)]); L = len(t); K = 8
    R = [(np.mean([F[e + i] @ F[s + i] for i in range(-K + 1, K) if e + i < len(F)]), t[s], t[e]) for e in range(L // 2, L - K) for s in range(K, L // 2) if t[e] - t[s] > 60]
    for q in sorted(R, reverse=True)[:15]: print('%.3f  from %.2f  to %.2f' % q)
    sys.exit()
if a[0] == '--whole':
    if len(a) > 2: q, db = float(a[1]), float(a[2]); y = y * (10 ** (np.interp(np.arange(len(y)) / r, [0, q, q + 3.5], [db, db, 0]) / 20))[:, None]
    end = np.flatnonzero(np.abs(y).max(1) > .003)[-1] + int(1.2 * r); o = np.concatenate([y, np.zeros((2 * r, y.shape[1]))])[:end + r // 2]; o *= .89 / max(.89, np.abs(o).max())
    sf.write('/tmp/loop.wav', o, r); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/loop.wav', '-map_metadata', '-1', '-b:a', '128k', out], check=True); print('from: 0, to: %.2f' % (end / r)); sys.exit()
s, e = float(a[0]) - .06, float(a[1]) - .06      # just ahead of the beat, so the beat itself is untouched
if len(a) > 3: q, db = float(a[2]), float(a[3]); y = y * (10 ** (np.interp(np.arange(len(y)) / r, [0, q, q + 3.5], [db, db, 0]) / 20))[:, None]
f, i0, i1 = int(.36 * r), round(s * r), round(e * r); u = ((np.arange(f) + .5) / f * np.pi / 2)[:, None]
y[i1 - f:i1] = y[i1 - f:i1] * np.cos(u) + y[i0 - f:i0] * np.sin(u); o = np.concatenate([y[:i1], y[i0:i0 + r]]); o *= .89 / max(.89, np.abs(o).max())
sf.write('/tmp/loop.wav', o, r); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/loop.wav', '-map_metadata', '-1', '-b:a', '128k', out], check=True); print('from: %.3f, to: %.3f' % (i0 / r, i1 / r))
