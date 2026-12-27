// 本文件由 scripts/build.mjs 内联进 client.js，与模板共享作用域。
// 存放：8-bit 像素音效、今日战报/图鉴账本、当日心情引擎、喝水/番茄钟、常驻迷你便签、老板键解析。

const PIXEL_FISH_WATER_OPTIONS = Object.freeze([0, 30, 45, 60, 90]);
const PIXEL_FISH_USER_NOTES_MAX = 4;
const PIXEL_FISH_USER_NOTE_MAX_CHARS = 40;
const PIXEL_FISH_LEDGER_PREFIX = 'pf_ledger_';
const PIXEL_FISH_DEX_STORAGE_KEY = 'pf_fishing_dex_v1';
const PIXEL_FISH_NOTES_STORAGE_KEY = 'pf_user_notes_v1';

function formatLocalDateStamp(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function normalizePixelFishWaterMins(value) {
  const n = Number(value);
  return PIXEL_FISH_WATER_OPTIONS.includes(n) ? n : 0;
}

function normalizePixelFishBossKey(value) {
  if (typeof value !== 'string') return 'Alt+Shift+P';
  const trimmed = value.trim();
  if (trimmed === '') return '';
  const parsed = parsePixelFishShortcut(trimmed);
  if (!parsed) return 'Alt+Shift+P';
  const parts = [];
  if (parsed.ctrl) parts.push('Ctrl');
  if (parsed.alt) parts.push('Alt');
  if (parsed.shift) parts.push('Shift');
  if (parsed.meta) parts.push('Meta');
  parts.push(parsed.key.length === 1 ? parsed.key.toUpperCase() : parsed.key);
  return parts.join('+');
}

function parsePixelFishShortcut(spec) {
  if (typeof spec !== 'string') return null;
  const tokens = spec.split('+').map((t) => t.trim()).filter(Boolean);
  if (tokens.length === 0) return null;
  const parsed = { ctrl: false, alt: false, shift: false, meta: false, key: '' };
  for (const raw of tokens) {
    const lower = raw.toLowerCase();
    if (lower === 'ctrl' || lower === 'control') parsed.ctrl = true;
    else if (lower === 'alt' || lower === 'option') parsed.alt = true;
    else if (lower === 'shift') parsed.shift = true;
    else if (lower === 'meta' || lower === 'cmd' || lower === 'command') parsed.meta = true;
    else parsed.key = raw;
  }
  if (!parsed.key || (!parsed.ctrl && !parsed.alt && !parsed.meta)) return null;
  return parsed;
}

function matchesPixelFishShortcut(event, spec) {
  const parsed = parsePixelFishShortcut(spec);
  if (!parsed) return false;
  if (Boolean(event.ctrlKey) !== parsed.ctrl) return false;
  if (Boolean(event.altKey) !== parsed.alt) return false;
  if (Boolean(event.shiftKey) !== parsed.shift) return false;
  if (Boolean(event.metaKey) !== parsed.meta) return false;
  const target = parsed.key.toLowerCase();
  const evKey = typeof event.key === 'string' ? event.key.toLowerCase() : '';
  const evCode = typeof event.code === 'string' ? event.code.toLowerCase() : '';
  if (evKey === target) return true;
  if (target.length === 1 && evCode === `key${target}`) return true;
  if (target.length === 1 && evCode === `digit${target}`) return true;
  return false;
}

// ── 1. 纯 Web Audio 8-bit 像素轻音效（无需音频文件，默认关闭） ──
function createPixelFishAudio(isEnabled) {
  let audioCtx = null;

  function ensureContext(force = false) {
    if (!force && !isEnabled()) return null;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      if (audioCtx === null) audioCtx = new Ctor();
      if (audioCtx.state === 'suspended' && typeof audioCtx.resume === 'function') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playTone(ctx, type, freqStart, freqEnd, startOffset, duration, gainPeak) {
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.012, duration * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.015);
  }

  function play(kind, force = false) {
    const ctx = ensureContext(force);
    if (!ctx) return;
    try {
      switch (kind) {
        case 'pop':
          playTone(ctx, 'sine', 520, 880, 0, 0.065, 0.045);
          break;
        case 'squish':
          playTone(ctx, 'square', 280, 110, 0, 0.075, 0.038);
          playTone(ctx, 'triangle', 460, 620, 0.05, 0.06, 0.03);
          break;
        case 'fish':
          playTone(ctx, 'triangle', 440, 660, 0, 0.07, 0.042);
          playTone(ctx, 'triangle', 660, 880, 0.075, 0.09, 0.045);
          break;
        case 'done':
          playTone(ctx, 'triangle', 523.25, 523.25, 0, 0.08, 0.045);
          playTone(ctx, 'triangle', 659.25, 659.25, 0.085, 0.08, 0.045);
          playTone(ctx, 'triangle', 783.99, 783.99, 0.17, 0.14, 0.05);
          break;
        case 'alert':
          playTone(ctx, 'square', 660, 660, 0, 0.07, 0.032);
          playTone(ctx, 'square', 880, 880, 0.11, 0.09, 0.036);
          break;
        default:
          break;
      }
    } catch {
      // 忽略浏览器音频策略异常
    }
  }

  function dispose() {
    if (audioCtx && typeof audioCtx.close === 'function') {
      try { audioCtx.close().catch(() => {}); } catch {}
    }
    audioCtx = null;
  }

  return { play, dispose };
}

// ── 2. 今日“AI 搬砖日报” & 深海钓鱼图鉴本地账本 ──
function createPixelFishLedger(onChange) {
  const seenRoundIds = new Set();

  function emptyDay() {
    return {
      rounds: 0,
      elapsedSec: 0,
      tokens: 0,
      quotaSpentPct: 0,
      cacheHitSum: 0,
      cacheHitCount: 0,
      bugsSquished: 0,
      fishCaught: 0,
      pats: 0,
      autoAnnounced: false,
    };
  }

  function pruneOldLedgers() {
    try {
      const keep = new Set();
      const now = new Date();
      for (let i = 0; i < 7; i += 1) {
        const dt = new Date(now.getTime() - i * 86400000);
        keep.add(`${PIXEL_FISH_LEDGER_PREFIX}${formatLocalDateStamp(dt)}`);
      }
      const removeKeys = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(PIXEL_FISH_LEDGER_PREFIX) && !keep.has(k)) removeKeys.push(k);
      }
      for (const k of removeKeys) window.localStorage.removeItem(k);
    } catch {
      // 忽略无存储权限环境
    }
  }

  function todayKey() {
    return `${PIXEL_FISH_LEDGER_PREFIX}${formatLocalDateStamp(new Date())}`;
  }

  function readToday() {
    const raw = safeGetStorage(todayKey());
    if (!raw) return emptyDay();
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return emptyDay();
      const base = emptyDay();
      for (const field of ['rounds', 'elapsedSec', 'tokens', 'quotaSpentPct', 'cacheHitSum', 'cacheHitCount', 'bugsSquished', 'fishCaught', 'pats']) {
        const val = Number(parsed[field]);
        if (Number.isFinite(val) && val >= 0) base[field] = val;
      }
      base.autoAnnounced = Boolean(parsed.autoAnnounced);
      return base;
    } catch {
      return emptyDay();
    }
  }

  function writeToday(data) {
    safeSetStorage(todayKey(), JSON.stringify(data));
    if (typeof onChange === 'function') onChange();
  }

  function recordRound(roundId, metrics) {
    if (!roundId || seenRoundIds.has(roundId)) return;
    seenRoundIds.add(roundId);
    const cur = readToday();
    cur.rounds += 1;
    if (Number.isFinite(metrics.elapsedSec) && metrics.elapsedSec > 0) cur.elapsedSec += Math.round(metrics.elapsedSec);
    if (Number.isFinite(metrics.deltaTokens) && metrics.deltaTokens > 0) cur.tokens += Math.round(metrics.deltaTokens);
    if (Number.isFinite(metrics.deltaQuotaPct) && metrics.deltaQuotaPct > 0) {
      cur.quotaSpentPct = Number((cur.quotaSpentPct + metrics.deltaQuotaPct).toFixed(1));
    }
    if (Number.isFinite(metrics.cacheHitPct) && metrics.cacheHitPct >= 0) {
      cur.cacheHitSum = Number((cur.cacheHitSum + metrics.cacheHitPct).toFixed(1));
      cur.cacheHitCount += 1;
    }
    writeToday(cur);
  }

  function bumpCounter(field) {
    const cur = readToday();
    cur[field] = (cur[field] || 0) + 1;
    writeToday(cur);
  }

  function markAutoAnnounced() {
    const cur = readToday();
    if (cur.autoAnnounced) return;
    cur.autoAnnounced = true;
    writeToday(cur);
  }

  function resetToday() {
    writeToday(emptyDay());
  }

  function readDex() {
    const raw = safeGetStorage(PIXEL_FISH_DEX_STORAGE_KEY);
    if (!raw) return {};
    try {
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
      const clean = {};
      for (const [id, count] of Object.entries(parsed)) {
        if (!PIXEL_FISH_DEX_IDS.has(id)) continue;
        const n = Math.floor(Number(count));
        if (Number.isFinite(n) && n > 0) clean[id] = n;
      }
      return clean;
    } catch {
      return {};
    }
  }

  function recordDexCatch(itemId) {
    if (!PIXEL_FISH_DEX_IDS.has(itemId)) return { isNew: false, count: 0 };
    const dex = readDex();
    const isNew = !dex[itemId];
    dex[itemId] = (dex[itemId] || 0) + 1;
    safeSetStorage(PIXEL_FISH_DEX_STORAGE_KEY, JSON.stringify(dex));
    bumpCounter('fishCaught');
    return { isNew, count: dex[itemId] };
  }

  function getSummary() {
    const day = readToday();
    const avgCacheHit = day.cacheHitCount > 0 ? Math.round(day.cacheHitSum / day.cacheHitCount) : null;
    return { ...day, date: formatLocalDateStamp(new Date()), avgCacheHit };
  }

  function formatReportText(formatTokensFn, formatDurFn) {
    const s = getSummary();
    if (s.rounds === 0 && s.bugsSquished === 0 && s.fishCaught === 0) {
      return '今天账本还是空白的呢，先跑一轮任务或钓条鱼吧！';
    }
    const line1 = [];
    if (s.rounds > 0) line1.push(`跑完 ${s.rounds} 轮`);
    if (s.tokens > 0) line1.push(`烧掉 ${formatTokensFn(s.tokens)} tok`);
    if (s.avgCacheHit !== null) line1.push(`平均命中 ${s.avgCacheHit}%`);
    const line2 = [];
    if (s.elapsedSec > 0) line2.push(`累计 ${formatDurFn(s.elapsedSec)}`);
    if (s.quotaSpentPct > 0) line2.push(`消耗额度 ${s.quotaSpentPct}%`);
    if (s.bugsSquished > 0) line2.push(`拍扁 ${s.bugsSquished} 只虫`);
    if (s.fishCaught > 0) line2.push(`钓起 ${s.fishCaught} 次`);
    const top = line1.length > 0 ? `今日战报：${line1.join('，')}` : '今日战报出炉啦～';
    return line2.length > 0 ? `${top}\n${line2.join(' · ')}` : top;
  }

  pruneOldLedgers();
  return {
    recordRound,
    recordBugSquish: () => bumpCounter('bugsSquished'),
    recordPat: () => bumpCounter('pats'),
    recordDexCatch,
    getSummary,
    getDex: readDex,
    formatReportText,
    markAutoAnnounced,
    resetToday,
  };
}

