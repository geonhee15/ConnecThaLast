// ==================== DICTIONARY LOOKUP ====================
// 3-tier: customDefs(직접 쓴 뜻) → 표준국어대사전 → 우리말샘 (클라가 1, 서버가 2·3 처리)

const DICT_CACHE_KEY = 'dictCache_v1';
const DICT_CACHE_TTL = 1000 * 60 * 60 * 24 * 30; // 30일

function loadDictCache() {
  try { return JSON.parse(localStorage.getItem(DICT_CACHE_KEY) || '{}'); }
  catch { return {}; }
}

function saveDictCache(cache) {
  try { localStorage.setItem(DICT_CACHE_KEY, JSON.stringify(cache)); }
  catch { /* quota exceeded - 무시 */ }
}

let _dictCache = null;
function getCache() {
  if (!_dictCache) _dictCache = loadDictCache();
  return _dictCache;
}

// v3.3.0+: 영어 단어 뜻 — 서버(/api/dict?lang=en)가 Free Dictionary API → Wiktionary 순으로 조회
// (dictionaryapi.dev 는 브라우저 직접 호출을 거부하므로 서버 경유 필수)
const DICT_EN_CACHE_KEY = 'dictCacheEn_v1';
let _dictCacheEn = null;

function isEnglishWord(word) {
  return /^[a-z]+$/i.test(String(word || ''));
}

function getCacheEn() {
  if (!_dictCacheEn) {
    try { _dictCacheEn = JSON.parse(localStorage.getItem(DICT_EN_CACHE_KEY) || '{}'); }
    catch { _dictCacheEn = {}; }
  }
  return _dictCacheEn;
}

async function fetchDefEn(word) {
  const w = String(word).toLowerCase();
  const cache = getCacheEn();
  const now = Date.now();
  const hit = cache[w];
  if (hit && (now - hit.t) < DICT_CACHE_TTL) return hit.entries;

  let entries = [];
  try {
    const r = await fetch('/api/dict?lang=en&word=' + encodeURIComponent(w));
    if (!r.ok) return []; // 서버 오류는 캐시하지 않음
    const data = await r.json();
    if (data.transient) return []; // 상위 사전 일시 오류 → 다음에 다시 시도
    entries = data.entries || [];
  } catch { return []; } // 오프라인 등

  cache[w] = { t: now, entries };
  try { localStorage.setItem(DICT_EN_CACHE_KEY, JSON.stringify(cache)); } catch { /* quota exceeded - 무시 */ }
  return entries;
}

async function fetchDef(word) {
  if (isEnglishWord(word)) return fetchDefEn(word); // v3.3.0+: 영어는 별도 경로

  // 1단: customDefs — 우리말샘 뜻이 다른 분야의 것인 경우가 있어 직접 쓴 뜻을 우선 (v3.5.0+)
  if (typeof CUSTOM_DEFS !== 'undefined' && Object.hasOwn(CUSTOM_DEFS, word)) return CUSTOM_DEFS[word];

  const cache = getCache();
  const now = Date.now();
  const hit = cache[word];
  if (hit && (now - hit.t) < DICT_CACHE_TTL) {
    return hit.entries;
  }

  // 2·3단: 서버 API
  let entries = [];
  try {
    const r = await fetch('/api/dict?word=' + encodeURIComponent(word));
    if (r.ok) {
      const data = await r.json();
      entries = data.entries || [];
    }
  } catch { /* offline 등 */ }

  cache[word] = { t: now, entries };
  saveDictCache(cache);
  return entries;
}

const POS_COLORS = {
  '명사': '#3b82f6',
  '대명사': '#06b6d4',
  '수사': '#10b981',
  '동사': '#ef4444',
  '형용사': '#f59e0b',
  '관형사': '#a855f7',
  '부사': '#ec4899',
  '조사': '#6b7280',
  '감탄사': '#f97316',
  // v3.3.0+: 영어 품사 (includes 매칭이라 pronoun→noun, adverb→verb 보다 먼저 와야 함)
  'pronoun': '#06b6d4',
  'adverb': '#ec4899',
  'adjective': '#f59e0b',
  'noun': '#3b82f6',
  'verb': '#ef4444',
  'preposition': '#6b7280',
  'conjunction': '#6b7280',
  'interjection': '#f97316',
  'numeral': '#10b981',
  'determiner': '#a855f7',
};

