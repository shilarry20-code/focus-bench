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
const G = {world: {}, lands: {}};
{ const t = simp.simplify(simp.presimplify(atlas('land-50m')), .25), land = topo.feature(t, t.objects.land), no = {type: 'Feature', geometry: {type: 'MultiPolygon', coordinates: land.features.flatMap(f => f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).filter(p => d3.geoCentroid({type: 'Polygon', coordinates: p})[1] > -62 && d3.geoArea({type: 'Polygon', coordinates: p}) > 2e-5)}};
  const proj = dp.geoRobinson().rotate([-11, 0]).fitExtent([[130, 96], [W - 30, H - 24]], no); G.world.path = draw(proj, no, 7); G.world.at = Object.fromEntries(LANDS.map(l => { const p = l.cities.map(c => proj([c.lon, c.lat])); return [l.id, [Math.round(p.reduce((a, q) => a + q[0], 0) / 6), Math.round(p.reduce((a, q) => a + q[1], 0) / 6)]]; })); }
const big = atlas('countries-50m'), fine = atlas('countries-10m');
for (const l of LANDS){
  const pts = {type: 'MultiPoint', coordinates: l.cities.map(c => [c.lon, c.lat])}, b = d3.geoBounds(pts), span = Math.max(b[1][0] - b[0][0], (b[1][1] - b[0][1]) * 1.6), src = span < 14 ? fine : big, proj = d3.geoMercator().fitExtent([[600, 190], [W - 190, H - 190]], pts);   // the left is where the panel goes
  const k = proj.scale(), eps = 360 / (2 * Math.PI * k), t = simp.simplify(simp.presimplify(src), eps * eps * 1.2), pre = proj.clipExtent([[-60, -60], [W + 60, H + 60]]), all = topo.merge(t, t.objects.countries.geometries), own = ISO[l.id] && t.objects.countries.geometries.find(g => +g.id === ISO[l.id]);
  G.lands[l.id] = {land: draw(pre, all, 14), own: own ? draw(pre, topo.feature(t, own), 10) : '', at: l.cities.map(c => proj([c.lon, c.lat]).map(Math.round))};
  console.log(l.id, span.toFixed(1), G.lands[l.id].land.length, G.lands[l.id].own.length);
}
fs.writeFileSync(`${here}/../js/gmtowgeo.js`, `/* Made by tools/tower-geo.mjs from Natural Earth's public domain maps. Don't edit by hand */\nconst TS_GEO = ${JSON.stringify(G)};\n`); console.log('world', G.world.path.length, 'total', fs.statSync(`${here}/../js/gmtowgeo.js`).size);
