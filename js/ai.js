/* ---------- Gemini, for the players' talk in lobbies and replays ----------
   Lobby breaks and match replays have the other players chatting, written by Gemini (free tier, key in
   Settings > Lobby chat). With no key, or while Gemini is unavailable, they simply stay quiet. The key stays in this
   browser and never syncs. */
// 3.5 Flash-Lite first; when its free daily allowance is used up, 3.1 Flash-Lite until the daily reset (midnight Pacific).
// (The 2.5 models only allow about 20 free requests a day, so they're not used.)
const GEMINI_MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MODEL_NAMES = {'gemini-3.5-flash-lite': '3.5 Flash-Lite', 'gemini-3.1-flash-lite': '3.1 Flash-Lite'};
const PT_FMT = new Intl.DateTimeFormat('en-US', {timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'});
const ptParts = () => { const p = {}; for (const x of PT_FMT.formatToParts(new Date())) p[x.type] = x.value; return p; };
const ptDay = () => { const p = ptParts(); return `${p.year}-${p.month}-${p.day}`; };
// Google's daily counts start over at midnight Pacific time
function ptResetAt(){ const p = ptParts(); return Date.now() - (((+p.hour % 24) * 3600 + +p.minute * 60 + +p.second) * 1000) + 864e5 + 60000; }
const modelOut = m => !!(GEM.out && GEM.out[m] > Date.now());
function countRequest(m){ if (!GEM.cnt || GEM.cnt.day !== ptDay()) GEM.cnt = {day: ptDay(), n: {}}; GEM.cnt.n[m] = (GEM.cnt.n[m] || 0) + 1; }
// after a failed request: how long to wait before trying again
function aiBackoff(e){ return e.until ? e.until : Date.now() + (e.kind === 'busy' ? (e.short ? 1 : 15) : e.kind === 'key' ? 60 * 24 : e.kind === 'offline' ? 1 : 5) * 60000; }
const GEMINI_KEY_URL = 'https://aistudio.google.com/apikey';
let GEM = store.get('fb.ai', {});
const saveAI = () => store.set('fb.ai', GEM);
const focusing = () => S.running && S.phase === 'focus';
// each player's emoji habit, fixed by their number: about 3 in 10 never use them, half sometimes, 2 in 10 often
const emojiHabit = i => { const h = (Math.imul(i + 1, 2654435761) >>> 0) % 10; return h < 3 ? 'never' : h < 8 ? 'sometimes' : 'often'; };
const emojiStyle = i => emojiHabit(i);
// how emojis get chosen, for every prompt: by what the message means, from the whole range, never a personal list
const EMO_RULE = 'Emoji habits (next to each name) say how often someone uses emojis: "never" means none, "sometimes" about one message in four, "often" about every other message. Add one only when it shows the feeling of that exact message, the way a real person would: laughing at something funny, sympathy for a rough day, hype for good news, shock, embarrassment, love. Use the plain, obvious emoji most people would pick for that feeling; don’t reach for unusual ones, and don’t add one just to have one. If you can’t say what feeling it adds, leave it out. Never use emojis to illustrate words (no 🍪 for cookies, 📚 for studying).';
// what a player has going on: their last ranked result, rank, what they study
function chatFacts(i){
  const B = bot(i), r = botRating(i), rk = rankOf(r);
  let last = null; try { const m = m5List(i)[0]; if (m && Date.now() - m.t < 6 * 3600e3) last = m; } catch(e){}
  return {i, name: B.name, rank: rk.full, r, style: B.style, peak: B.peak, subj: `${B.subject} major, taking ${(() => { try { return botClasses(i).join(', '); } catch(e){ return B.subject; } })()}`, bio: B.bio,
    last: last ? {opp: bot(last.opp).name, won: last.a > last.b, mine: last.a, theirs: last.b, d: last.d} : null};
}
// Tries the models in order. For each, it first asks for JSON in an exact shape; if Gemini refuses that request
// (some models or keys don't take a schema), it asks again more loosely and pulls the JSON out of the text.
// GEM.detail keeps Google's own error message so Settings can show what went wrong.
// `more`: extra fields each message may carry (e.g. reactions), added to the answer's shape
async function aiCall(sys, user, more){
  // a model that just answered 503 (Google's servers overloaded) gets a rest: the other one goes first, so we don't hit the busy one on every request
  const models = GEMINI_MODELS.filter(m => !modelOut(m)).sort((x, y) => ((GEM.slow && GEM.slow[x] > Date.now()) ? 1 : 0) - ((GEM.slow && GEM.slow[y] > Date.now()) ? 1 : 0));
  if (!models.length){ const until = Math.min(...GEMINI_MODELS.map(m => GEM.out[m])); throw {kind: 'busy', until, msg: 'Both Gemini models have used up today’s free requests.'}; }
  const schema = {type: 'OBJECT', properties: {messages: {type: 'ARRAY', items: {type: 'OBJECT',
    properties: {from: {type: 'STRING'}, text: {type: 'STRING'}, replyTo: {type: 'STRING'}, ...(more || {})}, required: ['from', 'text']}}}, required: ['messages']};
  const configs = [{responseMimeType: 'application/json', responseSchema: schema}, {responseMimeType: 'application/json'}, {}];
  let last = null, busy = 0;
  for (const model of models){
    for (const extra of configs){
      let r, raw = '', netErr = null;
      const body = JSON.stringify({systemInstruction: {parts: [{text: sys}]},
        contents: [{role: 'user', parts: [{text: user + (extra.responseSchema ? '' : '\n\nAnswer with only a JSON object: {"messages":[{"from":"…","text":"…","replyTo":"…"}]}')}]}],
        generationConfig: {temperature: 1, maxOutputTokens: 4000, ...extra}});
      // a dropped connection (waking from sleep, switching networks, a tab in the background) gets two more tries
      for (let attempt = 0; attempt < 3; attempt++){
        if (attempt) await new Promise(res => setTimeout(res, attempt === 1 ? 5000 : 15000));
        const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 60000);
        try {
          r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {method: 'POST',
            headers: {'Content-Type': 'application/json', 'x-goog-api-key': GEM.key}, body, signal: ctl.signal});
          raw = await r.text(); netErr = null; break;
        } catch(e){ netErr = e.name === 'AbortError' ? 'timed out after 60 s' : `${e.name}: ${e.message}`; }
        finally { clearTimeout(timer); }
      }
      if (netErr) throw {kind: 'offline', msg: `couldn’t reach Gemini (${netErr}${navigator.onLine === false ? ', device offline' : ''})`};
      if (r.status !== 429) countRequest(model);                    // Google counts every request that reaches it, retries and errors included
      let j = null; try { j = JSON.parse(raw); } catch(e){}
      const em = j && j.error ? `${j.error.status || r.status}: ${j.error.message || ''}` : `HTTP ${r.status}`;
      if (!r.ok){
        last = `${model} · ${em}`.slice(0, 260); GEM.detail = last;
        if (r.status === 429){
          // the day's allowance for this model is gone: switch to the next one until the reset; a per-minute limit just waits a minute
          if (/per ?day|PerDay|daily/i.test(em + ' ' + raw)){ GEM.out = GEM.out || {}; GEM.out[model] = ptResetAt(); const used = GEM.cnt && GEM.cnt.day === ptDay() ? GEM.cnt.n[model] || 0 : 0; if (used >= 20){ GEM.lim = GEM.lim || {}; GEM.lim[model] = used; } saveAI(); break; }
          throw {kind: 'busy', short: true, msg: last};
        }
        if (/API key|API_KEY|api_key|unauthenticated|credential/i.test(em) || r.status === 401) throw {kind: 'key', msg: last};
        if (r.status === 404 || /not found|not supported|is not available|unsupported model/i.test(em)) break;   // next model
        // Google's servers are overloaded (503) or erroring (5xx): asking again in a different shape won't help, so go
        // straight to the next model, and if every model is overloaded, wait a few minutes before trying again
        if (r.status >= 500){ busy++; GEM.slow = GEM.slow || {}; GEM.slow[model] = Date.now() + 3 * 60000; break; }
        continue;                                                                  // same model, looser request
      }
      const cand = ((j && j.candidates) || [])[0];
      const txt = cand && cand.content && cand.content.parts ? cand.content.parts.filter(p => !p.thought).map(p => p.text || '').join('') : '';
      let o = null; try { o = JSON.parse(txt); } catch(e){ const m = txt.match(/\{[\s\S]*\}/); if (m) try { o = JSON.parse(m[0]); } catch(e2){} }
      if (!o || !Array.isArray(o.messages)){
        last = `${model} · ${cand ? 'reply ended: ' + (cand.finishReason || 'unreadable') : 'no reply' + (j && j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : '')}`;
        GEM.detail = last; continue;
      }
      if (GEM.model !== model){ GEM.model = model; }
      GEM.detail = null; if (GEM.slow) delete GEM.slow[model]; saveAI();
      return o.messages;
    }
  }
  saveAI();
  if (busy && busy >= models.length) throw {kind: 'busy', over: 1, until: Date.now() + 4 * 60000, msg: `${last} (Google’s servers are busy; trying again in a few minutes)`};
  if (!GEMINI_MODELS.some(m => !modelOut(m))){ const until = Math.min(...GEMINI_MODELS.map(m => GEM.out[m])); throw {kind: 'busy', until, msg: 'Both Gemini models have used up today’s free requests.'}; }
  throw {kind: 'other', msg: last || 'No Gemini model answered'};
}
// only emotion and reaction emojis survive (every face, heart, hand gesture and a few reaction symbols); object emojis that just illustrate words are removed
var EMO_EXTRA = new Set([...'💀☠💩👻👽👾🤖😈👿👹👺🤡🎃👀🔥✨💯🎉🎊💅💢💤💫💥💦💨❗❓‼⁉💋🌚🌝💃🕺🫂🗣']);
var emoOk = ch => { const c = ch.codePointAt(0);
  return (c >= 0x1F600 && c <= 0x1F64F) || (c >= 0x1F910 && c <= 0x1F92F) || (c >= 0x1F970 && c <= 0x1F97A) || c === 0x1F9D0 || (c >= 0x1FAE0 && c <= 0x1FAE9) || c === 0x263A || c === 0x2639
    || c === 0x2764 || c === 0x2763 || (c >= 0x1F493 && c <= 0x1F49F) || c === 0x1F9E1 || c === 0x1F90D || c === 0x1F90E || c === 0x1F5A4 || (c >= 0x1FA75 && c <= 0x1FA77)
    || (c >= 0x1F446 && c <= 0x1F450) || (c >= 0x270A && c <= 0x270D) || c === 0x261D || c === 0x1F590 || c === 0x1F596 || (c >= 0x1F918 && c <= 0x1F91F) || c === 0x1F90C || c === 0x1F90F
    || (c >= 0x1FAF0 && c <= 0x1FAF8) || c === 0x1F4AA || c === 0x1F937 || c === 0x1F926 || EMO_EXTRA.has(ch); };
