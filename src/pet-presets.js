// 本文件由 scripts/build.mjs 内联进 client.js，与模板共享作用域。
// 存放：四套人设对白预设包、深海钓鱼全图鉴定义、漂流瓶签文库、文案包 JSON 导入导出工具。

const PIXEL_FISH_PERSONA_LIST = Object.freeze([
  {
    id: 'tsundere',
    label: '毒舌傲娇女仆',
    description: '出厂默认性格：嘴硬心软、爱吐槽你的代码和摸鱼节奏。',
    messages: Object.freeze({}),
  },
  {
    id: 'chill',
    label: '佛系摸鱼搭子',
    description: '温柔松弛、劝喝水劝下班，绝不给你制造焦虑。',
    messages: Object.freeze({
      typing: ['慢慢敲，不急不急～', '代码总会写完的，先喝口水', '我陪你一起慢慢磨', '稳稳推进中，别绷太紧'],
      thinking: ['卡住了就放空五秒吧', '灵光一闪通常在摸鱼之后', '先深呼吸，再看看思路', '这题不急，咱慢慢琢磨'],
      inspect: ['来一起顺顺这段逻辑～', '放大镜就位，慢慢看', '别慌，问题总会露头的'],
      reading: ['边翻文档边听歌最舒服了', '慢慢看，吸收比速度重要', '读累了记得眨眨眼呀'],
      coffee: ['续杯热拿铁，歇一口气～', '摸鱼五分钟，效率翻两倍', '伸个懒腰再继续吧'],
      celebrate: ['搞定啦，辛苦辛苦！', '顺利收工，奖励自己歇会儿～', '今天也是超棒的一步！'],
      walk: ['在屏幕上慢慢散个步～', '海风很舒服，我也遛个弯', '随便逛逛，不打扰你啦'],
      error: ['哎呀出了点小状况，深呼吸慢慢查', '报错而已啦，咱一条条顺'],
      wrapDone: ['收工咯，去接杯水活动下吧～', '这轮挺顺利的，歇一会儿'],
      wrapLong: ['大任务辛苦啦！快站起来扭扭脖子', '坚持跑完真厉害，摸摸鱼放松下'],
      usageAlert: ['额度有点紧张咯，记得悠着点用～', '上下文挺长了，抽空 /compact 减减负吧'],
      greetingMorning: ['早安呀，今天也要轻松写代码～', '新的一天，先倒杯水慢慢热身'],
      greetingLunch: ['午饭时间到，先填饱肚子再干活！', '别饿着写代码呀，去吃饭吧～'],
      greetingNight: ['很晚啦，收个尾早点休息吧', '夜深了，明天再接着写也来得及'],
      fishing: ['甩一竿发发呆～', '钓不钓得到无所谓，享受过程嘛'],
      pout: ['轻一点戳嘛，有点晕～', '呜，别把我甩太猛啦'],
      soothe: ['嘿嘿，摸摸头就好啦～', '没事没事，继续陪你'],
    }),
  },
  {
    id: 'reviewer',
    label: '硬核 Code Reviewer',
    description: '专业审稿语气：时刻提醒边界条件、单测、类型安全与技术债。',
    messages: Object.freeze({
      typing: ['注意函数圈复杂度，别写太长', '边界条件和空值处理别漏了', '这个命名还能再清晰一点', '记得保持单一职责'],
      thinking: ['这里是否存在隐式状态耦合？', '先确认根因，别急着打补丁', '排查一下并发和重入风险', '再核对一遍契约与返回值'],
      inspect: ['逐行审查变更 diff 中…', '检查潜在内存泄漏与事件未解绑', '核对异常分支和降级路径'],
      reading: ['先读完整上下文再下结论', '对照规范与类型定义核验中', '确认调用链和副作用范围'],
      coffee: ['LGTM 前先冷静三秒喝口咖啡', '重构前先确保有回归验证'],
      celebrate: ['变更干净，LGTM！', '验收通过，零回归风险', '这轮实现清晰克制，合并吧'],
      walk: ['巡检模块边界与依赖方向中', '例行代码健康度巡逻'],
      error: ['捕获异常！先看原始堆栈再改', '测试或命令失败，请定位最小复现'],
      wrapDone: ['本轮结束，建议顺手核对 git diff', '执行完成，别忘了跑一轮检查'],
      wrapLong: ['长任务已收尾，建议立即审查改动面', '完整跑通，可以准备提交说明了'],
      usageAlert: ['上下文过长会稀释注意力，建议立即 /compact', '套餐余量告急，请精简检索范围'],
      greetingMorning: ['早安，今天目标：零回归、少返工', '开工前先看一眼 git status'],
      greetingLunch: ['中场休整，吃完再继续 review', '大脑需要补充血糖以维持判断力'],
      greetingNight: ['深夜提交高发低级失误，谨慎合并', '疲劳状态容易漏掉边界条件，早点休息'],
      fishing: ['从依赖海里捞点隐藏技术债', '试试看能钓出什么陈年 TODO'],
      pout: ['请勿在审稿期间干扰评审员', '操作过激，已记入评审备注'],
      soothe: ['撤回一条 Nit，继续工作', '好吧，这条先标 Resolved'],
    }),
  },
  {
    id: 'minimal',
    label: '极简拟声安静版',
    description: '只输出极短符号与拟声词，存在感克制、高度省眼。',
    messages: Object.freeze({
      typing: ['哒哒哒…', '⌨️', '…'],
      thinking: ['嗯…', '？', '💭'],
      inspect: ['盯…', '🔍'],
      reading: ['翻页…', '📖'],
      coffee: ['咕嘟…', '☕'],
      celebrate: ['✓', '✨', '好耶'],
      walk: ['踱步…', '· · ·'],
      clickReaction: ['唔？', '嗯？', '✨'],
      pokeHead: ['唔！', '💢'],
      pokeTail: ['呀！', '💦'],
      pout: ['哼…', '💢'],
      soothe: ['嗯…', '💗'],
      bubbleJokes: ['…', '咕噜', '🫧'],
      error: ['❗', '嘶…'],
      wrapDone: ['✓', '收工'],
      wrapLong: ['✓ 🏆', '久等'],
      usageAlert: ['⚠️ 额度', '🗜️ /compact'],
      fishing: ['🎣', '…'],
      bugHunt: ['啪！', '🐛×'],
      dizzy: ['💫', '晕…'],
      revive: ['✨', '醒了'],
      sunglasses: ['😎', '✓'],
    }),
  },
]);

