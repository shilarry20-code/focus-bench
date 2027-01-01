/* Makes js/gmtowgeo.js: the coastlines and city spots for the story's maps, from Natural Earth (public domain).
   npm i world-atlas topojson-client topojson-simplify topojson-server d3-geo d3-geo-projection, then
   node tools/tower-geo.mjs <folder with node_modules>
   The maps show coastlines only, and the country you're in as its own sheet of paper. Three countries have borders that are
   argued over, so those just show the coast */
import fs from 'fs'; import vm from 'vm'; import {createRequire} from 'module'; import path from 'path';
const at = path.resolve(process.argv[2]), req = createRequire(at + '/x.js'), topo = req('topojson-client'), simp = req('topojson-simplify'), d3 = req('d3-geo'), dp = req('d3-geo-projection'), here = path.dirname(new URL(import.meta.url).pathname);
const js = f => fs.readFileSync(`${here}/../js/${f}`, 'utf8').replace(/if \(typeof module.*$/m, ''), LANDS = vm.runInNewContext(js('gmtowrules.js') + '\n' + js('gmtowworld.js') + ';TS_LANDS', {Math});
const atlas = n => JSON.parse(fs.readFileSync(`${at}/node_modules/world-atlas/${n}.json`)), W = 1600, H = 900;
// a path with one decimal, and without the specks
const draw = (proj, geo, min) => { let out = ''; const sink = {polygonStart(){}, polygonEnd(){}, lineStart(){ this.p = []; }, lineEnd(){ const p = this.p; if (!p.length) return; let a = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; }); if (Math.abs(a / 2) < min) return; let lx, ly; out += p.map(([x, y], i) => { const X = Math.round(x * 2) / 2, Y = Math.round(y * 2) / 2; if (i && X === lx && Y === ly) return ''; const s = (i ? 'l' : 'M') + (i ? +(X - lx).toFixed(1) + ' ' + +(Y - ly).toFixed(1) : X + ' ' + Y); lx = X; ly = Y; return s; }).join('').replace(/l-/g, 'l-') + 'Z'; }, point(x, y){ this.p.push([x, y]); }, sphere(){}}; d3.geoStream(geo, proj.stream(sink)); return out; };
const ISO = {us: 840, ca: 124, mx: 484, br: 76, pe: 604, uk: 826, fr: 250, es: 724, it: 380, de: 276, nl: 528, is: 352, gr: 300, eg: 818, ke: 404, jp: 392, au: 36};
// too far away to fit on the map, so they get a card in the corner: [box, west, south, east, north]
const FAR = {anchorage: [[520, 612, 184, 176], -169, 54.5, -138, 71.4], honolulu: [[726, 686, 168, 102], -160.6, 18.7, -154.5, 22.5]};
// the Great Lakes, traced roughly by hand: the atlas leaves lakes out, and the boat to Detroit needs them
const LAKES = [[-87.6,41.65,-87,41.7,-86.5,42.1,-86.2,42.8,-86.5,43.6,-86.2,44.6,-85.6,45,-85.1,45.5,-84.7,45.75,-84.8,45.9,-85.6,46.05,-86.5,45.9,-87.1,45.7,-87.6,45.1,-88,44.55,-87.5,44.85,-87.1,45.3,-87.5,44.6,-87.7,43.8,-87.9,43,-87.8,42.3],
  [-84.85,45.9,-84.7,45.72,-84.1,45.6,-83.4,45.2,-83.3,44.4,-83.9,43.9,-83.8,43.65,-83,44.05,-82.6,43.7,-82.45,43.05,-81.75,43.3,-81.7,44.1,-81.3,44.7,-80.9,44.6,-80.1,44.5,-80,45,-80.7,45.9,-81.8,46.1,-83.2,46.15,-84,46.1],
  [-92.1,46.75,-90.9,46.95,-90.4,46.6,-89.2,46.9,-88,47.45,-88.4,46.95,-87.4,46.5,-86.2,46.65,-85,46.75,-84.6,46.5,-84.7,47.3,-85,47.9,-86.3,48.7,-88.2,48.7,-89.3,48.2,-90.7,47.7],
  [-83.4,41.75,-82.6,41.45,-81.7,41.5,-80.5,42,-79.2,42.6,-78.9,42.85,-79.8,42.85,-81.2,42.65,-82.4,42.1,-83.1,42.1], [-79.8,43.3,-79,43.28,-77.5,43.25,-76.3,43.5,-76.2,44,-77,43.9,-78.5,43.9,-79.4,43.65]];