// ── 3. 轻度当日心情引擎（纯内存态，不制造养成负担） ──
function createPixelFishMood(onChange) {
  let score = 0;

  function stateOf(val) {
    if (val >= 4) return 'happy';
    if (val <= -4) return 'tsundere';
    return 'normal';
  }

  function adjust(delta) {
    const next = Math.max(-10, Math.min(10, score + delta));
    if (next === score) return;
    score = next;
    if (typeof onChange === 'function') onChange();
  }

  function getSnapshot() {
    const state = stateOf(score);
    const meta = state === 'happy'
      ? { label: '元气满满', icon: '✨', note: '心情极佳，钓鱼更欧、收工多撒星，很少搞破坏。' }
      : (state === 'tsundere'
        ? { label: '傲娇赌气', icon: '💢', note: '有点小脾气，更爱吐槽和踩歪侧栏，多摸摸头就能哄好。' }
        : { label: '日常摸鱼', icon: '🐟', note: '波澜不惊的深海常态，按默认节奏陪你干活。' });
    return { score, state, ...meta };
  }

  function mischiefWeightMul() {
    const s = stateOf(score);
    if (s === 'happy') return 0.6;
    if (s === 'tsundere') return 1.25;
    return 1;
  }

  function rareCatchBonus() {
    return stateOf(score) === 'happy' ? 0.08 : 0;
  }

  return { adjust, getSnapshot, mischiefWeightMul, rareCatchBonus };
}