const PIXEL_FISH_PERSONA_IDS = new Set(PIXEL_FISH_PERSONA_LIST.map((p) => p.id));

function normalizePixelFishPersona(value) {
  return typeof value === 'string' && PIXEL_FISH_PERSONA_IDS.has(value) ? value : 'tsundere';
}

function getPixelFishPersonaPreset(personaId) {
  const id = normalizePixelFishPersona(personaId);
  return PIXEL_FISH_PERSONA_LIST.find((item) => item.id === id) || PIXEL_FISH_PERSONA_LIST[0];
}

// ── 深海钓鱼稀有战利品（纯轻量 SVG，零额外图片资源） ──
const PIXEL_FISH_RARE_CATCHES = Object.freeze([
  {
    id: 'tuna_can',
    name: '深海金枪鱼罐头',
    rarity: 'common',
    rarityLabel: '常见',
    weight: 24,
    bubble: '🎣 钓到一罐深海金枪鱼罐头！今晚加餐',
    particles: ['🥫', '✨'],
    clickable: false,
    svg: '<svg viewBox="0 0 34 26" fill="none"><ellipse cx="17" cy="19" rx="12" ry="4.5" fill="#94a3b8" stroke="#334155" stroke-width="1.2"/><rect x="5" y="9" width="24" height="10" fill="#cbd5e1" stroke="#334155" stroke-width="1.2"/><rect x="5.6" y="11.5" width="22.8" height="5" fill="#38bdf8" opacity="0.82"/><ellipse cx="17" cy="9" rx="12" ry="4.5" fill="#e2e8f0" stroke="#334155" stroke-width="1.2"/><circle cx="17" cy="9" r="2.2" fill="#f8fafc" stroke="#64748b" stroke-width="1"/><path d="M12 14h10" stroke="#0f172a" stroke-width="1.2" stroke-linecap="round"/></svg>',
  },
  {
    id: 'missing_semi',
    name: '失踪的分号 ;',
    rarity: 'rare',
    rarityLabel: '稀有',
    weight: 20,
    bubble: '🎣 抓到了！原来你编译报错丢的那个分号躲在海底！',
    particles: ['✨', '💦'],
    clickable: false,
    svg: '<svg viewBox="0 0 32 32" fill="none"><rect x="4" y="4" width="24" height="24" rx="7" fill="#1e293b" stroke="#60a5fa" stroke-width="1.5"/><circle cx="16" cy="11.5" r="2.6" fill="#38bdf8"/><path d="M16 17.5a2.6 2.6 0 1 1 0 5.2c0 2.1-1.3 3.6-3.2 4.3" stroke="#38bdf8" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>',
  },
  {
    id: 'todo_bottle',
    name: '祖传 TODO 漂流瓶',
    rarity: 'rare',
    rarityLabel: '稀有',
    weight: 22,
    bubble: '🎣 捞到一只祖传 TODO 漂流瓶！点它拆开看今日签文',
    particles: ['🍾', '✨'],
    clickable: true,
    svg: '<svg viewBox="0 0 34 30" fill="none"><path d="M13 5h8v4l4.5 5.5A6 6 0 0 1 27 18.4V23a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3v-4.6a6 6 0 0 1 1.5-3.9L13 9V5Z" fill="rgba(125,211,252,0.45)" stroke="#0284c7" stroke-width="1.4"/><rect x="13.5" y="2.5" width="7" height="3.2" rx="1" fill="#b45309"/><rect x="11.5" y="14.5" width="11" height="8" rx="1.2" fill="#fef3c7" stroke="#d97706" stroke-width="0.9"/><path d="M13.5 17.5h7M13.5 20h5" stroke="#92400e" stroke-width="1.1" stroke-linecap="round"/></svg>',
  },
  {
    id: 'anchor_404',
    name: '404 沉船锚',
    rarity: 'rare',
    rarityLabel: '稀有',
    weight: 14,
    bubble: '🎣 钓上一只刻着 404 的沉船锚，看来页面真找不到了',
    particles: ['⚓', '💦'],
    clickable: false,
    svg: '<svg viewBox="0 0 32 32" fill="none"><circle cx="16" cy="7" r="3" stroke="#64748b" stroke-width="2"/><path d="M16 10v16M10 14h12M7 19c1.2 4.8 4.6 7 9 7s7.8-2.2 9-7" stroke="#475569" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 20.5L7 18.5l2.2 1.2M26.5 20.5L25 18.5l-2.2 1.2" stroke="#475569" stroke-width="1.6" stroke-linecap="round"/></svg>',
  },
  {
    id: 'keycap',
    name: '机械键盘 Esc 键帽',
    rarity: 'rare',
    rarityLabel: '稀有',
    weight: 14,
    bubble: '🎣 谁的 Esc 键帽掉进深海了？按烂了吧',
    particles: ['⌨️', '✨'],
    clickable: false,
    svg: '<svg viewBox="0 0 34 30" fill="none"><rect x="3" y="4" width="28" height="22" rx="5" fill="#334155" stroke="#0f172a" stroke-width="1.4"/><rect x="6" y="6" width="22" height="15" rx="3" fill="#f43f5e"/><text x="17" y="16" text-anchor="middle" fill="#fff" font-size="7.5" font-weight="700" font-family="ui-monospace,monospace">ESC</text></svg>',
  },
  {
    id: 'golden_fish',
    name: '传说·黄金小鱼干',
    rarity: 'legend',
    rarityLabel: '传说',
    weight: 6,
    bubble: '✨ 欧皇附体！！居然钓到了传说级黄金小鱼干！！',
    particles: ['🌟', '🐟', '✨', '🎉'],
    clickable: false,
    spawnsToy: true,
    svg: '<svg viewBox="0 0 36 24" fill="none"><path d="M8 12c4-6 13-7 19-2l5-4v12l-5-4c-6 5-15 4-19-2Z" fill="#facc15" stroke="#b45309" stroke-width="1.4" stroke-linejoin="round"/><circle cx="13" cy="11" r="1.5" fill="#78350f"/><path d="M18 9.5c1.5 1.8 1.5 3.4 0 5M21.5 9.8c1.2 1.5 1.2 3 0 4.4" stroke="#d97706" stroke-width="1.1" stroke-linecap="round"/></svg>',
  },
]);