var SEG = typeof Intl.Segmenter === 'function' ? new Intl.Segmenter() : null;
function emotionOnly(t){
  if (!SEG || !/\p{Extended_Pictographic}/u.test(t)) return t;
  let out = '';
  for (const {segment: g} of SEG.segment(t)){
    if (!/\p{Extended_Pictographic}/u.test(g)){ out += g; continue; }
    const base = [...g.replace(/[\u{1F3FB}-\u{1F3FF}\uFE0F\u200D\u2640\u2642\u2194\u2195]/gu, '')][0];
    if (base && emoOk(base)) out += g;
  }
  return out.replace(/ {2,}/g, ' ').replace(/ ([,.!?])/g, '$1').trim();
}
function stripSegue(t){
  const m = t.match(/^(speaking of|on (that|the) (note|topic|subject) of|on that note|that reminds me( of)?|random(ly)?( but| question| thought)?|unrelated( but)?|totally unrelated( but)?|changing the subject|side note|off topic( but)?)\b[^,.!?:;—–-]*[,:;—–-]\s*/i);
  if (!m || m[0].length >= t.length - 8) return t;
  return t.slice(m[0].length);
}
const fdHash = s => { let h = 2166136261; for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619); return h >>> 0; };
const fdAgo = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'now' : s < 3600 ? `${Math.floor(s / 60)}m` : s < 86400 ? `${Math.floor(s / 3600)}h` : `${Math.floor(s / 86400)}d`; };

