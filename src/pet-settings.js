// 本文件由 scripts/build.mjs 内联进 client.js，与模板共享作用域。

const PIXEL_FISH_CONFIG_NAMESPACE = 'pixel-fish';
const PIXEL_FISH_SIZE_LIMIT = Object.freeze({ min: 28, max: 96, fallback: 44 });
const PIXEL_FISH_BUBBLE_SCALE_LIMIT = Object.freeze({ min: 0.5, max: 2, fallback: 1 });
const PIXEL_FISH_TEXT_LINE_MAX_CHARS = 200;

const PIXEL_FISH_PRIMARY_ACTIONS = Object.freeze([
  { id: 'typing', label: '敲键盘', description: '执行任务或工具修改时，埋头敲键盘的主力动作。', core: true },
  { id: 'thinking', label: '托腮思考', description: '琢磨问题、遇到报错或一时没思路时的反应。', core: true },
  { id: 'inspect', label: '放大镜排查', description: '举着放大镜找问题，也会在你打字时凑近陪看。', core: true },
  { id: 'reading', label: '翻书阅读', description: '捧着书或文档认真翻看，装作很懂的样子。', core: true },
  { id: 'coffee', label: '端杯摸鱼', description: '喝咖啡歇口气，卡任务、摸鱼或摸头时的回应。', core: true },
  { id: 'celebrate', label: '收工庆祝', description: '任务完成、被夸奖或被轻轻戳一下时的欢呼。', core: false },
  { id: 'walk', label: '地面散步', description: '空闲时在窗口与输入框边慢悠悠地巡视散步。', core: false },
]);

const PIXEL_FISH_FEATURES = Object.freeze([
  { id: 'clickReact', group: '互动方式', label: '点击互动', description: '单击鲸娘会戳呆毛、摸尾巴或摸头，触发动作与即兴回应。' },
  { id: 'turbo', group: '互动方式', label: '连点加速', description: '双击或快速连点三次，她会以 2.1 倍速敲键盘一阵子。' },
  { id: 'drag', group: '互动方式', label: '拖拽与抛投', description: '拖动鲸娘自由摆放；甩出去会腾空翻飞，再按重力落下或攀住边缘。' },
  { id: 'bubbleJokes', group: '互动方式', label: '点气泡吐槽', description: '点击说话气泡，轮换一句程序员吐槽。' },
  { id: 'speechBubbles', group: '显示与陪伴', label: '显示气泡', description: '显示所有说话气泡；关闭后只保留动作和小表情。' },
  { id: 'ambientChatter', group: '显示与陪伴', label: '自动闲聊', description: '空闲、工作或散步时随机冒出的台词；关闭后只保留点击等明确回应。' },
  { id: 'inputCompanion', group: '显示与陪伴', label: '输入陪写', description: '打字时凑近陪看、回车后蹦跳；连按删除会抱头，停顿十秒会打盹。' },
  { id: 'autoRoam', group: '显示与陪伴', label: '自主活动', description: '空闲时自己散步、爬墙、倒挂、串门和小憩；关闭后留在原地安静陪你。' },
  { id: 'mischief', group: '空闲娱乐', label: '桌面捣蛋', description: '给界面文字盖贴纸、弄歪、啃缺口、踢徽章和留小脚印。' },
  { id: 'soapBubbles', group: '空闲娱乐', label: '吹泡泡', description: '自主活动时会吹出一串能戳破的透明泡泡。' },
  { id: 'toys', group: '空闲娱乐', label: '小鱼干与海星', description: '偶尔滚出能拖动、甩飞的小道具，鲸娘会追着踢回来。' },
  { id: 'weather', group: '空闲娱乐', label: '深海天气', description: '偶尔下起像素雪或深海气泡雨，她会撑起蕾丝洋伞。' },
]);