const PIXEL_FISH_DEX_CATALOG = Object.freeze([
  { id: 'prop_fish', name: '小鱼干', icon: '🐟', rarity: 'common', rarityLabel: '常见' },
  { id: 'prop_starfish', name: '深海海星', icon: '⭐', rarity: 'common', rarityLabel: '常见' },
  { id: 'slipper', name: '海草破拖鞋', icon: '🩴', rarity: 'common', rarityLabel: '常见' },
  { id: 'crawl_bug', name: '逃逸小甲虫', icon: '🐛', rarity: 'common', rarityLabel: '常见' },
  { id: 'tuna_can', name: '金枪鱼罐头', icon: '🥫', rarity: 'common', rarityLabel: '常见' },
  { id: 'missing_semi', name: '失踪的分号', icon: ';', rarity: 'rare', rarityLabel: '稀有' },
  { id: 'todo_bottle', name: 'TODO 漂流瓶', icon: '🍾', rarity: 'rare', rarityLabel: '稀有' },
  { id: 'anchor_404', name: '404 沉船锚', icon: '⚓', rarity: 'rare', rarityLabel: '稀有' },
  { id: 'keycap', name: 'Esc 键帽', icon: '⌨️', rarity: 'rare', rarityLabel: '稀有' },
  { id: 'golden_fish', name: '黄金小鱼干', icon: '🌟', rarity: 'legend', rarityLabel: '传说' },
]);