function posColor(pos) {
  if (!pos) return '#6b7280';
  for (const k of Object.keys(POS_COLORS)) {
    if (pos.includes(k)) return POS_COLORS[k];
  }
  return '#6b7280';
}

function escapeHTML(s) {
  return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

// 국립국어원 뜻에 섞여 오는 서식을 안전한 HTML 로 바꾼다 (v3.5.1+)
// - 화학식 · 수식의 <sub> <sup> <i> 와 수식 그림(data: PNG)만 살리고 나머지 글자는 전부 이스케이프
// - 우리말샘은 태그를 &lt;FL&gt; 처럼 한 번 더 감싸서 보내므로 먼저 풀어 준다
// - <오만과 편견> 같은 작품 이름은 태그가 아니므로 그대로 보여야 함 → 아는 태그만 처리
const DEF_ENTITIES = { lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', amp: '&' };
const DEF_TAG_RE = /<(\/?)(sub|sup|i|fl|b|u|br|span|font)(?:\s[^<>]*)?\/?>|<img\s[^<>]*>/gi;
const DEF_KEEP_TAGS = new Set(['sub', 'sup', 'i']);
const DEF_IMG_SRC_RE = /\ssrc=(["'])(data:image\/png;base64,[A-Za-z0-9+/=]+)\1/i;

function decodeDefEntity(raw, name) {
  if (name[0] !== '#') return DEF_ENTITIES[name];
  const code = /^#x/i.test(name) ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
  return code > 0 && code <= 0x10FFFF ? String.fromCodePoint(code) : raw;
}

function formatDefHTML(def) {
  const src = String(def || '')
    .replace(/&(lt|gt|quot|apos|nbsp|amp|#\d{1,7}|#x[0-9a-f]{1,6});/gi, (raw, name) => decodeDefEntity(raw, name.toLowerCase()))
    .replace(/<sense_no>[^<>]*<\/sense_no>/gi, '')  // 우리말샘 내부 번호
    .replace(/\s*<dr\s*\/?>\s*/gi, '. ');           // 우리말샘 방언 설명 구분 표시

  let html = '';
  let last = 0;
  const open = [];
  for (const m of src.matchAll(DEF_TAG_RE)) {
    html += escapeHTML(src.slice(last, m.index));
    last = m.index + m[0].length;
    if (!m[2]) {
      const img = m[0].match(DEF_IMG_SRC_RE);
      if (img) html += `<img class="def-img" alt="수식" src="${img[2]}">`;
      continue;
    }
    const tag = m[2].toLowerCase();
    if (!DEF_KEEP_TAGS.has(tag)) continue;
    if (!m[1]) {
      open.push(tag);
      html += `<${tag}>`;
      continue;
    }
    // 원본에 <sub>2<sup></sub>+</sup> 처럼 엇갈린 태그가 있어, 안쪽 태그를 닫았다가 다시 연다
    const at = open.lastIndexOf(tag);
    if (at < 0) continue;
    const inner = open.splice(at).slice(1);
    html += inner.map(x => `</${x}>`).reverse().join('') + `</${tag}>` + inner.map(x => `<${x}>`).join('');
    open.push(...inner);
  }
  return html + escapeHTML(src.slice(last)) + open.reverse().map(x => `</${x}>`).join('');
}

function renderDefHTML(word, entries) {
  if (!entries || entries.length === 0) return '';
  const parts = entries.slice(0, 5).map((e, i) => {
    const num = entries.length > 1 ? `<span class="def-num">${i+1}</span>` : '';
    const pos = e.pos ? `<span class="def-pos" style="background:${posColor(e.pos)}">[${escapeHTML(e.pos)}]</span>` : '';
    const hanja = e.hanja ? `<span class="def-hanja">(${escapeHTML(e.hanja)})</span>` : '';
    return `${num}${pos} <span class="def-word">${escapeHTML(word)}</span>${hanja}: <span class="def-text">${formatDefHTML(e.def)}</span>`;
  });
  return parts.join('<br>');
}

async function showWordDefinition(targetEl, word) {
  if (!targetEl) return;
  targetEl.innerHTML = '';
  targetEl.style.display = 'none';
  if (!word) return;
  try {
    const entries = await fetchDef(word);
    if (!entries || entries.length === 0) return;
    targetEl.innerHTML = renderDefHTML(word, entries);
    targetEl.style.display = 'block';
  } catch { /* 무시 */ }
}
