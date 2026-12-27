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
  { id: 'gestureFeed', group: '互动方式', label: '随手投喂手势', description: 'Alt+左键单击空白处，或快速左右晃动鼠标，立即掉出小鱼干逗她追踢。' },
  { id: 'userNotes', group: '互动方式', label: '鲸娘代贴便签', description: '在输入框旁常驻贴最多 4 条自定义短便签（双击未挂起挂钩或在百宝箱添加）。' },
  { id: 'speechBubbles', group: '显示与陪伴', label: '显示气泡', description: '显示所有说话气泡；关闭后只保留动作和小表情。' },
  { id: 'ambientChatter', group: '显示与陪伴', label: '自动闲聊', description: '空闲、工作或散步时随机冒出的台词；关闭后只保留点击等明确回应。' },
  { id: 'inputCompanion', group: '显示与陪伴', label: '输入陪写', description: '打字时凑近陪看、回车后蹦跳；连按删除会抱头，停顿十秒会打盹。' },
  { id: 'autoRoam', group: '显示与陪伴', label: '自主活动', description: '空闲时自己散步、爬墙、倒挂、串门和小憩；关闭后留在原地安静陪你。' },
  { id: 'sessionReport', group: '显示与陪伴', label: '收工消耗播报', description: '每次会话结束后，鲸娘用气泡播报本轮/累计 token、缓存命中、耗时及套餐余量变化。' },
  { id: 'usageAlert', group: '显示与陪伴', label: '盘中余量预警', description: '运行中当套餐余量偏低（≤20% / ≤10%）或上下文 token 偏高（≥260K / ≥520K）时，举牌提醒省额度或压缩上下文。' },
  { id: 'approvalRadar', group: '显示与陪伴', label: '权限审批雷达', description: '检测到权限或确认卡片等待超 5 秒时举牌催批，点击鲸娘一键平滑滚到该卡片。' },
  { id: 'bgTaskAlert', group: '显示与陪伴', label: '后台会话完工播报', description: '侧栏其他非激活会话转圈结束时，气泡提醒并支持点击直接切换过去。' },
  { id: 'compactCelebration', group: '显示与陪伴', label: '上下文压缩庆祝', description: '同一会话上下文骤降（如执行 /compact）后解除预警并撒花庆祝。' },
  { id: 'toolEasterEggs', group: '显示与陪伴', label: '工具意图微彩蛋', description: '识别 git 提交、跑单测与高危删除步骤，触发屏息盯梢、求全绿举牌或躲远点反应。' },
  { id: 'dailyLedger', group: '显示与陪伴', label: '今日搬砖日报', description: '纯本地累计今日轮次、token、耗时、拍虫与钓鱼数，傍晚空闲自动总结一次。' },
  { id: 'mischief', group: '空闲娱乐', label: '桌面捣蛋', description: '给界面文字盖贴纸、弄歪、啃缺口、踢徽章和留小脚印。' },
  { id: 'soapBubbles', group: '空闲娱乐', label: '吹泡泡', description: '自主活动时会吹出一串能戳破的透明泡泡。' },
  { id: 'toys', group: '空闲娱乐', label: '小鱼干与海星', description: '偶尔滚出能拖动、甩飞的小道具，鲸娘会追着踢回来。' },
  { id: 'weather', group: '空闲娱乐', label: '深海天气', description: '偶尔下起像素雪或深海气泡雨，她会撑起蕾丝洋伞。' },
  { id: 'fishing', group: '空闲娱乐', label: '深海钓鱼', description: '空闲坐在输入框或平台边时甩出鱼线钓鱼，可能钓起小鱼干、破拖鞋或 BUG。' },
  { id: 'fishingDex', group: '空闲娱乐', label: '钓鱼图鉴与漂流瓶', description: '扩充 6 种深海稀有战利品与可拆开的 TODO 漂流瓶运势签，并自动记入图鉴。' },
  { id: 'bugHunt', group: '空闲娱乐', label: '报错捉虫', description: '工具报错后偶发 SVG 小甲虫在边缘乱爬，鲸娘会拎拍子冲过去拍扁，你也可以直接点击帮忙。' },
  { id: 'seasonalProps', group: '空闲娱乐', label: '节日挂件', description: '按本地日期自动切换节日 SVG 小挂件（圣诞帽、1024 发卡、新年装饰及周五下班前倒计时）。' },
  { id: 'moodEngine', group: '空闲娱乐', label: '当日心情联动', description: '摸头、拍虫、投喂提升元气，重摔和撕贴纸会傲娇赌气，温和影响钓鱼欧气与捣蛋频率。' },
]);

const PIXEL_FISH_PREVIEW_ACTIONS = Object.freeze([
  { id: 'giantBubble', label: '🫧 吹大泡泡', description: '必出 54–78 px 超级大泡泡' },
  { id: 'bubbles', label: '🫧 普通泡泡', description: '连吹一串正圆虹彩泡泡' },
  { id: 'fishing', label: '🎣 深海钓鱼', description: '甩出鱼线等咬钩起竿' },
  { id: 'rareCatch', label: '🍾 捞漂流瓶', description: '钓起可点击拆签的 TODO 漂流瓶' },
  { id: 'spawnBug', label: '🐛 刷一只 BUG', description: '放出一只乱爬 SVG 甲虫' },
  { id: 'signHold', label: '🪧 举牌提醒', description: '举起动态文字木框牌' },
  { id: 'approvalDemo', label: '✋ 举牌催审批', description: '试播权限审批举牌提醒' },
  { id: 'dailyReport', label: '📊 今日战报', description: '用气泡口播今日 AI 搬砖战报' },
  { id: 'pomodoro', label: '🍅 25m 番茄钟', description: '启动或停止 25 分钟专注番茄钟' },
  { id: 'quickNote', label: '📌 贴张便签', description: '打开输入框贴一张常驻便签' },
  { id: 'submerge', label: '🌊 潜海 / 浮出', description: '体验老板键一键潜海隐身' },
  { id: 'dizzy', label: '💫 蚊香眼晕倒', description: '晕倒摇晃，点她复活' },
  { id: 'sunglasses', label: '😎 墨镜收工', description: '叉腰耍帅庆祝姿态' },
  { id: 'swim', label: '🌊 侧身浮游', description: '吐泡泡缓慢游一段' },
  { id: 'snow', label: '❄️ 深海像素雪', description: '立即触发一场像素雪' },
  { id: 'bubbleRain', label: '🫧 深海气泡雨', description: '立即冒起气泡雨' },
  { id: 'umbrella', label: '☂️ 撑伞漫步', description: '下雪并撑蕾丝洋伞散步' },
  { id: 'toyFish', label: '🐟 扔小鱼干', description: '掉出可甩飞的小鱼干' },
  { id: 'toyStarfish', label: '⭐ 扔海星', description: '掉出可甩飞的海星' },
  { id: 'pout', label: '💢 鼓脸生气', description: '抱胸鼓脸，摸头哄好' },
  { id: 'sleep', label: '💤 小憩睡觉', description: '去角落呼吸熟睡' },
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
  dizzy: DIZZY_LINES,
  revive: REVIVE_LINES,
  sunglasses: SUNGLASSES_LINES,
  fishing: FISHING_LINES,
  bugHunt: BUG_HUNT_LINES,
  usageAlert: USAGE_ALERT_LINES,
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
      { key: 'fishing', label: '深海钓鱼' },
      { key: 'bugHunt', label: '报错捉虫' },
      { key: 'dizzy', label: '晕倒时' },
      { key: 'revive', label: '摸头复活时' },
      { key: 'sunglasses', label: '墨镜酷炫收工' },
      { key: 'usageAlert', label: '盘中余量与上下文预警' },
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
  soundEnabled: false,
  bgNotifyEnabled: true,
  waterReminderMins: 0,
  persona: 'tsundere',
  bossKey: 'Alt+Shift+P',
});