const PIXEL_FISH_DEX_IDS = new Set(PIXEL_FISH_DEX_CATALOG.map((item) => item.id));

const PIXEL_FISH_FORTUNE_SLIPS = Object.freeze([
  '【大吉】今日宜：一次构建全绿；忌：随手删掉“看起来没用”的注释。',
  '【上吉】今日宜：先写最小复现再改代码；忌：周五 17:50 顺手重构。',
  '【中吉】今日宜：按时 /compact 保持清醒；忌：把三件事塞进同一个 PR。',
  '【小吉】今日宜：多喝两杯温水；忌：盲信“我本地明明是好的”。',
  '【大吉】今日运势：祖传 Bug 将在加完第一条日志后自动现形。',
  '【上吉】今日宜：提交前看一眼 git diff；忌：直接 --force 覆盖远程。',
  '【中吉】今日运势：缓存命中率走高，套餐余量稳如深海暗流。',
  '【小吉】今日宜：把 200 行函数拆成三段；忌：起名叫 temp2_final_new。',
  '【特签】漂流瓶里只有一行字：TODO(2023): 等有空了再优雅重写。',
  '【特签】瓶中秘籍：遇到玄学报错，先查环境变量与文件路径大小写。',
  '【大吉】今日宜：写完立刻写条清楚的提交说明；忌：提交信息只写 fix。',
  '【中吉】今日宜：摸鲸娘三次攒欧气；忌：连续忽略三个 TypeScript 警告。',
  '【小吉】今日运势：少熬半小时夜，明天少修两小时低级拼写错。',
  '【上吉】今日宜：先复查入参边界；忌：把异常吞进空 catch 块。',
  '【中吉】瓶中信：别怕删掉无用代码，Git 历史会替你兜底。',
  '【大吉】今日宜：午休十五分钟；忌：一边开会一边盲改线上配置。',
  '【小吉】今日运势：报错日志里第 3 行藏着真正答案。',
  '【特签】深海占卜：今天摸鱼 10 分钟，回来灵光一闪秒解难题。',
]);

function pickRareCatchItem() {
  let total = 0;
  for (const item of PIXEL_FISH_RARE_CATCHES) total += item.weight;
  let roll = Math.random() * total;
  for (const item of PIXEL_FISH_RARE_CATCHES) {
    roll -= item.weight;
    if (roll <= 0) return item;
  }
  return PIXEL_FISH_RARE_CATCHES[0];
}

function buildPixelFishMessagesExport(persona, messages) {
  return JSON.stringify({
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    persona: normalizePixelFishPersona(persona),
    messages: messages && typeof messages === 'object' ? messages : {},
  }, null, 2);
}

function parsePixelFishMessagesImport(rawText, allowedKeys, maxLineChars) {
  if (typeof rawText !== 'string' || rawText.length === 0) {
    return { ok: false, error: '导入文件为空。' };
  }
  if (rawText.length > 262144) {
    return { ok: false, error: '文件超过 256 KB 限制，已拒绝导入。' };
  }
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'JSON 解析失败，请确认文件格式完整。' };
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '文件内容必须是 JSON 对象。' };
  }
  const sourceMessages = parsed.messages && typeof parsed.messages === 'object' && !Array.isArray(parsed.messages)
    ? parsed.messages
    : parsed;
  const keySet = new Set(allowedKeys);
  const messages = {};
  let importedGroups = 0;
  for (const [key, val] of Object.entries(sourceMessages)) {
    if (!keySet.has(key) || !Array.isArray(val)) continue;
    const cleaned = [];
    for (const item of val) {
      if (typeof item !== 'string') continue;
      const line = Array.from(item.trim()).slice(0, maxLineChars).join('');
      if (line) cleaned.push(line);
    }
    if (cleaned.length > 0) {
      messages[key] = cleaned;
      importedGroups += 1;
    }
  }
  const persona = typeof parsed.persona === 'string' && PIXEL_FISH_PERSONA_IDS.has(parsed.persona)
    ? parsed.persona
    : null;
  if (importedGroups === 0 && persona === null) {
    return { ok: false, error: '未在文件中找到有效的鲸娘文案分组或人设配置。' };
  }
  return { ok: true, persona, messages, importedGroups };
}