/* ---- Settings > Lobby chat ---- */
function aiUsageHtml(){
  const n = GEM.cnt && GEM.cnt.day === ptDay() ? GEM.cnt.n : {}, reset = new Date(ptResetAt() - 60000).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  return `<div class="ai-usage"><div class="h">Gemini requests today</div>${GEMINI_MODELS.map(m => { const c = n[m] || 0, out = modelOut(m);
    return `<div class="ai-u-row"><span>${MODEL_NAMES[m]}${m === GEMINI_MODELS[0] ? ' <small class="hint">(used first)</small>' : ''}</span><span class="bar2"><i style="width:${Math.min(100, c / ((GEM.lim && GEM.lim[m]) || 500) * 100)}%"></i></span><b>${out ? 'used up' : `${c} / ${GEM.lim && GEM.lim[m] ? GEM.lim[m] : '~500'}`}</b></div>`; }).join('')}
    <p class="hint">This device only, retries and errors included. Resets at ${reset}.</p></div>`;
}
function renderChatSettings(){
  const el = $('#chatSetBody'); if (!el) return;
  el.innerHTML = `<p class="lead">Gemini writes what the other players say during lobby breaks and in match replays. It needs a free Gemini key; without one they stay quiet.</p>
    ${GEM.key ? `<div class="sync-status ${GEM.err ? 'bad' : ''}"><span class="sync-dot${GEM.err ? ' off' : ''}"></span><span><b>${GEM.err ? esc(GEM.err) : 'Gemini is on'}</b><small>${GEM.model ? `Model: ${esc(GEM.model)}` : 'Not used yet'}${GEM.ok ? ` · last used ${syncAgo(GEM.ok)}` : ''}</small></span></div>
      ${GEM.err && GEM.detail ? `<p class="hint ai-detail">Google said: <code>${esc(GEM.detail)}</code></p>` : ''}
      ${aiUsageHtml()}
      <div class="confirm"><button class="small-btn" id="aiTest">Test it</button><button class="small-btn" id="aiOff">Remove key</button></div>`
    : `<ol class="sync-steps"><li><b>Get a free key.</b> <a class="small-btn" href="${GEMINI_KEY_URL}" target="_blank" rel="noopener">Google AI Studio ↗</a><small class="hint">Sign in with Google, click <b>Create API key</b>, and copy it. Use a key from a project with <b>no billing</b> set up, so nothing can ever be charged.</small></li>
      <li><b>Paste it here.</b><span class="sync-row"><input type="password" id="aiKey" placeholder="Paste your Gemini API key" autocomplete="off" spellcheck="false" aria-label="Gemini API key"><button class="small-btn accent" id="aiSave">Save</button></span><small class="hint">It stays in this browser only. Paste it on each device you use.</small></li></ol>`}`;
}
// "Test it" sends one small request
async function aiTest(){
  const b = $('#aiTest') || $('#aiSave'); if (b){ b.disabled = true; b.textContent = 'Checking…'; }
  try {
    await aiCall('Reply with JSON only.', 'Return {"messages":[{"from":"test","text":"ok"}]}');
    GEM.err = null; GEM.wait = 0; GEM.ok = Date.now(); saveAI();
    toast(`Gemini works (${GEM.model}).`); return true;
  } catch(e){
    GEM.err = e.kind === 'key' ? 'Gemini didn’t accept that key.' : e.kind === 'busy' ? 'Gemini’s free limit is used up for now.' : e.kind === 'offline' ? 'Couldn’t reach Gemini.' : 'Gemini had a problem.';
    if (e.msg) GEM.detail = e.msg;
    saveAI(); toast(GEM.err + (e.msg ? ' Details are in Settings → Lobby chat.' : '')); return false;
  } finally { renderChatSettings(); }
}
$('#page-settings').addEventListener('click', async e => {
  const b = e.target.closest('#aiSave, #aiTest, #aiOff'); if (!b) return;
  if (b.id === 'aiSave'){
    // any key format Google issues is fine: the test call below is what decides whether it works
    const k = ($('#aiKey').value || '').replace(/^[\s"'`]+|[\s"'`]+$/g, '').replace(/\s+/g, '');
    if (k.length < 20){ toast('That key looks too short. Copy the whole key from Google AI Studio.'); return; }
    GEM = {key: k}; saveAI();
    await aiTest();
  }
  else if (b.id === 'aiTest') aiTest();
  else if (b.id === 'aiOff'){ GEM = {}; saveAI(); renderChatSettings(); toast('Key removed. Lobby chat is quiet now.'); }
});
$('#page-settings').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'aiKey') $('#aiSave').click(); });
renderChatSettings();
addEventListener('online', () => { if (GEM.key && GEM.wait > Date.now()){ GEM.wait = 0; saveAI(); } });