function getPixelFishEffectiveDefaults(key, persona) {
  const preset = getPixelFishPersonaPreset(persona);
  if (preset && preset.messages && Array.isArray(preset.messages[key]) && preset.messages[key].length > 0) {
    return preset.messages[key];
  }
  return PIXEL_FISH_TEXT_DEFAULTS[key];
}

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
  const persona = normalizePixelFishPersona(input.persona);
  const soundEnabled = Boolean(input.soundEnabled);
  const bgNotifyEnabled = input.bgNotifyEnabled === undefined ? true : Boolean(input.bgNotifyEnabled);
  const waterReminderMins = normalizePixelFishWaterMins(input.waterReminderMins);
  const bossKey = normalizePixelFishBossKey(input.bossKey);
  const messages = {};
  if (input.messages !== null && typeof input.messages === 'object' && !Array.isArray(input.messages)) {
    for (const key of PIXEL_FISH_TEXT_ORDER) {
      const lines = cleanPixelFishLines(input.messages[key]);
      const base = getPixelFishEffectiveDefaults(key, persona);
      if (lines.length > 0 && !samePixelFishLines(lines, base)) messages[key] = lines;
    }
  }
  return {
    size,
    bubbleScale,
    disabledActions,
    disabledFeatures,
    messages,
    soundEnabled,
    bgNotifyEnabled,
    waterReminderMins,
    persona,
    bossKey,
  };
}

function applyPixelFishTextSettings(messages, persona = 'tsundere') {
  for (const [key, target] of Object.entries(PIXEL_FISH_TEXT_TARGETS)) {
    const lines = messages[key] || getPixelFishEffectiveDefaults(key, persona);
    target.splice(0, target.length, ...lines);
  }
}