const PIXEL_FISH_TEXT_TARGETS = Object.freeze({
  typing: ACTIONS.typing.texts,
  thinking: ACTIONS.thinking.texts,
  inspect: ACTIONS.inspect.texts,
  reading: ACTIONS.reading.texts,
  coffee: ACTIONS.coffee.texts,
  celebrate: ACTIONS.celebrate.texts,
  walk: ACTIONS.walk.texts,
  clickReaction: CLICK_REACTION_LINES,
  pokeHead: HEAD_POKE_LINES,
  pokeTail: TAIL_POKE_LINES,
  pout: POUT_LINES,
  soothe: SOOTHE_LINES,
  restore: RESTORE_LINES,
  bubbleJokes: BUBBLE_JOKES,
  turboDouble: TURBO_DBL_LINES,
  turboTriple: TURBO_TRI_LINES,
  taskVisit: TASK_VISIT_LINES,
  taskDodge: TASK_DODGE_LINES,
  composerWatch: COMPOSER_WATCH_LINES,
  composerSubmit: COMPOSER_SUBMIT_LINES,
  dozeWake: DOZE_WAKE_LINES,
  wakeWork: WAKE_WORK_LINES,
  stallCoffee: STALL_COFFEE_LINES,
  error: ERROR_LINES,
  idleInspect: IDLE_FREE_LINES.inspect,
  idleReading: IDLE_FREE_LINES.reading,
  idleCoffee: IDLE_FREE_LINES.coffee,
  idleThinking: IDLE_FREE_LINES.thinking,
  climb: CLIMB_LINES,
  wallPerch: WALL_PERCH_LINES,
  ceiling: CEILING_LINES,
  drop: DROP_LINES,
  wallStick: WALL_STICK_LINES,
  platformHop: PLATFORM_HOP_LINES,
  platformLand: PLATFORM_LAND_LINES,
  peek: PEEK_LINES,
  scrollFall: SCROLL_FALL_LINES,
  greetingMorning: TIME_LINES.morning,
  greetingLunch: TIME_LINES.lunch,
  greetingNight: TIME_LINES.night,
  wrapCoffee: WRAP_UP_COFFEE_LINES,
  wrapDone: WRAP_UP_DONE_LINES,
  wrapLong: WRAP_UP_LONG_LINES,
  wakeStretch: WAKE_STRETCH_LINES,
  sleepWalk: SLEEP_WALK_LINES,
  sleepMid: SLEEP_MID_LINES,
  sleepYawn: SLEEP_YAWN_LINES,
  sleepPoke: SLEEP_POKE_LINES,
  mischief: MISCHIEF_LINES,
  blowBubbles: BUBBLE_BLOW_LINES,
  playToy: TOY_PLAY_LINES,
  weather: WEATHER_LINES,
});

const PIXEL_FISH_TEXT_DEFAULTS = Object.freeze(Object.fromEntries(
  Object.entries(PIXEL_FISH_TEXT_TARGETS).map(([key, target]) => [key, Object.freeze([...target])]),
));

const PIXEL_FISH_EXTRA_TEXT_GROUPS = Object.freeze([
  {
    id: 'interaction', title: '互动回应', description: '被戳、被投诉、被催更，以及输入框里的即时反应。', items: [
      { key: 'clickReaction', label: '戳身体时的随机回应' },
      { key: 'pokeHead', label: '戳呆毛' },
      { key: 'pokeTail', label: '摸尾巴' },
      { key: 'pout', label: '鼓脸生气' },
      { key: 'soothe', label: '被哄好' },
      { key: 'restore', label: '把歪掉的东西复原' },
      { key: 'bubbleJokes', label: '点气泡轮换的吐槽' },
      { key: 'turboDouble', label: '双击加速' },
      { key: 'turboTriple', label: '三连点全速模式' },
      { key: 'taskVisit', label: '盯梢运行中的任务' },
      { key: 'taskDodge', label: '被运行中的任务躲开' },
      { key: 'composerWatch', label: '陪写时看你打字' },
      { key: 'composerSubmit', label: '按下回车发送' },
      { key: 'dozeWake', label: '打盹被叫醒' },
      { key: 'wakeWork', label: '摸鱼被新步骤惊醒' },
      { key: 'stallCoffee', label: '卡任务太久去续咖啡' },
      { key: 'error', label: '工具或命令报错' },
    ],
  },
  {
    id: 'roaming', title: '自由活动', description: '摸鱼、散步、攀爬、倒挂和扒边偷看时的自言自语。', items: [
      { key: 'idleInspect', label: '空闲时掏放大镜' },
      { key: 'idleReading', label: '空闲时翻书' },
      { key: 'idleCoffee', label: '空闲时喝咖啡' },
      { key: 'idleThinking', label: '空闲时神游' },
      { key: 'climb', label: '爬墙途中' },
      { key: 'wallPerch', label: '趴在墙上歇脚' },
      { key: 'ceiling', label: '在顶边倒挂横爬' },
      { key: 'drop', label: '从高处落地' },
      { key: 'wallStick', label: '被甩到墙边吸住' },
      { key: 'platformHop', label: '在文字平台间跳跃' },
      { key: 'platformLand', label: '落到文字平台上' },
      { key: 'peek', label: '从屏幕边缘偷看' },
      { key: 'scrollFall', label: '滚太快被颠下来' },
    ],
  },
  {
    id: 'greetingAndRest', title: '问候、收工与睡眠', description: '按时间打招呼、任务收尾，以及困了以后的各种反应。', items: [
      { key: 'greetingMorning', label: '早晨开始干活' },
      { key: 'greetingLunch', label: '午饭时间的提醒' },
      { key: 'greetingNight', label: '深夜还在忙' },
      { key: 'wrapCoffee', label: '收工后端咖啡' },
      { key: 'wrapDone', label: '收工后得意逛街' },
      { key: 'wrapLong', label: '长任务完成' },
      { key: 'wakeStretch', label: '睡醒伸懒腰' },
      { key: 'sleepWalk', label: '困了去找角落' },
      { key: 'sleepMid', label: '半路歇一会儿' },
      { key: 'sleepYawn', label: '打哈欠准备睡' },
      { key: 'sleepPoke', label: '睡着时被戳' },
    ],
  },
  {
    id: 'extras', title: '泡泡、道具与天气', description: '搞怪以及吹泡泡、追踢小道具、撑伞时的台词。', items: [
      { key: 'mischief', label: '弄歪或盖贴纸后' },
      { key: 'blowBubbles', label: '吹泡泡' },
      { key: 'playToy', label: '追逐小鱼干或海星' },
      { key: 'weather', label: '深海雪或气泡雨' },
    ],
  },
]);