// ── 4. 久坐喝水提醒 & 25m/5m 番茄钟 ──
function createPixelFishWellness(callbacks) {
  const FOCUS_SEC = 25 * 60;
  const BREAK_SEC = 5 * 60;
  let waterIntervalMins = 0;
  let lastWaterAt = Date.now();
  let pomoPhase = 'idle'; // 'idle' | 'focus' | 'break'
  let pomoEndsAt = 0;
  let tickTimer = null;

  function notifyChange(reason = 'state') {
    if (callbacks && typeof callbacks.onChange === 'function') callbacks.onChange(reason);
  }

  function ensureTicker() {
    if (tickTimer !== null) return;
    if (waterIntervalMins <= 0 && pomoPhase === 'idle') return;
    tickTimer = window.setInterval(tick, 1000);
  }

  function maybeStopTicker() {
    if (waterIntervalMins <= 0 && pomoPhase === 'idle' && tickTimer !== null) {
      window.clearInterval(tickTimer);
      tickTimer = null;
    }
  }

  function tick() {
    const now = Date.now();
    if (waterIntervalMins > 0 && now - lastWaterAt >= waterIntervalMins * 60000) {
      lastWaterAt = now;
      if (callbacks && typeof callbacks.onWaterDue === 'function') callbacks.onWaterDue(waterIntervalMins);
    }
    if (pomoPhase !== 'idle') {
      if (now >= pomoEndsAt) {
        if (pomoPhase === 'focus') {
          pomoPhase = 'break';
          pomoEndsAt = now + BREAK_SEC * 1000;
          if (callbacks && typeof callbacks.onPomodoroPhaseEnd === 'function') callbacks.onPomodoroPhaseEnd('focus');
        } else {
          pomoPhase = 'idle';
          pomoEndsAt = 0;
          if (callbacks && typeof callbacks.onPomodoroPhaseEnd === 'function') callbacks.onPomodoroPhaseEnd('break');
        }
        maybeStopTicker();
        notifyChange('pomoPhase');
      } else {
        notifyChange('pomoTick');
      }
    }
  }

  function setWaterMinutes(mins) {
    const next = normalizePixelFishWaterMins(mins);
    if (next !== waterIntervalMins) {
      waterIntervalMins = next;
      lastWaterAt = Date.now();
      ensureTicker();
      maybeStopTicker();
      notifyChange();
    }
  }

  function startPomodoro() {
    pomoPhase = 'focus';
    pomoEndsAt = Date.now() + FOCUS_SEC * 1000;
    ensureTicker();
    notifyChange();
    return getState();
  }

  function stopPomodoro() {
    pomoPhase = 'idle';
    pomoEndsAt = 0;
    maybeStopTicker();
    notifyChange();
    return getState();
  }

  function togglePomodoro() {
    return pomoPhase === 'idle' ? startPomodoro() : stopPomodoro();
  }

  function getState() {
    const remainingSec = pomoPhase === 'idle' ? 0 : Math.max(0, Math.ceil((pomoEndsAt - Date.now()) / 1000));
    return { phase: pomoPhase, remainingSec, waterIntervalMins };
  }

  function dispose() {
    if (tickTimer !== null) {
      window.clearInterval(tickTimer);
      tickTimer = null;
    }
    pomoPhase = 'idle';
    pomoEndsAt = 0;
  }

  return { setWaterMinutes, startPomodoro, stopPomodoro, togglePomodoro, getState, dispose };
}