const PIXEL_FISH_SETTINGS_CSS = `
.pf-settings {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
  font-size: 13px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.pf-settings *, .pf-settings *::before, .pf-settings *::after { box-sizing: border-box; }

/* 固定顶部：紧凑标题 + 分段导航 Tab（透明融进 DSH 弹窗背景，与下方内容严格对齐） */
.pf-settings-top {
  flex: 0 0 auto;
  padding: 18px clamp(18px, 4vw, 32px) 0;
  background: transparent;
}
.pf-settings-top-inner {
  max-width: 820px;
  margin: 0 auto;
  border-bottom: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
}
.pf-settings-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}
.pf-settings-title-wrap { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; }
.pf-settings-title { margin: 0; font-size: 20px; line-height: 1.25; font-weight: 650; letter-spacing: -.015em; }
.pf-settings-lede { margin: 4px 0 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 12.5px; }
.pf-settings-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 9px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 999px;
  color: var(--dsw-alias-label-secondary, #cbd5e1);
  font-size: 11px;
  line-height: 1.4;
  white-space: nowrap;
}
.pf-settings-pill::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: var(--dsw-alias-state-success-primary, #10b981); }
.pf-settings-pill.is-dirty::before { background: var(--dsw-alias-state-warn-primary, #f59e0b); }
.pf-settings-pill.is-readonly::before { background: var(--dsw-alias-label-tertiary, #9ca3af); }

.pf-settings-tabs {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 12px;
  overflow-x: auto;
  scrollbar-width: none;
}
.pf-settings-tabs::-webkit-scrollbar { display: none; }
.pf-settings-tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 0 10px;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font: inherit;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: color 140ms ease;
}
.pf-settings-tab:hover { color: var(--dsw-alias-label-primary, #f4f4f5); }
.pf-settings-tab.is-active { color: var(--dsw-alias-label-primary, #f4f4f5); font-weight: 600; }
.pf-settings-tab.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  border-radius: 2px 2px 0 0;
  background: var(--dsw-alias-state-business-primary, #4d6bfe);
}
.pf-settings-tab:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: -2px; border-radius: 6px; }
.pf-settings-tab-count {
  padding: 0 5px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-module-platform, rgba(127, 127, 127, 0.14));
  color: var(--dsw-alias-label-tertiary, #9ca3af);
  font-size: 10.5px;
  font-weight: 500;
  line-height: 1.55;
  font-variant-numeric: tabular-nums;
}
.pf-settings-tab.is-active .pf-settings-tab-count {
  background: var(--dsw-alias-state-business-primary-soft, rgba(77, 107, 254, 0.18));
  color: var(--dsw-alias-state-business-primary, #6d86ff);
}

/* 中间独立滚动内容区 */
.pf-settings-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 16px clamp(18px, 4vw, 32px) 20px;
}
.pf-settings-inner { max-width: 820px; margin: 0 auto; display: flex; flex-direction: column; gap: 14px; }

/* 卡片 */
.pf-settings-card {
  padding: 16px 18px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  border-radius: 14px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.045));
}
.pf-settings-card-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 12px; }
.pf-settings-card-title { margin: 0; font-size: 14px; line-height: 1.4; font-weight: 600; }
.pf-settings-card-subtitle { color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11.5px; }

/* 外观与节奏：紧凑横排 + 细腻棋盘透明预览框 */
.pf-settings-appearance { display: grid; grid-template-columns: 122px minmax(0, 1fr); gap: 18px; align-items: center; }
.pf-settings-preview {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px 8px 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  border-radius: 12px;
  background-color: rgba(127, 127, 127, 0.08);
  background-image: radial-gradient(rgba(148, 163, 184, 0.22) 1px, transparent 1px);
  background-size: 10px 10px;
}
.pf-settings-preview-frame { display: flex; align-items: center; justify-content: center; width: 96px; height: 96px; }
.pf-settings-preview img { display: block; width: auto; height: auto; max-width: 96px; max-height: 96px; object-fit: contain; pointer-events: none; user-select: none; }
.pf-settings-preview-label { color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11px; font-variant-numeric: tabular-nums; }
.pf-settings-fields { display: flex; flex-direction: column; gap: 14px; min-width: 0; }
.pf-settings-field { display: flex; flex-direction: column; gap: 6px; }
.pf-settings-field-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
.pf-settings-field-label { font-size: 13px; font-weight: 550; }
.pf-settings-field-value { color: var(--dsw-alias-state-business-primary, #6d86ff); font-size: 12px; font-weight: 550; font-variant-numeric: tabular-nums; white-space: nowrap; }
.pf-settings-field-hint { margin: 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11.5px; line-height: 1.45; }

/* 细腻滑块 */
.pf-settings-range {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: 18px;
  margin: 0;
  background: transparent;
  cursor: pointer;
}
.pf-settings-range::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--dsw-alias-state-business-primary, #4d6bfe) var(--pf-pct, 50%), var(--dsw-alias-border-l3, rgba(148, 163, 184, 0.3)) var(--pf-pct, 50%));
}
.pf-settings-range::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 14px;
  height: 14px;
  margin-top: -5px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.28);
  transition: transform 120ms ease, box-shadow 120ms ease;
}
.pf-settings-range:hover:not(:disabled)::-webkit-slider-thumb {
  transform: scale(1.12);
  box-shadow: 0 0 0 4px rgba(77, 107, 254, 0.18);
}
.pf-settings-range::-moz-range-track {
  height: 4px;
  border-radius: 999px;
  background: var(--dsw-alias-border-l3, rgba(148, 163, 184, 0.3));
}
.pf-settings-range::-moz-range-progress {
  height: 4px;
  border-radius: 999px;
  background: var(--dsw-alias-state-business-primary, #4d6bfe);
}
.pf-settings-range::-moz-range-thumb {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  border: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe);
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.28);
}
.pf-settings-range:disabled { cursor: not-allowed; opacity: .5; }
.pf-settings-range:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 2px; border-radius: 6px; }

/* 互动与特效：双列紧凑卡片网格 */
.pf-settings-group-block + .pf-settings-group-block {
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.14));
}
.pf-settings-group-title { margin: 0 0 8px; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11px; font-weight: 600; letter-spacing: .06em; }
.pf-settings-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.pf-settings-tile {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16));
  border-radius: 10px;
  background: rgba(127, 127, 127, 0.06);
  transition: border-color 140ms ease, background-color 140ms ease;
}
.pf-settings-tile:hover { border-color: var(--dsw-alias-border-l3, rgba(127, 127, 127, 0.3)); }
.pf-settings-tile.is-off { opacity: 0.72; }
.pf-settings-row-copy { min-width: 0; flex: 1 1 auto; }
.pf-settings-row-title { display: flex; align-items: center; flex-wrap: wrap; gap: 6px; font-size: 13px; font-weight: 550; line-height: 1.35; }
.pf-settings-row-desc { margin: 2px 0 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11.5px; line-height: 1.45; }
.pf-settings-tag { display: inline-flex; align-items: center; padding: 0 5px; border-radius: 4px; background: var(--dsw-alias-state-business-primary-soft, rgba(77, 107, 254, 0.14)); color: var(--dsw-alias-state-business-primary, #6d86ff); font-size: 10px; font-weight: 500; line-height: 1.6; }
.pf-settings-tag-muted { background: var(--dsw-alias-bg-module-platform, rgba(127, 127, 127, 0.14)); color: var(--dsw-alias-label-tertiary, #9ca3af); }
.pf-settings-tag-custom { background: rgba(16, 185, 129, 0.14); color: #34d399; }

/* 开关 */
.pf-switch { position: relative; display: inline-flex; flex: none; align-items: center; width: 34px; height: 20px; padding: 2px; border: 0; border-radius: 999px; background: var(--dsw-alias-border-l3, rgba(148, 163, 184, 0.36)); cursor: pointer; transition: background-color 150ms ease; }
.pf-switch-thumb { display: block; width: 16px; height: 16px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(15, 23, 42, 0.28); transition: transform 160ms cubic-bezier(.2, .8, .2, 1); }
.pf-switch.is-on { background: var(--dsw-alias-state-business-primary, #4d6bfe); }
.pf-switch.is-on .pf-switch-thumb { transform: translateX(14px); }
.pf-switch:disabled { cursor: not-allowed; opacity: .5; }
.pf-switch:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 2px; }

/* 动作与主文案：可折叠紧凑卡片 */
.pf-settings-action-card {
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.2));
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.045));
  overflow: hidden;
}
.pf-settings-action-card.is-off .pf-settings-row-title { color: var(--dsw-alias-label-tertiary, #9ca3af); }
.pf-settings-action-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
}
.pf-settings-action-controls { display: flex; align-items: center; flex: none; gap: 10px; }
.pf-settings-linkbtn {
  padding: 4px 8px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 7px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #cbd5e1);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, border-color 140ms ease;
}
.pf-settings-linkbtn:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
.pf-settings-action-body { padding: 0 14px 12px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.14)); }

.pf-settings-textarea {
  display: block;
  width: 100%;
  min-height: 64px;
  margin-top: 10px;
  padding: 8px 10px;
  resize: vertical;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: 9px;
  outline: none;
  background: var(--dsw-alias-bg-base, rgba(0, 0, 0, 0.14));
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font: inherit;
  font-size: 12.5px;
  line-height: 1.65;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}
.pf-settings-textarea:hover:not(:disabled) { border-color: var(--dsw-alias-border-l4, rgba(127, 127, 127, 0.42)); }
.pf-settings-textarea:focus { border-color: var(--dsw-alias-state-business-primary, #4d6bfe); box-shadow: 0 0 0 3px var(--dsw-alias-state-business-primary-soft, rgba(77, 107, 254, 0.16)); }
.pf-settings-textarea:disabled { opacity: .55; cursor: not-allowed; }
.pf-settings-textarea-meta { display: flex; justify-content: space-between; gap: 12px; margin: 5px 1px 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11px; }

/* 场景对白工具栏与折叠组 */
.pf-settings-toolbar { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.pf-settings-search {
  flex: 1 1 220px;
  min-width: 0;
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: 9px;
  outline: none;
  background: var(--dsw-alias-bg-layer-2, rgba(127, 127, 127, 0.06));
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font: inherit;
  font-size: 12.5px;
}
.pf-settings-search:focus { border-color: var(--dsw-alias-state-business-primary, #4d6bfe); box-shadow: 0 0 0 3px rgba(77, 107, 254, 0.14); }
.pf-settings-filter-btn {
  height: 32px;
  padding: 0 11px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: 9px;
  background: transparent;
  color: var(--dsw-alias-label-secondary, #cbd5e1);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
  white-space: nowrap;
}
.pf-settings-filter-btn.is-on {
  border-color: var(--dsw-alias-state-business-primary, #4d6bfe);
  background: var(--dsw-alias-state-business-primary-soft, rgba(77, 107, 254, 0.14));
  color: var(--dsw-alias-state-business-primary, #6d86ff);
}

.pf-settings-details { padding: 0; overflow: hidden; }
.pf-settings-details > summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  cursor: pointer;
  list-style-position: inside;
  user-select: none;
  font-size: 13.5px;
  font-weight: 550;
}
.pf-settings-details > summary:hover { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.06)); }
.pf-settings-details > summary:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: -2px; }
.pf-settings-summary-count { margin-left: 8px; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11.5px; font-weight: 400; }
.pf-settings-details-body { padding: 0 16px 14px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.14)); }
.pf-settings-details-desc { margin: 10px 0 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11.5px; }
.pf-settings-extra { padding: 12px 0 0; }
.pf-settings-extra + .pf-settings-extra { margin-top: 10px; border-top: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.12)); }
.pf-settings-extra-label { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; font-size: 12.5px; font-weight: 550; }
.pf-settings-extra .pf-settings-textarea { min-height: 54px; margin-top: 6px; }

/* 底部独立固定操作栏（透明融进 DSH 弹窗背景，分割线与卡片严格同宽） */
.pf-settings-savebar {
  flex: 0 0 auto;
  padding: 0 clamp(18px, 4vw, 32px) 12px;
  background: transparent;
}
.pf-settings-savebar-inner {
  width: 100%;
  max-width: 820px;
  margin: 0 auto;
  padding-top: 12px;
  border-top: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 14px;
}
.pf-settings-status { display: inline-flex; align-items: center; gap: 7px; flex: 1 1 200px; min-width: 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 12px; }
.pf-settings-status::before { content: ""; width: 6px; height: 6px; flex: none; border-radius: 50%; background: currentColor; opacity: 0.75; }
.pf-settings-status.is-ok { color: var(--dsw-alias-state-success-primary, #10b981); }
.pf-settings-status.is-error { color: var(--dsw-alias-state-error-primary, #ef4444); }
.pf-settings-status.is-warn { color: var(--dsw-alias-state-warn-primary, #f59e0b); }
.pf-settings-status.is-info { color: var(--dsw-alias-label-secondary, #9ca3af); }
.pf-settings-actions { display: flex; align-items: center; flex: none; gap: 8px; }
.pf-settings-btn {
  height: 32px;
  padding: 0 14px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  border-radius: 8px;
  background: transparent;
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font: inherit;
  font-size: 12.5px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, opacity 140ms ease;
}
.pf-settings-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover, rgba(127, 127, 127, 0.1)); }
.pf-settings-btn-primary {
  border-color: transparent;
  background: var(--dsw-alias-state-business-primary, #4d6bfe);
  color: #fff;
}
.pf-settings-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-state-business-primary, #4d6bfe); opacity: .9; }
.pf-settings-btn:disabled { opacity: .4; cursor: not-allowed; }
.pf-settings-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 2px; }
.pf-settings-empty { padding: 28px 20px; text-align: center; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 12.5px; }
.pf-settings-preview-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(126px, 1fr));
  gap: 8px;
  margin-top: 10px;
}
.pf-settings-preview-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.24));
  border-radius: 8px;
  background: rgba(127, 127, 127, 0.06);
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font: inherit;
  font-size: 12px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 140ms ease, border-color 140ms ease, transform 120ms ease;
}
.pf-settings-preview-btn:hover:not(:disabled) {
  border-color: var(--dsw-alias-state-business-primary, #4d6bfe);
  background: var(--dsw-alias-state-business-primary-soft, rgba(77, 107, 254, 0.14));
}
.pf-settings-preview-btn:active:not(:disabled) { transform: scale(0.97); }
.pf-settings-preview-btn:focus-visible { outline: 2px solid var(--dsw-alias-state-business-primary, #4d6bfe); outline-offset: 2px; }
.pf-settings-preview-btn:disabled { opacity: .45; cursor: not-allowed; }
.pf-settings-preview-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin-top: 10px;
}
.pf-settings-preview-bar .pf-settings-details-desc { margin: 0; flex: 1 1 220px; }
.pf-settings-preview-toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--dsw-alias-label-secondary, #cbd5e1);
  font-size: 11.5px;
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}
.pf-settings-preview-toggle input { margin: 0; accent-color: var(--dsw-alias-state-business-primary, #4d6bfe); cursor: pointer; }

/* 提醒/音效/快捷控制行与人设卡片、百宝箱卡片 */
.pf-settings-inline-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px 14px;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16));
  border-radius: 10px;
  background: rgba(127, 127, 127, 0.05);
}
.pf-settings-inline-row + .pf-settings-inline-row { margin-top: 8px; }
.pf-settings-inline-ctrl { display: flex; align-items: center; gap: 8px; flex: none; }
.pf-settings-select, .pf-settings-input-sm {
  height: 30px;
  padding: 0 9px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.28));
  border-radius: 8px;
  background: var(--dsw-alias-bg-base, rgba(0, 0, 0, 0.16));
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font: inherit;
  font-size: 12px;
  outline: none;
}
.pf-settings-input-sm { width: 136px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
.pf-settings-select:focus, .pf-settings-input-sm:focus { border-color: var(--dsw-alias-state-business-primary, #4d6bfe); }

.pf-persona-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.pf-persona-card {
  text-align: left;
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(127, 127, 127, 0.22));
  border-radius: 10px;
  background: rgba(127, 127, 127, 0.05);
  color: var(--dsw-alias-label-primary, #f4f4f5);
  font: inherit;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}
.pf-persona-card:hover:not(:disabled) { border-color: var(--dsw-alias-state-business-primary, #4d6bfe); }
.pf-persona-card.is-selected {
  border-color: var(--dsw-alias-state-business-primary, #4d6bfe);
  background: var(--dsw-alias-state-business-primary-soft, rgba(77, 107, 254, 0.14));
}
.pf-persona-title { font-size: 13px; font-weight: 600; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.pf-persona-desc { margin: 3px 0 0; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11.5px; line-height: 1.4; }

.pf-stat-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.pf-stat-box {
  padding: 10px 12px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.16));
  border-radius: 10px;
  background: rgba(127, 127, 127, 0.05);
}
.pf-stat-num { font-size: 16px; font-weight: 650; font-variant-numeric: tabular-nums; line-height: 1.3; }
.pf-stat-label { margin-top: 2px; color: var(--dsw-alias-label-tertiary, #9ca3af); font-size: 11px; }

.pf-dex-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(132px, 1fr)); gap: 8px; margin-top: 10px; }
.pf-dex-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
  border-radius: 10px;
  background: rgba(127, 127, 127, 0.06);
}
.pf-dex-item.is-locked { opacity: 0.45; filter: grayscale(0.7); }
.pf-dex-item.is-legend { border-color: rgba(250, 204, 21, 0.45); background: rgba(250, 204, 21, 0.08); }
.pf-dex-icon { font-size: 18px; line-height: 1; flex: none; width: 22px; text-align: center; }
.pf-dex-info { min-width: 0; flex: 1 1 auto; }
.pf-dex-name { font-size: 12px; font-weight: 550; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pf-dex-meta { font-size: 10.5px; color: var(--dsw-alias-label-tertiary, #9ca3af); }

.pf-note-form { display: flex; align-items: center; gap: 8px; }
.pf-note-list { display: flex; flex-direction: column; gap: 6px; margin-top: 10px; }
.pf-note-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 7px 10px;
  border-radius: 8px;
  border: 1px solid var(--dsw-alias-border-l1, rgba(127, 127, 127, 0.18));
  background: rgba(127, 127, 127, 0.05);
  font-size: 12.5px;
}

@media (max-width: 680px) {
  .pf-settings-grid, .pf-persona-grid { grid-template-columns: 1fr; }
  .pf-stat-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pf-settings-appearance { grid-template-columns: 1fr; gap: 12px; }
  .pf-settings-preview { flex-direction: row; justify-content: space-between; padding: 10px 14px; }
  .pf-settings-preview-frame { width: 72px; height: 72px; }
  .pf-settings-preview img { max-width: 72px; max-height: 72px; }
  .pf-settings-actions { width: 100%; justify-content: flex-end; }
}
@media (prefers-reduced-motion: reduce) {
  .pf-settings *, .pf-settings *::before, .pf-settings *::after { transition: none !important; }
}
`;