const PIXEL_FISH_ACTION_IDS = new Set(PIXEL_FISH_PRIMARY_ACTIONS.map((item) => item.id));
const PIXEL_FISH_FEATURE_IDS = new Set(PIXEL_FISH_FEATURES.map((item) => item.id));
const PIXEL_FISH_TEXT_ORDER = Object.keys(PIXEL_FISH_TEXT_TARGETS);
const PIXEL_FISH_DEFAULT_SETTINGS = Object.freeze({
  size: PIXEL_FISH_SIZE_LIMIT.fallback,
  bubbleScale: PIXEL_FISH_BUBBLE_SCALE_LIMIT.fallback,
  disabledActions: Object.freeze([]),
  disabledFeatures: Object.freeze([]),
  messages: Object.freeze({}),
});

function cleanPixelFishLines(value) {
  if (!Array.isArray(value)) return [];
  const lines = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const line = Array.from(item.trim()).slice(0, PIXEL_FISH_TEXT_LINE_MAX_CHARS).join('');
    if (line) lines.push(line);
  }
  return lines;
}

function samePixelFishLines(left, right) {
  return left.length === right.length && left.every((line, index) => line === right[index]);
}

function normalizePixelFishSettings(raw) {
  const input = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const rawSize = Number(input.size);
  const size = Number.isFinite(rawSize)
    ? Math.min(PIXEL_FISH_SIZE_LIMIT.max, Math.max(PIXEL_FISH_SIZE_LIMIT.min, Math.round(rawSize)))
    : PIXEL_FISH_SIZE_LIMIT.fallback;
  const rawScale = Number(input.bubbleScale);
  const bubbleScale = Number.isFinite(rawScale)
    ? Math.round(Math.min(PIXEL_FISH_BUBBLE_SCALE_LIMIT.max, Math.max(PIXEL_FISH_BUBBLE_SCALE_LIMIT.min, rawScale)) * 10) / 10
    : PIXEL_FISH_BUBBLE_SCALE_LIMIT.fallback;
  const disabledActions = Array.isArray(input.disabledActions)
    ? [...new Set(input.disabledActions.filter((id) => typeof id === 'string' && PIXEL_FISH_ACTION_IDS.has(id)))]
    : [];
  const disabledFeatures = Array.isArray(input.disabledFeatures)
    ? [...new Set(input.disabledFeatures.filter((id) => typeof id === 'string' && PIXEL_FISH_FEATURE_IDS.has(id)))]
    : [];
  const messages = {};
  if (input.messages !== null && typeof input.messages === 'object' && !Array.isArray(input.messages)) {
    for (const key of PIXEL_FISH_TEXT_ORDER) {
      const lines = cleanPixelFishLines(input.messages[key]);
      if (lines.length > 0 && !samePixelFishLines(lines, PIXEL_FISH_TEXT_DEFAULTS[key])) messages[key] = lines;
    }
  }
  return { size, bubbleScale, disabledActions, disabledFeatures, messages };
}

function applyPixelFishTextSettings(messages) {
  for (const [key, target] of Object.entries(PIXEL_FISH_TEXT_TARGETS)) {
    const lines = messages[key] || PIXEL_FISH_TEXT_DEFAULTS[key];
    target.splice(0, target.length, ...lines);
  }
}