// ── 5. 鲸娘代贴常驻迷你便签 ──
function createPixelFishUserNotes(onChange) {
  function readAll() {
    const raw = safeGetStorage(PIXEL_FISH_NOTES_STORAGE_KEY);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const clean = [];
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const text = Array.from(String(item.text || '').trim()).slice(0, PIXEL_FISH_USER_NOTE_MAX_CHARS).join('');
        if (!text) continue;
        clean.push({
          id: String(item.id || `${Date.now()}_${clean.length}`),
          text,
          createdAt: Number(item.createdAt) || Date.now(),
        });
        if (clean.length >= PIXEL_FISH_USER_NOTES_MAX) break;
      }
      return clean;
    } catch {
      return [];
    }
  }

  function saveAll(list) {
    safeSetStorage(PIXEL_FISH_NOTES_STORAGE_KEY, JSON.stringify(list));
    if (typeof onChange === 'function') onChange(list);
  }

  function add(rawText) {
    const text = Array.from(String(rawText || '').trim()).slice(0, PIXEL_FISH_USER_NOTE_MAX_CHARS).join('');
    if (!text) return { ok: false, error: '便签内容不能为空。' };
    const list = readAll();
    while (list.length >= PIXEL_FISH_USER_NOTES_MAX) list.shift();
    const note = { id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, text, createdAt: Date.now() };
    list.push(note);
    saveAll(list);
    return { ok: true, note, list };
  }

  function remove(id) {
    const list = readAll().filter((n) => n.id !== id);
    saveAll(list);
    return list;
  }

  function clear() {
    saveAll([]);
  }

  return { list: readAll, add, remove, clear };
}