function createPixelFishSettingsView(React, form, onPreview = null, getRuntime = null) {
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
      soundEnabled: Boolean(settings.soundEnabled),
      bgNotifyEnabled: settings.bgNotifyEnabled === undefined ? true : Boolean(settings.bgNotifyEnabled),
      waterReminderMins: normalizePixelFishWaterMins(settings.waterReminderMins),
      persona: normalizePixelFishPersona(settings.persona),
      bossKey: normalizePixelFishBossKey(settings.bossKey),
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

  function isMessageCustomized(draftMessages, key, persona) {
    if (!Object.prototype.hasOwnProperty.call(draftMessages, key)) return false;
    const lines = cleanPixelFishLines(draftMessages[key].split(/\r?\n/));
    return lines.length > 0 && !samePixelFishLines(lines, getPixelFishEffectiveDefaults(key, persona));
  }

  function formatSettingTokens(n) {
    if (!Number.isFinite(n) || n <= 0) return '0';
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return String(Math.round(n));
  }

  function formatSettingDur(sec) {
    const s = Math.max(0, Math.round(sec || 0));
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return rem > 0 ? `${m}m${rem}s` : `${m}m`;
  }

  function PixelFishSettingsView() {
    const [snapshot, setSnapshot] = React.useState(() => form.getSnapshot());
    const [draft, setDraft] = React.useState(() => draftFromSettings(normalizePixelFishSettings(snapshot.value)));
    const [saving, setSaving] = React.useState(false);
    const [notice, setNotice] = React.useState(null);
    const [activeTab, setActiveTab] = React.useState('general');
    const [expandedActions, setExpandedActions] = React.useState(() => new Set(['typing']));
    const [searchQuery, setSearchQuery] = React.useState('');
    const [onlyCustom, setOnlyCustom] = React.useState(false);
    const [previewOpen, setPreviewOpen] = React.useState(false);
    const [autoCloseOnPreview, setAutoCloseOnPreview] = React.useState(() => safeGetStorage('pf_preview_autoclose') === '1');
    const [runtimeTick, setRuntimeTick] = React.useState(0);
    const [newNoteText, setNewNoteText] = React.useState('');
    const [notifPerm, setNotifPerm] = React.useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
    const rootRef = React.useRef(null);
    const importInputRef = React.useRef(null);
    const activeTabRef = React.useRef(activeTab);
    activeTabRef.current = activeTab;

    React.useEffect(() => {
      const rt = typeof getRuntime === 'function' ? getRuntime() : null;
      if (!rt || typeof rt.subscribe !== 'function') return undefined;
      return rt.subscribe((reason) => {
        if (reason === 'pomoTick' && activeTabRef.current !== 'toolbox') return;
        setRuntimeTick((n) => n + 1);
      });
    }, []);

    React.useEffect(() => {
      const elevate = previewOpen && activeTab === 'general' && !autoCloseOnPreview;
      document.body.classList.toggle('pf-preview-front', elevate);
      return () => { document.body.classList.remove('pf-preview-front'); };
    }, [previewOpen, activeTab, autoCloseOnPreview]);

    function closeSettingsDialog() {
      const root = rootRef.current;
      const dialog = root && typeof root.closest === 'function' ? root.closest('[role="dialog"], dialog, [class*="modal" i], [class*="Modal"]') : null;
      if (dialog) {
        const closeBtn = dialog.querySelector('button[aria-label*="关闭"], button[aria-label*="Close" i], button[title*="关闭"], button[title*="Close" i]');
        if (closeBtn) { closeBtn.click(); return true; }
      }
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
      return true;
    }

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

    function toggleExpandAction(id) {
      setExpandedActions((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    }

    function toggleAction(id, enabled) {
      const coreIds = PIXEL_FISH_PRIMARY_ACTIONS.filter((item) => item.core).map((item) => item.id);
      if (!enabled && coreIds.includes(id)) {
        const remaining = coreIds.filter((item) => item !== id && !draft.disabledActions.includes(item));
        if (remaining.length === 0) {
          setNotice({ kind: 'warn', text: '至少保留一个常驻工作动作，最后一个不能关闭。' });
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

    function discardChanges() {
      setDraft(draftFromSettings(server));
      setNotice({ kind: 'info', text: '已放弃未保存的更改。' });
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
      for (const key of ['size', 'bubbleScale', 'disabledActions', 'disabledFeatures', 'messages', 'soundEnabled', 'bgNotifyEnabled', 'waterReminderMins', 'persona', 'bossKey']) {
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
          h('div', { className: 'pf-settings-top' },
            h('div', { className: 'pf-settings-top-inner' },
              h('header', { className: 'pf-settings-header' },
                h('h2', { className: 'pf-settings-title' }, '深海鲸娘'),
                h('span', { className: 'pf-settings-pill is-readonly' }, '不可用'),
              ),
            ),
          ),
          h('div', { className: 'pf-settings-scroll' },
            h('div', { className: 'pf-settings-inner' },
              h('div', { className: 'pf-settings-card pf-settings-empty', role: 'status' }, '当前 DSH 没有提供鲸娘的配置命名空间，暂时无法读取或保存。'),
            ),
          ),
        ),
      );
    }

    function handleExportMessages() {
      try {
        const json = buildPixelFishMessagesExport(current.persona, current.messages);
        const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `dsh-pixel-fish-messages-${current.persona}.json`;
        document.body.append(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        setNotice({ kind: 'ok', text: '已导出当前人设与自定义文案包 JSON。' });
      } catch (err) {
        setNotice({ kind: 'error', text: `导出失败：${String(err && err.message ? err.message : err)}` });
      }
    }

    function handleImportFile(event) {
      const file = event.target && event.target.files && event.target.files[0];
      if (event.target) event.target.value = '';
      if (!file) return;
      if (file.size > 262144) {
        setNotice({ kind: 'error', text: '导入失败：文件超过 256 KB 限制。' });
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const res = parsePixelFishMessagesImport(String(reader.result || ''), PIXEL_FISH_TEXT_ORDER, PIXEL_FISH_TEXT_LINE_MAX_CHARS);
        if (!res.ok) {
          setNotice({ kind: 'error', text: `导入失败：${res.error}` });
          return;
        }
        setDraft((prev) => {
          const nextMessages = { ...prev.messages };
          for (const [k, lines] of Object.entries(res.messages)) {
            nextMessages[k] = lines.join('\n');
          }
          return {
            ...prev,
            persona: res.persona || prev.persona,
            messages: nextMessages,
          };
        });
        setNotice({ kind: 'ok', text: `已导入 ${res.importedGroups} 组对白${res.persona ? '及人设预设' : ''}，点击“保存并生效”应用。` });
      };
      reader.onerror = () => setNotice({ kind: 'error', text: '读取导入文件失败。' });
      reader.readAsText(file, 'utf-8');
    }

    async function requestDesktopNotification() {
      if (!('Notification' in window)) {
        setNotifPerm('unsupported');
        setNotice({ kind: 'warn', text: '当前环境不支持系统桌面通知，仅使用标题栏闪烁提醒。' });
        return;
      }
      try {
        const perm = await Notification.requestPermission();
        setNotifPerm(perm);
        if (perm === 'granted') setNotice({ kind: 'ok', text: '已授权桌面通知，切窗后台时将推送完工/审批提醒。' });
        else setNotice({ kind: 'warn', text: '未授予桌面通知权限，将继续通过标题栏闪烁提醒。' });
      } catch {
        setNotice({ kind: 'warn', text: '无法请求通知权限，将继续使用标题栏闪烁提醒。' });
      }
    }

    const enabledFeaturesCount = PIXEL_FISH_FEATURES.length - draft.disabledFeatures.length;
    const enabledActionsCount = PIXEL_FISH_PRIMARY_ACTIONS.length - draft.disabledActions.length;
    const customPrimaryCount = PIXEL_FISH_PRIMARY_ACTIONS.filter((a) => isMessageCustomized(draft.messages, a.id, draft.persona)).length;
    const extraItemsAll = PIXEL_FISH_EXTRA_TEXT_GROUPS.flatMap((g) => g.items);
    const customExtraCount = extraItemsAll.filter((it) => isMessageCustomized(draft.messages, it.key, draft.persona)).length;
    const rt = typeof getRuntime === 'function' ? getRuntime() : null;
    void runtimeTick;
    const ledgerSummary = rt ? rt.getLedgerSummary() : null;
    const fishingDex = rt ? rt.getFishingDex() : {};
    const unlockedDexCount = PIXEL_FISH_DEX_CATALOG.filter((item) => (fishingDex[item.id] || 0) > 0).length;
    const moodSnapshot = rt ? rt.getMoodSnapshot() : null;
    const pomoState = rt ? rt.getPomodoroState() : { phase: 'idle', remainingSec: 0 };
    const userNotes = rt ? rt.getUserNotes() : [];

    const sizePct = `${((draft.size - PIXEL_FISH_SIZE_LIMIT.min) / (PIXEL_FISH_SIZE_LIMIT.max - PIXEL_FISH_SIZE_LIMIT.min) * 100).toFixed(1)}%`;
    const scalePct = `${((draft.bubbleScale - PIXEL_FISH_BUBBLE_SCALE_LIMIT.min) / (PIXEL_FISH_BUBBLE_SCALE_LIMIT.max - PIXEL_FISH_BUBBLE_SCALE_LIMIT.min) * 100).toFixed(1)}%`;

    const featureGroups = [];
    for (const feature of PIXEL_FISH_FEATURES) {
      let group = featureGroups.find((item) => item.title === feature.group);
      if (!group) {
        group = { title: feature.group, items: [] };
        featureGroups.push(group);
      }
      group.items.push(feature);
    }

    const featureBlocks = featureGroups.map((group) => h('div', { key: group.title, className: 'pf-settings-group-block' },
      h('div', { className: 'pf-settings-group-title' }, group.title),
      h('div', { className: 'pf-settings-grid' },
        ...group.items.map((feature) => {
          const enabled = !draft.disabledFeatures.includes(feature.id);
          return h('div', { key: feature.id, className: `pf-settings-tile${enabled ? '' : ' is-off'}` },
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
      ),
    ));

    const primaryEditors = PIXEL_FISH_PRIMARY_ACTIONS.map((action) => {
      const enabled = !draft.disabledActions.includes(action.id);
      const defaults = getPixelFishEffectiveDefaults(action.id, draft.persona);
      const customized = isMessageCustomized(draft.messages, action.id, draft.persona);
      const expanded = expandedActions.has(action.id);
      const raw = Object.prototype.hasOwnProperty.call(draft.messages, action.id)
        ? draft.messages[action.id]
        : defaults.join('\n');
      const lineCount = raw.split(/\r?\n/).filter((line) => line.trim()).length;
      return h('div', { key: action.id, className: `pf-settings-action-card${enabled ? '' : ' is-off'}` },
        h('div', { className: 'pf-settings-action-head' },
          h('div', { className: 'pf-settings-row-copy' },
            h('div', { className: 'pf-settings-row-title' },
              action.label,
              action.core ? h('span', { className: 'pf-settings-tag' }, '常驻') : h('span', { className: 'pf-settings-tag pf-settings-tag-muted' }, '情境'),
              customized ? h('span', { className: 'pf-settings-tag pf-settings-tag-custom' }, '已自定义') : null,
            ),
            h('div', { className: 'pf-settings-row-desc' }, action.description),
          ),
          h('div', { className: 'pf-settings-action-controls' },
            h('button', {
              type: 'button',
              className: 'pf-settings-linkbtn',
              onClick: () => toggleExpandAction(action.id),
            }, expanded ? '收起文案' : `文案 ${lineCount || defaults.length}`),
            h(SettingsSwitch, {
              checked: enabled,
              label: `启用动作：${action.label}`,
              disabled: locked,
              onChange: (next) => toggleAction(action.id, next),
            }),
          ),
        ),
        expanded ? h('div', { className: 'pf-settings-action-body' },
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
            h('span', null, `留空或恢复原文即使用默认 ${defaults.length} 条`),
          ),
        ) : null,
      );
    });

    const queryLower = searchQuery.trim().toLowerCase();
    const extraGroups = PIXEL_FISH_EXTRA_TEXT_GROUPS.map((group) => {
      const matchedItems = group.items.filter((item) => {
        const customized = isMessageCustomized(draft.messages, item.key, draft.persona);
        if (onlyCustom && !customized) return false;
        if (!queryLower) return true;
        const defaultsText = getPixelFishEffectiveDefaults(item.key, draft.persona).join(' ').toLowerCase();
        const draftText = String(draft.messages[item.key] || '').toLowerCase();
        return item.label.toLowerCase().includes(queryLower) || defaultsText.includes(queryLower) || draftText.includes(queryLower);
      });
      if (matchedItems.length === 0) return null;
      const forceOpen = queryLower.length > 0 || onlyCustom;
      return h('details', {
        key: `${group.id}-${forceOpen ? 'open' : 'closed'}`,
        open: forceOpen || undefined,
        className: 'pf-settings-card pf-settings-details',
      },
        h('summary', null,
          h('span', null,
            group.title,
            h('span', { className: 'pf-settings-summary-count' }, `${matchedItems.length} 组`),
          ),
        ),
        h('div', { className: 'pf-settings-details-body' },
          h('p', { className: 'pf-settings-details-desc' }, group.description),
          ...matchedItems.map((item) => {
            const defaults = getPixelFishEffectiveDefaults(item.key, draft.persona);
            const customized = isMessageCustomized(draft.messages, item.key, draft.persona);
            const raw = Object.prototype.hasOwnProperty.call(draft.messages, item.key)
              ? draft.messages[item.key]
              : defaults.join('\n');
            const lineCount = raw.split(/\r?\n/).filter((line) => line.trim()).length;
            return h('div', { key: item.key, className: 'pf-settings-extra' },
              h('label', { className: 'pf-settings-extra-label', htmlFor: `pf-msg-${item.key}` },
                h('span', { className: 'pf-settings-row-title' },
                  item.label,
                  customized ? h('span', { className: 'pf-settings-tag pf-settings-tag-custom' }, '已自定义') : null,
                ),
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
      );
    }).filter(Boolean);

    const statusText = notice
      ? notice.text
      : (saving ? '正在保存…' : (!snapshot.writable ? '当前配置只读，无法保存。' : (dirty ? '有未保存的更改，保存后立即生效。' : '配置已与当前鲸娘同步。')));
    const statusKind = notice ? notice.kind : (dirty ? 'warn' : 'ok');
    const pillClass = !snapshot.writable ? 'pf-settings-pill is-readonly' : (dirty ? 'pf-settings-pill is-dirty' : 'pf-settings-pill');
    const pillText = status !== 'ready' ? '正在读取' : (!snapshot.writable ? '只读' : (dirty ? '待保存' : '已同步'));

    return h(React.Fragment, null,
      h('style', null, PIXEL_FISH_SETTINGS_CSS),
      h('div', { className: 'pf-settings', ref: rootRef },
        h('div', { className: 'pf-settings-top' },
          h('div', { className: 'pf-settings-top-inner' },
            h('header', { className: 'pf-settings-header' },
              h('div', null,
                h('div', { className: 'pf-settings-title-wrap' },
                  h('h2', { className: 'pf-settings-title' }, '深海鲸娘'),
                  h('span', { className: pillClass }, pillText),
                ),
                h('p', { className: 'pf-settings-lede' }, '调整外观、互动开关与各场景台词；保存后立即生效并随当前 profile 保留。'),
              ),
            ),
            h('nav', { className: 'pf-settings-tabs', role: 'tablist', 'aria-label': '鲸娘设置分组' },
              h('button', {
                type: 'button',
                role: 'tab',
                'aria-selected': activeTab === 'general',
                className: `pf-settings-tab${activeTab === 'general' ? ' is-active' : ''}`,
                onClick: () => setActiveTab('general'),
              }, '外观与互动', h('span', { className: 'pf-settings-tab-count' }, `${enabledFeaturesCount}/${PIXEL_FISH_FEATURES.length}`)),
              h('button', {
                type: 'button',
                role: 'tab',
                'aria-selected': activeTab === 'actions',
                className: `pf-settings-tab${activeTab === 'actions' ? ' is-active' : ''}`,
                onClick: () => setActiveTab('actions'),
              }, '动作与主文案', h('span', { className: 'pf-settings-tab-count' }, customPrimaryCount > 0 ? `${enabledActionsCount} · 改${customPrimaryCount}` : `${enabledActionsCount}/${PIXEL_FISH_PRIMARY_ACTIONS.length}`)),
              h('button', {
                type: 'button',
                role: 'tab',
                'aria-selected': activeTab === 'dialogs',
                className: `pf-settings-tab${activeTab === 'dialogs' ? ' is-active' : ''}`,
                onClick: () => setActiveTab('dialogs'),
              }, '场景对白', h('span', { className: 'pf-settings-tab-count' }, customExtraCount > 0 ? `改${customExtraCount}/${extraItemsAll.length}` : `${extraItemsAll.length}`)),
              h('button', {
                type: 'button',
                role: 'tab',
                'aria-selected': activeTab === 'toolbox',
                className: `pf-settings-tab${activeTab === 'toolbox' ? ' is-active' : ''}`,
                onClick: () => setActiveTab('toolbox'),
              }, '百宝箱', h('span', { className: 'pf-settings-tab-count' }, `${unlockedDexCount}/${PIXEL_FISH_DEX_CATALOG.length}`)),
            ),
          ),
        ),
        h('div', { className: 'pf-settings-scroll' },
          h('div', { className: 'pf-settings-inner' },
            activeTab === 'general' ? h(React.Fragment, null,
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-appearance-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-settings-appearance-title', className: 'pf-settings-card-title' }, '外观与节奏'),
                  h('span', { className: 'pf-settings-card-subtitle' }, '左侧按真实像素比例预览'),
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
                        style: { '--pf-pct': sizePct },
                        'aria-label': '鲸娘大小（像素）',
                        onChange: (event) => updateDraft({ size: Number(event.target.value) }),
                      }),
                      h('span', { className: 'pf-settings-field-hint' }, `${PIXEL_FISH_SIZE_LIMIT.min}–${PIXEL_FISH_SIZE_LIMIT.max} px（默认 ${PIXEL_FISH_SIZE_LIMIT.fallback} px），调大后仍正常贴边与踩文字平台。`),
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
                        style: { '--pf-pct': scalePct },
                        'aria-label': '气泡停留时长倍率',
                        onChange: (event) => updateDraft({ bubbleScale: Number(event.target.value) }),
                      }),
                      h('span', { className: 'pf-settings-field-hint' }, `${PIXEL_FISH_BUBBLE_SCALE_LIMIT.min.toFixed(1)}–${PIXEL_FISH_BUBBLE_SCALE_LIMIT.max.toFixed(1)}× 倍率调节停留时间，不改变台词触发概率。`),
                    ),
                  ),
                ),
              ),
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-utility-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-settings-utility-title', className: 'pf-settings-card-title' }, '提醒、音效与老板键'),
                  h('span', { className: 'pf-settings-card-subtitle' }, '音效默认关闭，避免打扰办公环境'),
                ),
                h('div', { className: 'pf-settings-inline-row' },
                  h('div', { className: 'pf-settings-row-copy' },
                    h('div', { className: 'pf-settings-row-title' }, '8-bit 轻像素音效'),
                    h('p', { className: 'pf-settings-row-desc' }, '纯浏览器 Web Audio 合成极轻短音（戳泡泡、拍扁虫子、钓鱼、完工与审批提醒）。'),
                  ),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    rt ? h('button', { type: 'button', className: 'pf-settings-linkbtn', onClick: () => rt.playSampleSound() }, '试听') : null,
                    h(SettingsSwitch, {
                      checked: draft.soundEnabled,
                      label: '启用 8-bit 像素音效',
                      disabled: locked,
                      onChange: (next) => updateDraft({ soundEnabled: next }),
                    }),
                  ),
                ),
                h('div', { className: 'pf-settings-inline-row' },
                  h('div', { className: 'pf-settings-row-copy' },
                    h('div', { className: 'pf-settings-row-title' }, '后台切窗完工与审批提醒'),
                    h('p', { className: 'pf-settings-row-desc' }, '页面在后台时修改标签标题提醒，授权后可同步推送系统桌面通知。'),
                  ),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    notifPerm !== 'unsupported' ? h('button', {
                      type: 'button',
                      className: 'pf-settings-linkbtn',
                      disabled: notifPerm === 'granted',
                      onClick: requestDesktopNotification,
                    }, notifPerm === 'granted' ? '通知已授权' : '授权桌面通知') : null,
                    h(SettingsSwitch, {
                      checked: draft.bgNotifyEnabled,
                      label: '启用后台切窗提醒',
                      disabled: locked,
                      onChange: (next) => updateDraft({ bgNotifyEnabled: next }),
                    }),
                  ),
                ),
                h('div', { className: 'pf-settings-inline-row' },
                  h('div', { className: 'pf-settings-row-copy' },
                    h('div', { className: 'pf-settings-row-title' }, '久坐喝水举牌提醒'),
                    h('p', { className: 'pf-settings-row-desc' }, '按设定周期提醒起身喝水活动颈椎；设为关闭则不打扰。'),
                  ),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    h('select', {
                      className: 'pf-settings-select',
                      value: String(draft.waterReminderMins),
                      disabled: locked,
                      'aria-label': '久坐喝水提醒周期',
                      onChange: (event) => updateDraft({ waterReminderMins: normalizePixelFishWaterMins(event.target.value) }),
                    },
                      h('option', { value: '0' }, '关闭'),
                      h('option', { value: '30' }, '每 30 分钟'),
                      h('option', { value: '45' }, '每 45 分钟'),
                      h('option', { value: '60' }, '每 60 分钟'),
                      h('option', { value: '90' }, '每 90 分钟'),
                    ),
                  ),
                ),
                h('div', { className: 'pf-settings-inline-row' },
                  h('div', { className: 'pf-settings-row-copy' },
                    h('div', { className: 'pf-settings-row-title' }, '一键潜海隐身（老板键）'),
                    h('p', { className: 'pf-settings-row-desc' }, '录屏或共享屏幕时一键让鲸娘滑入底边隐身，暂停所有特效（需含 Alt/Ctrl/Meta，留空禁用）。'),
                  ),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    h('input', {
                      type: 'text',
                      className: 'pf-settings-input-sm',
                      value: draft.bossKey,
                      disabled: locked,
                      placeholder: 'Alt+Shift+P',
                      'aria-label': '潜海隐身老板键',
                      onChange: (event) => updateDraft({ bossKey: event.target.value }),
                    }),
                    rt ? h('button', {
                      type: 'button',
                      className: 'pf-settings-linkbtn',
                      onClick: () => {
                        const next = rt.toggleSubmerged();
                        setNotice({ kind: 'ok', text: next ? '鲸娘已潜海隐身，点击右下角小背鳍或再按老板键浮出。' : '鲸娘已浮出水面！' });
                      },
                    }, rt.isSubmerged() ? '浮出水面' : '测试潜海') : null,
                  ),
                ),
              ),
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-features-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-settings-features-title', className: 'pf-settings-card-title' }, '互动与特效'),
                  h('span', { className: 'pf-settings-card-subtitle' }, '不想被打扰时可仅保留安静陪伴'),
                ),
                ...featureBlocks,
              ),
              h('details', {
                className: 'pf-settings-card pf-settings-details',
                open: previewOpen,
                onToggle: (event) => setPreviewOpen(event.currentTarget.open),
              },
                h('summary', null,
                  h('span', null,
                    '动作与彩蛋试播台',
                    h('span', { className: 'pf-settings-summary-count' }, `${PIXEL_FISH_PREVIEW_ACTIONS.length} 项`),
                  ),
                ),
                h('div', { className: 'pf-settings-details-body' },
                  h('div', { className: 'pf-settings-preview-bar' },
                    h('p', { className: 'pf-settings-details-desc' }, autoCloseOnPreview ? '点击后自动收起设置（有未保存改动时改为置顶试播）。' : '试播时鲸娘和特效临时置顶浮在设置上方，可直接连点体验或拖拽她观看。'),
                    h('label', { className: 'pf-settings-preview-toggle' },
                      h('input', {
                        type: 'checkbox',
                        checked: autoCloseOnPreview,
                        onChange: (event) => {
                          const next = event.target.checked;
                          setAutoCloseOnPreview(next);
                          safeSetStorage('pf_preview_autoclose', next ? '1' : '0');
                        },
                      }),
                      '点击后收起设置',
                    ),
                  ),
                  h('div', { className: 'pf-settings-preview-grid' },
                    ...PIXEL_FISH_PREVIEW_ACTIONS.map((item) => h('button', {
                      key: item.id,
                      type: 'button',
                      className: 'pf-settings-preview-btn',
                      title: item.description,
                      disabled: typeof onPreview !== 'function',
                      onClick: () => {
                        if (typeof onPreview !== 'function') return;
                        if (autoCloseOnPreview && !dirty) {
                          document.body.classList.remove('pf-preview-front');
                          closeSettingsDialog();
                          window.setTimeout(() => { onPreview(item.id); }, 140);
                          return;
                        }
                        if (autoCloseOnPreview && dirty) {
                          document.body.classList.add('pf-preview-front');
                        }
                        const res = onPreview(item.id);
                        if (res && typeof res === 'object') {
                          const suffix = autoCloseOnPreview && dirty ? '（有未保存更改，已临时置顶试播）' : '';
                          setNotice({ kind: res.kind || (res.ok ? 'ok' : 'warn'), text: `${res.message}${suffix}` });
                        } else if (res) {
                          setNotice({ kind: 'ok', text: `已试播：${item.label}` });
                        } else {
                          setNotice({ kind: 'warn', text: `暂时无法试播「${item.label}」。` });
                        }
                      },
                    }, item.label)),
                  ),
                ),
              ),
            ) : null,
            activeTab === 'actions' ? h(React.Fragment, null, ...primaryEditors) : null,
            activeTab === 'dialogs' ? h(React.Fragment, null,
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-settings-persona-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-settings-persona-title', className: 'pf-settings-card-title' }, '人设文案预设与导入导出'),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    h('button', { type: 'button', className: 'pf-settings-linkbtn', onClick: handleExportMessages }, '导出 JSON'),
                    h('button', {
                      type: 'button',
                      className: 'pf-settings-linkbtn',
                      disabled: locked,
                      onClick: () => importInputRef.current && importInputRef.current.click(),
                    }, '导入 JSON'),
                    h('input', {
                      ref: importInputRef,
                      type: 'file',
                      accept: '.json,application/json',
                      style: { display: 'none' },
                      onChange: handleImportFile,
                    }),
                  ),
                ),
                h('div', { className: 'pf-persona-grid' },
                  ...PIXEL_FISH_PERSONA_LIST.map((preset) => h('button', {
                    key: preset.id,
                    type: 'button',
                    disabled: locked,
                    className: `pf-persona-card${draft.persona === preset.id ? ' is-selected' : ''}`,
                    onClick: () => updateDraft({ persona: preset.id }),
                  },
                    h('div', { className: 'pf-persona-title' },
                      preset.label,
                      draft.persona === preset.id ? h('span', { className: 'pf-settings-tag' }, '当前') : null,
                    ),
                    h('p', { className: 'pf-persona-desc' }, preset.description),
                  )),
                ),
              ),
              h('div', { className: 'pf-settings-toolbar' },
                h('input', {
                  type: 'search',
                  className: 'pf-settings-search',
                  placeholder: '搜索场景名或默认台词…',
                  value: searchQuery,
                  'aria-label': '搜索场景对白',
                  onChange: (event) => setSearchQuery(event.target.value),
                }),
                h('button', {
                  type: 'button',
                  className: `pf-settings-filter-btn${onlyCustom ? ' is-on' : ''}`,
                  onClick: () => setOnlyCustom((prev) => !prev),
                }, onlyCustom ? `仅已自定义（${customExtraCount}）` : '仅看已自定义'),
              ),
              ...(extraGroups.length > 0
                ? extraGroups
                : [h('div', { key: 'empty', className: 'pf-settings-card pf-settings-empty' }, '没有匹配的场景对白。')]),
            ) : null,
            activeTab === 'toolbox' ? h(React.Fragment, null,
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-toolbox-ledger-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-toolbox-ledger-title', className: 'pf-settings-card-title' }, '今日 AI 搬砖战报与心情'),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    moodSnapshot ? h('span', { className: 'pf-settings-tag', title: moodSnapshot.note }, `${moodSnapshot.icon} ${moodSnapshot.label} (${moodSnapshot.score >= 0 ? `+${moodSnapshot.score}` : moodSnapshot.score})`) : null,
                    rt ? h('button', {
                      type: 'button',
                      className: 'pf-settings-linkbtn',
                      onClick: () => {
                        const res = rt.announceLedger();
                        setNotice({ kind: 'ok', text: res && res.message ? res.message : '已口播今日战报。' });
                      },
                    }, '让鲸娘播报') : null,
                    rt ? h('button', {
                      type: 'button',
                      className: 'pf-settings-linkbtn',
                      onClick: () => {
                        rt.resetLedger();
                        setNotice({ kind: 'info', text: '已清空今日搬砖记录。' });
                      },
                    }, '清空今日') : null,
                  ),
                ),
                h('div', { className: 'pf-stat-grid' },
                  h('div', { className: 'pf-stat-box' },
                    h('div', { className: 'pf-stat-num' }, ledgerSummary ? `${ledgerSummary.rounds} 轮` : '0 轮'),
                    h('div', { className: 'pf-stat-label' }, `累计耗时 ${formatSettingDur(ledgerSummary ? ledgerSummary.elapsedSec : 0)}`),
                  ),
                  h('div', { className: 'pf-stat-box' },
                    h('div', { className: 'pf-stat-num' }, `${formatSettingTokens(ledgerSummary ? ledgerSummary.tokens : 0)} tok`),
                    h('div', { className: 'pf-stat-label' }, ledgerSummary && ledgerSummary.avgCacheHit !== null ? `平均命中 ${ledgerSummary.avgCacheHit}%` : '暂无缓存命中数据'),
                  ),
                  h('div', { className: 'pf-stat-box' },
                    h('div', { className: 'pf-stat-num' }, ledgerSummary ? `${ledgerSummary.bugsSquished} 只` : '0 只'),
                    h('div', { className: 'pf-stat-label' }, `摸头 ${ledgerSummary ? ledgerSummary.pats : 0} 次`),
                  ),
                  h('div', { className: 'pf-stat-box' },
                    h('div', { className: 'pf-stat-num' }, ledgerSummary ? `${ledgerSummary.fishCaught} 次` : '0 次'),
                    h('div', { className: 'pf-stat-label' }, `额度消耗 ${ledgerSummary ? ledgerSummary.quotaSpentPct : 0}%`),
                  ),
                ),
                moodSnapshot ? h('p', { className: 'pf-settings-details-desc' }, `当前心情：${moodSnapshot.note}`) : null,
              ),
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-toolbox-wellness-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-toolbox-wellness-title', className: 'pf-settings-card-title' }, '🍅 25 分钟番茄钟 & 📌 常驻迷你便签'),
                  h('span', { className: 'pf-settings-card-subtitle' }, '本地即时生效，无需点保存'),
                ),
                h('div', { className: 'pf-settings-inline-row' },
                  h('div', { className: 'pf-settings-row-copy' },
                    h('div', { className: 'pf-settings-row-title' },
                      pomoState.phase === 'focus'
                        ? `专注倒计时进行中（剩余 ${formatSettingDur(pomoState.remainingSec)}）`
                        : (pomoState.phase === 'break'
                          ? `休息倒计时进行中（剩余 ${formatSettingDur(pomoState.remainingSec)}）`
                          : '25 分钟专注 + 5 分钟休息番茄钟'),
                    ),
                    h('p', { className: 'pf-settings-row-desc' }, '启动后仅在鲸娘头顶显示极简微角标，到点举牌提醒休息。'),
                  ),
                  h('div', { className: 'pf-settings-inline-ctrl' },
                    h('button', {
                      type: 'button',
                      className: `pf-settings-btn${pomoState.phase === 'idle' ? ' pf-settings-btn-primary' : ''}`,
                      disabled: !rt,
                      onClick: () => {
                        if (!rt) return;
                        const res = rt.togglePomodoro();
                        if (res && res.message) setNotice({ kind: 'ok', text: res.message });
                      },
                    }, pomoState.phase === 'idle' ? '启动番茄钟' : '停止番茄钟'),
                  ),
                ),
                h('div', { style: { marginTop: '12px' } },
                  h('div', { className: 'pf-note-form' },
                    h('input', {
                      type: 'text',
                      className: 'pf-settings-search',
                      maxLength: PIXEL_FISH_USER_NOTE_MAX_CHARS,
                      value: newNoteText,
                      placeholder: '写一条短备忘让鲸娘贴在输入框旁（最多 4 条，每条 40 字）…',
                      onChange: (event) => setNewNoteText(event.target.value),
                      onKeyDown: (event) => {
                        if (event.key === 'Enter' && rt) {
                          const res = rt.addUserNote(newNoteText);
                          if (res.ok) {
                            setNewNoteText('');
                            setNotice({ kind: 'ok', text: '鲸娘已把便签贴好啦！' });
                          }
                        }
                      },
                    }),
                    h('button', {
                      type: 'button',
                      className: 'pf-settings-btn pf-settings-btn-primary',
                      disabled: !rt || !newNoteText.trim(),
                      onClick: () => {
                        if (!rt) return;
                        const res = rt.addUserNote(newNoteText);
                        if (res.ok) {
                          setNewNoteText('');
                          setNotice({ kind: 'ok', text: '鲸娘已把便签贴好啦！' });
                        }
                      },
                    }, '贴上便签'),
                  ),
                  userNotes.length > 0 ? h('div', { className: 'pf-note-list' },
                    ...userNotes.map((note) => h('div', { key: note.id, className: 'pf-note-row' },
                      h('span', null, `📌 ${note.text}`),
                      h('button', {
                        type: 'button',
                        className: 'pf-settings-linkbtn',
                        onClick: () => rt && rt.removeUserNote(note.id),
                      }, '撕掉'),
                    )),
                  ) : h('p', { className: 'pf-settings-details-desc' }, '暂无常驻便签；也可以在未挂起时双击右侧章鱼挂钩快捷贴便签。'),
                ),
              ),
              h('section', { className: 'pf-settings-card', 'aria-labelledby': 'pf-toolbox-dex-title' },
                h('div', { className: 'pf-settings-card-head' },
                  h('h3', { id: 'pf-toolbox-dex-title', className: 'pf-settings-card-title' }, '🎣 深海钓鱼战利品图鉴'),
                  h('span', { className: 'pf-settings-card-subtitle' }, `已解锁 ${unlockedDexCount} / ${PIXEL_FISH_DEX_CATALOG.length}`),
                ),
                h('div', { className: 'pf-dex-grid' },
                  ...PIXEL_FISH_DEX_CATALOG.map((item) => {
                    const cnt = fishingDex[item.id] || 0;
                    const lockedItem = cnt <= 0;
                    return h('div', {
                      key: item.id,
                      className: `pf-dex-item${lockedItem ? ' is-locked' : ''}${!lockedItem && item.rarity === 'legend' ? ' is-legend' : ''}`,
                    },
                      h('span', { className: 'pf-dex-icon' }, lockedItem ? '?' : item.icon),
                      h('div', { className: 'pf-dex-info' },
                        h('div', { className: 'pf-dex-name' }, lockedItem ? '未解锁' : item.name),
                        h('div', { className: 'pf-dex-meta' }, lockedItem ? `${item.rarityLabel} · 钓鱼解锁` : `${item.rarityLabel} · ×${cnt}`),
                      ),
                    );
                  }),
                ),
              ),
            ) : null,
          ),
        ),
        h('footer', { className: 'pf-settings-savebar' },
          h('div', { className: 'pf-settings-savebar-inner' },
            h('div', { className: `pf-settings-status is-${statusKind}`, role: 'status', 'aria-live': 'polite' }, statusText),
            h('div', { className: 'pf-settings-actions' },
              dirty ? h('button', { type: 'button', className: 'pf-settings-btn', disabled: saving, onClick: discardChanges }, '放弃更改') : null,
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