const PIXEL_FISH_SETTINGS_CSS = `
.pf-settings {
  height: 100%;
  overflow-y: auto;
  padding: 30px clamp(16px, 5vw, 48px) 40px;
  color: var(--dsw-alias-label-primary, #111827);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.pf-settings *, .pf-settings *::before, .pf-settings *::after { box-sizing: border-box; }
.pf-settings-inner { max-width: 880px; margin: 0 auto; display: flex; flex-direction: column; gap: 20px; }
.pf-settings-header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 12px; padding: 0 2px 2px; }
.pf-settings-eyebrow { margin: 0 0 3px; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 11px; font-weight: 600; letter-spacing: .12em; }
.pf-settings-title { margin: 0; font-size: 24px; line-height: 1.35; font-weight: 650; letter-spacing: -.02em; }
.pf-settings-lede { margin: 6px 0 0; max-width: 620px; color: var(--dsw-alias-label-secondary, #4b5563); font-size: 13px; }
.pf-settings-pill { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.22)); border-radius: 999px; color: var(--dsw-alias-label-secondary, #4b5563); font-size: 11px; white-space: nowrap; }
.pf-settings-pill::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary, #10b981); }
.pf-settings-card { padding: 20px 22px 22px; border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.22)); border-radius: 16px; background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, rgba(127,127,127,.035))); }
.pf-settings-card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 16px; }
.pf-settings-card-title { margin: 0; font-size: 15px; line-height: 1.4; font-weight: 600; }
.pf-settings-card-subtitle { color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 12px; }
.pf-settings-appearance { display: grid; grid-template-columns: 158px minmax(0, 1fr); gap: 22px; align-items: center; }
.pf-settings-preview { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 8px; min-height: 148px; padding: 10px; border: 1px dashed var(--dsw-alias-border-l3, rgba(127,127,127,.32)); border-radius: 14px; background: var(--dsw-alias-bg-base, transparent); }
.pf-settings-preview-frame { display: flex; align-items: center; justify-content: center; width: 108px; height: 108px; }
.pf-settings-preview img { display: block; width: auto; height: auto; max-width: 108px; max-height: 108px; object-fit: contain; pointer-events: none; user-select: none; }
.pf-settings-preview-label { color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 11px; font-variant-numeric: tabular-nums; }
.pf-settings-fields { display: flex; flex-direction: column; gap: 18px; min-width: 0; }
.pf-settings-field { display: flex; flex-direction: column; gap: 8px; }
.pf-settings-field-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.pf-settings-field-label { font-size: 13px; font-weight: 550; }
.pf-settings-field-value { color: var(--dsw-alias-label-secondary, #4b5563); font-size: 12px; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pf-settings-field-hint { margin: -2px 0 0; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 12px; }
.pf-settings-range { width: 100%; height: 20px; margin: 0; accent-color: var(--dsw-alias-state-business-primary, #4d6bfe); cursor: pointer; }
.pf-settings-range:disabled { cursor: not-allowed; opacity: .55; }
.pf-settings-range:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 4px; border-radius: 6px; }
.pf-settings-group-title { margin: 4px 0 2px; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 11px; font-weight: 600; letter-spacing: .08em; }
.pf-settings-group-title:not(:first-child) { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.18)); }
.pf-settings-row { display: flex; align-items: center; justify-content: space-between; gap: 18px; padding: 10px 0; }
.pf-settings-row + .pf-settings-row { border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.13)); }
.pf-settings-row-copy { min-width: 0; flex: 1 1 auto; }
.pf-settings-row-title { display: flex; align-items: center; flex-wrap: wrap; gap: 7px; font-size: 13px; font-weight: 550; }
.pf-settings-row-desc { margin: 2px 0 0; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 12px; line-height: 1.6; }
.pf-settings-tag { display: inline-flex; align-items: center; padding: 1px 6px; border-radius: 5px; background: var(--dsw-alias-state-business-primary-soft, rgba(77,107,254,.1)); color: var(--dsw-alias-state-business-primary, #4058d6); font-size: 10px; font-weight: 500; line-height: 1.6; }
.pf-settings-tag-muted { background: var(--dsw-alias-bg-module-platform, rgba(127,127,127,.1)); color: var(--dsw-alias-label-tertiary, #6b7280); }
.pf-switch { position: relative; display: inline-flex; flex: none; align-items: center; width: 38px; height: 22px; padding: 2px; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3, #cbd5e1); cursor: pointer; transition: background-color 160ms ease; }
.pf-switch-thumb { display: block; width: 18px; height: 18px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(15,23,42,.24); transition: transform 170ms cubic-bezier(.2,.8,.2,1); }
.pf-switch.is-on { background: var(--dsw-alias-state-business-primary, #4d6bfe); }
.pf-switch.is-on .pf-switch-thumb { transform: translateX(16px); }
.pf-switch:disabled { cursor: not-allowed; opacity: .5; }
.pf-switch:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 3px; }
.pf-settings-action { padding: 14px 0 2px; }
.pf-settings-action + .pf-settings-action { margin-top: 14px; border-top: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.18)); }
.pf-settings-action.is-off .pf-settings-row-title { color: var(--dsw-alias-label-tertiary, #6b7280); }
.pf-settings-textarea { display: block; width: 100%; min-height: 68px; margin-top: 9px; padding: 9px 11px; resize: vertical; border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.26)); border-radius: 10px; outline: none; background: var(--dsw-alias-bg-base, transparent); color: var(--dsw-alias-label-primary, #111827); font: inherit; font-size: 12.5px; line-height: 1.7; transition: border-color 150ms ease, box-shadow 150ms ease; }
.pf-settings-textarea:hover:not(:disabled) { border-color: var(--dsw-alias-border-l4, rgba(127,127,127,.42)); }
.pf-settings-textarea:focus { border-color: var(--dsw-alias-state-business-primary, #4d6bfe); box-shadow: 0 0 0 3px var(--dsw-alias-state-business-primary-soft, rgba(77,107,254,.14)); }
.pf-settings-textarea:disabled { opacity: .58; cursor: not-allowed; }
.pf-settings-textarea-meta { display: flex; justify-content: space-between; gap: 12px; margin: 5px 1px 0; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 11px; }
.pf-settings-details { padding: 0; overflow: hidden; }
.pf-settings-details > summary { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 22px; cursor: pointer; list-style-position: inside; user-select: none; font-size: 14px; font-weight: 550; }
.pf-settings-details > summary:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.06)); }
.pf-settings-details > summary:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: -3px; }
.pf-settings-summary-title { display: inline; }
.pf-settings-summary-count { margin-left: 8px; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 11.5px; font-weight: 400; }
.pf-settings-details-body { padding: 0 22px 20px; border-top: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.18)); }
.pf-settings-details-desc { margin: 13px 0 0; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 12px; }
.pf-settings-extra { padding: 15px 0 1px; }
.pf-settings-extra + .pf-settings-extra { border-top: 1px solid var(--dsw-alias-border-l1, rgba(127,127,127,.15)); }
.pf-settings-extra-label { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 12.5px; font-weight: 550; }
.pf-settings-extra .pf-settings-textarea { min-height: 58px; margin-top: 7px; }
.pf-settings-savebar { position: sticky; bottom: -40px; z-index: 3; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; margin-top: 2px; padding: 14px 18px; border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.24)); border-radius: 14px; background: var(--dsw-alias-bg-layer-2, var(--dsw-alias-bg-base, #fff)); box-shadow: 0 6px 24px rgba(15,23,42,.08); }
.pf-settings-status { flex: 1 1 180px; min-width: 0; color: var(--dsw-alias-label-tertiary, #6b7280); font-size: 12px; }
.pf-settings-status.is-ok { color: var(--dsw-alias-state-success-primary, #059669); }
.pf-settings-status.is-error { color: var(--dsw-alias-state-error-primary, #dc2626); }
.pf-settings-status.is-warn { color: var(--dsw-alias-state-warn-primary, #d97706); }
.pf-settings-status.is-info { color: var(--dsw-alias-label-secondary, #4b5563); }
.pf-settings-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }
.pf-settings-btn { height: 34px; padding: 0 15px; border: 1px solid var(--dsw-alias-border-l2, rgba(127,127,127,.28)); border-radius: 9px; background: transparent; color: var(--dsw-alias-label-primary, #111827); font: inherit; font-size: 12.5px; font-weight: 500; cursor: pointer; transition: background-color 150ms ease, opacity 150ms ease; }
.pf-settings-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.08)); }
.pf-settings-btn-primary { border-color: transparent; background: var(--dsw-alias-label-primary, #111827); color: var(--dsw-alias-bg-base, #fff); }
.pf-settings-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-label-primary, #111827); opacity: .88; }
.pf-settings-btn:disabled { opacity: .42; cursor: not-allowed; }
.pf-settings-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 2px; }
.pf-settings-empty { padding: 28px 22px; text-align: center; color: var(--dsw-alias-label-tertiary, #6b7280); }
@media (max-width: 640px) {
  .pf-settings { padding: 20px 12px 32px; }
  .pf-settings-card { padding: 16px; border-radius: 14px; }
  .pf-settings-appearance { grid-template-columns: 1fr; gap: 14px; }
  .pf-settings-preview { min-height: 124px; }
  .pf-settings-row { gap: 12px; }
  .pf-settings-details > summary { padding: 14px 16px; }
  .pf-settings-details-body { padding: 0 16px 16px; }
  .pf-settings-savebar { padding: 12px; }
  .pf-settings-actions { width: 100%; }
  .pf-settings-actions .pf-settings-btn { flex: 1 1 auto; }
}
@media (prefers-reduced-motion: reduce) {
  .pf-settings *, .pf-settings *::before, .pf-settings *::after { transition: none !important; }
}
`;