const G = {world: {}, lands: {}};
{ const t = simp.simplify(simp.presimplify(atlas('land-50m')), .25), land = topo.feature(t, t.objects.land), no = {type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: land.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).filter(p => d3.geoCentroid({type: 'Polygon', coordinates: p})[1] > -62 && d3.geoArea({type: 'Polygon', coordinates: p}) > 2e-5)}};
  const proj = dp.geoRobinson().rotate([-11, 0]).fitExtent([[130, 96], [W - 30, H - 24]], no); G.world.path = draw(proj, no, 7); G.world.at = Object.fromEntries(LANDS.map(l => { const p = l.cities.filter(c => !FAR[c.id]).map(c => proj([c.lon, c.lat])); return [l.id, [Math.round(p.reduce((a, q) => a + q[0], 0) / p.length), Math.round(p.reduce((a, q) => a + q[1], 0) / p.length)]]; })); }
const big = atlas('countries-50m'), fine = atlas('countries-10m');
for (const l of LANDS){
  const pts = {type: 'MultiPoint', coordinates: l.cities.filter(c => !FAR[c.id]).map(c => [c.lon, c.lat])}, b = d3.geoBounds(pts), span = Math.max(b[1][0] - b[0][0], (b[1][1] - b[0][1]) * 1.6), src = span < 14 ? fine : big, proj = d3.geoMercator().fitExtent(l.id === 'us' ? [[640, 180], [W - 190, 650]] : [[600, 190], [W - 190, H - 190]], pts);   // the left is where the panel goes
  const k = proj.scale(), eps = 360 / (2 * Math.PI * k), t = simp.simplify(simp.presimplify(src), eps * eps * 1.2), pre = proj.clipExtent([[l.id === 'us' ? 300 : -60, -60], [W + 60, H + 60]]), all = topo.merge(t, t.objects.countries.geometries), own = ISO[l.id] && t.objects.countries.geometries.find(g => +g.id === ISO[l.id]);
  G.lands[l.id] = {land: draw(pre, all, 14), own: own ? draw(pre, topo.feature(t, own), 10) : '', at: l.cities.map(c => proj([c.lon, c.lat]).map(Math.round))};
  if (l.id === 'us' || l.id === 'ca') G.lands[l.id].lakes = LAKES.map(q => { const p = Array.from({length: q.length / 2}, (_, i) => proj([q[i * 2], q[i * 2 + 1]])), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(v => v.toFixed(1)); return `M${m(p[p.length - 1], p[0])}` + p.map((a, i) => `Q${a.map(v => v.toFixed(1))} ${m(a, p[(i + 1) % p.length])}`).join('') + 'Z'; }).join('');
  const via = Object.fromEntries(l.cities.filter(c => c.via).map(c => [c.id, c.via.map(q => proj(q).map(Math.round))])); if (Object.keys(via).length) G.lands[l.id].via = via;
  l.cities.forEach((c, i) => { const F = FAR[c.id]; if (!F) return; const [[x, y, w, h], a, s, e, n] = F, p = d3.geoMercator().fitExtent([[x + 8, y + 8], [x + w - 8, y + h - 8]], {type: 'MultiPoint', coordinates: [[a, s], [e, n]]}), u = simp.simplify(simp.presimplify(fine), .0004); p.clipExtent([[x, y], [x + w, y + h]]); (G.lands[l.id].cards = G.lands[l.id].cards || []).push({box: F[0], land: draw(p, topo.merge(u, u.objects.countries.geometries), 5)}); G.lands[l.id].at[i] = p([c.lon, c.lat]).map(Math.round); });
  console.log(l.id, span.toFixed(1), G.lands[l.id].land.length, G.lands[l.id].own.length);
}
fs.writeFileSync(`${here}/../js/gmtowgeo.js`, `/* Made by tools/tower-geo.mjs from Natural Earth's public domain maps. Don't edit by hand */\nconst TS_GEO = ${JSON.stringify(G)};\n`); console.log('world', G.world.path.length, 'total', fs.statSync(`${here}/../js/gmtowgeo.js`).size);