function createPixelFishSettingsView(React, form) {
  const h = React.createElement;

  function SettingsSwitch({ checked, label, disabled, onChange }) {
    return h('button', {
      type: 'button',
      role: 'switch',
      'aria-checked': checked,
      'aria-label': label,
      disabled,
      className: `pf-switch${checked ? ' is-on' : ''}`,
      onClick: () => onChange(!checked),
    }, h('span', { className: 'pf-switch-thumb' }));
  }

  function draftFromSettings(settings) {
    const messages = {};
    for (const [key, lines] of Object.entries(settings.messages)) messages[key] = lines.join('\n');
    return {
      size: settings.size,
      bubbleScale: settings.bubbleScale,
      disabledActions: [...settings.disabledActions],
      disabledFeatures: [...settings.disabledFeatures],
      messages,
    };
  }

  function settingsFromDraft(draft) {
    const messages = {};
    for (const [key, raw] of Object.entries(draft.messages)) {
      if (typeof raw !== 'string') continue;
      messages[key] = raw.split(/\r?\n/);
    }
    return normalizePixelFishSettings({ ...draft, messages });
  }

  function PixelFishSettingsView() {
    const [snapshot, setSnapshot] = React.useState(() => form.getSnapshot());
    const [draft, setDraft] = React.useState(() => draftFromSettings(normalizePixelFishSettings(snapshot.value)));
    const [saving, setSaving] = React.useState(false);
    const [notice, setNotice] = React.useState(null);

    React.useEffect(() => {
      if (typeof form.subscribe !== 'function') return undefined;
      setSnapshot(form.getSnapshot());
      return form.subscribe(() => setSnapshot(form.getSnapshot()));
    }, []);

    const server = normalizePixelFishSettings(snapshot.value);
    const serverKey = JSON.stringify(server);
    const defaultsKey = JSON.stringify(normalizePixelFishSettings(null));
    const lastServerKey = React.useRef(serverKey);
    React.useEffect(() => {
      if (lastServerKey.current === serverKey) return;
      lastServerKey.current = serverKey;
      setDraft(draftFromSettings(server));
    }, [serverKey]);

    const current = settingsFromDraft(draft);
    const dirty = JSON.stringify(current) !== serverKey;
    const locked = saving || !snapshot.writable;
    const status = snapshot.status;

    function updateDraft(changes) {
      setNotice(null);
      setDraft((previous) => ({ ...previous, ...changes }));
    }

    function updateMessage(key, raw) {
      setNotice(null);
      setDraft((previous) => ({ ...previous, messages: { ...previous.messages, [key]: raw } }));
    }

    function toggleAction(id, enabled) {
      const coreIds = PIXEL_FISH_PRIMARY_ACTIONS.filter((item) => item.core).map((item) => item.id);
      if (!enabled && coreIds.includes(id)) {
        const remaining = coreIds.filter((item) => item !== id && !draft.disabledActions.includes(item));
        if (remaining.length === 0) {
          setNotice({ kind: 'warn', text: '至少保留一个可工作的动作，最后这个不能关闭。' });
          return;
        }
      }
      updateDraft({
        disabledActions: enabled
          ? draft.disabledActions.filter((item) => item !== id)
          : [...new Set([...draft.disabledActions, id])],
      });
    }

    function toggleFeature(id, enabled) {
      updateDraft({
        disabledFeatures: enabled
          ? draft.disabledFeatures.filter((item) => item !== id)
          : [...new Set([...draft.disabledFeatures, id])],
      });
    }

    function restoreDefaults() {
      const alreadyDefault = JSON.stringify(current) === defaultsKey;
      setNotice({ kind: 'info', text: alreadyDefault ? '当前已经是默认配置。' : '已填入默认值，点击“保存并生效”后应用。' });
      setDraft(draftFromSettings(normalizePixelFishSettings(null)));
    }

    async function save() {
      if (saving) return;
      if (!snapshot.writable) {
        setNotice({ kind: 'error', text: '当前 profile 的配置不可写，无法保存。' });
        return;
      }
      if (!dirty) {
        setNotice({ kind: 'info', text: '没有需要保存的更改。' });
        return;
      }
      const ops = [];
      for (const key of ['size', 'bubbleScale', 'disabledActions', 'disabledFeatures', 'messages']) {
        if (JSON.stringify(current[key]) !== JSON.stringify(server[key])) {
          ops.push({ op: 'set', path: [key], value: current[key] });
        }
      }
      if (ops.length === 0) {
        setNotice({ kind: 'info', text: '没有需要保存的更改。' });
        return;
      }
      setSaving(true);
      setNotice({ kind: 'info', text: '正在保存…' });
      try {
        const accepted = await form.mutate(ops);
        if (accepted) {
          const applied = normalizePixelFishSettings(form.getSnapshot().value);
          setDraft(draftFromSettings(applied));
          setNotice({ kind: 'ok', text: '已保存，鲸娘的配置立即生效。' });
        } else {
          setDraft(draftFromSettings(normalizePixelFishSettings(form.getSnapshot().value)));
          setNotice({ kind: 'error', text: '保存被拒绝或配置已变化，已恢复为当前生效值；请重新调整后再试。' });
        }
      } catch (error) {
        setNotice({ kind: 'error', text: `保存失败：${String(error && error.message ? error.message : error)}` });
      } finally {
        setSaving(false);
      }
    }

    if (status === 'unavailable') {
      return h(React.Fragment, null,
        h('style', null, PIXEL_FISH_SETTINGS_CSS),
        h('div', { className: 'pf-settings' },
          h('div', { className: 'pf-settings-inner' },
            h('header', { className: 'pf-settings-header' },
              h('div', null,
                h('p', { className: 'pf-settings-eyebrow' }, 'PIXEL FISH · PLUGIN SETTINGS'),
                h('h2', { className: 'pf-settings-title' }, '深海鲸娘'),
              ),
            ),
            h('div', { className: 'pf-settings-card pf-settings-empty', role: 'status' }, '当前 DSH 没有提供鲸娘的配置命名空间，暂时无法读取或保存。'),
          ),
        ),
      );
    }

    const primaryEditors = PIXEL_FISH_PRIMARY_ACTIONS.map((action) => {
      const enabled = !draft.disabledActions.includes(action.id);
      const defaults = PIXEL_FISH_TEXT_DEFAULTS[action.id];
      const raw = Object.prototype.hasOwnProperty.call(draft.messages, action.id)
        ? draft.messages[action.id]
        : defaults.join('\n');
      const lineCount = raw.split(/\r?\n/).filter((line) => line.trim()).length;
      return h('div', { key: action.id, className: `pf-settings-action${enabled ? '' : ' is-off'}` },
        h('div', { className: 'pf-settings-row' },
          h('div', { className: 'pf-settings-row-copy' },
            h('div', { className: 'pf-settings-row-title' },
              action.label,
              action.core ? h('span', { className: 'pf-settings-tag' }, '常驻工作池') : h('span', { className: 'pf-settings-tag pf-settings-tag-muted' }, '情境动作'),
            ),
            h('div', { className: 'pf-settings-row-desc' }, action.description),
          ),
          h(SettingsSwitch, {
            checked: enabled,
            label: `启用动作：${action.label}`,
            disabled: locked,
            onChange: (next) => toggleAction(action.id, next),
          }),
        ),
        h('textarea', {
          className: 'pf-settings-textarea',
          rows: Math.min(8, Math.max(3, raw.split(/\r?\n/).length)),
          value: raw,
          disabled: locked,
          spellCheck: false,
          'aria-label': `${action.label}文案`,
          onChange: (event) => updateMessage(action.id, event.target.value),
        }),
        h('div', { className: 'pf-settings-textarea-meta' },
          h('span', null, `每行一条，当前共 ${lineCount || defaults.length} 条`),
          h('span', null, `留空或与默认相同则使用默认 ${defaults.length} 条`),
        ),
      );
    });

    const featureGroups = [];
    for (const feature of PIXEL_FISH_FEATURES) {
      let group = featureGroups.find((item) => item.title === feature.group);
      if (!group) {
        group = { title: feature.group, items: [] };
        featureGroups.push(group);
      }
      group.items.push(feature);
    }

    const featureRows = featureGroups.flatMap((group) => [
      h('div', { key: `group-${group.title}`, className: 'pf-settings-group-title' }, group.title),
      ...group.items.map((feature) => {
        const enabled = !draft.disabledFeatures.includes(feature.id);
        return h('div', { key: feature.id, className: 'pf-settings-row' },
          h('div', { className: 'pf-settings-row-copy' },
            h('div', { className: 'pf-settings-row-title' }, feature.label),
            h('p', { className: 'pf-settings-row-desc' }, feature.description),
          ),
          h(SettingsSwitch, {
            checked: enabled,
            label: `启用${feature.label}`,
            disabled: locked,
            onChange: (next) => toggleFeature(feature.id, next),
          }),
        );
      }),
    ]);

    const extraGroups = PIXEL_FISH_EXTRA_TEXT_GROUPS.map((group) => h('details', { key: group.id, className: 'pf-settings-card pf-settings-details' },
      h('summary', null,
        h('span', null,
          h('span', { className: 'pf-settings-summary-title' }, group.title),
          h('span', { className: 'pf-settings-summary-count' }, `${group.items.length} 组对白`),
        ),
      ),
      h('div', { className: 'pf-settings-details-body' },
        h('p', { className: 'pf-settings-details-desc' }, group.description),
        ...group.items.map((item) => {
          const defaults = PIXEL_FISH_TEXT_DEFAULTS[item.key];
          const raw = Object.prototype.hasOwnProperty.call(draft.messages, item.key)
            ? draft.messages[item.key]
            : defaults.join('\n');
          const lineCount = raw.split(/\r?\n/).filter((line) => line.trim()).length;
          return h('div', { key: item.key, className: 'pf-settings-extra' },
            h('label', { className: 'pf-settings-extra-label', htmlFor: `pf-msg-${item.key}` },
              h('span', null, item.label),
              h('span', { className: 'pf-settings-field-value' }, `${lineCount || defaults.length} 条`),
            ),
            h('textarea', {
              id: `pf-msg-${item.key}`,
              className: 'pf-settings-textarea',
              rows: Math.min(6, Math.max(2, raw.split(/\r?\n/).length)),
              value: raw,
              disabled: locked,
              spellCheck: false,
              onChange: (event) => updateMessage(item.key, event.target.value),
            }),
          );
        }),
      ),
    ));

    let statusText = notice ? notice.text : (saving ? '正在保存…' : (dirty ? '有未保存的更改，保存后立即生效。' : '配置已与当前鲸娘同步。'));

    return h(React.Fragment, null,
      h('style', null, PIXEL_FISH_SETTINGS_CSS),
      h('div', { className: 'pf-settings' },
        h('div', { className: 'pf-settings-inner' },
          h('header', { className: 'pf-settings-header' },
            h('div', null,
              h('p', { className: 'pf-settings-eyebrow' }, 'PIXEL FISH · PLUGIN SETTINGS'),
              h('h2', { className: 'pf-settings-title' }, '深海鲸娘'),
              h('p', { className: 'pf-settings-lede' }, '调好她的大小、爱做的事和嘴上的台词。每一项在保存后立即生效，也会跟随当前 DSH profile 保留下来。'),
            ),
            h('span', { className: 'pf-settings-pill' }, status === 'ready' ? '保存即生效' : '正在读取配置'),
          ),
          h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-appearance-title' },
            h('div', { className: 'pf-settings-card-head' },
              h('h3', { id: 'pf-settings-appearance-title', className: 'pf-settings-card-title' }, '外观与节奏'),
              h('span', { className: 'pf-settings-card-subtitle' }, '左边是她保存后的实际大小'),
            ),
            h('div', { className: 'pf-settings-appearance' },
              h('div', { className: 'pf-settings-preview' },
                h('div', { className: 'pf-settings-preview-frame' },
                  h('img', { src: SPRITES.typing_f1, alt: '鲸娘大小预览', draggable: false, style: { width: `${draft.size}px`, height: `${draft.size}px` } }),
                ),
                h('span', { className: 'pf-settings-preview-label' }, `${draft.size} px · ${Math.round((draft.size / PIXEL_FISH_SIZE_LIMIT.fallback) * 100)}%`),
              ),
              h('div', { className: 'pf-settings-fields' },
                h('label', { className: 'pf-settings-field' },
                  h('span', { className: 'pf-settings-field-head' },
                    h('span', { className: 'pf-settings-field-label' }, '鲸娘大小'),
                    h('output', { className: 'pf-settings-field-value' }, `${draft.size} px`),
                  ),
                  h('input', {
                    className: 'pf-settings-range',
                    type: 'range',
                    min: PIXEL_FISH_SIZE_LIMIT.min,
                    max: PIXEL_FISH_SIZE_LIMIT.max,
                    step: 1,
                    value: draft.size,
                    disabled: locked,
                    'aria-label': '鲸娘大小（像素）',
                    onChange: (event) => updateDraft({ size: Number(event.target.value) }),
                  }),
                  h('span', { className: 'pf-settings-field-hint' }, `范围 ${PIXEL_FISH_SIZE_LIMIT.min}–${PIXEL_FISH_SIZE_LIMIT.max} px，默认 ${PIXEL_FISH_SIZE_LIMIT.fallback} px；调大后依旧会吸附边缘和文字平台。`),
                ),
                h('label', { className: 'pf-settings-field' },
                  h('span', { className: 'pf-settings-field-head' },
                    h('span', { className: 'pf-settings-field-label' }, '气泡停留时长'),
                    h('output', { className: 'pf-settings-field-value' }, `${draft.bubbleScale.toFixed(1)}×`),
                  ),
                  h('input', {
                    className: 'pf-settings-range',
                    type: 'range',
                    min: PIXEL_FISH_BUBBLE_SCALE_LIMIT.min,
                    max: PIXEL_FISH_BUBBLE_SCALE_LIMIT.max,
                    step: 0.1,
                    value: draft.bubbleScale,
                    disabled: locked,
                    'aria-label': '气泡停留时长倍率',
                    onChange: (event) => updateDraft({ bubbleScale: Number(event.target.value) }),
                  }),
                  h('span', { className: 'pf-settings-field-hint' }, `以现有停留时间为基准，${PIXEL_FISH_BUBBLE_SCALE_LIMIT.min.toFixed(1)}–${PIXEL_FISH_BUBBLE_SCALE_LIMIT.max.toFixed(1)} 倍可调；每句文案自身的出现概率不变。`),
                ),
              ),
            ),
          ),
          h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-features-title' },
            h('div', { className: 'pf-settings-card-head' },
              h('h3', { id: 'pf-settings-features-title', className: 'pf-settings-card-title' }, '互动与特效'),
              h('span', { className: 'pf-settings-card-subtitle' }, '不想被打扰时，可以只留下安静陪伴'),
            ),
            ...featureRows,
          ),
          h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-actions-title' },
            h('div', { className: 'pf-settings-card-head' },
              h('h3', { id: 'pf-settings-actions-title', className: 'pf-settings-card-title' }, '动作显隐与主文案'),
              h('span', { className: 'pf-settings-card-subtitle' }, '关掉的动作不再主动挑选；文案每行一条'),
            ),
            ...primaryEditors,
          ),
          ...extraGroups,
          h('footer', { className: 'pf-settings-savebar' },
            h('div', { className: `pf-settings-status is-${notice ? notice.kind : 'info'}`, role: 'status', 'aria-live': 'polite' }, statusText),
            h('div', { className: 'pf-settings-actions' },
              h('button', { type: 'button', className: 'pf-settings-btn', disabled: saving || !snapshot.writable || (!dirty && serverKey === defaultsKey), onClick: restoreDefaults }, '恢复默认'),
              h('button', { type: 'button', className: 'pf-settings-btn pf-settings-btn-primary', disabled: locked || !dirty, onClick: save }, saving ? '正在保存…' : '保存并生效'),
            ),
          ),
        ),
      ),
    );
  }

  PixelFishSettingsView.displayName = 'PixelFishSettingsView';
  return PixelFishSettingsView;
}
