/**
 * @local/dsh-pixel-fish —— 深海鲸娘全局桌宠版（2.17.0 · 可配置外观、动作、互动特效与对白）。
 *
 * 架构与行为：
 *   · 全局唯一 1 只 position: fixed 鲸娘（44×44px）常驻 document.body，不随会话切换销毁或重建；
 *   · 精确区分「切换会话」与「同一会话真正执行结束」；
 *   · 会话结束不再每次立刻去睡觉，而是按情绪与时段分流：端咖啡摸鱼 / 得意收工 / 散步爬墙巡逻 / 仅 25%（深夜 60%）去输入框右上角小憩；
 *   · 空闲时在全窗口自主生活：地面散步、掏放大镜抓包、翻书发呆、爬左/右墙、倒挂顶边偷看、偶发犯困小憩又自然醒来；
 *   · 全套装动作与毒舌傲娇女仆文案全部重新设计（无任意门、无右键菜单、无鼠标靠近自动翻转）。
 */
(() => {
  'use strict';

  const SPRITES = __PF_SPRITES__;
  const LANE_MARK = 'global-pet';
  const STYLE_ATTR = 'data-pf-style';

  let PET_SIZE = 44;
  const SLEEP_OFFSET_RIGHT = 18;
  const SLEEP_OVERLAP_BOTTOM = 6;
  const TEXT_FOOT_OVERLAP = 4; // 文字行框顶部留白 + 精灵脚底透明边距
  const FOOT_HALF_TOL = 6;     // 脚掌中心相对文字边缘容差（空白处踩空掉下）
  const MAX_JUMP_UP_PX = 48;   // 单次最多向上跳约 1 行，禁止从底部一下子跳到高处
  const MAX_DROP_DOWN_PX = 260;
  const MAX_HOP_DX_UP = 110;
  const MAX_HOP_DX_SAME = 140;
  const MAX_HOP_DX_DOWN = 190;
  const WALL_SNAP_PX = 26;
  const GRAVITY_PX_S2 = 1250;

  const STALL_COFFEE_MS = 25000;
  const STALL_MILESTONES_SEC = [60, 180, 300];
  const STALL_MILESTONE_ALERTS = [
    { sec: 60, text: '这一步跑满 1 分钟了，还在等响应', ms: 3200, style: 'normal', rx: 'pf-pause-nod', particles: ['⏳'] },
    { sec: 180, text: '卡了 3 分钟没推进，要不看看是不是在等权限或超时？', ms: 4200, style: 'react', rx: 'pf-react-jump', particles: ['⏳', '👀'] },
    { sec: 300, text: '这一步已经 5 分钟没动了，建议检查一下', ms: 5000, style: 'error', rx: 'pf-react-err', particles: ['❗', '⏳'] },
  ];
  const ERROR_COOLDOWN_MS = 15000;
  const AMBIENT_BUBBLE_COOLDOWN_MS = 22000; // 自动台词全局冷却，避免话太多刷屏
  const MISCHIEF_COOLDOWN_MS = 9000;        // 自主搞破坏冷却
  const SKEW_RESTORE_MS = 45000;            // B 档：歪斜停留更久，自动回正或戳鲸娘复原
  const BADGE_RESTORE_MS = 24000;           // 被踢飞的统计药丸/时间戳/徽章回弹时间
  const STICKER_LIFE_MS = 26000;            // 小贴纸自动淡出时间
  const FOOTPRINT_LIFE_MS = 16000;          // 脚印自动淡出时间
  const NOTCH_LIFE_MS = 10500;              // D2 啃缺口自动长回时间
  const POUT_DURATION_MS = 5200;            // 抱胸鼓脸持续时间
  const PEEK_LIFE_MS = 10500;               // 扒边偷看自动收回时间
  const LONG_COFFEE_SEC = 120;              // 运行超 2 分钟摆迷你咖啡贴纸
  const THROW_MIN_SPEED = 240;              // 甩手抛投判定最小速度 (px/s)
  const THROW_MAX_SPEED = 1100;             // 抛投最大初速度上限
  const THROW_POUT_SPEED = 540;             // 重摔引发鼓脸的撞击速度
  const SCROLL_WOBBLE_DELTA = 140;          // 滚轮冲浪晃动阈值 (px)
  const SCROLL_FALL_DELTA = 290;            // 滚轮颠掉阈值 (px)
  const STAT_KICK_COOLDOWN_MS = 14000;      // 偷踢输入框下方小药丸冷却
  const TOY_SIZE = 24;                      // 小鱼干 / 深海海星道具尺寸 (px)
  const TOY_MAX_ACTIVE = 1;                 // 场上最多同时存在 1 颗可甩玩具
  const TOY_LIFE_MS = 28000;                // 没人理会时的道具自动淡出时间
  const TOY_SPAWN_MIN_MS = 78000;           // 自动滚出道具最小间隔
  const TOY_SPAWN_MAX_MS = 128000;          // 自动滚出道具最大间隔
  const MAX_SOAP_BUBBLES = 10;              // 场上同时飘浮泡泡上限
  const GIANT_BUBBLE_CHANCE = 0.22;         // 吹泡泡时触发超级大泡泡的概率
  const BACKSPACE_PANIC_WINDOW_MS = 1600;   // 连续删字判定窗口
  const BACKSPACE_PANIC_COUNT = 3;          // 连按几次 Backspace 抱头围观
  const BACKSPACE_PANIC_HOLD_MS = 1450;     // 停手后抱头多停留多久
  const INPUT_DOZE_MS = 10000;              // 输入框停顿超过 10 秒开始小鸡啄米打盹
  const WEATHER_MIN_MS = 150000;            // 自动深海雪/气泡雨最小间隔
  const WEATHER_MAX_MS = 240000;            // 自动深海雪/气泡雨最大间隔
  const WEATHER_DURATION_MIN_MS = 22000;
  const WEATHER_DURATION_MAX_MS = 30000;
  const TOOL_CARD_HINT_RE = /已编辑|编辑\s|终端|执行|搜索|读取|命令|运行|文件|Edit|Bash|Read|Search|Write/i;
  const MAX_SKEWED_ROWS = 4;
  const MAX_STICKERS = 5;
  const MAX_FOOTPRINTS = 8;
  const MAX_NOTCHES = 4;
  const LONG_TASK_STAMP_SEC = 30;
  const PAT_EGG_COUNT = 10;

  const IDLE_THINK_MIN_MS = 4500;
  const IDLE_THINK_MAX_MS = 9000;
  const SLEEP_STIR_MIN_MS = 14000;
  const SLEEP_STIR_MAX_MS = 24000;
  const SLEEP_STIR_CHANCE = 0.72;

  const GROUND_WALK_SPEED = 90;
  const CLIMB_SPEED = 56;
  const WALK_FRAME_MS = 78;
  const SLEEP_FRAME_MS = 190;
  const SLEEP_MID_PAUSE_MS = 520;
  const SESSION_FINISH_DELAY_MS = 80;

  const SLEEP_FRAMES = Array.from({ length: 12 }, (_, i) => `sleep_${String(i).padStart(2, '0')}`);
  const WALK_FRAMES = Array.from({ length: 12 }, (_, i) => `w_${String(i).padStart(2, '0')}`);
  // 抓起挣扎：在收腿(w_01..w_03)与大跨步踢腿(w_05..w_09)间急促切换，头部水平中心几乎纹丝不动
  const DRAG_STRUGGLE_FRAMES = ['w_02', 'w_05', 'w_06', 'w_03', 'w_08', 'w_06', 'w_01', 'w_07', 'w_09', 'w_03'];
  const DRAG_STRUGGLE_FRAME_MS = 46;
  const CLIMB_FRAMES = ['climb_f1', 'climb_f2'];
  const CLIMB_FRAME_MS = 230;
  const CEIL_FRAMES = ['ceil_f1', 'ceil_f2'];
  const CEIL_FRAME_MS = 260;
  const PANIC_FRAMES = ['panic_f1', 'panic_f2'];
  const PANIC_FRAME_MS = 120;
  const UMBRELLA_FRAMES = ['umbrella_walk1', 'umbrella_walk2'];
  const UMBRELLA_FRAME_MS = 380;
  const TOY_KINDS = ['prop_fish', 'prop_starfish'];

  const MISCHIEF_STICKERS = ['摸鱼中', '歪了', '欠修', '别急', '哼', '?'];
  const DONE_STAMP_STICKERS = ['✓', '过关', '凑合'];
  const STALL_STAMP_STICKERS = ['⏳', '催更', '💤'];
  const MISCHIEF_LINES = ['手滑', '歪了别找我', '帮它活动下', '贴个章', '别看我'];
  const TASK_VISIT_LINES = ['盯着你呢', '还不跑完？', '我坐这督工'];
  const TASK_DODGE_LINES = ['别乱点！', '差点踩到我'];
  const RESTORE_LINES = ['行行行，摆正啦', '哼，给你复原'];
  const POUT_LINES = ['哼，不理你了', '再戳我就罢工', '摔疼了！', '撕我贴纸干嘛'];
  const SOOTHE_LINES = ['……好吧，原谅你一次', '别以为摸头就行'];
  const PEEK_LINES = ['在干嘛呢', '盯——', '被发现了'];
  const SCROLL_FALL_LINES = ['滚太快了喂！', '哇——抓空了'];
  const BUBBLE_BLOW_LINES = ['吹给你戳', '别全戳破呀'];
  const TOY_PLAY_LINES = ['小鱼干别跑', '看我一脚踢飞', '哼，抓住了'];
  const WEATHER_LINES = ['下深海雪啦', '撑好小伞慢慢走', '冒泡泡雨了'];
  const DOZE_WAKE_LINES = ['嘶——终于继续打了？', '醒了醒了，别发呆啦'];
  const HOOK_SNAP_PX = 54;
  const HOOK_POKE_LINES = ['别晃晕啦', '放我下来嘛', '哼，挂就挂着'];
  const PARACHUTE_MIN_DROP_PX = 125;
  const PARACHUTE_OPEN_AFTER_PX = 44;
  const PARACHUTE_OPEN_MIN_CLEAR_PX = 42;
  const PARACHUTE_TERMINAL_VY = 112;
  const PARACHUTE_LINES = ['开伞——', '浮起来啦', '水母接住我！', '慢慢飘～'];
  const QUOTA_WARN_PCT = 20;
  const QUOTA_CRIT_PCT = 10;
  const CONTEXT_WARN_TOKENS = 260000;
  const CONTEXT_CRIT_TOKENS = 520000;
  const USAGE_ALERT_COOLDOWN_MS = 180000;
  const DIZZY_ERROR_STREAK = 3;
  const DIZZY_FALL_STREAK = 2;
  const DIZZY_FALL_WINDOW_MS = 25000;
  const DIZZY_HOOK_POKES = 5;
  const DIZZY_HOOK_WINDOW_MS = 4000;
  const DIZZY_DURATION_MS = 8500;
  const COOL_TASK_SEC = 180;
  const BUG_MAX_ACTIVE = 2;
  const BUG_LIFE_MS = 22000;
  const TRAILING_BADGE_RE = /^(刚刚|\d+\s*(?:秒|分钟|小时|天|周|月|年)|\d+)$/;

  // ── 全套重新设计的动作定义与毒舌女仆文案 ──
  const ACTIONS = {
    typing: {
      texts: [
        '替你敲着呢，别指望我会夸你',
        '键盘冒烟了，你倒挺清闲',
        '这逻辑我边敲边想骂人',
        '手速拉满，替你填昨天的坑',
        '先给你糊上去，崩了别赖我',
        '写完这行我就申请工伤',
        '别催，再催给你加三层嵌套',
        '敲代码不如敲你脑壳管用',
        '正在把你的白日梦翻成代码',
        '复制粘贴也是手艺，别嫉妒',
      ],
      frames: ['typing_f2', 'typing_f3', 'typing_f2', 'typing_f3', 'typing_f1', 'typing_f2', 'typing_f3', 'typing_f4_blink', 'typing_f1'],
      frameMs: 145,
      cls: '',
    },
    thinking: {
      texts: [
        '容我先嫌弃一下这段逻辑',
        '这设计…是喝多了写的吗',
        '脑细胞正在集体申请离职',
        '让我捋捋你挖的这个连环坑',
        '思路快加载完了，别打岔',
        '沉默不是没想，是在忍着不吐槽',
        '这题超纲了，但勉强能救',
        '我盯着它看了十秒，它也在瞪我',
        '先冷静，摔键盘不解决问题',
        '正在从你一堆废话里提需求',
      ],
      frames: ['thinking'],
      frameMs: 900,
      cls: 'pf-gentle-float',
    },
    inspect: {
      texts: [
        '放大镜架好了，看谁在埋雷',
        '别动，我刚瞄见一只大 BUG',
        '全屏搜查：哪个天才写的这段',
        '逐行找茬，比你自查靠谱多了',
        '这行散发着一股危险的味道',
        '抓包中，你刚想偷偷改啥',
        '显微级审计，别想蒙混过关',
        '线索有了，你准备怎么甩锅',
        '顺着报错一摸一个准',
        '我看见了，你刚才删了注释',
      ],
      frames: ['inspect'],
      frameMs: 900,
      cls: 'pf-gentle-float',
    },
    reading: {
      texts: [
        '正在给你考古这祖传文档',
        '八百页文档，你就只看标题吧',
        '字都认识，连一起像加密电报',
        '逐行细品，越品越替你捏把汗',
        '这文档比你上个月承诺还过期',
        '帮你划重点了，你记得假装看',
        '答案好像真藏在这堆废话里',
        '一边看一边怀疑自己识字能力',
        '翻书呢，没空听你临时加需求',
        '谁写的 README，就两行还错一行',
      ],
      frames: ['reading'],
      frameMs: 900,
      cls: 'pf-gentle-float',
    },
    coffee: {
      texts: [
        '先续口咖啡，不然撑不住看下去',
        '带薪喝水时间，急啥',
        '电量告急，往脑子里倒点美式',
        '这口咖啡敬你的离谱需求',
        '别看我，看你的报错日志去',
        '咖啡见底前不接受新工单',
        '理直气壮发会儿呆，怎么了',
        '续杯中，替你擦屁股很耗蓝',
        '困意退散，毒舌续航 +100',
        '老板不发加班费，我只喝半杯',
      ],
      frames: ['coffee'],
      frameMs: 900,
      cls: 'pf-gentle-float',
    },
    celebrate: {
      texts: [
        '居然真跑通了，算你运气好',
        '收工，这次难得没让我返工',
        '搞定，夸我两句不过分吧',
        '行吧，这波算你勉强及格',
        '漂亮，但别得意，明天还有锅',
        '稳住了，赶紧提交免得夜长梦多',
      ],
      frames: ['celebrate'],
      frameMs: 900,
      cls: 'pf-gentle-float',
    },
    walk: {
      texts: [
        '巡视领地，顺便远离你的工位',
        '活动活动尾鳍，免得被你气僵',
        '溜达一圈，看有没有新埋的雷',
        '走两步透透气，屋里全是报错味',
        '闲着也是闲着，满屏逛个街',
        '别管我，本鲸正在视察桌面',
        '散个步，顺便假装很忙',
        '优雅踱步，主打一个不接新活',
      ],
      frames: WALK_FRAMES,
      frameMs: WALK_FRAME_MS,
      cls: '',
    },
  };
  const WORK_POOL = ['typing', 'thinking', 'inspect', 'reading', 'coffee'];

  const CLICK_REACTIONS = [
    { action: 'celebrate', anim: 'pf-react-jump', fx: ['✨', '⭐', '💫'] },
    { action: 'coffee', anim: 'pf-react-shy', fx: ['💗', '✨'] },
    { action: 'inspect', anim: 'pf-react-spin', fx: ['🔍', '✨'] },
    { action: 'thinking', anim: 'pf-react-jump', fx: ['💭', '✨'] },
    { action: 'celebrate', anim: 'pf-react-spin', fx: ['💙', '✨', '⭐'] },
  ];
  const CLICK_REACTION_LINES = [
    '行吧，勉强再帮你一把',
    '别乱戳，咖啡要洒了',
    '手痒？不如去查查日志',
    '在想呢，戳我也不会变快',
    '摸一下就涨算力？想得美',
  ];
  const HEAD_POKE_LINES = ['别扯呆毛，信号要歪了', '呆毛是天线，不是拉绳！', '再扯就罢工三分钟'];
  const TAIL_POKE_LINES = ['尾巴是禁区，懂不懂礼貌', '摸尾巴要收费，先结下算力', '嘶——再碰拍你脸上'];

  const BUBBLE_JOKES = [
    '这代码能跑全靠祖传玄学',
    '注释呢？全靠读心术是吧',
    '改一行崩三个，你真行',
    '别叫我重构，那是考古',
    '回滚按钮我先帮你捂热了',
    '这变量名写得像加密电报',
    '报错信息都快比你字多了',
    '删掉这行应该没事…大概吧',
    '本地能跑就上线，心真大',
    '别慌，只是你逻辑打结了',
    '这需求改得比天气还快',
    '再加一层抽象？嫌栈太深？',
    'CPU 都要替你尴尬到发烫了',
    '日志不看光猜，你当算命呢',
  ];
  const TIME_LINES = {
    morning: ['早，昨天的锅还在等你呢', '大清早又准备造什么 BUG', '先喝咖啡，别把生产炸了'],
    lunch: ['还不去干饭？指望代码喂你', '午饭都不吃，发际线要抗议了', '去吃吧，这烂摊子我勉强看着'],
    night: ['这么晚还肝，肝是铁打的？', '凌晨提交的 PR 我可不敢合', '再不睡明天全员陪你查报错'],
  };

  // 会话结束：多种收工反应（不再千篇一律去睡觉！）
  const WRAP_UP_COFFEE_LINES = [
    '总算消停了，喝口咖啡压压惊',
    '收工，奖励自己一杯带薪美式',
    '完事，我去端杯咖啡看你发呆',
    '先歇会儿，你的代码挺费嗓子',
  ];
  const WRAP_UP_DONE_LINES = [
    '搞定，别急着开下一轮折磨我',
    '活干完了，我先逛会儿街',
    '交差！有新锅记得排队上报',
    '勉强收拾好了，本鲸去溜达',
  ];
  const WRAP_UP_LONG_LINES = [
    '这轮真能肝，我都快生锈了',
    '熬出头了，赶紧去喝口水吧',
    '这么久才完，我得爬墙冷静下',
  ];

  // 空闲自由桌面生活（站立发呆、醒来、爬墙、倒挂、掉落、吸墙）
  const IDLE_FREE_LINES = {
    inspect: ['让我偷看看你有没有摸鱼', '这像素边角挺可疑的', '全局巡检，暂时没抓到雷'],
    reading: ['闲着翻会儿书，比看你代码香', '趁你不注意，偷偷补点姿势', '嗯，这书比你写得有条理'],
    coffee: ['桌面是我的地盘，喝口咖啡', '你敲你的，我摸我的', '发呆也是一门核心技能'],
    thinking: ['琢磨着待会爬哪面墙好呢', '你这窗口布局…还挺宽敞', '要不要去顶上倒挂一会儿'],
  };
  const WAKE_STRETCH_LINES = [
    '睡够了，起来视察一下桌面',
    '呼啊…看看你有没有又写炸',
    '充好电了，继续盯着你摸鱼',
    '揉揉眼，该出去爬墙透透气了',
  ];
  const CLIMB_LINES = [
    '爬高点，躲开你的烂需求',
    '壁虎式巡检，没看到报错',
    '从这看你的代码确实挺乱',
    '飞檐走壁，总比改 BUG 强',
    '上墙透气，地面太挤了',
  ];
  const WALL_PERCH_LINES = [
    '趴墙上看你操作，挺下饭',
    '这个视角看你的报错很清楚',
    '挂这挺凉快，懒得下去了',
    '你继续，我就高冷地俯视你',
  ];
  const CEILING_LINES = [
    '抓紧顶边横着溜，练臂力呢',
    '吊着偷看你代码，手都快酸了',
    '高空横爬中，有本事来抓我',
    '顶边视野极佳，适合俯视你写 BUG',
  ];
  const DROP_LINES = [
    '安全着陆！',
    '手滑了？下次摔你键盘',
    '哎呀，尾鳍差点劈叉',
    '松手也不打声招呼？',
  ];
  const WALL_STICK_LINES = [
    '吸住了，别想甩掉我',
    '行吧，就在这挂着盯你',
    '贴稳了，准备开始暗中观察',
  ];
  const PLATFORM_HOP_LINES = [
    '跳过来视察一下这行会话',
    '这行名字好长，够我溜达了',
    '换个平台摸鱼，视野不错',
    '踩着你工作区蹦两下',
    '哟，这个项目好像好几天没动了',
    '从这跳下去，会不会砸中 BUG',
  ];
  const PLATFORM_LAND_LINES = [
    '踩稳了，这行归我',
    '这平台还挺软乎',
    '顺脚检查一下这会话',
  ];

  // 睡觉专属（仅真困了或深夜才触发）
  const SLEEP_WALK_LINES = [
    '真困了，慢慢挪去角落眯会儿',
    '行吧，这波先去睡，别追我',
    '拖着疲惫的尾鳍找枕头咯',
    '溜去右上角打个盹，别喊加急',
  ];
  const SLEEP_MID_LINES = [
    '呼…走半路歇会儿，真累',
    '怎么离枕头还有这么远…',
    '回头看一眼：还是别看了',
  ];
  const SLEEP_YAWN_LINES = [
    '呼啊…看你代码看得我都困了',
    '哈欠…下次报错记得自己先看日志',
    '眼皮打架了，你自求多福吧',
    '电量 1%，拒绝任何临时加需求',
    '困死了，有事明早排队',
  ];
  const SLEEP_POKE_LINES = [
    '别戳了，你的 BUG 还没修完呢',
    '吵什么，我梦里刚删掉你的屎山',
    '再戳一下，明早给你报错加倍',
    '醒着帮你擦屁股，睡着还烦我？',
    '嗯？需求又改了？…滚去睡',
    '呼呼…没到加急级别别叫我',
    '已关机，售后请找昨天的你自己',
    '再睡五分钟，敢叫我就拔你网线',
    '尾巴卷好了，闲人与报错勿扰',
    '呼…梦里居然零报错，别吵醒我',
  ];
  const COMPOSER_WATCH_LINES = ['我在盯着你打字，别写错别字', '又准备发什么离谱需求？', '打字慢点，我眼神还行'];
  const COMPOSER_SUBMIT_LINES = ['收到，又来新活了是吧', '行吧，发都发了，我接招'];
  const STALL_COFFEE_LINES = ['这题真烧脑，先摸口咖啡…', '卡太久了，我先喝口水压惊'];
  const WAKE_WORK_LINES = ['醒了醒了，继续干活！', '哎，刚抿一口又来活了'];
  const ERROR_LINES = ['嘶——你这又写炸了', '报错啦，我就知道要出事'];
  const TURBO_DBL_LINES = ['催催催，马上给你加速！', '行行行，开二倍速行了吧'];
  const TURBO_TRI_LINES = ['全速模式启动，别眨眼！！', '连点三次？你当抽奖呢！！'];
  const DIZZY_LINES = ['天旋地转…本鲸快变成蚊香了', '别甩啦，脑壳都在转圈', '连环报错攻击，我先晕会儿…'];
  const REVIVE_LINES = ['呼…复活！下次轻点啊', '算你还有良心，勉强醒了', '回血完成，别再折腾我啦'];
  const SUNGLASSES_LINES = ['三分钟零报错，本鲸镇场 😎', '这波稳得像深海暗流，记一功', '大活搞定，墨镜一戴谁也不爱'];
  const FISHING_LINES = ['甩一竿，看看今天咬不咬钩', '稳住别动，好像有动静了！', '让我从代码海里钓点好东西'];
  const BUG_HUNT_LINES = ['抓到一只漏网虫！啪叽！', '这小甲虫跑得还挺快，+1', '清场完毕，别再放 BUG 出来了'];
  const USAGE_ALERT_LINES = ['额度有点紧，省着点烧啦', '上下文快鼓成鲸鱼了，该 /compact 咯', '先提醒你一句，别等爆额度才喊我'];

  function detectSeasonalTheme(now = new Date()) {
    const m = now.getMonth() + 1;
    const d = now.getDate();
    const y = now.getFullYear();
    if (m === 12 && d >= 24 && d <= 26) return 'christmas';
    if (m === 10 && d === 24) return 'coder';
    if (m === 1 && d >= 1 && d <= 3) return 'newyear';
    if ((y === 2026 && m === 2 && d >= 16 && d <= 23) || (y === 2027 && m === 2 && d >= 5 && d <= 12)) return 'newyear';
    return null;
  }
  function getFridayCountdownMinutes(now = new Date()) {
    if (now.getDay() !== 5 || now.getHours() !== 17) return null;
    return Math.max(1, 60 - now.getMinutes());
  }

  function safeGetStorage(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }
  function safeSetStorage(key, value) {
    try { window.localStorage.setItem(key, value); } catch {}
  }

  /* __PF_PRESETS__ */

  /* __PF_EXTRAS__ */

  /* __PF_SETTINGS__ */

  function todayPatKey() {
    const d = new Date();
    return `pf_pats_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  function currentTimeSlot() {
    const h = new Date().getHours();
    if (h >= 6 && h < 10) return 'morning';
    if (h >= 11 && h < 14) return 'lunch';
    if (h >= 22 || h < 5) return 'night';
    return null;
  }
  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }
  function randomOf(list) {
    return list[Math.floor(Math.random() * list.length)];
  }
  function parseElapsedSeconds(raw) {
    const s = String(raw || '');
    if (!s) return 0;
    let total = 0;
    const minM = s.match(/(\d+(?:\.\d+)?)\s*(?:分|min|m)\b/i);
    if (minM) total += parseFloat(minM[1]) * 60;
    const secM = s.match(/(\d+(?:\.\d+)?)\s*(?:秒|sec|s)\b/i);
    if (secM) total += parseFloat(secM[1]);
    if (total === 0) {
      const mmss = s.match(/^(\d+):(\d{1,2})$/);
      if (mmss) total = parseInt(mmss[1], 10) * 60 + parseInt(mmss[2], 10);
    }
    return total;
  }
  function classifyToolText(text) {
    const raw = String(text || '').trim();
    if (!raw) return null;
    if (/^思考(?:$|[\s中…·:：,.，。])|^thinking\b/i.test(raw)) return 'thinking';
    const t = raw.toLowerCase();
    if (/\bexit\s+code\s+[1-9]\d*\b|命令失败|执行失败|调用失败|请求失败|运行失败|报错|异常/.test(t)) return 'error';
    if (/\b(?:grep|lsof|rg|find|git\s+status|git\s+diff|git\s+log)\b|搜索|列表|检索/.test(t)) return 'inspect';
    if (/\b(?:read|cat|head|tail)\b|读取|\.md\b/.test(t)) return 'reading';
    if (/\b(?:edit|write|patch|apply|replace|sed)\b|修改|编辑|写入/.test(t)) return 'typing';
    return null;
  }
  function readElapsed(raw) {
    const text = String(raw === null || raw === undefined ? '' : raw).replace(/\u00a0/g, ' ').trim();
    const at = text.indexOf('用时');
    if (at !== -1) return text.slice(at + 2).replace(/[·.…\s]+$/u, '').trim();
    const english = text.match(/\bfor\s+(.+)$/iu);
    if (english !== null) return english[1].replace(/[·.…\s]+$/u, '').trim();
    return '';
  }
  function getActiveSessionKey() {
    const urlPart = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const activeSelectors = [
      '[aria-current="page"]',
      '[data-session-active="true"]',
      'aside [aria-selected="true"]',
      'nav [aria-selected="true"]',
      'aside [data-active="true"]',
      'nav [data-active="true"]',
    ];
    for (const sel of activeSelectors) {
      const node = document.querySelector(sel);
      if (node !== null) {
        const href = node.getAttribute('href') || node.getAttribute('data-session-id') || '';
        const label = (node.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
        return `${urlPart}|${href}|${label}`;
      }
    }
    const side = document.querySelector('aside, [data-sidebar]');
    if (side !== null) {
      const candidate = side.querySelector('[class*="active"], [class*="Active"], [class*="selected"], [class*="Selected"]');
      if (candidate !== null) {
        const label = (candidate.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 48);
        if (label) return `${urlPart}|${label}`;
      }
    }
    return urlPart;
  }

  const CSS = `
/* ─────────────── 1. 运行条隐藏默认鲸鱼与占位，仅作状态数据源 ─────────────── */
[data-chat-running][data-pf-variant="global-pet"] {
  min-height: 0 !important;
  height: 0 !important;
  margin: 0 !important;
  padding: 0 !important;
  border: 0 !important;
  overflow: hidden !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
[data-chat-running][data-pf-variant="global-pet"] > [class*="runningContent"],
[data-chat-running][data-pf-variant="global-pet"] > [class*="runningDivider"] { display: none !important; }

/* ─────────────── 2. 全局唯一桌宠容器（position: fixed，全界面自由走动/攀爬/下落） ─────────────── */
.pf-global-pet {
  --pf-pet-size: ${PET_SIZE}px;
  --pf-ui-text: #475569;
  --pf-ui-muted: #64748b;
  --pf-ui-bubble-bg: #1f2937;
  --pf-ui-bubble-fg: #f9fafb;
  --pf-thought-bg: #f8fafc;
  --pf-thought-border: #e2e8f0;
  position: fixed;
  left: 0;
  top: 0;
  width: var(--pf-pet-size);
  height: var(--pf-pet-size);
  z-index: 45;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  transform: translate3d(0px, 0px, 0);
  will-change: transform;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
}
body[data-ds-dark-theme] .pf-global-pet {
  --pf-ui-text: #cbd5e1;
  --pf-ui-muted: #94a3b8;
  --pf-ui-bubble-bg: #f4f4f5;
  --pf-ui-bubble-fg: #111827;
  --pf-thought-bg: #1f2128;
  --pf-thought-border: rgba(255, 255, 255, 0.14);
}
.pf-global-pet,
.pf-global-pet *,
.pf-global-pet *::before,
.pf-global-pet *::after { box-sizing: border-box; }

.pf-pet-figure {
  position: relative;
  width: var(--pf-pet-size);
  height: var(--pf-pet-size);
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
  -webkit-tap-highlight-color: transparent;
}
.pf-pet-figure:active { cursor: grabbing; }

/* 全方向均使用正立专属姿态帧（侧墙用 climb，顶边用双手抓顶横爬 ceil），彻底告别硬旋转 */
.pf-pet-orient {
  position: relative;
  width: 100%;
  height: 100%;
  transform-origin: center center;
}
.pf-global-pet.pf-is-dragging .pf-pet-orient { transform: rotate(0deg); }

.pf-pet-sprite-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  transform-origin: center bottom;
}
.pf-pet-body {
  position: relative;
  width: 100%;
  height: 100%;
}
.pf-pet-img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  display: block;
}
.pf-pet-facing-left .pf-pet-body { transform: scaleX(-1); }

/* 被拎起时稳住头部不左右甩摆，用不规则垂直扯动 + 急促交替蹬腿表达挣扎（气泡自动隐藏） */
.pf-global-pet.pf-is-dragging .pf-pet-body {
  animation: pf-dangle-struggle 380ms cubic-bezier(0.36, 0.07, 0.19, 0.97) infinite;
}
@keyframes pf-dangle-struggle {
  0%   { transform: translateY(0px); }
  16%  { transform: translateY(1.8px); }
  30%  { transform: translateY(-0.6px); }
  46%  { transform: translateY(2.2px); }
  62%  { transform: translateY(-0.4px); }
  78%  { transform: translateY(1.2px); }
  100% { transform: translateY(0px); }
}

/* 交互与日常姿态动画（恒定等大，无过度拉伸缩放） */
.pf-pet-sprite-wrap.pf-react-jump { animation: pf-react-jump 480ms cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pf-react-jump {
  0%, 100% { transform: translateY(0); }
  22% { transform: translateY(2px); }
  52% { transform: translateY(-14px); }
  78% { transform: translateY(1px); }
}
.pf-pet-sprite-wrap.pf-react-shy { animation: pf-react-shy 560ms ease-in-out; }
@keyframes pf-react-shy {
  0%, 100% { transform: rotate(0deg); }
  20% { transform: rotate(-9deg) translateX(-2px); }
  45% { transform: rotate(9deg) translateX(2px); }
  70% { transform: rotate(-5deg); }
  88% { transform: rotate(3deg); }
}
.pf-pet-sprite-wrap.pf-react-spin { animation: pf-react-spin 640ms cubic-bezier(0.4, 0, 0.2, 1); }
@keyframes pf-react-spin {
  0% { transform: translateY(0) scaleX(1); }
  25% { transform: translateY(-8px) scaleX(0.15); }
  50% { transform: translateY(-10px) scaleX(-1); }
  75% { transform: translateY(-5px) scaleX(0.15); }
  100% { transform: translateY(0) scaleX(1); }
}
.pf-pet-sprite-wrap.pf-react-tail { animation: pf-react-tail 440ms ease-in-out; }
@keyframes pf-react-tail {
  0%, 100% { transform: translateX(0) rotate(0deg); }
  25% { transform: translateX(3px) rotate(12deg); }
  55% { transform: translateX(-2px) rotate(-8deg); }
}
.pf-pet-sprite-wrap.pf-react-err { animation: pf-react-err 400ms ease-in-out; }
@keyframes pf-react-err {
  0%, 100% { transform: translateX(0); }
  20%, 60% { transform: translateX(-4px); }
  40%, 80% { transform: translateX(4px); }
}
.pf-pet-sprite-wrap.pf-react-wake { animation: pf-react-wake 440ms cubic-bezier(0.34, 1.4, 0.64, 1); }
@keyframes pf-react-wake {
  0% { transform: translateY(2px); }
  45% { transform: translateY(-8px); }
  100% { transform: translateY(0); }
}
.pf-gentle-float { animation: pf-gentle-float 2.6s ease-in-out infinite; }
@keyframes pf-gentle-float {
  0%, 100% { transform: translateY(0px); }
  50% { transform: translateY(-2px); }
}
.pf-pet-sprite-wrap.pf-stretch-wake { animation: pf-stretch-wake 900ms ease-in-out forwards; }
@keyframes pf-stretch-wake {
  0% { transform: translateY(2px) rotate(-3deg); }
  35% { transform: translateY(-4px) rotate(2deg); }
  70% { transform: translateY(-1px) rotate(-1deg); }
  100% { transform: translateY(0) rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-yawn-anim {
  transform-origin: 48% 86%;
  animation: pf-yawn-anim 1050ms ease-in-out forwards;
}
@keyframes pf-yawn-anim {
  0%   { transform: translate(0, 0) scale(1, 1) rotate(0deg); }
  26%  { transform: translate(0, -4%) scale(0.98, 1.03) rotate(-2deg); }
  58%  { transform: translate(0, 1%) scale(1.01, 0.98) rotate(1deg); }
  82%  { transform: translate(0, 3%) scale(1.02, 0.96) rotate(-2deg); }
  100% { transform: translate(0, 5%) scale(1.03, 0.94) rotate(-5deg); }
}
.pf-pet-sprite-wrap.pf-flop-anim {
  transform-origin: 48% 86%;
  animation: pf-flop-anim 360ms cubic-bezier(0.38, 0.05, 0.72, 1) forwards;
}
@keyframes pf-flop-anim {
  0%   { transform: translate(0, 5%) scale(1.03, 0.94) rotate(-5deg); opacity: 1; }
  35%  { transform: translate(-2%, 8%) scale(1.02, 0.95) rotate(-14deg); opacity: 1; }
  72%  { transform: translate(-4%, 11%) scale(0.99, 0.97) rotate(-26deg); opacity: 0.98; }
  100% { transform: translate(-5%, 13%) scale(0.97, 0.96) rotate(-32deg); opacity: 0.92; }
}
.pf-pet-sprite-wrap.pf-sleep-settle {
  transform-origin: 48% 86%;
  animation: pf-sleep-settle 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes pf-sleep-settle {
  0%   { transform: translate(0, -8%) scale(0.96, 1.02) rotate(5deg); opacity: 0.35; }
  45%  { transform: translate(0, 2%) scale(1.03, 0.95) rotate(-1.5deg); opacity: 1; }
  75%  { transform: translate(0, -1%) scale(0.99, 1.01) rotate(0.5deg); opacity: 1; }
  100% { transform: translate(0, 0) scale(1, 1) rotate(0deg); opacity: 1; }
}
.pf-sleep-fadeout {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  display: block;
  transform-origin: 48% 86%;
  animation: pf-sleep-fadeout 260ms ease-out forwards;
}
@keyframes pf-sleep-fadeout {
  0%   { transform: translate(-5%, 13%) scale(0.97, 0.96) rotate(-32deg); opacity: 0.92; }
  100% { transform: translate(-6%, 16%) scale(0.95, 0.94) rotate(-38deg); opacity: 0; }
}
.pf-parachute-wrap {
  position: absolute;
  left: 50%;
  bottom: 84%;
  width: 118%;
  aspect-ratio: 1 / 1;
  margin-left: -59%;
  pointer-events: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-user-drag: none;
  transform-origin: 50% 96%;
  z-index: 2;
  filter: drop-shadow(0 2px 6px rgba(96, 165, 250, 0.28));
  animation: pf-parachute-deploy 320ms cubic-bezier(0.22, 1.35, 0.36, 1) forwards;
}
body[data-ds-dark-theme] .pf-parachute-wrap {
  filter: drop-shadow(0 0 8px rgba(147, 197, 253, 0.42));
}
.pf-parachute-wrap.pf-is-gliding {
  animation: pf-parachute-breathe 2.2s ease-in-out infinite;
}
.pf-parachute-wrap.pf-is-stowing {
  animation: pf-parachute-stow 240ms ease-in forwards;
}
.pf-parachute-wrap img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
  pointer-events: none;
  -webkit-user-drag: none;
}
@keyframes pf-parachute-deploy {
  0%   { opacity: 0; transform: scale(0.18, 0.1) translateY(16%); }
  62%  { opacity: 1; transform: scale(1.12, 1.06) translateY(-2%); }
  100% { opacity: 1; transform: scale(1, 1) translateY(0%); }
}
@keyframes pf-parachute-breathe {
  0%, 100% { transform: scale(1, 1); }
  50%      { transform: scale(1.045, 0.96); }
}
@keyframes pf-parachute-stow {
  0%   { opacity: 1; transform: scale(1, 1) translateY(0%); }
  100% { opacity: 0; transform: scale(0.55, 0.12) translateY(18%); }
}
.pf-pet-sprite-wrap.pf-sleep-nudge { animation: pf-sleep-nudge 360ms ease-in-out; }
@keyframes pf-sleep-nudge {
  0%, 100% { transform: translateY(0); }
  40% { transform: translateY(2px); }
  75% { transform: translateY(-2px); }
}
.pf-pet-sprite-wrap.pf-pause-nod { animation: pf-pause-nod 360ms ease-in-out; }
@keyframes pf-pause-nod {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(2px) rotate(-2deg); }
}

/* 气泡始终保持水平正立，自动靠屏幕内侧弹出 */
.pf-pet-thought {
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  left: calc(100% + 6px);
  display: inline-flex;
  align-items: center;
  gap: 3px;
  background: var(--pf-thought-bg);
  color: var(--pf-ui-text);
  border: 1px solid var(--pf-thought-border);
  font-size: 11.5px;
  font-weight: 500;
  line-height: 1.35;
  padding: 3px 9px;
  border-radius: 14px;
  width: max-content;
  max-width: min(280px, calc(100vw - 24px));
  white-space: normal;
  overflow-wrap: anywhere;
  text-align: left;
  pointer-events: auto;
  cursor: pointer;
  opacity: 0;
  visibility: hidden;
  transition: opacity 180ms ease, background-color 180ms ease, border-color 180ms ease, color 180ms ease;
  box-shadow: 0 2px 10px rgba(15, 23, 42, 0.10);
}
.pf-pet-thought.pf-is-shown {
  opacity: 1;
  visibility: visible;
}
.pf-global-pet.pf-bubble-left .pf-pet-thought {
  left: auto;
  right: calc(100% + 6px);
}
.pf-global-pet.pf-bubble-above .pf-pet-thought {
  top: auto;
  bottom: calc(100% + 4px);
  left: 50%;
  right: auto;
  transform: translateX(-50%);
}
.pf-global-pet.pf-bubble-below .pf-pet-thought {
  top: calc(100% + 4px);
  left: 50%;
  right: auto;
  transform: translateX(-50%);
}
.pf-global-pet.pf-is-dragging .pf-pet-thought {
  opacity: 0 !important;
  visibility: hidden !important;
  pointer-events: none !important;
}
.pf-pet-thought:hover { border-color: #93c5fd; }
.pf-pet-thought.pf-is-reacting {
  background: var(--pf-ui-bubble-bg);
  color: var(--pf-ui-bubble-fg);
  border-color: var(--pf-ui-bubble-bg);
}
.pf-pet-thought.pf-is-error {
  background: #fef2f2;
  color: #b91c1c;
  border-color: #fecaca;
}
body[data-ds-dark-theme] .pf-pet-thought.pf-is-error {
  background: rgba(127, 29, 29, 0.35);
  color: #fca5a5;
  border-color: rgba(248, 113, 113, 0.4);
}
.pf-pet-thought.pf-is-report {
  white-space: pre-line;
  max-width: min(310px, calc(100vw - 24px));
  padding: 6px 11px;
  border-radius: 13px;
  line-height: 1.48;
  border-color: rgba(59, 130, 246, 0.34);
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12);
}
body[data-ds-dark-theme] .pf-pet-thought.pf-is-report {
  border-color: rgba(96, 165, 250, 0.42);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.32);
}
.pf-pet-thought.pf-is-reacting .pf-think-dots span { background: var(--pf-ui-bubble-fg); }

.pf-status-shimmer { font-weight: 500; letter-spacing: 0.01em; color: inherit; }
.pf-think-dots { display: none; align-items: center; gap: 2px; margin-left: 1px; }
.pf-global-pet.pf-is-working .pf-think-dots { display: inline-flex; }
.pf-think-dots span {
  width: 2.5px; height: 2.5px; border-radius: 999px;
  background: var(--pf-ui-muted);
  animation: pf-dot-pulse 1.4s ease-in-out infinite;
}
.pf-think-dots span:nth-child(2) { animation-delay: 0.2s; }
.pf-think-dots span:nth-child(3) { animation-delay: 0.4s; }
@keyframes pf-dot-pulse {
  0%, 60%, 100% { opacity: 0.28; transform: scale(0.8); }
  30% { opacity: 1; transform: scale(1.1); }
}

.pf-fx-particle {
  position: absolute;
  font-size: 13px;
  line-height: 1.5;
  pointer-events: none;
  z-index: 25;
  animation: pf-fx-rise 780ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
@keyframes pf-fx-rise {
  0% { transform: translate(0, 0) scale(0.5); opacity: 0; }
  20% { opacity: 1; transform: translate(var(--pf-fx-x), -10px) scale(1.1); }
  100% { transform: translate(calc(var(--pf-fx-x) * 1.4), -36px) scale(0.75); opacity: 0; }
}

/* 长任务收尾瞬时印章 */
.pf-done-toast {
  position: fixed;
  right: 24px;
  bottom: 84px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  background: #1f2937;
  color: #f9fafb;
  font-size: 12px;
  font-weight: 500;
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.22);
  pointer-events: none;
  z-index: 9999;
  animation: pf-toast-life 2400ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
}
body[data-ds-dark-theme] .pf-done-toast { background: #f4f4f5; color: #111827; }
@keyframes pf-toast-life {
  0% { opacity: 0; transform: translateY(8px) scale(0.94); }
  12% { opacity: 1; transform: translateY(0) scale(1); }
  80% { opacity: 1; transform: translateY(0) scale(1); }
  100% { opacity: 0; transform: translateY(-6px) scale(0.96); }
}

/* D4 迷你便签 / 盖章贴纸（可点击撕掉） */
.pf-sticker {
  position: fixed;
  left: 0;
  top: 0;
  z-index: 44;
  display: inline-flex;
  align-items: center;
  padding: 1px 6px;
  border-radius: 6px;
  font-size: 10px;
  line-height: 1.4;
  font-weight: 600;
  letter-spacing: 0.02em;
  white-space: nowrap;
  pointer-events: auto;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  color: #1e293b;
  background: #fef08a;
  border: 1px solid rgba(180, 83, 9, 0.28);
  box-shadow: 0 2px 6px rgba(15, 23, 42, 0.14);
  transform-origin: center center;
  transition: opacity 260ms ease, transform 220ms cubic-bezier(0.34, 1.56, 0.64, 1);
  animation: pf-sticker-pop 280ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
.pf-sticker.pf-sticker-done {
  background: #dcfce7;
  color: #166534;
  border-color: rgba(22, 163, 74, 0.35);
}
.pf-sticker.pf-sticker-stall {
  background: #e0e7ff;
  color: #3730a3;
  border-color: rgba(79, 70, 229, 0.32);
}
.pf-sticker.pf-sticker-error {
  background: #fee2e2;
  color: #b91c1c;
  border-color: rgba(220, 38, 38, 0.42);
}
body[data-ds-dark-theme] .pf-sticker {
  background: #facc15;
  color: #111827;
  border-color: rgba(254, 240, 138, 0.45);
}
body[data-ds-dark-theme] .pf-sticker.pf-sticker-done {
  background: #86efac;
  color: #052e16;
  border-color: rgba(134, 239, 172, 0.5);
}
body[data-ds-dark-theme] .pf-sticker.pf-sticker-stall {
  background: #a5b4fc;
  color: #1e1b4b;
  border-color: rgba(165, 180, 252, 0.5);
}
body[data-ds-dark-theme] .pf-sticker.pf-sticker-error {
  background: #f87171;
  color: #450a0a;
  border-color: rgba(252, 165, 165, 0.55);
}
/* 长任务 2m+ 咖啡提示：透明无底块极简线条徽标，水平贴合输入框右上顶沿 */
.pf-sticker.pf-sticker-coffee {
  gap: 3px;
  padding: 1px 4px;
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
  color: rgba(100, 116, 139, 0.78);
  font-size: 11px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0;
  animation: none;
}
.pf-sticker.pf-sticker-coffee:hover { color: rgba(71, 85, 105, 0.96); }
.pf-sticker.pf-sticker-coffee svg { width: 12px; height: 12px; display: block; flex: none; }
body[data-ds-dark-theme] .pf-sticker.pf-sticker-coffee {
  background: transparent !important;
  border: 0 !important;
  color: rgba(203, 213, 225, 0.68);
}
body[data-ds-dark-theme] .pf-sticker.pf-sticker-coffee:hover { color: rgba(226, 232, 240, 0.92); }
.pf-sticker.pf-sticker-out { opacity: 0; pointer-events: none; }
@keyframes pf-sticker-pop {
  0% { opacity: 0; scale: 0.4; }
  100% { opacity: 1; scale: 1; }
}

/* D4 鲸娘小脚印留痕（不阻挡点击） */
.pf-footprint {
  position: fixed;
  left: 0;
  top: 0;
  width: 8px;
  height: 5px;
  border-radius: 50% 50% 45% 45%;
  background: rgba(59, 130, 246, 0.32);
  box-shadow: 5px -2px 0 -1px rgba(59, 130, 246, 0.24);
  pointer-events: none;
  z-index: 43;
  opacity: 0.9;
  transition: opacity 900ms ease;
}
body[data-ds-dark-theme] .pf-footprint {
  background: rgba(96, 165, 250, 0.38);
  box-shadow: 5px -2px 0 -1px rgba(96, 165, 250, 0.28);
}
.pf-footprint.pf-footprint-out { opacity: 0; }

/* 运行/完成任务标题微弹（去掉外层蓝色呼吸框，保持侧栏干净） */
.pf-title-thump {
  animation: pf-title-thump 320ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes pf-title-thump {
  0%, 100% { translate: 0 0; }
  35% { translate: 0 2.5px; }
  70% { translate: 0 -1px; }
}
.pf-badge-bonk {
  transform-origin: center center;
  animation: pf-badge-bonk 420ms cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes pf-badge-bonk {
  0%   { transform: translate(0, 0) scale(1, 1); }
  24%  { transform: translate(-2px, 1px) scale(0.88, 1.12); }
  52%  { transform: translate(1px, -1px) scale(1.08, 0.92); }
  78%  { transform: translate(0, 0.5px) scale(0.97, 1.03); }
  100% { transform: translate(0, 0) scale(1, 1); }
}

/* D2 啃文字锯齿小缺口（纯背景遮罩贴片，不改真实文本） */
.pf-bite-notch {
  position: fixed;
  left: 0;
  top: 0;
  width: 12px;
  height: 14px;
  pointer-events: none;
  z-index: 43;
  transition: opacity 420ms ease;
}
.pf-bite-notch::before,
.pf-bite-notch::after {
  content: '';
  position: absolute;
  border-radius: 999px;
  background: var(--pf-notch-bg, #eceef2);
}
.pf-bite-notch::before { width: 9px; height: 9px; right: -1px; top: 0px; }
.pf-bite-notch::after  { width: 8px; height: 8px; right: 1px; bottom: 0px; }
.pf-bite-notch.pf-notch-out { opacity: 0; }

/* 滚轮冲浪抖动 / 抱胸鼓脸 */
.pf-pet-sprite-wrap.pf-surf-wobble { animation: pf-surf-wobble 360ms ease-in-out; }
@keyframes pf-surf-wobble {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  22% { transform: translateY(-2px) rotate(-6deg); }
  55% { transform: translateY(1px) rotate(6deg); }
  80% { transform: translateY(-1px) rotate(-3deg); }
}
.pf-pet-sprite-wrap.pf-pout-anim { animation: pf-pout-anim 520ms cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pf-pout-anim {
  0%, 100% { transform: translateY(0); }
  30% { transform: translateY(-5px); }
  60% { transform: translateY(1px); }
}
/* 跳跃起跳蓄力与落地缓冲微蹲（恒定等大，无缩放畸变） */
.pf-pet-sprite-wrap.pf-jump-crouch { animation: pf-jump-crouch 120ms ease-out forwards; }
@keyframes pf-jump-crouch {
  0%   { transform: translateY(0); }
  100% { transform: translateY(3px); }
}
.pf-pet-sprite-wrap.pf-jump-land { animation: pf-jump-land 150ms cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pf-jump-land {
  0%   { transform: translateY(0); }
  35%  { transform: translateY(2.8px); }
  100% { transform: translateY(0); }
}
.pf-global-pet.pf-surf-peek .pf-pet-orient {
  transition: transform 220ms cubic-bezier(0.22, 1, 0.36, 1);
}

/* ─────────────── 2.5 五重趣味互动关键帧与独立特效层 ─────────────── */
/* 吹泡泡蓄力 / 吹气 / 抱头微颤 / 小鸡啄米打盹 / 拍踢 / 撑伞慢走 */
.pf-pet-sprite-wrap.pf-bubble-prep-anim { animation: pf-bubble-prep-anim 340ms ease-in-out forwards; }
@keyframes pf-bubble-prep-anim {
  0%   { transform: translateY(0) rotate(0deg); }
  55%  { transform: translateY(-1.5px) rotate(-2deg); }
  100% { transform: translateY(-0.5px) rotate(-1deg); }
}
.pf-pet-sprite-wrap.pf-bubble-blow-anim { animation: pf-bubble-blow-anim 280ms ease-out forwards; }
@keyframes pf-bubble-blow-anim {
  0%   { transform: translateY(-0.5px) rotate(-1deg); }
  45%  { transform: translate(1.2px, 0.8px) rotate(2.5deg); }
  100% { transform: translateY(0) rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-panic-shake { animation: pf-panic-shake 220ms ease-in-out infinite; }
@keyframes pf-panic-shake {
  0%, 100% { transform: translateY(0px); }
  25%      { transform: translateY(1.2px); }
  50%      { transform: translateY(-0.6px); }
  75%      { transform: translateY(1.5px); }
}
.pf-pet-sprite-wrap.pf-doze-nod {
  transform-origin: 50% 85%;
  animation: pf-doze-nod 440ms cubic-bezier(0.45, 0, 0.55, 1) forwards;
}
@keyframes pf-doze-nod {
  0%   { transform: translateY(0) rotate(0deg); }
  46%  { transform: translateY(3px) rotate(6deg); }
  72%  { transform: translateY(2.2px) rotate(4.5deg); }
  100% { transform: translateY(0) rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-prop-bat-anim { animation: pf-prop-bat-anim 300ms cubic-bezier(0.34, 1.4, 0.64, 1); }
@keyframes pf-prop-bat-anim {
  0%   { transform: translate(0, 0) rotate(0deg); }
  40%  { transform: translate(3px, 1.5px) rotate(5deg); }
  100% { transform: translate(0, 0) rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-prop-kick-anim { animation: pf-prop-kick-anim 340ms cubic-bezier(0.34, 1.56, 0.64, 1); }
@keyframes pf-prop-kick-anim {
  0%   { transform: translate(0, 0) rotate(0deg); }
  36%  { transform: translate(-1.5px, -3.5px) rotate(-5deg); }
  72%  { transform: translate(2px, 0.5px) rotate(3deg); }
  100% { transform: translate(0, 0) rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-umbrella-bob { animation: pf-umbrella-bob 1.52s ease-in-out infinite; }
@keyframes pf-umbrella-bob {
  0%, 100% { transform: translateY(0px) rotate(-1deg); }
  50%      { transform: translateY(-1.8px) rotate(1deg); }
}

/* 右侧安静挂钩（珊瑚粉小章鱼 · 软萌吸盘）与挂起钟摆晃动 */
.pf-wall-hook {
  position: fixed;
  left: 0;
  top: 0;
  width: 40px;
  height: 44px;
  z-index: 44;
  opacity: 0;
  pointer-events: none;
  transform-origin: 39px 16px;
  filter: drop-shadow(0 2px 4px rgba(15, 23, 42, 0.16));
  transition: opacity 200ms ease, filter 180ms ease;
}
body[data-ds-dark-theme] .pf-wall-hook {
  filter: drop-shadow(0 2px 6px rgba(0, 0, 0, 0.42));
}
.pf-wall-hook svg {
  width: 100%;
  height: 100%;
  display: block;
}
.pf-wall-hook.pf-hook-show {
  opacity: 0.96;
}
.pf-wall-hook.pf-hook-occupied {
  opacity: 1;
  pointer-events: auto;
  cursor: pointer;
}
.pf-wall-hook.pf-hook-occupied:hover {
  filter: drop-shadow(0 2px 7px rgba(251, 113, 133, 0.42));
}
.pf-wall-hook.pf-hook-hot {
  opacity: 1;
  filter: drop-shadow(0 0 8px rgba(251, 113, 133, 0.65)) drop-shadow(0 2px 4px rgba(15, 23, 42, 0.18));
}
body[data-ds-dark-theme] .pf-wall-hook.pf-hook-hot {
  filter: drop-shadow(0 0 9px rgba(253, 164, 175, 0.72)) drop-shadow(0 2px 6px rgba(0, 0, 0, 0.45));
}
.pf-hook-hot .pf-hook-halo {
  opacity: 0.85;
}
.pf-hook-halo {
  opacity: 0;
  transition: opacity 180ms ease;
}
.pf-pet-sprite-wrap.pf-hook-swing-lg {
  transform-origin: 50% 4px;
  animation: pf-hook-swing-lg 1100ms cubic-bezier(0.37, 0, 0.63, 1);
}
@keyframes pf-hook-swing-lg {
  0%   { transform: rotate(0deg); }
  18%  { transform: rotate(17deg); }
  38%  { transform: rotate(-12deg); }
  58%  { transform: rotate(7.5deg); }
  76%  { transform: rotate(-4deg); }
  90%  { transform: rotate(1.8deg); }
  100% { transform: rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-hook-swing-md {
  transform-origin: 50% 4px;
  animation: pf-hook-swing-md 820ms cubic-bezier(0.37, 0, 0.63, 1);
}
@keyframes pf-hook-swing-md {
  0%   { transform: rotate(0deg); }
  22%  { transform: rotate(11deg); }
  48%  { transform: rotate(-7.5deg); }
  72%  { transform: rotate(4deg); }
  88%  { transform: rotate(-1.8deg); }
  100% { transform: rotate(0deg); }
}
.pf-pet-sprite-wrap.pf-hook-swing-sm {
  transform-origin: 50% 4px;
  animation: pf-hook-swing-sm 620ms cubic-bezier(0.37, 0, 0.63, 1);
}
@keyframes pf-hook-swing-sm {
  0%   { transform: rotate(0deg); }
  28%  { transform: rotate(6deg); }
  62%  { transform: rotate(-3.5deg); }
  100% { transform: rotate(0deg); }
}

/* 可戳破正圆虹彩深海泡泡（使用 SVG circle + corner-shape: round，避免宿主 squircle 样式把它压成圆角方块） */
.pf-soap-bubble {
  position: fixed;
  left: 0;
  top: 0;
  border-radius: 50%;
  corner-shape: round;
  box-sizing: border-box;
  pointer-events: auto;
  cursor: pointer;
  z-index: 46;
  background: transparent;
  filter: drop-shadow(0 2px 6px rgba(56, 189, 248, 0.24));
  transform-origin: center center;
  will-change: transform, opacity;
  transition: opacity 180ms ease;
}
.pf-soap-bubble.pf-giant-bubble {
  filter: drop-shadow(0 4px 14px rgba(56, 189, 248, 0.34));
}
.pf-soap-bubble svg {
  width: 100%;
  height: 100%;
  display: block;
  overflow: visible;
  pointer-events: none;
}
.pf-soap-bubble.pf-bubble-popping {
  pointer-events: none;
  animation: pf-bubble-pop 200ms ease-out forwards;
}
@keyframes pf-bubble-pop {
  0%   { opacity: 0.94; filter: brightness(1.12); }
  100% { opacity: 0; filter: brightness(1.38); }
}
.pf-bubble-drop {
  position: fixed;
  left: 0;
  top: 0;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  corner-shape: round;
  background: rgba(125, 211, 252, 0.9);
  box-shadow: 0 0 3px rgba(255, 255, 255, 0.85);
  pointer-events: none;
  z-index: 46;
  animation: pf-bubble-drop 380ms cubic-bezier(0.18, 0.9, 0.35, 1) forwards;
}
@keyframes pf-bubble-drop {
  0%   { transform: translate(0, 0) scale(1); opacity: 0.95; }
  100% { transform: translate(var(--pf-dx, 0px), var(--pf-dy, 0px)) scale(0.2); opacity: 0; }
}

/* 可抓取甩出的小鱼干 / 深海海星 */
.pf-toy-prop {
  position: fixed;
  left: 0;
  top: 0;
  width: ${TOY_SIZE}px;
  height: ${TOY_SIZE}px;
  z-index: 46;
  pointer-events: auto;
  cursor: grab;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  will-change: transform, opacity;
  filter: drop-shadow(0 2px 3px rgba(15, 23, 42, 0.20));
  transition: opacity 320ms ease;
}
.pf-toy-prop:active { cursor: grabbing; }
.pf-toy-prop img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  pointer-events: none;
  user-select: none;
  -webkit-user-drag: none;
  display: block;
}
.pf-toy-prop.pf-toy-out { opacity: 0; pointer-events: none; }

/* 像素雪 / 深海气泡雨全屏极淡背景层（零阻挡） */
.pf-weather-layer {
  position: fixed;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 42;
  opacity: 0;
  transition: opacity 900ms ease;
}
.pf-weather-layer.pf-weather-on { opacity: 1; }
.pf-weather-flake {
  position: absolute;
  top: -12px;
  width: var(--pf-sz, 4px);
  height: var(--pf-sz, 4px);
  border-radius: 1px;
  background: rgba(147, 197, 253, 0.62);
  box-shadow: 0 0 3px rgba(255, 255, 255, 0.6);
  animation: pf-flake-fall var(--pf-dur, 7s) linear var(--pf-delay, 0s) infinite;
}
body[data-ds-dark-theme] .pf-weather-flake {
  background: rgba(224, 242, 254, 0.45);
  box-shadow: 0 0 4px rgba(186, 230, 253, 0.35);
}
@keyframes pf-flake-fall {
  0%   { transform: translate3d(0, 0, 0) rotate(0deg); opacity: 0; }
  10%  { opacity: 0.72; }
  88%  { opacity: 0.65; }
  100% { transform: translate3d(var(--pf-drift, 28px), calc(100vh + 24px), 0) rotate(180deg); opacity: 0; }
}
.pf-weather-bubble {
  position: absolute;
  bottom: -16px;
  width: var(--pf-sz, 6px);
  height: var(--pf-sz, 6px);
  border-radius: 50%;
  corner-shape: round;
  border: 1px solid rgba(56, 189, 248, 0.48);
  background: radial-gradient(circle at 32% 30%, rgba(255, 255, 255, 0.68), rgba(125, 211, 252, 0.14) 70%);
  animation: pf-wbubble-rise var(--pf-dur, 8s) linear var(--pf-delay, 0s) infinite;
}
body[data-ds-dark-theme] .pf-weather-bubble {
  border-color: rgba(186, 230, 253, 0.42);
  background: radial-gradient(circle at 32% 30%, rgba(255, 255, 255, 0.42), rgba(56, 189, 248, 0.10) 70%);
}
@keyframes pf-wbubble-rise {
  0%   { transform: translate3d(0, 0, 0); opacity: 0; }
  12%  { opacity: 0.68; }
  88%  { opacity: 0.52; }
  100% { transform: translate3d(var(--pf-drift, -22px), calc(-100vh - 30px), 0); opacity: 0; }
}

/* ─────────────── 2.6 新动作、举牌提醒、钓鱼、捉虫与节日挂件 ─────────────── */
.pf-pet-sprite-wrap.pf-dizzy-wobble {
  transform-origin: 50% 80%;
  animation: pf-dizzy-wobble 1.1s ease-in-out infinite;
}
@keyframes pf-dizzy-wobble {
  0%, 100% { transform: translateY(1px) rotate(-3deg); }
  50%      { transform: translateY(0) rotate(3deg); }
}
.pf-pet-sprite-wrap.pf-cool-pose {
  animation: pf-cool-pose 700ms cubic-bezier(0.22, 1.35, 0.36, 1) forwards;
}
@keyframes pf-cool-pose {
  0%   { transform: translateY(3px) scale(0.95); }
  55%  { transform: translateY(-4px) scale(1.04); }
  100% { transform: translateY(0) scale(1); }
}
.pf-pet-sprite-wrap.pf-swim-glide {
  animation: pf-swim-glide 1.8s ease-in-out infinite;
}
@keyframes pf-swim-glide {
  0%, 100% { transform: translateY(-1.5px) rotate(-2deg); }
  50%      { transform: translateY(2.2px) rotate(2deg); }
}

/* 举牌动态文字卡片（居中挂在鲸娘前方，确保 44px 小尺寸也清晰可读且不随朝向镜像） */
.pf-sign-card {
  position: absolute;
  left: 50%;
  bottom: 4px;
  transform: translateX(-50%) scale(0.92);
  padding: 2px 6px;
  min-width: 44px;
  max-width: 112px;
  border: 1.5px solid #9a6b3e;
  border-radius: 5px;
  background: #fffdf8;
  color: #1f2937;
  font-size: 10px;
  font-weight: 700;
  line-height: 1.25;
  text-align: center;
  white-space: nowrap;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.22);
  pointer-events: none;
  opacity: 0;
  z-index: 4;
  transition: opacity 180ms ease, transform 200ms cubic-bezier(0.22, 1.35, 0.36, 1);
}
.pf-sign-card.pf-sign-show {
  opacity: 1;
  transform: translateX(-50%) scale(1);
}
.pf-sign-card.pf-sign-warn {
  border-color: #d97706;
  background: #fffbeb;
  color: #92400e;
}
.pf-sign-card.pf-sign-crit {
  border-color: #dc2626;
  background: #fef2f2;
  color: #991b1b;
}
body[data-ds-dark-theme] .pf-sign-card {
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45);
}

/* 节日头饰 SVG 叠加（位于 .pf-pet-body 内，与精灵同翻转、同抖动、同动画，贴合头顶发带） */
.pf-hat-overlay {
  position: absolute;
  left: var(--pf-hat-x, 50%);
  top: var(--pf-hat-y, 21%);
  width: var(--pf-hat-w, 38%);
  height: var(--pf-hat-h, 30%);
  transform: translate(-50%, -80%) rotate(var(--pf-hat-rot, -10deg));
  transform-origin: 50% 86%;
  pointer-events: none;
  z-index: 3;
  display: none;
  filter: drop-shadow(0 1px 1.2px rgba(15, 23, 42, 0.18));
}
.pf-hat-overlay.pf-hat-show { display: block; }
.pf-hat-overlay svg { width: 100%; height: 100%; display: block; overflow: visible; }
.pf-pet-facing-left .pf-hat-overlay text { transform-box: fill-box; transform-origin: center; transform: scaleX(-1); }

/* 深海钓鱼 SVG 层（位于 .pf-pet-body 内，与手部像素级锁死，自动随翻转/浮动/缩放同步） */
.pf-fishing-layer {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 2;
  overflow: visible;
}
.pf-fishing-layer svg { width: 100%; height: 100%; display: block; overflow: visible; }
.pf-fishing-bobber {
  transform-box: fill-box;
  transform-origin: center center;
  animation: pf-bobber-idle 1.4s ease-in-out infinite;
}
.pf-fishing-layer.pf-fishing-bite .pf-fishing-bobber {
  animation: pf-bobber-bite 160ms ease-in-out infinite;
}
.pf-fishing-layer.pf-fishing-bite .pf-fishing-line {
  animation: pf-line-tug 160ms ease-in-out infinite;
}
@keyframes pf-bobber-idle {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(2.2px); }
}
@keyframes pf-bobber-bite {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(6px); }
}
@keyframes pf-line-tug {
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(3px); }
}

/* 钓上来的破拖鞋飞出弹跳动画 */
.pf-slipper-prop {
  position: fixed;
  left: 0;
  top: 0;
  width: 28px;
  height: 22px;
  pointer-events: none;
  z-index: 46;
  filter: drop-shadow(0 2px 3px rgba(15, 23, 42, 0.25));
  animation: pf-slipper-toss 2.6s cubic-bezier(0.22, 0.61, 0.36, 1) forwards;
}
.pf-slipper-prop svg { width: 100%; height: 100%; display: block; overflow: visible; }
@keyframes pf-slipper-toss {
  0%   { transform: translate3d(0, 12px, 0) rotate(-35deg) scale(0.4); opacity: 0; }
  14%  { transform: translate3d(var(--pf-sx1, -6px), -26px, 0) rotate(120deg) scale(1.08); opacity: 1; }
  32%  { transform: translate3d(var(--pf-sx2, -16px), 6px, 0) rotate(260deg) scale(1); opacity: 1; }
  44%  { transform: translate3d(var(--pf-sx3, -20px), -5px, 0) rotate(310deg) scale(1); opacity: 1; }
  54%  { transform: translate3d(var(--pf-sx3, -20px), 6px, 0) rotate(340deg) scale(1); opacity: 1; }
  84%  { transform: translate3d(var(--pf-sx3, -20px), 6px, 0) rotate(340deg) scale(1); opacity: 1; }
  100% { transform: translate3d(var(--pf-sx3, -20px), 10px, 0) rotate(350deg) scale(0.85); opacity: 0; }
}

/* 报错乱爬 SVG 小甲虫 */
.pf-crawl-bug {
  position: fixed;
  left: 0;
  top: 0;
  width: 18px;
  height: 18px;
  z-index: 46;
  cursor: pointer;
  pointer-events: auto;
  will-change: transform, opacity;
  filter: drop-shadow(0 1px 2px rgba(15, 23, 42, 0.25));
  transition: opacity 320ms ease;
}
.pf-crawl-bug svg { width: 100%; height: 100%; display: block; }
.pf-crawl-bug .pf-bug-legs {
  transform-origin: center center;
  animation: pf-bug-scurry 140ms steps(2) infinite;
}
@keyframes pf-bug-scurry {
  0%   { transform: translateY(-0.5px); }
  100% { transform: translateY(0.5px); }
}
.pf-crawl-bug.pf-bug-squished {
  opacity: 0;
  pointer-events: none;
  transition: transform 180ms ease-out, opacity 360ms ease;
}

/* 试播台打开时将鲸娘及特效层临时置顶至设置弹窗之上（关闭设置或折叠试播台自动恢复） */
body.pf-preview-front .pf-weather-layer { z-index: 100001; }
body.pf-preview-front .pf-wall-hook { z-index: 100002; }
body.pf-preview-front .pf-global-pet { z-index: 100003; }
body.pf-preview-front .pf-fishing-layer { z-index: 100003; }
body.pf-preview-front .pf-soap-bubble,
body.pf-preview-front .pf-bubble-drop,
body.pf-preview-front .pf-toy-prop,
body.pf-preview-front .pf-crawl-bug,
body.pf-preview-front .pf-slipper-prop,
body.pf-preview-front .pf-rare-catch,
body.pf-preview-front .pf-user-memo-wrap,
body.pf-preview-front .pf-quick-note-bar { z-index: 100004; }

/* 老板键：潜海隐身 & 右下角水面小背鳍 */
.pf-global-pet.pf-submerged {
  opacity: 0 !important;
  pointer-events: none !important;
  transition: opacity 240ms ease, transform 280ms ease;
}
.pf-surface-fin {
  position: fixed;
  right: 16px;
  bottom: 4px;
  width: 28px;
  height: 14px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
  z-index: 48;
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms ease, transform 180ms ease;
}
.pf-surface-fin.pf-fin-show {
  opacity: 0.28;
  pointer-events: auto;
}
.pf-surface-fin.pf-fin-show:hover {
  opacity: 0.92;
  transform: translateY(-2px);
}
.pf-surface-fin svg { width: 100%; height: 100%; display: block; }

/* 番茄钟极简微角标（仅运行中显示，极轻不遮挡界面） */
.pf-pomo-badge {
  position: absolute;
  left: 50%;
  top: -16px;
  transform: translateX(-50%);
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(15, 23, 42, 0.78);
  color: #f8fafc;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
  opacity: 0;
  transition: opacity 160ms ease, top 160ms ease, bottom 160ms ease;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.26);
  z-index: 5;
}
.pf-global-pet.pf-has-hat .pf-pomo-badge { top: -22px; }
.pf-global-pet.pf-surf-ceiling .pf-pomo-badge,
.pf-global-pet.pf-bubble-above .pf-pomo-badge { top: auto; bottom: -18px; }
.pf-pomo-badge.pf-pomo-show { opacity: 0.76; }
.pf-global-pet:hover .pf-pomo-badge.pf-pomo-show { opacity: 1; }
.pf-pomo-badge.pf-pomo-break { background: rgba(16, 185, 129, 0.88); }

/* 跨会话完工可点击跳转气泡标识 */
.pf-pet-thought[data-pf-jump-row="1"] {
  border-color: rgba(77, 107, 254, 0.55);
  box-shadow: 0 2px 10px rgba(77, 107, 254, 0.22);
}

/* 审批雷达直达卡片短暂高亮 */
.pf-approval-ping {
  outline: 2px solid #f59e0b !important;
  outline-offset: 2px;
  transition: outline-color 280ms ease;
}

/* 钓鱼稀有战利品 / 漂流瓶（漂流瓶可点击拆签） */
.pf-rare-catch {
  position: fixed;
  left: 0;
  top: 0;
  width: 30px;
  height: 26px;
  z-index: 46;
  pointer-events: none;
  filter: drop-shadow(0 2px 4px rgba(15, 23, 42, 0.26));
  animation: pf-slipper-toss 3.2s cubic-bezier(0.22, 0.61, 0.36, 1) forwards;
}
.pf-rare-catch.pf-rare-clickable {
  pointer-events: auto;
  cursor: pointer;
  animation: pf-bottle-bob 1.5s ease-in-out infinite;
  filter: drop-shadow(0 0 6px rgba(56, 189, 248, 0.55));
}
.pf-rare-catch svg { width: 100%; height: 100%; display: block; overflow: visible; }
@keyframes pf-bottle-bob {
  0%, 100% { transform: translate3d(0, 0, 0) rotate(-6deg); }
  50%      { transform: translate3d(0, -5px, 0) rotate(6deg); }
}

/* 鲸娘代贴常驻迷你便签（默认锚定输入框左上角，避开右上角鲸娘与 2m+ 咖啡徽标） */
.pf-user-memo-wrap {
  position: fixed;
  left: 16px;
  bottom: 92px;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  z-index: 44;
  pointer-events: none;
  max-width: 240px;
}
.pf-user-memo {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 230px;
  padding: 4px 8px 4px 9px;
  border-radius: 7px;
  border: 1px solid rgba(217, 119, 6, 0.35);
  background: rgba(254, 249, 195, 0.94);
  color: #451a03;
  font-size: 11.5px;
  line-height: 1.4;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.16);
  pointer-events: auto;
}
body[data-ds-dark-theme] .pf-user-memo {
  background: rgba(66, 32, 6, 0.9);
  border-color: rgba(251, 191, 36, 0.35);
  color: #fef3c7;
}
.pf-user-memo-pin { flex: none; font-size: 11px; }
.pf-user-memo-text { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pf-user-memo-close {
  flex: none;
  width: 16px;
  height: 16px;
  padding: 0;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: inherit;
  opacity: 0.65;
  font-size: 12px;
  line-height: 1;
  cursor: pointer;
}
.pf-user-memo-close:hover { opacity: 1; background: rgba(127, 127, 127, 0.16); }

/* 快捷贴便签极轻浮层 */
.pf-quick-note-bar {
  position: fixed;
  right: 18px;
  bottom: 136px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 8px;
  border-radius: 10px;
  border: 1px solid var(--dsw-alias-border-l2, rgba(148, 163, 184, 0.35));
  background: var(--dsw-alias-bg-layer-2, rgba(15, 23, 42, 0.94));
  color: var(--dsw-alias-label-primary, #f8fafc);
  box-shadow: 0 6px 20px rgba(15, 23, 42, 0.35);
  z-index: 49;
}
.pf-quick-note-input {
  width: 188px;
  height: 26px;
  padding: 0 8px;
  border: 1px solid rgba(148, 163, 184, 0.35);
  border-radius: 6px;
  background: rgba(0, 0, 0, 0.16);
  color: inherit;
  font: inherit;
  font-size: 12px;
  outline: none;
}
.pf-quick-note-input:focus { border-color: #4d6bfe; }
.pf-quick-note-btn {
  height: 26px;
  padding: 0 9px;
  border: 0;
  border-radius: 6px;
  background: #4d6bfe;
  color: #fff;
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}
.pf-quick-note-btn-cancel {
  background: transparent;
  color: inherit;
  opacity: 0.72;
}

/* ─────────────── 3. 底部统计栏：本轮用时 ─────────────── */
.pf-elapsed-stat {
  display: inline-flex; align-items: center; gap: 6px; flex: none;
  max-width: 100%; padding: 1px 8px; border-radius: var(--dsw-radius-sm);
  color: var(--dsw-alias-label-tertiary);
  font-size: calc(var(--dsh-content-font-size-secondary, 13px) - 1px);
  line-height: calc(20px + var(--dsh-content-font-delta-secondary, 0px));
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.pf-elapsed-stat > svg { display: block; flex: none; width: 14px; height: 14px; }
.pf-elapsed-text { display: inline-flex; align-items: baseline; gap: .3em; min-width: 0; }
.pf-elapsed-value { flex: none; }

/* ─────────────── 4. 减少动态效果 ─────────────── */
@media (prefers-reduced-motion: reduce) {
  .pf-global-pet *,
  .pf-global-pet .pf-think-dots span,
  .pf-global-pet .pf-fx-particle { animation: none !important; transition: none !important; }
  .pf-global-pet .pf-fx-particle { display: none; }
}
`;

  const ELAPSED_STAT_MARKUP = [
    '<span class="pf-elapsed-stat" data-pf-ui="elapsed-stat" aria-hidden="true">',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 22h14"/><path d="M5 2h14"/><path d="M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"/><path d="M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"/></svg>',
    '<span class="pf-elapsed-text"><span class="pf-elapsed-label">本轮</span><span class="pf-elapsed-value" data-pf-elapsed-value></span></span>',
    '</span>',
  ].join('');

  function fromHTML(markup) {
    const template = document.createElement('template');
    template.innerHTML = markup;
    return template.content.firstElementChild;
  }

  window.__ModuleLoader__.load({
    id: '@local/dsh-pixel-fish',
    factory(require) {
      const React = require('react');
      const inject = ['uiWorkspace', 'slots', 'configForms'];

      function apply(ctx) {
        const settingsForm = ctx.configForms.get(PIXEL_FISH_CONFIG_NAMESPACE);
        let previewHandler = null;
        let runtimeBridge = null;
        const PixelFishSettings = createPixelFishSettingsView(
          React,
          settingsForm,
          (id) => (previewHandler ? previewHandler(id) : { ok: false, kind: 'warn', message: '鲸娘尚未挂载。' }),
          () => runtimeBridge,
        );
        ctx.effect(() => ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: PIXEL_FISH_CONFIG_NAMESPACE,
          order: 35,
          label: () => '鲸娘',
        }, PixelFishSettings)), 'pixel-fish: settings section');

        ctx.effect(() => {
          for (const stale of document.querySelectorAll(`[${STYLE_ATTR}], [data-pf-sprite]`)) stale.remove();
          for (const node of document.querySelectorAll('[data-pf-ui], .pf-drag-ghost, .pf-done-toast, .pf-sleep-walker, .pf-anywhere-door, .pf-portal-spark, .pf-sleep-spark, .pf-global-pet')) {
            node.remove();
          }
          for (const node of document.querySelectorAll('[data-pf-variant], [data-pf-done], [data-pf-seconds], [data-pf-a11y]')) {
            node.removeAttribute('data-pf-variant');
            node.removeAttribute('data-pf-done');
            node.removeAttribute('data-pf-seconds');
            if (node.getAttribute('data-pf-a11y') === 'done') node.removeAttribute('aria-label');
            node.removeAttribute('data-pf-a11y');
          }

          const style = document.createElement('style');
          style.setAttribute(STYLE_ATTR, '');
          style.textContent = CSS;
          document.head.append(style);

          const motionQuery = typeof window.matchMedia === 'function'
            ? window.matchMedia('(prefers-reduced-motion: reduce)')
            : null;
          const reducedMotion = () => motionQuery !== null && motionQuery.matches;

          const petEl = fromHTML([
            '<div class="pf-global-pet" data-pf-ui="global-pet">',
            '<div class="pf-pomo-badge" data-pf-ui="pomo-badge" aria-hidden="true"></div>',
            '<div class="pf-pet-figure" role="button" tabindex="0" aria-label="点击或拖拽深海鲸娘" title="戳呆毛/身体/尾巴、双击加速、拖到任意位置或吸到窗口边缘攀爬">',
            '<div class="pf-pet-orient"><div class="pf-pet-sprite-wrap"><div class="pf-pet-body"><img class="pf-pet-img" alt="" draggable="false"><div class="pf-hat-overlay" aria-hidden="true"></div></div></div></div>',
            '</div>',
            '<div class="pf-sign-card" data-pf-ui="sign-card" aria-hidden="true"></div>',
            '<div class="pf-pet-thought" title="点击换一句毒舌吐槽">',
            '<span class="pf-status-shimmer" data-pf-copy></span>',
            '<span class="pf-think-dots" aria-hidden="true"><span></span><span></span><span></span></span>',
            '</div>',
            '</div>',
          ].join(''));
          const pomoBadgeEl = petEl.querySelector('.pf-pomo-badge');
          const surfaceFinEl = fromHTML([
            '<button type="button" class="pf-surface-fin" data-pf-ui="surface-fin" title="点击或按老板键让鲸娘浮出水面" aria-label="让深海鲸娘浮出水面">',
            '<svg viewBox="0 0 28 14" fill="none"><path d="M2 13 C8 11, 12 3, 17 1 C17.5 6, 20 10, 26 13 Z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.2" stroke-linejoin="round"/></svg>',
            '</button>',
          ].join(''));
          const userMemoWrapEl = document.createElement('div');
          userMemoWrapEl.className = 'pf-user-memo-wrap';
          userMemoWrapEl.setAttribute('data-pf-ui', 'user-memo-wrap');
          document.body.append(surfaceFinEl, userMemoWrapEl);
          const figureEl = petEl.querySelector('.pf-pet-figure');
          const orientEl = petEl.querySelector('.pf-pet-orient');
          const wrapEl = petEl.querySelector('.pf-pet-sprite-wrap');
          const bodyEl = petEl.querySelector('.pf-pet-body');
          const imgEl = petEl.querySelector('.pf-pet-img');
          const hatEl = petEl.querySelector('.pf-hat-overlay');
          const signCardEl = petEl.querySelector('.pf-sign-card');
          const thoughtEl = petEl.querySelector('.pf-pet-thought');
          const statusText = petEl.querySelector('[data-pf-copy]');
          document.body.append(petEl);

          const hookEl = document.createElement('div');
          hookEl.className = 'pf-wall-hook';
          hookEl.setAttribute('data-pf-ui', 'wall-hook');
          hookEl.title = '拖拽挂上安静休息；双击章鱼摘下，连戳鲸娘 5 次会晕倒';
          hookEl.innerHTML = [
            '<svg viewBox="0 0 40 44" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">',
            '<defs>',
            '<radialGradient id="pf-hook-op" cx="35%" cy="28%" r="72%">',
            '<stop offset="0%" stop-color="#ffe4e6"/><stop offset="50%" stop-color="#fb7185"/><stop offset="100%" stop-color="#e11d48"/>',
            '</radialGradient>',
            '<linearGradient id="pf-hook-oparm" x1="5" y1="15" x2="32" y2="33" gradientUnits="userSpaceOnUse">',
            '<stop offset="0%" stop-color="#fda4af"/><stop offset="55%" stop-color="#fb7185"/><stop offset="100%" stop-color="#be123c"/>',
            '</linearGradient>',
            '</defs>',
            // 磁吸热区柔光圈
            '<circle class="pf-hook-halo" cx="11.5" cy="30" r="10.5" fill="rgba(251,113,133,0.24)" stroke="rgba(253,164,175,0.8)" stroke-width="1"/>',
            // 后方小触手
            '<path d="M35.5 23.5C34 27 31.5 28.5 29 27.8" stroke="#9f1239" stroke-width="3.2" stroke-linecap="round"/>',
            '<path d="M35.5 23.5C34 27 31.5 28.5 29 27.8" stroke="#fda4af" stroke-width="1.8" stroke-linecap="round"/>',
            '<path d="M30 22.5C27.5 24.8 25.2 25.2 23.5 24.2" stroke="#9f1239" stroke-width="2.8" stroke-linecap="round"/>',
            '<path d="M30 22.5C27.5 24.8 25.2 25.2 23.5 24.2" stroke="#fda4af" stroke-width="1.5" stroke-linecap="round"/>',
            // 主卷曲触手挂钩
            '<path d="M31 18.5C25.5 18.5 20.5 18.2 18.8 21.5C17.2 24.6 18.2 31.8 11.6 32.2C6.8 32.5 4.4 28.8 5.2 24.2C5.6 22.1 7.6 21.4 8.6 22.8" stroke="#881337" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/>',
            '<path d="M31 18.5C25.5 18.5 20.5 18.2 18.8 21.5C17.2 24.6 18.2 31.8 11.6 32.2C6.8 32.5 4.4 28.8 5.2 24.2C5.6 22.1 7.6 21.4 8.6 22.8" stroke="url(#pf-hook-oparm)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>',
            // 奶白小吸盘
            '<circle cx="24" cy="20.6" r="1.2" fill="#fff1f2" stroke="#e11d48" stroke-width="0.5"/>',
            '<circle cx="19.6" cy="26.4" r="1.2" fill="#fff1f2" stroke="#e11d48" stroke-width="0.5"/>',
            '<circle cx="14.8" cy="33.1" r="1.15" fill="#fff1f2" stroke="#e11d48" stroke-width="0.5"/>',
            '<circle cx="9.2" cy="33" r="1.1" fill="#fff1f2" stroke="#e11d48" stroke-width="0.5"/>',
            '<circle cx="5.4" cy="29.4" r="1" fill="#fff1f2" stroke="#e11d48" stroke-width="0.5"/>',
            // 圆润章鱼脑袋（贴右缘）
            '<path d="M39.5 4.5C32.2 4.5 26.8 9.2 26.8 15.8C26.8 20.6 29.8 24.2 34.8 24.6H39.5Z" fill="url(#pf-hook-op)" stroke="#881337" stroke-width="1"/>',
            '<ellipse cx="33.2" cy="9.2" rx="3.2" ry="1.8" transform="rotate(-24 33.2 9.2)" fill="rgba(255,255,255,0.48)"/>',
            // 弯弯笑眼、腮红与小珍珠发夹
            '<path d="M29 16.5Q30.6 14.8 32.2 16.5" stroke="#4c0519" stroke-width="1.35" stroke-linecap="round"/>',
            '<path d="M34.6 16.5Q36.2 14.8 37.8 16.5" stroke="#4c0519" stroke-width="1.35" stroke-linecap="round"/>',
            '<ellipse cx="29.6" cy="18.8" rx="1.7" ry="0.9" fill="#fecdd3" opacity="0.9"/>',
            '<ellipse cx="37.1" cy="18.8" rx="1.7" ry="0.9" fill="#fecdd3" opacity="0.9"/>',
            '<circle cx="33.4" cy="19.6" r="1" fill="#be123c"/>',
            '<circle cx="29.2" cy="8.4" r="1.8" fill="#fef08a" stroke="#b45309" stroke-width="0.6"/>',
            '<circle cx="28.6" cy="7.9" r="0.6" fill="#fff"/>',
            '</svg>',
          ].join('');
          document.body.append(hookEl);
          let hookMoodTimer = null;
          let hookDozeTimer = null;
          let hookDozeFrame = 0;
          let lastHookHoverAt = 0;
          let hookHot = false;

          function getHookAnchor(cr = getComposerRect()) {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            // 章鱼贴紧窗口最右缘（SVG 右缘在 x=39.5，触手内槽挂点在 x=11.5）
            const hookX = vw - 28;
            const hookY = cr !== null
              ? Math.max(88, Math.min(vh - PET_SIZE - 56, cr.top - PET_SIZE - 36))
              : Math.max(88, Math.round(vh * 0.66));
            return { x: hookX, y: hookY };
          }
          function updateHookPosition(cr = getComposerRect()) {
            const anchor = getHookAnchor(cr);
            // SVG 弯卷触手内槽挂点位于 viewBox 内的 (11.5, 32)
            const left = anchor.x - 11.5;
            const top = anchor.y - 32;
            const scale = hookHot ? 1.15 : 1;
            hookEl.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0) scale(${scale})`;
            return anchor;
          }
          function setHookState(show, hot = false, occupied = false) {
            hookHot = hot;
            hookEl.classList.toggle('pf-hook-show', show);
            hookEl.classList.toggle('pf-hook-hot', show && hot);
            hookEl.classList.toggle('pf-hook-occupied', show && occupied);
            if (show) updateHookPosition();
          }
          function clearHookTimers() {
            window.clearTimeout(hookMoodTimer);
            hookMoodTimer = null;
            window.clearTimeout(hookDozeTimer);
            hookDozeTimer = null;
          }
          function startHookDozeLoop() {
            window.clearTimeout(hookDozeTimer);
            hookDozeTimer = null;
            if (disposed || surface !== 'hooked' || isDragging) return;
            const step = () => {
              if (disposed || surface !== 'hooked' || isDragging) return;
              stopFrameLoop();
              imgEl.src = hookDozeFrame % 2 === 0 ? SPRITES.doze_f1 : SPRITES.doze_f2;
              hookDozeFrame += 1;
              hookDozeTimer = window.setTimeout(step, 2400);
            };
            step();
          }
          function scheduleHookMood() {
            clearHookTimers();
            if (disposed || surface !== 'hooked' || isDragging) return;
            stopFrameLoop();
            imgEl.src = SPRITES.pout;
            // 45s 后转为发呆，150s 后慢慢垂头打瞌睡
            hookMoodTimer = window.setTimeout(() => {
              if (disposed || surface !== 'hooked' || isDragging) return;
              stopFrameLoop();
              imgEl.src = SPRITES.thinking;
              hookMoodTimer = window.setTimeout(() => {
                if (disposed || surface !== 'hooked' || isDragging) return;
                hookDozeFrame = 0;
                startHookDozeLoop();
              }, 105000);
            }, 45000);
          }
          function hangOnHook() {
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            stopBackspacePanic(false);
            stopInputDoze(false);
            clearHookTimers();
            activeLedge = null;
            detachPerchedRunningRow();
            detachSendBtn();
            perchedToolCardEl = null;
            isSlacking = false;
            isInteracting = false;
            facingLeft = false;
            surface = 'hooked';
            mode = 'hooked';
            const anchor = updateHookPosition();
            posX = anchor.x - PET_SIZE * 0.5;
            posY = anchor.y - 2;
            setHookState(true, false, true);
            hideBubble();
            playRx('pf-hook-swing-lg');
            applyTransform();
            scheduleHookMood();
          }
          function unhookAndDrop() {
            if (surface !== 'hooked') return;
            clearHookTimers();
            hideBubble();
            setHookState(false, false, false);
            playRx('pf-react-wake');
            dropToGround(() => {
              if (wasRunningInSession) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            }, false, true);
          }
          function onHoverHooked() {
            if (disposed || isDragging || surface !== 'hooked' || reducedMotion()) return;
            const now = Date.now();
            if (now - lastHookHoverAt < 900) return;
            lastHookHoverAt = now;
            playRx('pf-hook-swing-sm');
          }
          function onDblClickHook(event) {
            event.stopPropagation();
            if (surface === 'hooked' && !isDragging) {
              unhookAndDrop();
              return;
            }
            if (featureEnabled('userNotes') && !submerged) openQuickNoteBar();
          }

          function findVisibleComposer() {
            const list = document.querySelectorAll('[data-composer-card]');
            for (const node of list) {
              if (node.getClientRects().length === 0) continue;
              const r = node.getBoundingClientRect();
              if (r.width > 120 && r.height > 40 && r.bottom > 0 && r.top < window.innerHeight) return node;
            }
            return null;
          }
          function getComposerRect() {
            const c = findVisibleComposer();
            return c !== null ? c.getBoundingClientRect() : null;
          }
          function getComposerTopY(cr = getComposerRect()) {
            return cr !== null ? Math.max(4, cr.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM) : Math.max(4, window.innerHeight - PET_SIZE);
          }
          function getComposerInsideY(cr = getComposerRect()) {
            return cr !== null ? Math.max(4, Math.min(window.innerHeight - PET_SIZE, cr.bottom - PET_SIZE + 4)) : Math.max(4, window.innerHeight - PET_SIZE);
          }
          function getFloorY() {
            return Math.max(4, window.innerHeight - PET_SIZE);
          }
          // 三层实地面：输入框顶沿（单向穿过） / 输入框内部底栏 / 窗口最底边（统计栏下方）
          function getGroundY(x, cr = getComposerRect(), fromY = posY) {
            const floorY = getFloorY();
            if (cr !== null) {
              const cx = x + PET_SIZE * 0.5;
              if (cx >= cr.left - 18 && cx <= cr.right + 18) {
                const topY = getComposerTopY(cr);
                const insideY = getComposerInsideY(cr);
                if (fromY <= topY + 12) return topY;
                if (fromY <= insideY + 10) return insideY;
              }
            }
            return floorY;
          }
          function getGroundTier(x = posX, y = posY, cr = getComposerRect()) {
            if (cr !== null) {
              const cx = x + PET_SIZE * 0.5;
              if (cx >= cr.left - 18 && cx <= cr.right + 18) {
                const topY = getComposerTopY(cr);
                const insideY = getComposerInsideY(cr);
                if (Math.abs(y - topY) <= 14) return 'composerTop';
                if (Math.abs(y - insideY) <= 14) return 'composerInside';
              }
            }
            return 'floor';
          }
          function getSleepSpot(cr = getComposerRect()) {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            if (cr !== null) {
              const x = Math.max(4, Math.min(vw - PET_SIZE - 4, cr.right - PET_SIZE - SLEEP_OFFSET_RIGHT));
              const y = Math.max(4, cr.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
              return { x, y };
            }
            return { x: Math.max(4, vw - PET_SIZE - 24), y: Math.max(4, vh - PET_SIZE) };
          }
          function leftWallX() { return -7; }
          function rightWallX() { return Math.max(-7, window.innerWidth - PET_SIZE + 7); }
          function ceilingY() { return -5; }

          // ── 全界面可站立平台采集（左侧栏仅采集可见文字实际字形范围 + 输入框顶边）──
          const SKIP_TEXT_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'SVG', 'PATH', 'INPUT', 'TEXTAREA', 'SELECT', 'OPTION']);

          function isStyleHidden(cs) {
            return cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0;
          }

          function clipRectToAncestors(rect, el, styleCache = null, rectCache = null) {
            let left = rect.left;
            let right = rect.right;
            let top = rect.top;
            let bottom = rect.bottom;
            let cur = el;
            while (cur && cur !== document.body && cur !== document.documentElement) {
              let cs = styleCache !== null ? styleCache.get(cur) : undefined;
              if (cs === undefined) {
                cs = window.getComputedStyle(cur);
                if (styleCache !== null) styleCache.set(cur, cs);
              }
              if (isStyleHidden(cs)) return null;
              const ox = cs.overflowX;
              const oy = cs.overflowY;
              const clipX = ox === 'hidden' || ox === 'clip' || ox === 'auto' || ox === 'scroll';
              const clipY = oy === 'hidden' || oy === 'clip' || oy === 'auto' || oy === 'scroll';
              if (clipX || clipY) {
                let pr = rectCache !== null ? rectCache.get(cur) : undefined;
                if (pr === undefined) {
                  pr = cur.getBoundingClientRect();
                  if (rectCache !== null) rectCache.set(cur, pr);
                }
                if (clipX) {
                  left = Math.max(left, pr.left);
                  right = Math.min(right, pr.right);
                }
                if (clipY) {
                  top = Math.max(top, pr.top);
                  bottom = Math.min(bottom, pr.bottom);
                }
                if (right <= left + 1 || bottom <= top + 1) return null;
              }
              cur = cur.parentElement;
            }
            return { left, right, top, bottom, width: right - left, height: bottom - top };
          }

          function getLiveLedgeRect(ledge) {
            if (ledge === null) return null;
            if (ledge.kind === 'composer') {
              if (!ledge.el || !ledge.el.isConnected || ledge.el.getClientRects().length === 0) return null;
              const r = ledge.el.getBoundingClientRect();
              return { left: r.left, right: r.right, y: r.top, bottom: r.bottom };
            }
            const items = ledge.items;
            if (!Array.isArray(items) || items.length === 0) return null;
            const styleCache = new Map();
            const rectCache = new Map();
            const range = document.createRange();
            let left = Infinity;
            let right = -Infinity;
            let top = Infinity;
            let bottom = -Infinity;
            for (const item of items) {
              const node = item.node;
              if (!node || !node.isConnected || !node.parentElement) continue;
              if (!(node.nodeValue || '').trim()) continue;
              range.selectNodeContents(node);
              const rects = range.getClientRects();
              const raw = rects[item.lineIdx] || rects[0];
              if (!raw || raw.width < 1 || raw.height < 1) continue;
              const clipped = clipRectToAncestors(raw, node.parentElement, styleCache, rectCache);
              if (clipped === null || clipped.width < 2 || clipped.height < 4) continue;
              if (clipped.left < left) left = clipped.left;
              if (clipped.right > right) right = clipped.right;
              if (clipped.top < top) top = clipped.top;
              if (clipped.bottom > bottom) bottom = clipped.bottom;
            }
            if (!Number.isFinite(left) || right <= left + 2) return null;
            return { left, right, y: top, bottom };
          }

          function collectLedges() {
            const ledges = [];
            const vh = window.innerHeight;
            const composer = findVisibleComposer();
            const cr = composer !== null ? composer.getBoundingClientRect() : null;
            const maxSideRight = cr !== null && cr.left > 140
              ? Math.min(440, cr.left - 4)
              : Math.min(440, window.innerWidth * 0.42);
            const styleCache = new Map();
            const rectCache = new Map();
            const fragments = [];
            const range = document.createRange();

            const walk = (el) => {
              if (!(el instanceof Element)) return;
              if (SKIP_TEXT_TAGS.has(el.tagName)) return;
              if (el.hasAttribute('data-pf-ui') || el.getAttribute('role') === 'tooltip') return;
              if (composer !== null && el === composer) return;
              let cs = styleCache.get(el);
              if (cs === undefined) {
                cs = window.getComputedStyle(el);
                styleCache.set(el, cs);
              }
              if (isStyleHidden(cs)) return;
              let er = rectCache.get(el);
              if (er === undefined) {
                er = el.getBoundingClientRect();
                rectCache.set(el, er);
              }
              if (er.width > 0 && er.height > 0) {
                if (er.left >= maxSideRight || er.bottom < 32 || er.top > vh - 20) return;
              }
              for (let child = el.firstChild; child !== null; child = child.nextSibling) {
                if (child.nodeType === 3) {
                  if (!(child.nodeValue || '').trim()) continue;
                  range.selectNodeContents(child);
                  const rects = range.getClientRects();
                  for (let i = 0; i < rects.length; i += 1) {
                    const raw = rects[i];
                    if (!raw || raw.width < 6 || raw.height < 8 || raw.height > 40) continue;
                    const clipped = clipRectToAncestors(raw, el, styleCache, rectCache);
                    if (clipped === null || clipped.width < 6 || clipped.height < 8) continue;
                    if (clipped.left < 0 || clipped.right > maxSideRight + 2) continue;
                    if (clipped.top < 36 || clipped.top > vh - 58) continue;
                    fragments.push({
                      node: child,
                      lineIdx: i,
                      left: Math.max(0, clipped.left),
                      right: Math.min(maxSideRight, clipped.right),
                      y: clipped.top,
                      bottom: clipped.bottom,
                    });
                  }
                } else if (child.nodeType === 1) {
                  walk(child);
                }
              }
            };
            walk(document.body);

            // 仅合并同一行且间距 <= 10px 的相邻文字，空白处严格留空不可站立
            fragments.sort((a, b) => (Math.abs(a.y - b.y) <= 6 ? a.left - b.left : a.y - b.y));
            for (const f of fragments) {
              const prev = ledges.length > 0 ? ledges[ledges.length - 1] : null;
              if (prev !== null && prev.kind === 'sidebar' && Math.abs(f.y - prev.y) <= 6 && f.left - prev.right <= 10 && f.right > prev.left) {
                prev.left = Math.min(prev.left, f.left);
                prev.right = Math.max(prev.right, f.right);
                prev.y = Math.min(prev.y, f.y);
                prev.bottom = Math.max(prev.bottom, f.bottom);
                prev.items.push({ node: f.node, lineIdx: f.lineIdx });
              } else {
                ledges.push({
                  items: [{ node: f.node, lineIdx: f.lineIdx }],
                  left: f.left,
                  right: f.right,
                  y: f.y,
                  bottom: f.bottom,
                  kind: 'sidebar',
                });
              }
            }

            const validLedges = ledges.filter((l) => l.right - l.left >= 12);
            if (composer !== null && cr !== null) {
              validLedges.push({ el: composer, left: cr.left, right: cr.right, y: cr.top, bottom: cr.bottom, kind: 'composer' });
            }
            return validLedges;
          }

          // 仅匹配脚掌正下方（或略微陷入 <=10px）的文字，空白处不匹配、下方不向上吸附
          function findNearestLedgeBelow(x, y) {
            const cx = x + PET_SIZE * 0.5;
            const footY = y + PET_SIZE - TEXT_FOOT_OVERLAP;
            const ledges = collectLedges();
            let best = null;
            for (const l of ledges) {
              if (l.kind !== 'sidebar') continue;
              if (cx < l.left - FOOT_HALF_TOL || cx > l.right + FOOT_HALF_TOL) continue;
              if (l.y >= footY - 10) {
                if (best === null || l.y < best.y) best = l;
              }
            }
            return best;
          }

          function findLandingLedge(x, prevFootY, nextFootY, ledges = collectLedges()) {
            const cx = x + PET_SIZE * 0.5;
            let hit = null;
            for (const l of ledges) {
              const tol = l.kind === 'composer' ? 12 : FOOT_HALF_TOL;
              if (cx < l.left - tol || cx > l.right + tol) continue;
              if (prevFootY <= l.y + 8 && nextFootY >= l.y - 1) {
                if (hit === null || l.y < hit.y) hit = l;
              }
            }
            return hit;
          }

          function isSameLedge(a, b) {
            if (!a || !b || a.kind !== b.kind) return false;
            if (a.kind === 'composer') return a.el === b.el;
            return Math.abs(a.y - b.y) < 6 && Math.abs(a.left - b.left) < 6 && Math.abs(a.right - b.right) < 6;
          }

          function horizDistToLedge(cx, l) {
            if (cx < l.left) return l.left - cx;
            if (cx > l.right) return cx - l.right;
            return 0;
          }

          // ── 左侧栏任务行识别（运行中行最前面带旋转圈图标 + 当前激活行兜底）──
          function getSidebarMaxRight() {
            const composer = findVisibleComposer();
            const cr = composer !== null ? composer.getBoundingClientRect() : null;
            return cr !== null && cr.left > 140
              ? Math.min(440, cr.left - 4)
              : Math.min(440, window.innerWidth * 0.42);
          }

          function isRunningSpinnerEl(el, cs) {
            const cls = typeof el.className === 'string' ? el.className : (el.className && typeof el.className.baseVal === 'string' ? el.className.baseVal : '');
            if (cs.animationName && cs.animationName !== 'none') return true;
            if (/spin|spinner|loading|running|progress/i.test(cls)) return true;
            if (el.tagName === 'SVG' || el.tagName === 'svg') {
              if (el.querySelector('circle[stroke-dasharray], path[stroke-dasharray]')) return true;
              const styleAnim = el.querySelector('animateTransform, animate');
              if (styleAnim !== null) return true;
            }
            return false;
          }

          function findSidebarRowFromEl(el, maxSideRight) {
            const vh = window.innerHeight;
            let cur = el;
            let fallback = null;
            for (let depth = 0; depth < 6 && cur && cur !== document.body; depth += 1) {
              if (cur.hasAttribute('data-pf-ui') || cur.getAttribute('role') === 'tooltip') return null;
              const r = cur.getBoundingClientRect();
              if (r.height >= 20 && r.height <= 56 && r.width >= 100 && r.right <= maxSideRight + 6 && r.top >= 36 && r.top <= vh - 24) {
                const txt = (cur.textContent || '').replace(/\s+/g, ' ').trim();
                if (txt.length >= 2) {
                  if (cur.tagName === 'BUTTON' || cur.tagName === 'A' || cur.tagName === 'LI' || cur.getAttribute('role') === 'button' || cur.getAttribute('role') === 'treeitem') {
                    return cur;
                  }
                  if (fallback === null) fallback = cur;
                }
              }
              cur = cur.parentElement;
            }
            return fallback;
          }

          function findRunningTaskRows() {
            const rows = [];
            const seen = new Set();
            const vh = window.innerHeight;
            const maxSideRight = getSidebarMaxRight();
            const candidates = document.querySelectorAll('svg, [class*="spin"], [class*="Spin"], [class*="loading"], [class*="Loading"], [class*="progress"], [class*="Progress"], [aria-busy="true"]');
            for (const el of candidates) {
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui], [data-composer-card], [role="tooltip"]')) continue;
              const r = el.getBoundingClientRect();
              if (r.width < 8 || r.height < 8 || r.width > 26 || r.height > 26) continue;
              if (r.left < 0 || r.left > 110 || r.right > maxSideRight) continue;
              if (r.top < 36 || r.top > vh - 24) continue;
              const cs = window.getComputedStyle(el);
              if (isStyleHidden(cs)) continue;
              const parentCs = el.parentElement ? window.getComputedStyle(el.parentElement) : null;
              const isSpin = isRunningSpinnerEl(el, cs) || (parentCs !== null && parentCs.animationName !== 'none');
              if (!isSpin) continue;
              const row = findSidebarRowFromEl(el, maxSideRight);
              if (row !== null && !seen.has(row)) {
                seen.add(row);
                rows.push(row);
              }
            }
            return rows;
          }

          function findActiveTaskRow() {
            const maxSideRight = getSidebarMaxRight();
            const selectors = [
              '[aria-current="page"]',
              '[data-session-active="true"]',
              'aside [aria-selected="true"]',
              'nav [aria-selected="true"]',
              'aside [data-active="true"]',
              'nav [data-active="true"]',
            ];
            for (const sel of selectors) {
              const el = document.querySelector(sel);
              if (el !== null && !el.closest('[data-pf-ui], [data-composer-card]')) {
                const row = findSidebarRowFromEl(el, maxSideRight);
                if (row !== null) return row;
              }
            }
            return null;
          }

          function findRowTitleLedge(rowEl) {
            if (!rowEl || !rowEl.isConnected) return null;
            const rr = rowEl.getBoundingClientRect();
            const ledges = collectLedges().filter((l) => (
              l.kind === 'sidebar' &&
              l.y >= rr.top - 4 &&
              l.y <= rr.bottom + 4 &&
              l.left >= rr.left - 2 &&
              l.right <= rr.right + 4
            ));
            if (ledges.length === 0) return null;
            const nonBadge = ledges.filter((l) => {
              const txt = l.items.map((it) => (it.node && it.node.nodeValue ? it.node.nodeValue.trim() : '')).join('');
              return txt && !TRAILING_BADGE_RE.test(txt);
            });
            const pool = nonBadge.length > 0 ? nonBadge : ledges;
            pool.sort((a, b) => (b.right - b.left) - (a.right - a.left));
            return pool[0];
          }

          function findRowTrailingBadge(rowEl) {
            if (!rowEl || !rowEl.isConnected) return null;
            const rr = rowEl.getBoundingClientRect();
            const elems = rowEl.querySelectorAll('span, div, time, em, small, b, i');
            let best = null;
            for (const el of elems) {
              if (el.children.length > 0) continue;
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui]')) continue;
              const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || txt.length > 10 || !TRAILING_BADGE_RE.test(txt)) continue;
              const r = el.getBoundingClientRect();
              if (r.width < 6 || r.height < 8 || r.width > 72) continue;
              if (r.left < rr.left + rr.width * 0.45 && txt.length > 2) continue;
              best = el;
            }
            return best;
          }

          function findSkewTarget(ledge) {
            if (!ledge || ledge.kind !== 'sidebar' || !ledge.items || ledge.items.length === 0) return null;
            const node = ledge.items[0].node;
            let el = node && node.parentElement ? node.parentElement : null;
            while (el && el !== document.body && el !== document.documentElement) {
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-composer-card]')) return null;
              const r = el.getBoundingClientRect();
              if (r.height > 0 && r.height <= 46 && r.width <= getSidebarMaxRight() + 8) return el;
              el = el.parentElement;
            }
            return null;
          }

          let disposed = false;
          let posX = 0;
          let posY = 0;
          let surface = 'ground';
          let activeLedge = null;
          let facingLeft = false;
          let mode = 'idle'; // 'sleeping' | 'idle' | 'working' | 'moving' | 'falling' | 'goingToSleep' | 'yawning' | 'flopping'
          let currentAction = 'typing';
          let speedMul = 1;

          let frameIdx = 0;
          let frameTimer = null;
          let moveRaf = null;
          let seqTimers = [];
          let behaviorTimer = null;
          let bubbleTimer = null;
          let reportBubbleActive = false;
          let reportBubbleHovering = false;
          let reportBubbleRemainingMs = 0;
          let reportBubbleStartedAt = 0;
          let sessionStartSnapshot = null;
          let reportRefreshTimers = [];
          let lastAmbientBubbleAt = 0;
          let finishDebounceTimer = null;
          let toastTimers = new Set();
          let particleTimers = new Set();

          let isInteracting = false;
          let isSlacking = false;
          let isComposerTyping = false;
          let inputIdleTimer = null;
          let isDragging = false;
          let movedDuringDrag = false;
          let suppressClickUntil = 0;
          let dragStartX = 0;
          let dragStartY = 0;
          let dragOriginX = 0;
          let dragOriginY = 0;
          let dragSamples = [];
          let dragFxTimer = null;
          let recentClicks = [];
          let pokeTimestamps = [];
          let peekEdge = 'right';
          let peekClicks = 0;
          let longCoffeeSticker = null;
          let longCoffeeShownForKey = '';
          let scrollBurstAccum = 0;
          let scrollBurstTs = 0;
          const scrollLastTop = new WeakMap();
          let jokeIdx = 0;

          let lastSessionKey = getActiveSessionKey();
          let wasRunningInSession = false;
          let lastRunningRowEl = null;
          let lastRunningRowScanAt = 0;
          let lastBgRowScanAt = 0;
          let prevRunningRowsSet = new Set();
          let pinnedRunningRowEl = null;
          let perchedRunningRowEl = null;
          let perchedToolCardEl = null;
          let sittingOnSendBtn = false;
          let sendBtnEl = null;
          let activeScript = null;
          let lastScript = null;
          let scriptStepsLeft = 0;
          let scriptTierSwitched = false;
          let lastLedgeKey = '';
          let lastStatKickAt = 0;
          let lastToolStampAt = 0;
          let lastSubmitFxAt = 0;
          let submitFxUntil = 0;
          let lastComposerInputAt = 0;
          let errorStickerRec = null;
          let lastRunElapsedText = '';
          let lastRunElapsedSec = 0;
          let lastStepSig = '';
          let lastStableStepSig = '';
          let lastProgressAt = Date.now();
          let stallMilestoneIdx = 0;
          let lastStepAt = Date.now();
          let lastErrorAt = 0;
          let lastMischiefAt = 0;
          const mischiefStates = new Map();
          const stickers = [];
          const footprints = [];
          const notches = [];
          const thumpTimers = new Set();
          const seenErrorNodes = new WeakSet();
          let observedComposer = null;

          let petSettings = normalizePixelFishSettings(null);
          const runtimeListeners = new Set();
          function emitRuntimeChange(reason = 'state') {
            for (const fn of runtimeListeners) {
              try { fn(reason); } catch {}
            }
          }
          let submerged = false;
          let originalDocTitle = null;
          let bgAlertActive = false;
          const runningRowTitles = new WeakMap();
          let bgDoneTargetRow = null;
          let bgDoneProtectedUntil = 0;
          let pendingCompactCelebrate = false;
          let pendingApprovalEl = null;
          let pendingApprovalSince = 0;
          let approvalAlertedEl = null;
          let approvalPingTimer = null;
          let lastApprovalCheckAt = 0;
          let sessionPeakContextTokens = 0;
          let lastHighContextSweatAt = 0;
          let lastToolIntentAtByKind = { git: 0, test: 0, danger: 0 };
          let pendingGitStep = false;
          let pendingTestStep = false;
          let gestureToggle = 0;
          let lastGestureClickAt = 0;
          let lastGestureShakeAt = 0;
          let shakeSamples = [];
          let quickNoteBarEl = null;
          let roundSeqCounter = 0;
          const rareCatchEls = new Set();

          const pfAudio = createPixelFishAudio(() => Boolean(petSettings.soundEnabled));
          const pfLedger = createPixelFishLedger(emitRuntimeChange);
          const pfMood = createPixelFishMood(emitRuntimeChange);
          const pfUserNotes = createPixelFishUserNotes(() => {
            renderUserNotes();
            emitRuntimeChange();
          });
          const pfWellness = createPixelFishWellness({
            onChange: (reason) => {
              syncPomoBadge();
              emitRuntimeChange(reason);
            },
            onWaterDue: (mins) => {
              if (disposed || submerged || isDragging || surface === 'hooked') return;
              pfAudio.play('alert');
              showSignCard('喝水！', 'normal', 4800, !wasRunningInSession);
              showBubble(`已经连续盯屏 ${mins} 分钟啦，快去喝口水活动下颈椎！`, 3600, 'react');
              spawnParticles(['💧', '☕']);
            },
            onPomodoroPhaseEnd: (endedPhase) => {
              if (disposed || submerged) return;
              pfAudio.play('done');
              if (endedPhase === 'focus') {
                triggerBackgroundAlert('done', '番茄钟完成！', '25 分钟专注结束，快起来休息 5 分钟吧。');
                showSignCard('休息 5m', 'normal', 5200, !wasRunningInSession && !isDragging);
                showBubble('🍅 25 分钟专注完成！奖励你站起来歇 5 分钟～', 4200, 'react');
                spawnParticles(['🍅', '✨', '🎉']);
              } else {
                triggerBackgroundAlert('done', '休息结束！', '5 分钟小憩结束了，回来继续推进吧。');
                showSignCard('开工啦', 'normal', 4200, !wasRunningInSession && !isDragging);
                showBubble('5 分钟休息结束，喝口水继续干活！', 3400, 'react');
                spawnParticles(['⚡', '✨']);
              }
            },
          });

          function featureEnabled(id) { return !petSettings.disabledFeatures.includes(id); }
          function actionEnabled(id) { return !petSettings.disabledActions.includes(id); }
          function syncPomoBadge() {
            if (!pomoBadgeEl) return;
            const st = pfWellness.getState();
            if (st.phase === 'idle' || submerged) {
              if (pomoBadgeEl.classList.contains('pf-pomo-show') || pomoBadgeEl.classList.contains('pf-pomo-break')) {
                pomoBadgeEl.classList.remove('pf-pomo-show', 'pf-pomo-break');
              }
              if (pomoBadgeEl.textContent !== '') pomoBadgeEl.textContent = '';
              return;
            }
            const mins = Math.max(1, Math.ceil(st.remainingSec / 60));
            const nextText = st.phase === 'focus' ? `🍅 ${mins}m` : `☕ ${mins}m`;
            if (pomoBadgeEl.textContent !== nextText) pomoBadgeEl.textContent = nextText;
            const isBreak = st.phase === 'break';
            if (pomoBadgeEl.classList.contains('pf-pomo-break') !== isBreak) {
              pomoBadgeEl.classList.toggle('pf-pomo-break', isBreak);
            }
            if (!pomoBadgeEl.classList.contains('pf-pomo-show')) {
              pomoBadgeEl.classList.add('pf-pomo-show');
            }
          }
          function restoreDocumentTitle() {
            if (originalDocTitle !== null && bgAlertActive) {
              document.title = originalDocTitle;
              bgAlertActive = false;
            }
          }
          function triggerBackgroundAlert(kind, shortTag, bodyText) {
            if (disposed || !petSettings.bgNotifyEnabled) return;
            const inBg = document.visibilityState === 'hidden' || (typeof document.hasFocus === 'function' && !document.hasFocus());
            if (!inBg) return;
            if (!bgAlertActive) originalDocTitle = document.title;
            bgAlertActive = true;
            const base = originalDocTitle || document.title;
            document.title = `[鲸娘] ${shortTag} · ${base}`;
            if ('Notification' in window && Notification.permission === 'granted') {
              try {
                const n = new Notification(`深海鲸娘 · ${shortTag}`, {
                  body: bodyText || '回来瞅一眼吧～',
                  tag: `pf-bg-${kind}`,
                });
                n.onclick = () => {
                  try { window.focus(); } catch {}
                  n.close();
                };
              } catch {}
            }
          }
          function repositionUserNotes() {
            if (!userMemoWrapEl) return;
            const cr = getComposerRect();
            if (cr !== null) {
              const bottomPx = Math.max(18, Math.round(window.innerHeight - cr.top + 10));
              const leftPx = Math.max(12, Math.round(cr.left + 8));
              userMemoWrapEl.style.bottom = `${bottomPx}px`;
              userMemoWrapEl.style.left = `${leftPx}px`;
              userMemoWrapEl.style.right = 'auto';
            } else {
              userMemoWrapEl.style.bottom = '92px';
              userMemoWrapEl.style.left = '16px';
              userMemoWrapEl.style.right = 'auto';
            }
          }
          function renderUserNotes() {
            if (!userMemoWrapEl) return;
            userMemoWrapEl.innerHTML = '';
            if (disposed || submerged || !featureEnabled('userNotes')) return;
            const notes = pfUserNotes.list();
            if (notes.length === 0) return;
            repositionUserNotes();
            for (const note of notes) {
              const row = document.createElement('div');
              row.className = 'pf-user-memo';
              row.setAttribute('data-pf-ui', 'user-memo');
              const pin = document.createElement('span');
              pin.className = 'pf-user-memo-pin';
              pin.textContent = '📌';
              const txt = document.createElement('span');
              txt.className = 'pf-user-memo-text';
              txt.textContent = note.text;
              txt.title = note.text;
              const del = document.createElement('button');
              del.type = 'button';
              del.className = 'pf-user-memo-close';
              del.textContent = '×';
              del.title = '撕掉这张便签';
              del.setAttribute('aria-label', '撕掉便签');
              del.addEventListener('click', (ev) => {
                ev.stopPropagation();
                pfUserNotes.remove(note.id);
                spawnParticles(['✨']);
                if (!wasRunningInSession && !isDragging && mode !== 'sleeping') {
                  showBubble('划掉一条待办，干得漂亮～', 1800, 'react');
                }
              });
              row.append(pin, txt, del);
              userMemoWrapEl.append(row);
            }
          }
          function closeQuickNoteBar() {
            if (quickNoteBarEl) {
              quickNoteBarEl.remove();
              quickNoteBarEl = null;
            }
          }
          function openQuickNoteBar() {
            if (disposed || submerged || !featureEnabled('userNotes')) return false;
            closeQuickNoteBar();
            const bar = document.createElement('div');
            bar.className = 'pf-quick-note-bar';
            bar.setAttribute('data-pf-ui', 'quick-note-bar');
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'pf-quick-note-input';
            input.maxLength = PIXEL_FISH_USER_NOTE_MAX_CHARS;
            input.placeholder = '写一句短备忘，回车让鲸娘贴上…';
            const okBtn = document.createElement('button');
            okBtn.type = 'button';
            okBtn.className = 'pf-quick-note-btn';
            okBtn.textContent = '贴上';
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'button';
            cancelBtn.className = 'pf-quick-note-btn pf-quick-note-btn-cancel';
            cancelBtn.textContent = '取消';
            const submit = () => {
              const res = pfUserNotes.add(input.value);
              if (!res.ok) { input.focus(); return; }
              closeQuickNoteBar();
              playRx('pf-react-jump');
              spawnParticles(['📌', '✨']);
              showBubble(`好嘞，帮你把「${res.note.text}」贴稳了！`, 2400, 'react');
            };
            okBtn.addEventListener('click', submit);
            cancelBtn.addEventListener('click', closeQuickNoteBar);
            input.addEventListener('keydown', (ev) => {
              ev.stopPropagation();
              if (ev.key === 'Enter') { ev.preventDefault(); submit(); }
              else if (ev.key === 'Escape') { ev.preventDefault(); closeQuickNoteBar(); }
            });
            bar.append(input, okBtn, cancelBtn);
            document.body.append(bar);
            quickNoteBarEl = bar;
            window.setTimeout(() => input.focus(), 10);
            return true;
          }
          function setSubmerged(next) {
            const flag = Boolean(next);
            if (flag === submerged) return;
            submerged = flag;
            closeQuickNoteBar();
            if (submerged) {
              stopFishing(true);
              hideSignCard(false);
              stopWeather(true);
              stopMove();
              clearSeqTimers();
              stopBehaviorTimer();
              hideBubble();
              restoreAllMischief(false);
              while (soapBubbles.length > 0) {
                const b = soapBubbles.pop();
                b.popped = true;
                b.el.remove();
              }
              stopSoapBubbleLoop();
              while (toys.length > 0) removeToy(toys[0], true);
              stopToyRaf();
              while (crawlBugs.length > 0) removeCrawlBug(crawlBugs[0], true);
              stopCrawlBugRaf();
              petEl.classList.add('pf-submerged');
              hookEl.classList.remove('pf-hook-show');
              surfaceFinEl.classList.add('pf-fin-show');
            } else {
              petEl.classList.remove('pf-submerged');
              surfaceFinEl.classList.remove('pf-fin-show');
              if (surface === 'hooked') hookEl.classList.add('pf-hook-show');
              playRx('pf-react-jump');
              spawnParticles(['🌊', '✨']);
              showBubble('噗哈——浮出水面，继续盯梢！', 2000, 'react');
              if (wasRunningInSession) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            }
            syncPomoBadge();
            renderUserNotes();
            emitRuntimeChange();
          }
          function pickWorkAction(exclude = null) {
            const enabled = WORK_POOL.filter((id) => actionEnabled(id));
            const choices = enabled.filter((id) => id !== exclude);
            const pool = choices.length > 0 ? choices : enabled;
            return pool.length > 0 ? randomOf(pool) : 'typing';
          }
          function pickIdleAction(preferred = null) {
            if (preferred !== null && actionEnabled(preferred)) return preferred;
            const pool = ['coffee', 'inspect', 'reading', 'thinking'].filter((id) => actionEnabled(id));
            return pool.length > 0 ? randomOf(pool) : pickWorkAction();
          }
          function scaledBubbleMs(ms) {
            return ms > 0 ? Math.max(200, Math.round(ms * petSettings.bubbleScale)) : 0;
          }
          function applyPetSettings(raw, initial = false) {
            const previous = petSettings;
            const next = normalizePixelFishSettings(raw);
            petSettings = next;
            applyPixelFishTextSettings(next.messages, next.persona);
            pfWellness.setWaterMinutes(next.waterReminderMins);
            PET_SIZE = next.size;
            petEl.style.setProperty('--pf-pet-size', `${PET_SIZE}px`);
            if (!next.bgNotifyEnabled) restoreDocumentTitle();
            if (!featureEnabled('approvalRadar')) clearApprovalRadar(false);
            renderUserNotes();
            syncPomoBadge();
            emitRuntimeChange();

            if (!initial) {
              if (!featureEnabled('speechBubbles')) hideBubble();
              if (previous.disabledFeatures.includes('clickReact') === false && !featureEnabled('clickReact')) recentClicks = [];
              if (previous.disabledFeatures.includes('inputCompanion') === false && !featureEnabled('inputCompanion')) {
                window.clearTimeout(inputIdleTimer);
                inputIdleTimer = null;
                isComposerTyping = false;
                backspaceTimes = [];
                if (panicActive) {
                  stopBackspacePanic(false);
                  if (mode === 'panic' && !wasRunningInSession && !isDragging) enterIdleActivity(null, false);
                }
                if (dozeActive) {
                  stopInputDoze(false);
                  if (mode === 'doze' && !wasRunningInSession && !isDragging) enterIdleActivity(null, false);
                }
              }
              if (!featureEnabled('mischief') && !previous.disabledFeatures.includes('mischief')) {
                restoreAllMischief(false);
                while (footprints.length > 0) footprints.pop().remove();
              }
              if (!featureEnabled('autoRoam') && !previous.disabledFeatures.includes('autoRoam')) {
                stopBehaviorTimer();
                if (mode === 'sleeping' && !wasRunningInSession && !isDragging && !isInteracting) enterIdleActivity(null, false);
              } else if (featureEnabled('autoRoam') && previous.disabledFeatures.includes('autoRoam')) {
                if (wasRunningInSession) scheduleNextWorkIdle();
                else scheduleNextIdle();
              }
              if (!featureEnabled('toys')) {
                window.clearTimeout(toySpawnTimer);
                toySpawnTimer = null;
              } else if (previous.disabledFeatures.includes('toys')) scheduleNextToySpawn(true);
              if (!featureEnabled('weather')) {
                window.clearTimeout(weatherNextTimer);
                weatherNextTimer = null;
                if (!previous.disabledFeatures.includes('weather')) stopWeather(true);
              } else if (previous.disabledFeatures.includes('weather')) scheduleNextWeather(true);
              if (!featureEnabled('seasonalProps')) {
                if (hatEl) hatEl.classList.remove('pf-hat-show');
              } else if (previous.disabledFeatures.includes('seasonalProps')) {
                refreshSeasonalHat(true);
              }
              if (!featureEnabled('fishing') && fishingActive) stopFishing(true);
              if (!featureEnabled('bugHunt') && crawlBugs.length > 0) {
                while (crawlBugs.length > 0) removeCrawlBug(crawlBugs[0], true);
              }
              if (!featureEnabled('usageAlert') && (signCardTone === 'warn' || signCardTone === 'crit')) hideSignCard();
              if (next.size !== previous.size) {
                keepPetInBounds();
                applyTransform();
                repositionStickers();
              }
            }
          }

          // 五重趣味互动运行态（吹泡泡 / 小道具玩具 / 狂删字抱头 / 输入打盹 / 撑伞像素雨气泡雨）
          const soapBubbles = [];
          let soapBubbleRaf = null;
          let soapBubbleLastTs = 0;
          const toys = [];
          let toyRaf = null;
          let toyLastTs = 0;
          let toySpawnTimer = null;
          let toyChasing = null;
          let toyHitsLeft = 0;
          let backspaceTimes = [];
          let panicActive = false;
          let panicTimer = null;
          let panicFxTimer = null;
          let inputDozeTimer = null;
          let dozeActive = false;
          let dozeLoopTimer = null;
          let weatherActive = false;
          let weatherKind = 'snow';
          let weatherLayerEl = null;
          let weatherEndTimer = null;
          let weatherNextTimer = null;
          let firstWeatherDone = false;
          let firstToyDone = false;

          // 新动作与互动状态（举牌 / 预警 / 晕倒 / 酷炫收工 / 钓鱼 / 捉虫 / 节日挂件）
          let signCardTimer = null;
          let signCardTone = '';
          let signPoseActive = false;
          let lastUsageAlertCheckAt = 0;
          let lastUsageAlertAt = 0;
          let quotaAlertLevel = 0;
          let contextAlertLevel = 0;
          let errorStreak = 0;
          let sessionHadError = false;
          let hardFallTimes = [];
          let hookPokeTimes = [];
          let fishingActive = false;
          let fishingEl = null;
          let fishingTimers = [];
          let fishingFacingLeft = false;
          const crawlBugs = [];
          let crawlBugRaf = null;
          let crawlBugLastTs = 0;
          let bugChasing = null;
          let activeSeasonalTheme = null;
          let lastFridaySignAt = 0;
          let seasonalCheckTimer = null;
          let umbrellaMode = false;

          // ── 搞破坏工具（纯视觉临时变换 + 独立贴纸/脚印，全部可复原）──
          function restoreMischiefEl(el) {
            const st = mischiefStates.get(el);
            if (!st) return;
            window.clearTimeout(st.timer);
            mischiefStates.delete(el);
            if (!el || !el.isConnected) return;
            if (st.origDisplay !== undefined) el.style.display = st.origDisplay;
            el.style.transform = st.origTransform;
            el.style.transformOrigin = st.origTransformOrigin;
            el.style.transition = st.origTransition;
          }

          function removeSticker(rec, immediate = false, byUser = false) {
            const idx = stickers.indexOf(rec);
            if (idx !== -1) stickers.splice(idx, 1);
            window.clearTimeout(rec.timer);
            if (rec === longCoffeeSticker) longCoffeeSticker = null;
            if (rec === errorStickerRec) errorStickerRec = null;
            if (immediate) {
              rec.el.remove();
              return;
            }
            rec.el.classList.add('pf-sticker-out');
            window.setTimeout(() => rec.el.remove(), 280);
            if (byUser && featureEnabled('moodEngine')) pfMood.adjust(-1);
            if (byUser && mode !== 'sleeping' && mode !== 'pout' && !wasRunningInSession && !isDragging && Math.random() < 0.72) {
              enterPout(4600, '撕我贴纸干嘛');
            }
          }

          function removeNotch(rec, immediate = false) {
            const idx = notches.indexOf(rec);
            if (idx !== -1) notches.splice(idx, 1);
            window.clearTimeout(rec.timer);
            if (immediate) {
              rec.el.remove();
              return;
            }
            rec.el.classList.add('pf-notch-out');
            window.setTimeout(() => rec.el.remove(), 440);
          }

          function getEffectiveBgColor(el) {
            let cur = el;
            while (cur && cur !== document.documentElement) {
              const bg = window.getComputedStyle(cur).backgroundColor;
              if (bg && bg !== 'transparent' && bg !== 'rgba(0, 0, 0, 0)') return bg;
              cur = cur.parentElement;
            }
            return document.body.hasAttribute('data-ds-dark-theme') ? '#1e2026' : '#eceef2';
          }

          function restoreAllMischief(fromUserPoke = false) {
            const fixed = mischiefStates.size > 0 || stickers.length > 0 || notches.length > 0;
            for (const el of Array.from(mischiefStates.keys())) restoreMischiefEl(el);
            while (stickers.length > 0) removeSticker(stickers[0], !fromUserPoke, false);
            while (notches.length > 0) removeNotch(notches[0], !fromUserPoke);
            if (fromUserPoke && fixed) {
              spawnParticles(['✨', '💙']);
              showBubble(randomOf(RESTORE_LINES), 1500, 'normal');
            }
            return fixed;
          }

          function repositionStickers() {
            const vh = window.innerHeight;
            for (let i = stickers.length - 1; i >= 0; i -= 1) {
              const rec = stickers[i];
              if (!rec.targetEl || !rec.targetEl.isConnected) {
                removeSticker(rec, true, false);
                continue;
              }
              const r = rec.targetEl.getBoundingClientRect();
              if (r.width === 0 || r.bottom < 20 || r.top > vh - 12) {
                rec.el.style.visibility = 'hidden';
                continue;
              }
              rec.el.style.visibility = 'visible';
              const x = Math.max(4, Math.min(window.innerWidth - 52, r.left + rec.offsetX));
              const y = Math.max(4, Math.min(vh - 22, r.top + rec.offsetY));
              rec.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rec.angle}deg)`;
            }
            for (let i = notches.length - 1; i >= 0; i -= 1) {
              const rec = notches[i];
              if (!rec.targetEl || !rec.targetEl.isConnected) {
                removeNotch(rec, true);
                continue;
              }
              const r = rec.targetEl.getBoundingClientRect();
              if (r.width === 0 || r.bottom < 20 || r.top > vh - 12) {
                rec.el.style.visibility = 'hidden';
                continue;
              }
              rec.el.style.visibility = 'visible';
              const x = Math.max(4, Math.min(window.innerWidth - 14, r.left + rec.offsetX));
              const y = Math.max(4, Math.min(vh - 16, r.top + rec.offsetY));
              rec.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
            }
          }

          function biteTextNotch(ledge, rowEl = null) {
            if (disposed || reducedMotion() || !featureEnabled('mischief') || !ledge || ledge.kind !== 'sidebar') return false;
            const anchorEl = rowEl || findSidebarRowFromEl(ledge.items?.[0]?.node?.parentElement || null, getSidebarMaxRight());
            if (!anchorEl || !anchorEl.isConnected) return false;
            while (notches.length >= MAX_NOTCHES) removeNotch(notches[0], true);
            const ar = anchorEl.getBoundingClientRect();
            const el = document.createElement('span');
            el.className = 'pf-bite-notch';
            el.setAttribute('data-pf-ui', 'notch');
            el.style.setProperty('--pf-notch-bg', getEffectiveBgColor(anchorEl));
            const rec = {
              el,
              targetEl: anchorEl,
              offsetX: Math.max(8, Math.min(ar.width - 14, ledge.right - ar.left - 8)),
              offsetY: Math.max(0, (ledge.y - ar.top) + Math.max(0, (ledge.bottom - ledge.y - 14) * 0.5)),
              timer: null,
            };
            rec.timer = window.setTimeout(() => removeNotch(rec, false), randRange(NOTCH_LIFE_MS - 1500, NOTCH_LIFE_MS + 1800));
            document.body.append(el);
            notches.push(rec);
            repositionStickers();
            spawnParticles(['·', '💢', '✨']);
            return true;
          }

          function placeSticker(targetEl, offsetX, offsetY, text, tone = 'note', lifeMs = STICKER_LIFE_MS) {
            if (disposed || !featureEnabled('mischief') || !targetEl || !targetEl.isConnected) return null;
            while (stickers.length >= MAX_STICKERS) removeSticker(stickers[0], true);
            const el = document.createElement('span');
            el.className = `pf-sticker${tone === 'done' ? ' pf-sticker-done' : (tone === 'stall' ? ' pf-sticker-stall' : (tone === 'error' ? ' pf-sticker-error' : (tone === 'coffee' ? ' pf-sticker-coffee' : '')))}`;
            el.setAttribute('data-pf-ui', 'sticker');
            if (tone === 'coffee') {
              el.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg><span></span>';
              el.querySelector('span').textContent = text;
              el.title = '长任务提示（点击隐藏）';
            } else {
              el.textContent = text;
              el.title = '点一下撕掉';
            }
            const rec = {
              el,
              targetEl,
              offsetX,
              offsetY,
              angle: tone === 'coffee' ? '0' : randRange(-14, 14).toFixed(1),
              timer: null,
            };
            el.addEventListener('click', (event) => {
              event.stopPropagation();
              removeSticker(rec, false, tone !== 'coffee');
              spawnParticles(['✨']);
            });
            rec.timer = window.setTimeout(() => removeSticker(rec, false), lifeMs);
            document.body.append(el);
            stickers.push(rec);
            repositionStickers();
            return rec;
          }

          function dropFootprint(x, y) {
            if (disposed || reducedMotion() || !featureEnabled('mischief')) return;
            while (footprints.length >= MAX_FOOTPRINTS) {
              const old = footprints.shift();
              old.remove();
            }
            const fp = document.createElement('span');
            fp.className = 'pf-footprint';
            fp.setAttribute('data-pf-ui', 'footprint');
            const ang = randRange(-26, 26).toFixed(1);
            fp.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${ang}deg)`;
            document.body.append(fp);
            footprints.push(fp);
            const t = window.setTimeout(() => {
              fp.classList.add('pf-footprint-out');
              window.setTimeout(() => {
                fp.remove();
                const i = footprints.indexOf(fp);
                if (i !== -1) footprints.splice(i, 1);
              }, 950);
              thumpTimers.delete(t);
            }, FOOTPRINT_LIFE_MS);
            thumpTimers.add(t);
          }

          function thumpRow(rowEl) {
            if (!rowEl || !rowEl.isConnected || reducedMotion() || !featureEnabled('mischief')) return;
            rowEl.classList.remove('pf-title-thump');
            void rowEl.offsetWidth;
            rowEl.classList.add('pf-title-thump');
            const t = window.setTimeout(() => {
              rowEl.classList.remove('pf-title-thump');
              thumpTimers.delete(t);
            }, 340);
            thumpTimers.add(t);
          }

          function stompSkewLedge(ledge, strong = false) {
            if (disposed || reducedMotion() || !featureEnabled('mischief')) return false;
            const target = findSkewTarget(ledge);
            if (target === null) return false;
            if (!mischiefStates.has(target) && mischiefStates.size >= MAX_SKEWED_ROWS) {
              const oldest = mischiefStates.keys().next().value;
              if (oldest) restoreMischiefEl(oldest);
            }
            const existing = mischiefStates.get(target);
            if (existing) window.clearTimeout(existing.timer);
            const origTransform = existing ? existing.origTransform : target.style.transform;
            const origTransformOrigin = existing ? existing.origTransformOrigin : target.style.transformOrigin;
            const origTransition = existing ? existing.origTransition : target.style.transition;
            const origDisplay = existing ? existing.origDisplay : target.style.display;
            const cs = window.getComputedStyle(target);
            if (cs.display === 'inline') target.style.display = 'inline-block';
            const sign = Math.random() < 0.5 ? -1 : 1;
            const deg = sign * randRange(strong ? 5.5 : 3.8, strong ? 8.5 : 6.8);
            const dropY = randRange(strong ? 4 : 2.8, strong ? 6.5 : 5);
            target.style.transformOrigin = `${randRange(22, 68).toFixed(0)}% 50%`;
            target.style.transition = 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)';
            target.style.transform = `translateY(${dropY.toFixed(1)}px) rotate(${deg.toFixed(1)}deg)`;
            const timer = window.setTimeout(() => restoreMischiefEl(target), SKEW_RESTORE_MS);
            mischiefStates.set(target, { origTransform, origTransformOrigin, origTransition, origDisplay, timer, kind: 'skew' });
            spawnParticles(['💥', '✨']);
            dropFootprint(posX + PET_SIZE * 0.5 - 4, posY + PET_SIZE - TEXT_FOOT_OVERLAP - 2);
            return true;
          }

          const badgeBonkStates = new WeakMap();

          function kickTrailingBadge(rowEl) {
            if (disposed || reducedMotion() || !featureEnabled('mischief') || !rowEl) return false;
            const badge = findRowTrailingBadge(rowEl);
            if (badge === null) return false;
            const prev = badgeBonkStates.get(badge);
            if (prev) {
              window.clearTimeout(prev.timer);
              thumpTimers.delete(prev.timer);
            }
            const origDisplay = prev ? prev.origDisplay : badge.style.display;
            const cs = window.getComputedStyle(badge);
            if (cs.display === 'inline') badge.style.display = 'inline-block';
            badge.classList.remove('pf-badge-bonk');
            void badge.offsetWidth;
            badge.classList.add('pf-badge-bonk');
            const timer = window.setTimeout(() => {
              badge.classList.remove('pf-badge-bonk');
              badge.style.display = origDisplay;
              badgeBonkStates.delete(badge);
              thumpTimers.delete(timer);
            }, 440);
            thumpTimers.add(timer);
            badgeBonkStates.set(badge, { origDisplay, timer });
            spawnParticles(['💨', '⚡']);
            return true;
          }

          function walkOnRowTo(targetX, y, speedPx, onDone) {
            if (disposed || isDragging || reducedMotion() || Math.abs(targetX - posX) <= 14) {
              if (!disposed && !isDragging) onDone?.();
              return;
            }
            mode = 'moving';
            facingLeft = targetX < posX;
            setWrapAnim('');
            startFrameLoop(WALK_FRAMES, Math.max(58, WALK_FRAME_MS - 8), false);
            moveLinear(targetX, y, speedPx, () => {
              if (disposed || isDragging) return;
              onDone?.();
            });
          }

          function playRowKickBadgeAction(rowEl, onDone = null, opts = {}) {
            if (disposed || isDragging || reducedMotion() || !featureEnabled('mischief') || !rowEl || !rowEl.isConnected) return false;
            const badge = findRowTrailingBadge(rowEl);
            if (badge === null || !badge.isConnected) return false;
            stopMove();
            clearSeqTimers();
            const origX = posX;
            const rowY = posY;
            const rr = rowEl.getBoundingClientRect();
            const br = badge.getBoundingClientRect();
            const standX = Math.max(rr.left + 4, Math.min(rr.right - PET_SIZE - 8, br.left - PET_SIZE * 0.72));
            const returnAfter = opts.returnAfter !== false;
            const finish = () => {
              if (disposed || isDragging) return;
              if (returnAfter && rowEl.isConnected && Math.abs(origX - posX) > 16) {
                walkOnRowTo(origX, rowY, GROUND_WALK_SPEED * 1.45, () => onDone?.(true));
              } else {
                onDone?.(true);
              }
            };
            walkOnRowTo(standX, rowY, GROUND_WALK_SPEED * 1.45, () => {
              if (disposed || isDragging || !rowEl.isConnected) {
                onDone?.(false);
                return;
              }
              const liveBadge = findRowTrailingBadge(rowEl);
              if (liveBadge === null || !liveBadge.isConnected) {
                finish();
                return;
              }
              const lbr = liveBadge.getBoundingClientRect();
              facingLeft = (lbr.left + lbr.width * 0.5) < (posX + PET_SIZE * 0.5);
              stopFrameLoop();
              imgEl.src = SPRITES.prop_kick;
              playRx('pf-prop-kick-anim');
              applyTransform();
              afterSeq(140, () => {
                if (disposed || isDragging || !rowEl.isConnected) return;
                if (kickTrailingBadge(rowEl)) thumpRow(rowEl);
              });
              afterSeq(360, finish);
            });
            return true;
          }

          function playRowStampAction(rowEl, text, tone = 'note', lifeMs = STICKER_LIFE_MS, onDone = null, opts = {}) {
            if (disposed || isDragging || !featureEnabled('mischief') || !rowEl || !rowEl.isConnected) return false;
            stopMove();
            clearSeqTimers();
            const origX = posX;
            const rowY = posY;
            const rr = rowEl.getBoundingClientRect();
            const tl = opts.titleLedge !== undefined ? opts.titleLedge : findRowTitleLedge(rowEl);
            const ox = opts.offsetX !== undefined
              ? opts.offsetX
              : (tl !== null ? Math.max(24, Math.min(rr.width - 42, (tl.right - rr.left) + 6)) : Math.max(24, rr.width - 78));
            const oy = opts.offsetY !== undefined ? opts.offsetY : 4;
            const stampAbsX = rr.left + ox;
            const standX = opts.skipWalk
              ? posX
              : Math.max(rr.left + 4, Math.min(rr.right - PET_SIZE - 10, stampAbsX - PET_SIZE * 0.65));
            const returnAfter = opts.returnAfter !== false;
            const finish = (rec = null) => {
              if (disposed || isDragging) return;
              if (returnAfter && !opts.skipWalk && rowEl.isConnected && Math.abs(origX - posX) > 16) {
                walkOnRowTo(origX, rowY, GROUND_WALK_SPEED * 1.45, () => onDone?.(rec));
              } else {
                onDone?.(rec);
              }
            };
            const doBat = () => {
              if (disposed || isDragging || !rowEl.isConnected) {
                onDone?.(null);
                return;
              }
              facingLeft = stampAbsX < (posX + PET_SIZE * 0.5);
              stopFrameLoop();
              imgEl.src = SPRITES.prop_bat;
              playRx('pf-prop-bat-anim');
              applyTransform();
              let createdRec = null;
              afterSeq(120, () => {
                if (disposed || isDragging || !rowEl.isConnected) return;
                createdRec = placeSticker(rowEl, ox, oy, text, tone, lifeMs);
                if (createdRec !== null) {
                  thumpRow(rowEl);
                  spawnParticles(['✨']);
                  opts.onStamped?.(createdRec);
                }
              });
              afterSeq(320, () => finish(createdRec));
            };
            if (opts.skipWalk || reducedMotion()) doBat();
            else walkOnRowTo(standX, rowY, GROUND_WALK_SPEED * 1.45, doBat);
            return true;
          }

          function playLedgeSkewAction(ledge, strong = false, onDone = null) {
            if (disposed || isDragging || reducedMotion() || !featureEnabled('mischief') || !ledge) return false;
            if (findSkewTarget(ledge) === null) return false;
            stopMove();
            clearSeqTimers();
            stopFrameLoop();
            imgEl.src = SPRITES.prop_kick;
            playRx('pf-prop-kick-anim');
            applyTransform();
            afterSeq(140, () => {
              if (disposed || isDragging) return;
              stompSkewLedge(ledge, strong);
            });
            afterSeq(340, () => onDone?.(true));
            return true;
          }

          function performLocalMischief(ledge = activeLedge, rowEl = null, force = false, onDone = null, fromImpact = false) {
            if (disposed || submerged || isDragging || reducedMotion() || !featureEnabled('mischief')) return false;
            const now = Date.now();
            const moodMul = featureEnabled('moodEngine') ? pfMood.mischiefWeightMul() : 1;
            const effectiveCooldown = Math.round(MISCHIEF_COOLDOWN_MS / Math.max(0.4, moodMul));
            if (!force && now - lastMischiefAt < effectiveCooldown) return false;
            if (!ledge || ledge.kind !== 'sidebar') return false;
            const targetRow = rowEl || findSidebarRowFromEl(ledge.items?.[0]?.node?.parentElement || null, getSidebarMaxRight());
            // 高处砸落瞬间自带落地动作，直接踩歪/啃缺口，不再打断落地帧
            if (fromImpact) {
              const impacted = stompSkewLedge(ledge, true) || biteTextNotch(ledge, targetRow);
              if (impacted) {
                lastMischiefAt = now;
                showAmbientBubble(randomOf(MISCHIEF_LINES), 1500, 0.25, 'react');
              }
              onDone?.(impacted);
              return impacted;
            }
            const roll = Math.random();
            let started = false;
            const doneCb = (ok) => {
              if (ok) showAmbientBubble(randomOf(MISCHIEF_LINES), 1500, 0.25, 'react');
              onDone?.(ok);
            };
            if (roll < 0.30) {
              started = playLedgeSkewAction(ledge, false, doneCb);
            } else if (roll < 0.54) {
              if (biteTextNotch(ledge, targetRow)) {
                playRx('pf-react-jump');
                started = true;
                afterSeq(260, () => doneCb(true));
              }
            } else if (roll < 0.78 && targetRow !== null) {
              started = playRowKickBadgeAction(targetRow, doneCb);
            }
            if (!started && targetRow !== null) {
              const rr = targetRow.getBoundingClientRect();
              const ox = Math.max(24, Math.min(rr.width - 48, (ledge.right - rr.left) + 6));
              started = playRowStampAction(targetRow, randomOf(MISCHIEF_STICKERS), 'note', STICKER_LIFE_MS, doneCb, { offsetX: ox, titleLedge: ledge });
            }
            if (!started) started = playLedgeSkewAction(ledge, false, doneCb);
            if (started) lastMischiefAt = now;
            return started;
          }

          function onPerchedRunningRowEnter() {
            if (disposed || isDragging || !perchedRunningRowEl) return;
            const prevRow = perchedRunningRowEl;
            pinnedRunningRowEl = null;
            detachPerchedRunningRow();
            spawnParticles(['💢']);
            showAmbientBubble(randomOf(TASK_DODGE_LINES), 1400, 0.65, 'react');
            if (surface !== 'ledge') return;
            // 悬停躲避必须不受 wasRunningInSession 阻止：优先跳向附近文字，否则直接跳落
            const curY = posY + PET_SIZE - TEXT_FOOT_OVERLAP;
            const curCx = posX + PET_SIZE * 0.5;
            const prevRect = prevRow.getBoundingClientRect();
            const altLedges = collectLedges().filter((l) => (
              l.kind === 'sidebar' &&
              (l.y < prevRect.top - 6 || l.y > prevRect.bottom + 6) &&
              l.y - curY >= -MAX_JUMP_UP_PX &&
              l.y - curY <= MAX_DROP_DOWN_PX &&
              horizDistToLedge(curCx, l) <= MAX_HOP_DX_DOWN
            ));
            if (altLedges.length > 0) {
              hopToLedge(randomOf(altLedges), () => {
                if (wasRunningInSession) {
                  setWorkAction(pickWorkAction(), null, null, 0);
                  scheduleNextWorkIdle();
                } else {
                  enterIdleActivity(null, false);
                }
              }, true);
              return;
            }
            dropToGround(() => {
              if (wasRunningInSession) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            }, false, true);
          }

          function detachPerchedRunningRow() {
            if (perchedRunningRowEl !== null) {
              perchedRunningRowEl.removeEventListener('pointerenter', onPerchedRunningRowEnter);
              perchedRunningRowEl = null;
            }
          }

          function attachPerchedRunningRow(rowEl) {
            if (perchedRunningRowEl === rowEl) return;
            detachPerchedRunningRow();
            if (rowEl && rowEl.isConnected) {
              perchedRunningRowEl = rowEl;
              rowEl.addEventListener('pointerenter', onPerchedRunningRowEnter);
            }
          }

          // ── 主区域互动：M7 踢小药丸 + 坐发送按钮弹飞 / M3 踩用户气泡 / M2 蹲工具卡片监工 ──
          function findSendButton(composerEl = findVisibleComposer()) {
            if (!composerEl) return null;
            const cr = composerEl.getBoundingClientRect();
            const btns = Array.from(composerEl.querySelectorAll('button')).filter((b) => (
              !b.hasAttribute('data-pf-ui') && !b.closest('[data-pf-ui]') && b.getClientRects().length > 0
            ));
            for (const b of btns) {
              const label = `${b.getAttribute('aria-label') || ''} ${b.getAttribute('title') || ''}`;
              if (/发送|send|submit/i.test(label)) return b;
            }
            let best = null;
            for (const b of btns) {
              const r = b.getBoundingClientRect();
              if (r.width < 22 || r.height < 22 || r.width > 56 || r.height > 56) continue;
              if (r.right < cr.right - 96 || r.bottom < cr.bottom - 72) continue;
              if (best === null || r.right > best.getBoundingClientRect().right) best = b;
            }
            return best;
          }

          function detachSendBtn() {
            if (sendBtnEl !== null) {
              sendBtnEl.removeEventListener('click', onSendButtonClick, true);
              sendBtnEl = null;
            }
            sittingOnSendBtn = false;
          }

          function launchFromSendButton() {
            if (!sittingOnSendBtn || disposed || isDragging) return false;
            detachSendBtn();
            detachPerchedRunningRow();
            perchedToolCardEl = null;
            spawnParticles(['🚀', '✨', '💨']);
            showAmbientBubble('起飞啦——！', 1400, 0.55, 'react');
            throwWithVelocity(randRange(-340, -160), randRange(-580, -450));
            return true;
          }

          function onSendButtonClick() {
            if (sittingOnSendBtn) {
              launchFromSendButton();
              return;
            }
            if (!disposed && !isDragging && mode !== 'sleeping' && surface === 'ground' && featureEnabled('inputCompanion')) {
              playSubmitSendFx();
            }
          }

          function isOnComposerTop(cr = getComposerRect()) {
            if (cr === null) return false;
            const cx = posX + PET_SIZE * 0.5;
            const topY = Math.max(4, cr.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
            return surface === 'ground' && cx >= cr.left - 18 && cx <= cr.right + 18 && Math.abs(posY - topY) <= 14;
          }

          function jumpToPoint(destX, destY, onDone, allowDuringWork = false, liveDestFn = null) {
            if (disposed || isDragging) return;
            stopMove();
            clearSeqTimers();
            const startX = posX;
            const startY = posY;
            const dist = Math.hypot(destX - startX, destY - startY);
            if (dist < 6 || reducedMotion()) {
              posX = destX;
              posY = destY;
              applyTransform();
              onDone?.();
              return;
            }
            const durationMs = Math.max(320, Math.min(760, 260 + dist * 1.2));
            const goingDown = destY > startY + 20;
            const arcH = goingDown
              ? Math.max(12, Math.min(28, dist * 0.16))
              : Math.max(18, Math.min(48, Math.abs(destY - startY) * 0.36 + 20));
            surface = 'air';
            activeLedge = null;
            mode = 'moving';
            facingLeft = destX < startX;
            stopFrameLoop();
            imgEl.src = SPRITES.jump_crouch;
            playRx('pf-jump-crouch');
            applyTransform();

            const launch = () => {
              if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
              setWrapAnim('');
              let lastPose = 'jump_up';
              imgEl.src = SPRITES.jump_up;
              const t0 = performance.now();
              let prevY = startY;
              const step = (ts) => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                const p = Math.min(1, (ts - t0) / durationMs);
                const live = liveDestFn !== null ? liveDestFn() : { x: destX, y: destY };
                posX = startX + (live.x - startX) * p;
                posY = startY + (live.y - startY) * p - 4 * arcH * p * (1 - p);
                const curPose = posY <= prevY + 0.05 && p < 0.58 ? 'jump_up' : 'jump_fall';
                prevY = posY;
                if (curPose !== lastPose) {
                  lastPose = curPose;
                  imgEl.src = SPRITES[curPose];
                }
                applyTransform();
                if (p >= 1) {
                  moveRaf = null;
                  posX = live.x;
                  posY = live.y;
                  imgEl.src = SPRITES.jump_crouch;
                  playRx('pf-jump-land');
                  applyTransform();
                  afterSeq(100, () => onDone?.());
                  return;
                }
                moveRaf = window.requestAnimationFrame(step);
              };
              moveRaf = window.requestAnimationFrame(step);
            };
            if (reducedMotion()) launch();
            else afterSeq(95, launch);
          }

          // 全物理去往左/右墙并攀爬到指定高度：绝不在虚空里斜着走路！
          function travelToWallAndClimb(side, climbTargetY, onArrived, allowDuringWork = false) {
            if (disposed || isDragging) return;
            const wx = side === 'leftWall' ? leftWallX() : rightWallX();
            const climbNow = () => {
              if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
              surface = side;
              activeLedge = null;
              facingLeft = side === 'leftWall';
              mode = 'moving';
              setWrapAnim('');
              startFrameLoop(CLIMB_FRAMES, CLIMB_FRAME_MS, false);
              applyTransform();
              moveLinear(wx, climbTargetY, CLIMB_SPEED, () => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                onArrived?.();
              });
            };
            // 已在该墙上：直接垂直攀爬
            if (surface === side) {
              climbNow();
              return;
            }
            // 在顶边：先横抓顶到该墙，再顺墙攀爬
            if (surface === 'ceiling') {
              mode = 'moving';
              facingLeft = wx < posX;
              setWrapAnim('');
              startFrameLoop(CEIL_FRAMES, CEIL_FRAME_MS, false);
              applyTransform();
              moveLinear(wx, ceilingY(), GROUND_WALK_SPEED * 0.65, climbNow);
              return;
            }
            // 在侧栏文字 / 工具卡片上：向左墙直接水平起跳抓壁；向右墙先下落到地面再过去
            if (surface === 'ledge' || surface === 'toolCard') {
              if (side === 'leftWall' && posX <= getSidebarMaxRight() + 80) {
                jumpToPoint(wx, Math.max(20, Math.min(window.innerHeight - PET_SIZE, posY)), climbNow, allowDuringWork);
                return;
              }
              dropToGround(() => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                travelToWallAndClimb(side, climbTargetY, onArrived, allowDuringWork);
              }, false, false);
              return;
            }
            // 在对面墙上：先重力下落到底再贴地过去
            if (surface === 'leftWall' || surface === 'rightWall') {
              dropToGround(() => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                travelToWallAndClimb(side, climbTargetY, onArrived, allowDuringWork);
              }, false, false);
              return;
            }
            // 在输入框顶沿或内部底栏：沿当前实地面平走到边沿，再跳落/起跳到墙脚抓墙攀爬
            const cr = getComposerRect();
            const floorY = getFloorY();
            const tier = getGroundTier(posX, posY, cr);
            if (cr !== null && (tier === 'composerTop' || tier === 'composerInside')) {
              const edgeX = side === 'leftWall'
                ? Math.max(4, cr.left + 8)
                : Math.min(window.innerWidth - PET_SIZE - 4, cr.right - PET_SIZE - 8);
              const tierY = tier === 'composerTop' ? getComposerTopY(cr) : getComposerInsideY(cr);
              const jumpOff = () => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                // 若离墙很近就小跳到墙面；否则先跳落到最底边再贴底平走过去
                if (Math.abs(wx - edgeX) <= 140) {
                  jumpToPoint(wx, floorY, climbNow, allowDuringWork);
                } else {
                  const landX = side === 'leftWall' ? Math.max(4, edgeX - 80) : Math.min(window.innerWidth - PET_SIZE - 4, edgeX + 80);
                  jumpToPoint(landX, floorY, () => {
                    if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                    surface = 'ground';
                    mode = 'moving';
                    facingLeft = wx < posX;
                    setWrapAnim('');
                    startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                    moveLinear(wx, floorY, GROUND_WALK_SPEED, climbNow);
                  }, allowDuringWork);
                }
              };
              if (Math.abs(posX - edgeX) <= 12) {
                jumpOff();
                return;
              }
              mode = 'moving';
              facingLeft = edgeX < posX;
              setWrapAnim('');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
              moveLinear(edgeX, tierY, GROUND_WALK_SPEED, jumpOff);
              return;
            }
            // 不在最底边时直接跳落到最底边再平走过去，避免递归调用 dropToGround 命中中间层造成死循环
            if (Math.abs(posY - floorY) > 14) {
              jumpToPoint(posX, floorY, () => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                surface = 'ground';
                mode = 'moving';
                facingLeft = wx < posX;
                setWrapAnim('');
                startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                moveLinear(wx, floorY, GROUND_WALK_SPEED, climbNow);
              }, allowDuringWork);
              return;
            }
            mode = 'moving';
            facingLeft = wx < posX;
            setWrapAnim('');
            startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
            moveLinear(wx, floorY, GROUND_WALK_SPEED, climbNow);
          }

          function sitOnSendButton() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return false;
            const btn = findSendButton();
            const cr = getComposerRect();
            if (!btn || !cr) return false;
            const r = btn.getBoundingClientRect();
            const destX = Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, r.left + (r.width - PET_SIZE) * 0.5));
            const destY = Math.max(4, r.top - PET_SIZE + 8);
            const topY = Math.max(4, cr.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
            perchedToolCardEl = null;
            detachPerchedRunningRow();

            const settleOnBtn = () => {
              if (disposed || isDragging || wasRunningInSession || !btn.isConnected) return;
              detachSendBtn();
              sendBtnEl = btn;
              sittingOnSendBtn = true;
              btn.addEventListener('click', onSendButtonClick, true);
              surface = 'ground';
              mode = 'idle';
              currentAction = Math.random() < 0.5 ? 'coffee' : 'thinking';
              facingLeft = false;
              setWrapAnim('pf-gentle-float');
              startFrameLoop([currentAction], 900, false);
              applyTransform();
              scheduleNextIdle();
            };

            const hopIntoBtn = () => {
              jumpToPoint(destX, destY, settleOnBtn, false, () => {
                if (!btn.isConnected) return { x: destX, y: destY };
                const live = btn.getBoundingClientRect();
                return { x: Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, live.left + (live.width - PET_SIZE) * 0.5)), y: Math.max(4, live.top - PET_SIZE + 8) };
              });
            };

            const tier = getGroundTier(posX, posY, cr);
            const tierY = tier === 'composerTop' ? topY : (tier === 'composerInside' ? getComposerInsideY(cr) : getFloorY());
            // 仅在地面/输入框三层内触发：先沿当前实地面平走到目标 X 正上方/下方，再短距小跳上去！
            if (surface === 'ground') {
              if (Math.abs(posX - destX) <= 28) {
                hopIntoBtn();
                return true;
              }
              mode = 'moving';
              facingLeft = destX < posX;
              setWrapAnim('');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
              moveLinear(destX, tierY, GROUND_WALK_SPEED, hopIntoBtn);
              return true;
            }
            if (Math.hypot(destX - posX, destY - posY) <= 170) {
              hopIntoBtn();
              return true;
            }
            return false;
          }

          function kickComposerStatPill() {
            if (disposed || isDragging || isInteracting || reducedMotion() || !featureEnabled('mischief')) return false;
            if (surface !== 'ground') return false;
            const now = Date.now();
            if (now - lastStatKickAt < STAT_KICK_COOLDOWN_MS) return false;
            const cr = getComposerRect();
            if (!cr) return false;
            const tier = getGroundTier(posX, posY, cr);
            // 仅在对话框内部底栏或窗口最底边（贴近统计栏）时才触发，绝不隔着整个输入框隔空踢偏
            if (tier === 'composerTop') return false;
            const stats = Array.from(document.querySelectorAll('[data-composer-stat]')).filter((el) => (
              !el.hasAttribute('data-pf-ui') && !el.closest('[data-pf-ui]') && el.getClientRects().length > 0
            ));
            if (stats.length === 0) return false;
            const pill = randomOf(stats);
            const pr = pill.getBoundingClientRect();
            const tx = Math.max(6, Math.min(window.innerWidth - PET_SIZE - 6, pr.left + (pr.width - PET_SIZE) * 0.5));
            const floorY = getFloorY();
            detachSendBtn();
            perchedToolCardEl = null;

            const doKick = () => {
              if (disposed || isDragging || !pill.isConnected) return;
              const livePr = pill.getBoundingClientRect();
              const cx = posX + PET_SIZE * 0.5;
              const footY = posY + PET_SIZE;
              // 再次校验实际接触距离，确保脚真的到了药丸旁边才踢偏
              if (cx < livePr.left - 24 || cx > livePr.right + 24 || footY < livePr.top - 16 || posY > livePr.bottom + 12) {
                surface = 'ground';
                enterIdleActivity(null, false);
                return;
              }
              surface = 'ground';
              lastStatKickAt = Date.now();
              const existing = mischiefStates.get(pill);
              if (existing) window.clearTimeout(existing.timer);
              const origTransform = existing ? existing.origTransform : pill.style.transform;
              const origTransformOrigin = existing ? existing.origTransformOrigin : pill.style.transformOrigin;
              const origTransition = existing ? existing.origTransition : pill.style.transition;
              const origDisplay = existing ? existing.origDisplay : pill.style.display;
              const cs = window.getComputedStyle(pill);
              if (cs.display === 'inline') pill.style.display = 'inline-block';
              const dir = Math.random() < 0.5 ? -1 : 1;
              pill.style.transformOrigin = 'center center';
              pill.style.transition = 'transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)';
              pill.style.transform = `translate(${(dir * randRange(10, 16)).toFixed(1)}px, ${randRange(4, 8).toFixed(1)}px) rotate(${(dir * randRange(14, 28)).toFixed(1)}deg)`;
              const timer = window.setTimeout(() => restoreMischiefEl(pill), BADGE_RESTORE_MS);
              mischiefStates.set(pill, { origTransform, origTransformOrigin, origTransition, origDisplay, timer, kind: 'kick' });
              playRx('pf-react-tail');
              spawnParticles(['💨', '⚡']);
              showAmbientBubble(randomOf(MISCHIEF_LINES), 1500, 0.25, 'react');
              enterIdleActivity(null, false);
            };

            const afterWalk = () => {
              if (tier === 'floor') doKick();
              else jumpToPoint(tx, floorY, doKick, false);
            };
            if (Math.abs(posX - tx) <= 24) {
              afterWalk();
              return true;
            }
            const tierY = tier === 'composerInside' ? getComposerInsideY(cr) : floorY;
            mode = 'moving';
            facingLeft = tx < posX;
            setWrapAnim('');
            startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
            moveLinear(tx, tierY, GROUND_WALK_SPEED, afterWalk);
            return true;
          }

          // 发送对话时的轻盈目送反馈：抬手小跳（设保护窗防止 beginWorking 瞬间覆盖）
          function playSubmitSendFx() {
            if (disposed || isDragging || mode === 'sleeping' || surface !== 'ground') return false;
            const now = Date.now();
            if (now - lastSubmitFxAt < 350) return true;
            lastSubmitFxAt = now;
            submitFxUntil = now + 620;
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            stopFrameLoop();
            imgEl.src = actionEnabled('celebrate') ? SPRITES.celebrate : SPRITES.jump_up;
            facingLeft = false;
            showAmbientBubble(randomOf(COMPOSER_SUBMIT_LINES), 1500, 0.35, 'react');
            playRx('pf-react-jump');
            applyTransform();
            spawnParticles(['✨']);
            return true;
          }

          function findLatestToolCard() {
            const composer = findVisibleComposer();
            const cr = composer !== null ? composer.getBoundingClientRect() : null;
            if (cr === null) return null;
            const elems = document.querySelectorAll('div, section, article, details');
            let best = null;
            let bestBottom = -1;
            for (const el of elems) {
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui], [data-composer-card], [role="tooltip"], [data-permission-card], [data-approval-card], [role="alertdialog"]')) continue;
              if (el === pendingApprovalEl || (pendingApprovalEl && pendingApprovalEl.contains(el))) continue;
              if (el.getClientRects().length === 0) continue;
              const r = el.getBoundingClientRect();
              if (r.top < 56 || r.bottom > cr.top - 10) continue;
              if (r.left < cr.left - 10 || r.right > cr.right + 16) continue;
              if (r.width < 160 || r.height < 28 || r.height > 260) continue;
              const cs = window.getComputedStyle(el);
              if (isStyleHidden(cs)) continue;
              const bw = parseFloat(cs.borderTopWidth) || 0;
              const br = parseFloat(cs.borderTopLeftRadius) || 0;
              if (br < 6 || bw < 0.8) continue;
              const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || txt.length > 600 || !TOOL_CARD_HINT_RE.test(txt)) continue;
              if (r.bottom > bestBottom || (Math.abs(r.bottom - bestBottom) < 6 && best && r.width < best.getBoundingClientRect().width)) {
                bestBottom = r.bottom;
                best = el;
              }
            }
            return best;
          }

          function tryPerchOnToolCard() {
            if (disposed || submerged || isDragging || isInteracting || reducedMotion()) return false;
            const card = findLatestToolCard();
            if (!card) return false;
            const cr = getComposerRect();
            const makeLedge = (rect) => ({
              el: card,
              left: Math.max(rect.left + 8, rect.right - PET_SIZE - 16),
              right: rect.right - 4,
              y: rect.top,
              bottom: rect.bottom,
              kind: 'composer',
            });
            const r = card.getBoundingClientRect();
            const destX = Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, r.right - PET_SIZE - 8));
            const destY = Math.max(4, r.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
            const dx = Math.abs(destX - posX);
            const dy = destY - posY;
            const hopLimitUp = MAX_JUMP_UP_PX + 24;
            const finishPerch = () => {
              if (disposed || isDragging || !card.isConnected) return;
              const liveR = card.getBoundingClientRect();
              perchedToolCardEl = card;
              surface = 'toolCard';
              posX = Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, liveR.right - PET_SIZE - 8));
              posY = Math.max(4, liveR.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
              setWorkAction('inspect', null, null, 0);
              playRx('pf-react-wake');
              applyTransform();
              scheduleNextWorkIdle();
            };

            // 仅在短跳范围内允许直接跳上卡片，杜绝跨屏斜飞
            if (dx <= MAX_HOP_DX_DOWN && dy >= -hopLimitUp && dy <= MAX_DROP_DOWN_PX) {
              detachSendBtn();
              detachPerchedRunningRow();
              hopToLedge(makeLedge(r), finishPerch, true);
              return true;
            }

            // 超出短跳范围时：先核对从输入框顶沿能否短跳够到卡片，够不到则放弃
            const composerTopY = getComposerTopY(cr);
            if (composerTopY - destY > hopLimitUp) return false;

            const walkAndHopFromGround = () => {
              if (disposed || submerged || isDragging || !wasRunningInSession || !card.isConnected) return;
              const liveR = card.getBoundingClientRect();
              const liveDestX = Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, liveR.right - PET_SIZE - 8));
              const liveDestY = Math.max(4, liveR.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
              const liveCr = getComposerRect();
              const tierY = getComposerTopY(liveCr);
              if (tierY - liveDestY > hopLimitUp) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
                return;
              }
              const doShortHop = () => {
                if (disposed || submerged || isDragging || !wasRunningInSession || !card.isConnected) return;
                const finalR = card.getBoundingClientRect();
                hopToLedge(makeLedge(finalR), finishPerch, true);
              };
              const walkOnTierAndHop = () => {
                if (disposed || submerged || isDragging || !wasRunningInSession || !card.isConnected) return;
                const curR = card.getBoundingClientRect();
                const curDestX = Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, curR.right - PET_SIZE - 8));
                const curTierY = getComposerTopY(getComposerRect());
                if (Math.abs(curDestX - posX) > 72) {
                  mode = 'moving';
                  facingLeft = curDestX < posX;
                  setWrapAnim('');
                  startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                  moveLinear(curDestX, curTierY, GROUND_WALK_SPEED, doShortHop);
                } else {
                  doShortHop();
                }
              };
              // 若落到了更低一层地面（例如侧栏下方底边），先沿当前地面走近输入框再短跳上顶沿，禁止远距离斜跳
              if (Math.abs(posY - tierY) > 12) {
                if (posY - tierY > hopLimitUp) {
                  setWorkAction(pickWorkAction(), null, null, 0);
                  scheduleNextWorkIdle();
                  return;
                }
                const edgeX = liveCr
                  ? Math.max(liveCr.left + 8, Math.min(liveCr.right - PET_SIZE - 8, liveDestX))
                  : liveDestX;
                const hopUpToTier = () => {
                  if (disposed || submerged || isDragging || !wasRunningInSession || !card.isConnected) return;
                  jumpToPoint(edgeX, tierY, walkOnTierAndHop, true);
                };
                if (Math.abs(edgeX - posX) > MAX_HOP_DX_UP) {
                  mode = 'moving';
                  facingLeft = edgeX < posX;
                  setWrapAnim('');
                  startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                  moveLinear(edgeX, posY, GROUND_WALK_SPEED, hopUpToTier);
                } else {
                  hopUpToTier();
                }
                return;
              }
              walkOnTierAndHop();
            };

            detachSendBtn();
            detachPerchedRunningRow();
            if (surface !== 'ground') {
              activeLedge = null;
              perchedToolCardEl = null;
              dropToGround(walkAndHopFromGround, false, false);
            } else {
              walkAndHopFromGround();
            }
            return true;
          }

          function rowHasVisibleSpinner(rowEl) {
            if (!rowEl || !rowEl.isConnected) return false;
            const candidates = rowEl.querySelectorAll('svg, [class*="spin"], [class*="Spin"], [class*="loading"], [class*="Loading"], [class*="progress"], [class*="Progress"], [aria-busy="true"]');
            for (const el of candidates) {
              const r = el.getBoundingClientRect();
              if (r.width < 8 || r.height < 8 || r.width > 26 || r.height > 26) continue;
              const cs = window.getComputedStyle(el);
              if (isStyleHidden(cs)) continue;
              const parentCs = el.parentElement ? window.getComputedStyle(el.parentElement) : null;
              if (isRunningSpinnerEl(el, cs) || (parentCs !== null && parentCs.animationName !== 'none')) return true;
            }
            return false;
          }

          function tryVisitRunningTask(preferredRow = null) {
            if (disposed || isDragging || isInteracting || reducedMotion()) return false;
            const rows = findRunningTaskRows();
            let row = null;
            if (preferredRow && preferredRow.isConnected) {
              row = preferredRow;
            } else if (pinnedRunningRowEl && pinnedRunningRowEl.isConnected && rowHasVisibleSpinner(pinnedRunningRowEl)) {
              row = pinnedRunningRowEl;
            } else if (rows.length >= 2) {
              const others = rows.filter((r) => r !== perchedRunningRowEl);
              row = others.length > 0 ? randomOf(others) : rows[0];
            } else {
              row = rows[0] || lastRunningRowEl || findActiveTaskRow();
            }
            if (!row || !row.isConnected) return false;
            lastRunningRowEl = row;
            const titleLedge = findRowTitleLedge(row);
            if (titleLedge === null) return false;

            const curY = posY + PET_SIZE - (surface === 'ledge' ? TEXT_FOOT_OVERLAP : SLEEP_OVERLAP_BOTTOM);
            const curCx = posX + PET_SIZE * 0.5;
            const dy = titleLedge.y - curY;
            const dx = horizDistToLedge(curCx, titleLedge);

            const arrive = () => {
              attachPerchedRunningRow(row);
              thumpRow(row);
              const finishArrive = () => {
                setWorkAction('inspect', randomOf(TASK_VISIT_LINES), null, 1800, false);
                scheduleNextWorkIdle();
              };
              if (isSlacking && featureEnabled('mischief')) {
                const started = playRowStampAction(row, randomOf(STALL_STAMP_STICKERS), 'stall', 18000, finishArrive, { titleLedge });
                if (started) return;
              }
              finishArrive();
            };

            if (dy >= -MAX_JUMP_UP_PX && dy <= MAX_DROP_DOWN_PX && dx <= MAX_HOP_DX_DOWN) {
              hopToLedge(titleLedge, arrive, true);
              return true;
            }
            const climbY = Math.max(20, titleLedge.y - PET_SIZE + TEXT_FOOT_OVERLAP);
            travelToWallAndClimb('leftWall', climbY, () => {
              const liveTitle = findRowTitleLedge(row);
              if (liveTitle !== null) hopToLedge(liveTitle, arrive, true);
              else if (wasRunningInSession) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            }, true);
            return true;
          }

          const initSpot = getSleepSpot();
          posX = initSpot.x;
          posY = initSpot.y;

          let sleepPhaseCleanup = null;
          let sleepFadeEl = null;
          let parachuteEl = null;
          let parachuteActive = false;
          let parachuteOpenAt = 0;
          let parachuteDeployTimer = null;
          let parachuteStowTimer = null;

          function clearParachute(immediate = true) {
            if (parachuteDeployTimer !== null) {
              window.clearTimeout(parachuteDeployTimer);
              parachuteDeployTimer = null;
            }
            if (parachuteStowTimer !== null) {
              window.clearTimeout(parachuteStowTimer);
              parachuteStowTimer = null;
            }
            orientEl.style.transform = '';
            orientEl.style.transformOrigin = '';
            parachuteActive = false;
            if (parachuteEl === null) return;
            const el = parachuteEl;
            if (immediate || reducedMotion()) {
              el.remove();
              parachuteEl = null;
              return;
            }
            el.classList.remove('pf-is-gliding');
            el.classList.add('pf-is-stowing');
            parachuteStowTimer = window.setTimeout(() => {
              el.remove();
              if (parachuteEl === el) parachuteEl = null;
              parachuteStowTimer = null;
            }, 260);
          }

          function deployParachute() {
            if (disposed || isDragging || reducedMotion() || parachuteActive) return false;
            if (!SPRITES.prop_parachute_jelly) return false;
            clearParachute(true);
            const wrap = document.createElement('div');
            wrap.className = 'pf-parachute-wrap';
            wrap.setAttribute('data-pf-ui', 'parachute');
            const pic = document.createElement('img');
            pic.src = SPRITES.prop_parachute_jelly;
            pic.alt = '';
            pic.draggable = false;
            wrap.append(pic);
            orientEl.append(wrap);
            parachuteEl = wrap;
            parachuteActive = true;
            parachuteOpenAt = performance.now();
            orientEl.style.transformOrigin = '50% -70%';
            parachuteDeployTimer = window.setTimeout(() => {
              if (parachuteEl === wrap && parachuteActive) {
                wrap.classList.add('pf-is-gliding');
              }
              parachuteDeployTimer = null;
            }, 330);
            spawnParticles(['🪼', '✨']);
            showAmbientBubble(randomOf(PARACHUTE_LINES), 1400, 0.38, 'react');
            return true;
          }

          function updateParachuteSway(ts) {
            const elapsed = Math.max(0, (ts - parachuteOpenAt) / 1000);
            const deg = Math.sin(elapsed * 3.4) * 9.5;
            orientEl.style.transform = `rotate(${deg.toFixed(2)}deg)`;
            return Math.cos(elapsed * 3.4) * 26;
          }
          let sleepFadeTimer = null;

          function clearSleepFade() {
            if (sleepFadeTimer !== null) {
              window.clearTimeout(sleepFadeTimer);
              sleepFadeTimer = null;
            }
            if (sleepFadeEl !== null) {
              sleepFadeEl.remove();
              sleepFadeEl = null;
            }
          }

          function clearSeqTimers() {
            if (sleepPhaseCleanup !== null) {
              const cleanup = sleepPhaseCleanup;
              sleepPhaseCleanup = null;
              cleanup();
            }
            clearSleepFade();
            for (const t of seqTimers) window.clearTimeout(t);
            seqTimers = [];
          }

          function waitWrapAnimEnd(durationMs, fn) {
            if (sleepPhaseCleanup !== null) {
              const prev = sleepPhaseCleanup;
              sleepPhaseCleanup = null;
              prev();
            }
            let finished = false;
            let fallbackTimer = null;
            const cleanup = () => {
              finished = true;
              wrapEl.removeEventListener('animationend', onEnd);
              if (fallbackTimer !== null) {
                window.clearTimeout(fallbackTimer);
                fallbackTimer = null;
              }
            };
            const done = () => {
              if (finished) return;
              cleanup();
              if (sleepPhaseCleanup === cleanup) sleepPhaseCleanup = null;
              if (disposed || isDragging || wasRunningInSession) return;
              fn();
            };
            const onEnd = (ev) => {
              if (ev.target === wrapEl) done();
            };
            sleepPhaseCleanup = cleanup;
            wrapEl.addEventListener('animationend', onEnd);
            fallbackTimer = window.setTimeout(done, durationMs + 90);
          }
          function afterSeq(ms, fn) {
            const t = window.setTimeout(() => {
              if (disposed || isDragging) return;
              fn();
            }, ms);
            seqTimers.push(t);
            return t;
          }
          function stopMove() {
            if (moveRaf !== null) {
              window.cancelAnimationFrame(moveRaf);
              moveRaf = null;
            }
            if (parachuteActive) clearParachute(true);
          }
          function stopFrameLoop() {
            window.clearTimeout(frameTimer);
            frameTimer = null;
          }
          function stopBehaviorTimer() {
            window.clearTimeout(behaviorTimer);
            behaviorTimer = null;
          }

          function updateBubbleSide() {
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            petEl.classList.remove('pf-bubble-left', 'pf-bubble-above', 'pf-bubble-below');
            const bubbleWidth = Math.min(280, Math.max(165, thoughtEl.offsetWidth || 165));
            if (surface === 'ceiling' || posY < 24) {
              petEl.classList.add('pf-bubble-below');
            } else if (surface === 'rightWall' || (surface === 'peek' && peekEdge === 'right') || posX > vw - PET_SIZE - bubbleWidth - 14) {
              petEl.classList.add('pf-bubble-left');
            } else if (surface === 'ground' && posY > vh - PET_SIZE - 12 && posX > vw - PET_SIZE - bubbleWidth - 14) {
              petEl.classList.add('pf-bubble-above');
            }
          }
          function applyTransform() {
            petEl.style.transform = `translate3d(${posX.toFixed(1)}px, ${posY.toFixed(1)}px, 0)`;
            petEl.classList.toggle('pf-pet-facing-left', facingLeft);
            petEl.classList.remove('pf-surf-ground', 'pf-surf-ledge', 'pf-surf-leftWall', 'pf-surf-rightWall', 'pf-surf-ceiling', 'pf-surf-air', 'pf-surf-peek');
            petEl.classList.add(`pf-surf-${surface}`);
            petEl.classList.toggle('pf-is-working', mode === 'working');
            syncHatVisibility();
            petEl.classList.toggle('pf-has-hat', Boolean(hatEl && hatEl.classList.contains('pf-hat-show')));
            if (fishingActive) repositionFishing();
            updateBubbleSide();
          }
          function showBubble(text, ms = 2200, styleMode = 'normal') {
            if (!text || !featureEnabled('speechBubbles')) return;
            reportBubbleActive = false;
            reportBubbleHovering = false;
            reportBubbleRemainingMs = 0;
            if (Date.now() >= bgDoneProtectedUntil) {
              bgDoneTargetRow = null;
              thoughtEl.removeAttribute('data-pf-jump-row');
            }
            statusText.textContent = text;
            thoughtEl.classList.remove('pf-is-reacting', 'pf-is-error', 'pf-is-report');
            if (styleMode === 'react') thoughtEl.classList.add('pf-is-reacting');
            else if (styleMode === 'error') thoughtEl.classList.add('pf-is-error');
            thoughtEl.classList.add('pf-is-shown');
            window.clearTimeout(bubbleTimer);
            bubbleTimer = null;
            const duration = scaledBubbleMs(ms);
            updateBubbleSide();
            if (duration > 0) {
              bubbleTimer = window.setTimeout(() => {
                thoughtEl.classList.remove('pf-is-shown', 'pf-is-reacting', 'pf-is-error', 'pf-is-report');
                bubbleTimer = null;
              }, duration);
            }
          }
          function scheduleReportHide(ms) {
            window.clearTimeout(bubbleTimer);
            bubbleTimer = null;
            const duration = Math.max(0, ms);
            reportBubbleRemainingMs = duration;
            reportBubbleStartedAt = Date.now();
            if (reportBubbleHovering || duration <= 0) return;
            bubbleTimer = window.setTimeout(() => {
              thoughtEl.classList.remove('pf-is-shown', 'pf-is-reacting', 'pf-is-error', 'pf-is-report');
              bubbleTimer = null;
              reportBubbleActive = false;
              reportBubbleHovering = false;
              reportBubbleRemainingMs = 0;
            }, duration);
          }
          function showReportBubble(text, ms = 6200, keepRemaining = false) {
            if (!text || !featureEnabled('speechBubbles') || !featureEnabled('sessionReport')) return false;
            if (keepRemaining && reportBubbleActive && thoughtEl.classList.contains('pf-is-shown')) {
              statusText.textContent = text;
              updateBubbleSide();
              return true;
            }
            statusText.textContent = text;
            thoughtEl.classList.remove('pf-is-reacting', 'pf-is-error');
            thoughtEl.classList.add('pf-is-report', 'pf-is-shown');
            reportBubbleActive = true;
            updateBubbleSide();
            scheduleReportHide(scaledBubbleMs(ms));
            return true;
          }
          function onReportBubbleEnter() {
            if (!reportBubbleActive || !thoughtEl.classList.contains('pf-is-shown')) return;
            if (bubbleTimer !== null) {
              const elapsed = Date.now() - reportBubbleStartedAt;
              reportBubbleRemainingMs = Math.max(900, reportBubbleRemainingMs - elapsed);
              window.clearTimeout(bubbleTimer);
              bubbleTimer = null;
            }
            reportBubbleHovering = true;
          }
          function onReportBubbleLeave() {
            if (!reportBubbleActive || !reportBubbleHovering) return;
            reportBubbleHovering = false;
            if (thoughtEl.classList.contains('pf-is-shown')) {
              scheduleReportHide(Math.max(900, reportBubbleRemainingMs));
            }
          }
          function clearReportRefreshTimers() {
            for (const id of reportRefreshTimers) window.clearTimeout(id);
            reportRefreshTimers = [];
          }
          function parseTokenCount(numStr, unit) {
            const raw = Number(String(numStr || '').replace(/,/g, ''));
            if (!Number.isFinite(raw) || raw < 0) return null;
            const u = String(unit || '').toUpperCase();
            const mult = u === 'B' ? 1e9 : (u === 'M' ? 1e6 : (u === 'K' ? 1e3 : 1));
            return raw * mult;
          }
          function formatTokenCount(n) {
            if (!Number.isFinite(n) || n < 0) return '';
            if (n >= 1e9) return `${Number((n / 1e9).toFixed(2))}B`;
            if (n >= 1e6) return `${Number((n / 1e6).toFixed(1))}M`;
            if (n >= 1e3) {
              const k = n / 1e3;
              return `${Number(k >= 100 ? Math.round(k) : k.toFixed(1))}K`;
            }
            return `${Math.round(n)}`;
          }
          function formatReportDuration(sec) {
            const s = Math.max(0, Math.round(sec));
            if (s < 60) return `${s}s`;
            const m = Math.floor(s / 60);
            const rem = s % 60;
            return rem > 0 ? `${m}m${rem}s` : `${m}m`;
          }
          function readQuotaSnapshot() {
            const candidates = document.querySelectorAll('button, [role="button"]');
            const quotaRe = /(5h|7d|\d+[hmd]|本月|本周|今日)\s*(?:余|left)\s*([\d.]+)\s*%/i;
            for (const el of candidates) {
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui]')) continue;
              const rect = el.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0 || rect.top > 76 || rect.bottom < 0) continue;
              const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || txt.length > 52) continue;
              const m = txt.match(quotaRe);
              if (!m) continue;
              const pct = Number(m[2]);
              if (Number.isFinite(pct)) return { label: m[1], pct };
            }
            return null;
          }
          function readComposerUsageSnapshot() {
            const pills = document.querySelectorAll('[data-composer-stat="usage"]');
            for (const el of pills) {
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui]')) continue;
              if (el.getClientRects().length === 0) continue;
              const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt) continue;
              const tokM = txt.match(/([\d.,]+)\s*([KMB])?\s*tok\b/i);
              const hitM = txt.match(/(?:缓存命中|Cache\s*hit)\s*([\d.]+)\s*%/i);
              const totalTokens = tokM ? parseTokenCount(tokM[1], tokM[2]) : null;
              const cacheHitPct = hitM ? Number(hitM[1]) : null;
              if (totalTokens !== null || (cacheHitPct !== null && Number.isFinite(cacheHitPct))) {
                return {
                  totalTokens,
                  cacheHitPct: cacheHitPct !== null && Number.isFinite(cacheHitPct) ? cacheHitPct : null,
                };
              }
            }
            return { totalTokens: null, cacheHitPct: null };
          }
          function readLastTurnUsageTokens() {
            const nodes = document.querySelectorAll('button, button span, [class*="turnUsage"] span');
            const turnRe = /^(?:用量|Usage)\s*([\d.,]+)\s*([KMB])?\s*tok$/i;
            for (let i = nodes.length - 1; i >= 0; i -= 1) {
              const el = nodes[i];
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui], [data-composer-card]')) continue;
              if (el.getClientRects().length === 0) continue;
              const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || txt.length > 28) continue;
              const m = txt.match(turnRe);
              if (m) return parseTokenCount(m[1], m[2]);
            }
            return null;
          }
          function captureUsageSnapshot() {
            const usage = readComposerUsageSnapshot();
            const quota = readQuotaSnapshot();
            return {
              totalTokens: usage.totalTokens,
              cacheHitPct: usage.cacheHitPct,
              quotaLabel: quota ? quota.label : null,
              quotaPct: quota ? quota.pct : null,
              lastTurnTokens: readLastTurnUsageTokens(),
              capturedAt: Date.now(),
            };
          }
          function buildSessionReportText(startSnap, endSnap, elapsedSec) {
            if (!endSnap) return null;
            let deltaTokens = null;
            if (startSnap && startSnap.totalTokens !== null && endSnap.totalTokens !== null && endSnap.totalTokens >= startSnap.totalTokens) {
              deltaTokens = endSnap.totalTokens - startSnap.totalTokens;
            } else if (endSnap.lastTurnTokens !== null && (!startSnap || startSnap.lastTurnTokens !== endSnap.lastTurnTokens)) {
              deltaTokens = endSnap.lastTurnTokens;
            }
            const hasAnyMetric = (
              deltaTokens !== null ||
              endSnap.totalTokens !== null ||
              endSnap.cacheHitPct !== null ||
              endSnap.quotaPct !== null
            );
            if (!hasAnyMetric) return null;

            let deltaQuota = null;
            if (
              startSnap &&
              startSnap.quotaPct !== null &&
              endSnap.quotaPct !== null &&
              startSnap.quotaLabel === endSnap.quotaLabel &&
              startSnap.quotaPct >= endSnap.quotaPct
            ) {
              deltaQuota = Number((startSnap.quotaPct - endSnap.quotaPct).toFixed(1));
            }
            const tone = endSnap.quotaPct !== null && endSnap.quotaPct < 20
              ? 'low'
              : ((deltaTokens !== null && deltaTokens >= 1500000) || elapsedSec >= 90 ? 'heavy' : 'normal');

            const line1Parts = [];
            if (deltaTokens !== null && deltaTokens > 0) {
              const tokText = `${formatTokenCount(deltaTokens)} tok`;
              const totalText = endSnap.totalTokens !== null ? `（共 ${formatTokenCount(endSnap.totalTokens)}）` : '';
              if (tone === 'heavy') line1Parts.push(`这轮烧掉 ${tokText}${totalText}`);
              else if (tone === 'low') line1Parts.push(`这轮 ${tokText}${totalText}`);
              else line1Parts.push(`这轮用了 ${tokText}${totalText}`);
            } else if (endSnap.totalTokens !== null) {
              line1Parts.push(`会话累计 ${formatTokenCount(endSnap.totalTokens)} tok`);
            }
            if (endSnap.cacheHitPct !== null) {
              line1Parts.push(`命中 ${Number(endSnap.cacheHitPct.toFixed(0))}%`);
            }
            const prefix = tone === 'low' ? '提醒一下，' : (tone === 'heavy' ? '呼…' : '收工啦～');
            const line1 = line1Parts.length > 0 ? `${prefix}${line1Parts.join('，')}` : '';

            const line2Parts = [];
            if (endSnap.quotaPct !== null) {
              const pctText = `${Number(endSnap.quotaPct.toFixed(1))}%`;
              let spentText = '';
              if (deltaQuota !== null && deltaQuota > 0) spentText = `（这轮 -${deltaQuota}%）`;
              else if (deltaQuota === 0 && (deltaTokens === null || deltaTokens > 0)) spentText = '（这轮 <1%）';
              if (tone === 'low') line2Parts.push(`${endSnap.quotaLabel} 只剩 ${pctText} 啦${spentText}`);
              else line2Parts.push(`${endSnap.quotaLabel} 还剩 ${pctText}${spentText}`);
            }
            if (elapsedSec >= 1) {
              line2Parts.push(`耗时 ${formatReportDuration(elapsedSec)}`);
            }
            const line2 = line2Parts.join(' · ');

            const text = line1 && line2 ? `${line1}\n${line2}` : (line1 || line2);
            return text ? { text, tone } : null;
          }
          function extractRoundMetrics(startSnap, endSnap, elapsedSec) {
            if (!endSnap) return null;
            let deltaTokens = null;
            if (startSnap && startSnap.totalTokens !== null && endSnap.totalTokens !== null && endSnap.totalTokens >= startSnap.totalTokens) {
              deltaTokens = endSnap.totalTokens - startSnap.totalTokens;
            } else if (endSnap.lastTurnTokens !== null && (!startSnap || startSnap.lastTurnTokens !== endSnap.lastTurnTokens)) {
              deltaTokens = endSnap.lastTurnTokens;
            }
            let deltaQuotaPct = null;
            if (
              startSnap &&
              startSnap.quotaPct !== null &&
              endSnap.quotaPct !== null &&
              startSnap.quotaLabel === endSnap.quotaLabel &&
              startSnap.quotaPct >= endSnap.quotaPct
            ) {
              deltaQuotaPct = Number((startSnap.quotaPct - endSnap.quotaPct).toFixed(1));
            }
            return {
              elapsedSec,
              deltaTokens,
              deltaQuotaPct,
              cacheHitPct: endSnap.cacheHitPct,
            };
          }
          function presentSessionReport(startSnap, elapsedSec) {
            const safeElapsed = elapsedSec >= 1
              ? elapsedSec
              : (startSnap && startSnap.capturedAt ? Math.round((Date.now() - startSnap.capturedAt) / 1000) : 0);
            roundSeqCounter += 1;
            const roundId = `r_${Date.now()}_${roundSeqCounter}`;
            const tryRecordLedger = (snap, forceFallback) => {
              if (!featureEnabled('dailyLedger')) return;
              const m = extractRoundMetrics(startSnap, snap, safeElapsed);
              if (!m) return;
              if (m.deltaTokens !== null || forceFallback) {
                pfLedger.recordRound(roundId, m);
              }
            };
            const firstSnap = captureUsageSnapshot();
            tryRecordLedger(firstSnap, false);

            if (!featureEnabled('sessionReport') || !featureEnabled('speechBubbles')) {
              window.setTimeout(() => {
                if (!disposed) tryRecordLedger(captureUsageSnapshot(), true);
              }, 950);
              return { shown: false, tone: null };
            }
            clearReportRefreshTimers();
            let lastText = '';
            const first = buildSessionReportText(startSnap, firstSnap, safeElapsed);
            let shown = false;
            let tone = first ? first.tone : null;
            if (first !== null) {
              shown = showReportBubble(first.text, 6200, false);
              if (shown) lastText = first.text;
            }
            for (const delay of [320, 950]) {
              const tid = window.setTimeout(() => {
                reportRefreshTimers = reportRefreshTimers.filter((id) => id !== tid);
                if (disposed || isDragging || wasRunningInSession) return;
                const snapNow = captureUsageSnapshot();
                tryRecordLedger(snapNow, delay === 950);
                if (lastText !== '' && !reportBubbleActive) return;
                const next = buildSessionReportText(startSnap, snapNow, safeElapsed);
                if (next !== null && next.text !== lastText) {
                  if (showReportBubble(next.text, 6200, lastText !== '')) lastText = next.text;
                }
              }, delay);
              reportRefreshTimers.push(tid);
            }
            return { shown, tone };
          }
          function showAmbientBubble(text, ms = 1900, chance = 0.25, styleMode = 'normal') {
            if (!text || reportBubbleActive || Date.now() < bgDoneProtectedUntil || !featureEnabled('speechBubbles') || !featureEnabled('ambientChatter')) return;
            const now = Date.now();
            if (now - lastAmbientBubbleAt < AMBIENT_BUBBLE_COOLDOWN_MS) return;
            if (Math.random() >= chance) return;
            lastAmbientBubbleAt = now;
            showBubble(text, ms, styleMode);
          }
          function hideBubble() {
            window.clearTimeout(bubbleTimer);
            bubbleTimer = null;
            reportBubbleActive = false;
            reportBubbleHovering = false;
            reportBubbleRemainingMs = 0;
            bgDoneTargetRow = null;
            bgDoneProtectedUntil = 0;
            thoughtEl.removeAttribute('data-pf-jump-row');
            thoughtEl.classList.remove('pf-is-shown', 'pf-is-reacting', 'pf-is-error', 'pf-is-report');
          }
          function setWrapAnim(cls = '') {
            wrapEl.className = cls ? `pf-pet-sprite-wrap ${cls}` : 'pf-pet-sprite-wrap';
          }
          function playRx(cls) {
            wrapEl.classList.remove('pf-react-jump', 'pf-react-shy', 'pf-react-spin', 'pf-react-tail', 'pf-react-err', 'pf-react-wake', 'pf-sleep-settle', 'pf-sleep-nudge', 'pf-pause-nod', 'pf-stretch-wake', 'pf-yawn-anim', 'pf-flop-anim', 'pf-surf-wobble', 'pf-pout-anim', 'pf-jump-crouch', 'pf-jump-land', 'pf-bubble-prep-anim', 'pf-bubble-blow-anim', 'pf-panic-shake', 'pf-doze-nod', 'pf-prop-bat-anim', 'pf-prop-kick-anim', 'pf-umbrella-bob', 'pf-hook-swing-sm', 'pf-hook-swing-md', 'pf-hook-swing-lg', 'pf-dizzy-wobble', 'pf-cool-pose', 'pf-swim-glide');
            void wrapEl.offsetWidth;
            wrapEl.classList.add(cls);
          }
          function startFrameLoop(frames, frameMs, useSpeedMul = false) {
            stopFrameLoop();
            frameIdx = 0;
            const tick = () => {
              if (disposed) return;
              imgEl.src = SPRITES[frames[frameIdx % frames.length]];
              syncHatVisibility();
              frameIdx += 1;
              if (frames.length > 1 && !reducedMotion()) {
                frameTimer = window.setTimeout(tick, frameMs / (useSpeedMul ? speedMul : 1));
              }
            };
            tick();
          }
          function spawnParticles(emojis) {
            if (reducedMotion()) return;
            for (const old of figureEl.querySelectorAll('.pf-fx-particle')) old.remove();
            for (const t of particleTimers) window.clearTimeout(t);
            particleTimers.clear();
            emojis.forEach((em, i) => {
              const el = document.createElement('span');
              el.className = 'pf-fx-particle';
              el.textContent = em;
              const ox = (i - (emojis.length - 1) / 2) * 18;
              el.style.left = `calc(50% + ${ox * 0.5}px)`;
              el.style.top = '0px';
              el.style.setProperty('--pf-fx-x', `${ox}px`);
              figureEl.appendChild(el);
              const t = window.setTimeout(() => {
                el.remove();
                particleTimers.delete(t);
              }, 800);
              particleTimers.add(t);
            });
          }
          function showDoneStamp(elapsedText) {
            if (disposed || !elapsedText) return;
            for (const old of document.querySelectorAll('.pf-done-toast')) old.remove();
            const toast = document.createElement('div');
            toast.className = 'pf-done-toast';
            toast.textContent = `🏆 肝了 ${elapsedText}，收工！`;
            document.body.append(toast);
            const t = window.setTimeout(() => {
              toast.remove();
              toastTimers.delete(t);
            }, 2450);
            toastTimers.add(t);
          }

          function setWorkAction(actKey, customText = null, overrideMs = null, bubbleMs = 0, forceBubble = false) {
            if (!actionEnabled(actKey)) actKey = pickWorkAction();
            currentAction = actKey;
            mode = 'working';
            const def = ACTIONS[actKey];
            setWrapAnim(def.cls);
            startFrameLoop(def.frames, overrideMs || def.frameMs, true);
            const text = customText || randomOf(def.texts);
            if (forceBubble) showBubble(text, bubbleMs || 1900, 'normal');
            else showAmbientBubble(text, bubbleMs || 2000, 0.22, 'normal');
            applyTransform();
          }

          function enterIdleActivity(pick = null, sayLine = true) {
            if (surface === 'hooked') return;
            stopMove();
            clearSeqTimers();
            mode = 'idle';
            speedMul = 1;
            isSlacking = false;
            const onWall = surface === 'leftWall' || surface === 'rightWall';
            if (onWall) {
              // 贴墙停驻保持手脚抓壁姿态，绝不切回正坐思考图
              currentAction = 'climb';
              facingLeft = surface === 'leftWall';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['climb_f1'], 900, false);
              if (sayLine) showAmbientBubble(randomOf(WALL_PERCH_LINES), 2000, 0.25, 'normal');
              applyTransform();
              scheduleNextIdle();
              return;
            }
            if (surface === 'ceiling') {
              // 抓顶停驻切专属闭眼歇脚帧 ceil_rest，不再用僵硬的 ceil_f1
              currentAction = 'ceiling';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['ceil_rest'], 900, false);
              if (sayLine) showAmbientBubble(randomOf(CEILING_LINES), 2000, 0.25, 'normal');
              applyTransform();
              scheduleNextIdle();
              return;
            }
            if (weatherActive && (surface === 'ground' || surface === 'ledge') && !panicActive && !dozeActive) {
              // 下像素雪 / 深海气泡雨期间默认撑起蕾丝洋伞，不再切回空手摸鱼动作
              currentAction = 'umbrella';
              umbrellaMode = true;
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['umbrella_walk1'], 900, false);
              if (sayLine) showAmbientBubble(randomOf(WEATHER_LINES), 2000, 0.25, 'normal');
              applyTransform();
              scheduleNextIdle();
              return;
            }
            const chosen = pickIdleAction(pick);
            currentAction = chosen;
            setWrapAnim('pf-gentle-float');
            startFrameLoop([chosen], 900, false);
            if (sayLine) {
              const lines = surface === 'ceiling'
                ? CEILING_LINES
                : (IDLE_FREE_LINES[chosen] || IDLE_FREE_LINES.thinking);
              showAmbientBubble(randomOf(lines), 2000, 0.22, 'normal');
            }
            applyTransform();
            scheduleNextIdle();
          }

          function enterSleep(withSettle = false) {
            stopFishing(true);
            hideSignCard(false);
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            surface = 'ground';
            activeLedge = null;
            facingLeft = false;
            mode = 'sleeping';
            isInteracting = false;
            isSlacking = false;
            const spot = getSleepSpot();
            posX = spot.x;
            posY = spot.y;
            hideBubble();
            if (withSettle && !reducedMotion()) {
              const ghost = document.createElement('img');
              ghost.className = 'pf-sleep-fadeout';
              ghost.src = SPRITES.sleepy_yawn;
              ghost.alt = '';
              ghost.draggable = false;
              orientEl.append(ghost);
              sleepFadeEl = ghost;
              sleepFadeTimer = window.setTimeout(clearSleepFade, 290);
              setWrapAnim('pf-sleep-settle');
            } else {
              setWrapAnim('');
            }
            startFrameLoop(SLEEP_FRAMES, SLEEP_FRAME_MS, false);
            applyTransform();
            scheduleNextIdle();
          }

          // ── 移动 / 重力下落 / 爬墙 ──
          function moveLinear(targetX, targetY, speedPx, onDone, trackFn = null) {
            stopMove();
            let lastTs = performance.now();
            if (Math.hypot(targetX - posX, targetY - posY) < 2 || reducedMotion()) {
              posX = targetX;
              posY = targetY;
              applyTransform();
              onDone?.();
              return;
            }
            const step = (ts) => {
              if (disposed || isDragging) return;
              const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
              lastTs = ts;
              const dest = trackFn !== null ? trackFn() : { x: targetX, y: targetY };
              const dx = dest.x - posX;
              const dy = dest.y - posY;
              const dist = Math.hypot(dx, dy);
              const move = speedPx * dt;
              if (dist <= move) {
                posX = dest.x;
                posY = dest.y;
                moveRaf = null;
                applyTransform();
                onDone?.();
                return;
              }
              posX += (dx / dist) * move;
              posY += (dy / dist) * move;
              if (surface === 'ground' || surface === 'ledge' || surface === 'ceiling') {
                if (Math.abs(dx) > 1) facingLeft = dx < 0;
              }
              applyTransform();
              moveRaf = window.requestAnimationFrame(step);
            };
            moveRaf = window.requestAnimationFrame(step);
          }

          function enterPout(durationMs = POUT_DURATION_MS, customText = null) {
            if (disposed || isDragging || submerged) return;
            if (featureEnabled('moodEngine')) pfMood.adjust(-2);
            stopFishing(true);
            hideSignCard(false);
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            isSlacking = false;
            isInteracting = false;
            mode = 'pout';
            currentAction = 'pout';
            facingLeft = false;
            setWrapAnim('pf-pout-anim');
            startFrameLoop(['pout'], 900, false);
            spawnParticles(['💢']);
            if (customText) showBubble(customText, 1900, 'react');
            else showAmbientBubble(randomOf(POUT_LINES), 1800, 0.65, 'react');
            applyTransform();
            afterSeq(durationMs, () => {
              if (mode !== 'pout') return;
              if (wasRunningInSession) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            });
          }

          function startEdgePeek() {
            if (disposed || isDragging || wasRunningInSession || reducedMotion()) return;
            if (surface === 'ceiling') return; // 不躲到顶边标题栏下面
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            detachPerchedRunningRow();
            detachSendBtn();
            perchedToolCardEl = null;
            const vw = window.innerWidth;
            const prevSurface = surface;

            const finishPeek = (edge) => {
              peekEdge = edge;
              surface = 'peek';
              mode = 'idle';
              currentAction = 'peek';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['peek'], 900, false);
              showAmbientBubble(randomOf(PEEK_LINES), 1600, 0.35, 'normal');
              applyTransform();
              afterSeq(PEEK_LIFE_MS, () => {
                if (surface !== 'peek' || isDragging) return;
                peekClicks = 0;
                if (peekEdge === 'left') {
                  moveLinear(leftWallX(), posY, GROUND_WALK_SPEED * 0.6, () => {
                    surface = 'leftWall';
                    enterIdleActivity(null, false);
                  });
                } else if (peekEdge === 'right') {
                  moveLinear(rightWallX(), posY, GROUND_WALK_SPEED * 0.6, () => {
                    surface = 'rightWall';
                    enterIdleActivity(null, false);
                  });
                } else {
                  surface = prevSurface === 'ledge' ? 'ledge' : 'ground';
                  enterIdleActivity(null, false);
                }
              });
            };

            // 原地躲起来，绝不闪现到别的边或顶边
            if (prevSurface === 'leftWall') {
              facingLeft = true; // 原图略朝左，水平镜像后向右探头偷看
              startFrameLoop(['peek'], 900, false);
              moveLinear(-14, posY, GROUND_WALK_SPEED * 0.55, () => finishPeek('left'));
              return;
            }
            if (prevSurface === 'rightWall') {
              facingLeft = false;
              startFrameLoop(['peek'], 900, false);
              moveLinear(vw - PET_SIZE + 14, posY, GROUND_WALK_SPEED * 0.55, () => finishPeek('right'));
              return;
            }
            // 在地面/文字上：就在原地探头歪看，保持完整双腿不闪现
            finishPeek('inplace');
          }

          function throwWithVelocity(initVx, initVy) {
            stopMove();
            clearSeqTimers();
            surface = 'air';
            activeLedge = null;
            mode = 'falling';
            setWrapAnim('');
            stopFrameLoop();
            imgEl.src = initVy < -20 ? SPRITES.jump_up : SPRITES.jump_fall;
            let lastAirPose = initVy < -20 ? 'jump_up' : 'jump_fall';
            const ledgesSnapshot = collectLedges();
            const crSnapshot = getComposerRect();
            const startY = posY;
            let apexY = posY;
            let usedParachute = false;
            let vx = Math.max(-THROW_MAX_SPEED, Math.min(THROW_MAX_SPEED, initVx));
            let vy = Math.max(-THROW_MAX_SPEED, Math.min(THROW_MAX_SPEED, initVy));
            let bounces = 0;
            let lastTs = performance.now();

            const finishLand = (impactVy) => {
              const hardFall = !usedParachute && (impactVy >= THROW_POUT_SPEED || (posY - startY >= 170 && impactVy >= 380));
              if (hardFall) {
                const nowFall = Date.now();
                hardFallTimes = hardFallTimes.filter((t) => nowFall - t < DIZZY_FALL_WINDOW_MS);
                hardFallTimes.push(nowFall);
                if (hardFallTimes.length >= DIZZY_FALL_STREAK) {
                  hardFallTimes = [];
                  if (featureEnabled('moodEngine')) pfMood.adjust(-3);
                  enterDizzy('连摔两次…眼冒金星了！', DIZZY_DURATION_MS);
                  return;
                }
                if (!wasRunningInSession) {
                  if (featureEnabled('moodEngine')) pfMood.adjust(-1);
                  enterPout(POUT_DURATION_MS, '摔疼了！');
                  return;
                }
                if (featureEnabled('moodEngine')) pfMood.adjust(-3);
              }
              if (wasRunningInSession) {
                setWorkAction(pickWorkAction(), null, null, 0);
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            };

            const step = (ts) => {
              if (disposed || isDragging) return;
              const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
              lastTs = ts;
              const prevFootY = posY + PET_SIZE - TEXT_FOOT_OVERLAP;
              const gyNow = getGroundY(posX, crSnapshot, posY);
              if (posY < apexY) apexY = posY;
              if (
                !parachuteActive &&
                !reducedMotion() &&
                bounces === 0 &&
                vy > 110 &&
                (posY - apexY) >= PARACHUTE_OPEN_AFTER_PX &&
                (gyNow - apexY) >= PARACHUTE_MIN_DROP_PX &&
                (gyNow - posY) >= PARACHUTE_OPEN_MIN_CLEAR_PX
              ) {
                if (deployParachute()) usedParachute = true;
              }
              const lx = leftWallX();
              const rx = rightWallX();
              let nextY;
              if (parachuteActive) {
                vy += (PARACHUTE_TERMINAL_VY - vy) * Math.min(1, dt * 8.5);
                vx *= Math.pow(0.08, dt);
                const driftVx = updateParachuteSway(ts);
                posX = Math.max(lx, Math.min(rx, posX + (vx + driftVx) * dt));
                nextY = posY + vy * dt;
              } else {
                vy = Math.min(980, vy + GRAVITY_PX_S2 * dt);
                posX += vx * dt;
                nextY = posY + vy * dt;
              }
              const nextFootY = nextY + PET_SIZE - TEXT_FOOT_OVERLAP;

              // 撞到左/右墙：45% 直接贴墙抓稳，55% 弹回
              if (!parachuteActive && posX <= lx + 2 && vx < -60) {
                posX = lx;
                if (Math.random() < 0.45) {
                  clearParachute(true);
                  surface = 'leftWall';
                  facingLeft = true;
                  mode = 'idle';
                  moveRaf = null;
                  spawnParticles(['💥']);
                  setWrapAnim('pf-gentle-float');
                  startFrameLoop(['climb_f1'], 900, false);
                  applyTransform();
                  if (!wasRunningInSession) afterSeq(600, startWallClimb);
                  else scheduleNextIdle();
                  return;
                }
                vx = -vx * 0.46;
                spawnParticles(['💥']);
              } else if (!parachuteActive && posX >= rx - 2 && vx > 60) {
                posX = rx;
                if (Math.random() < 0.45) {
                  clearParachute(true);
                  surface = 'rightWall';
                  facingLeft = false;
                  mode = 'idle';
                  moveRaf = null;
                  spawnParticles(['💥']);
                  setWrapAnim('pf-gentle-float');
                  startFrameLoop(['climb_f1'], 900, false);
                  applyTransform();
                  if (!wasRunningInSession) afterSeq(600, startWallClimb);
                  else scheduleNextIdle();
                  return;
                }
                vx = -vx * 0.46;
                spawnParticles(['💥']);
              }

              // 撞到顶边轻轻反弹
              const cy = ceilingY();
              if (nextY <= cy) {
                posY = cy;
                vy = Math.abs(vy) * 0.25;
                vx *= 0.8;
              } else {
                // 下落过程检测侧栏文字
                if (vy > 0) {
                  const hit = findLandingLedge(posX, prevFootY, nextFootY, ledgesSnapshot);
                  if (hit !== null) {
                    if (hit.kind === 'sidebar') {
                      posY = Math.max(4, hit.y - PET_SIZE + TEXT_FOOT_OVERLAP);
                      surface = 'ledge';
                      activeLedge = hit;
                      moveRaf = null;
                      if (parachuteActive) clearParachute(false);
                      playRx(usedParachute ? 'pf-jump-land' : 'pf-react-wake');
                      if (!usedParachute && vy >= 340) performLocalMischief(hit, null, true, null, true);
                      applyTransform();
                      finishLand(vy);
                      return;
                    }
                    posY = Math.max(4, hit.y - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
                    if (!usedParachute && bounces < 1 && vy >= 280) {
                      bounces += 1;
                      vy = -vy * 0.34;
                      vx *= 0.6;
                      spawnParticles(['·', '✨']);
                      applyTransform();
                      moveRaf = window.requestAnimationFrame(step);
                      return;
                    }
                    surface = 'ground';
                    moveRaf = null;
                    if (parachuteActive) clearParachute(false);
                    playRx(usedParachute ? 'pf-jump-land' : 'pf-react-wake');
                    applyTransform();
                    finishLand(vy);
                    return;
                  }
                }
                posY = nextY;
              }

              const gy = getGroundY(posX, crSnapshot, posY);
              if (posY >= gy) {
                posY = gy;
                if (!usedParachute && bounces < 2 && vy >= 260) {
                  bounces += 1;
                  vy = -vy * 0.36;
                  vx *= 0.58;
                  imgEl.src = SPRITES.jump_crouch;
                  lastAirPose = 'jump_crouch';
                  playRx('pf-jump-land');
                  spawnParticles(['·']);
                  applyTransform();
                  moveRaf = window.requestAnimationFrame(step);
                  return;
                }
                surface = 'ground';
                moveRaf = null;
                if (parachuteActive) clearParachute(false);
                imgEl.src = SPRITES.jump_crouch;
                playRx('pf-jump-land');
                applyTransform();
                afterSeq(110, () => finishLand(vy));
                return;
              }

              facingLeft = parachuteActive ? false : vx < -30;
              const wantPose = parachuteActive ? 'jump_fall' : (vy < -20 ? 'jump_up' : 'jump_fall');
              if (wantPose !== lastAirPose) {
                lastAirPose = wantPose;
                imgEl.src = SPRITES[wantPose];
              }
              applyTransform();
              moveRaf = window.requestAnimationFrame(step);
            };
            moveRaf = window.requestAnimationFrame(step);
          }

          function dropToGround(onLand, showDropLine = true, allowLedges = false) {
            stopMove();
            clearSeqTimers();
            surface = 'air';
            activeLedge = null;
            facingLeft = false;
            mode = 'falling';
            setWrapAnim('');
            stopFrameLoop();
            imgEl.src = SPRITES.jump_fall;
            applyTransform();
            // 下落开始时拍摄一次平台快照，避免每帧重扫 DOM 引发卡顿/掉帧
            const fallStartY = posY;
            let usedParachute = false;
            const ledgesSnapshot = allowLedges ? collectLedges() : [];
            const crSnapshot = getComposerRect();
            let vy = 40;
            let lastTs = performance.now();
            const step = (ts) => {
              if (disposed || isDragging) return;
              const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
              lastTs = ts;
              const prevFootY = posY + PET_SIZE - TEXT_FOOT_OVERLAP;
              const gyNow = getGroundY(posX, crSnapshot, posY);
              if (
                !parachuteActive &&
                !reducedMotion() &&
                vy > 120 &&
                (posY - fallStartY) >= PARACHUTE_OPEN_AFTER_PX &&
                (gyNow - fallStartY) >= PARACHUTE_MIN_DROP_PX &&
                (gyNow - posY) >= PARACHUTE_OPEN_MIN_CLEAR_PX
              ) {
                if (deployParachute()) usedParachute = true;
              }
              let nextY;
              if (parachuteActive) {
                vy += (PARACHUTE_TERMINAL_VY - vy) * Math.min(1, dt * 8.5);
                const driftVx = updateParachuteSway(ts);
                posX = Math.max(leftWallX(), Math.min(rightWallX(), posX + driftVx * dt));
                nextY = posY + vy * dt;
              } else {
                vy = Math.min(920, vy + GRAVITY_PX_S2 * dt);
                nextY = posY + vy * dt;
              }
              const nextFootY = nextY + PET_SIZE - TEXT_FOOT_OVERLAP;

              if (allowLedges) {
                const hit = findLandingLedge(posX, prevFootY, nextFootY, ledgesSnapshot);
                if (hit !== null) {
                  moveRaf = null;
                  if (parachuteActive) clearParachute(false);
                  if (hit.kind === 'sidebar') {
                    posY = Math.max(4, hit.y - PET_SIZE + TEXT_FOOT_OVERLAP);
                    surface = 'ledge';
                    activeLedge = hit;
                    imgEl.src = SPRITES.jump_crouch;
                    playRx('pf-jump-land');
                    if (showDropLine && !usedParachute) {
                      showAmbientBubble(randomOf(PLATFORM_LAND_LINES), 1500, 0.35, 'react');
                    }
                    // 从高处砸落到侧栏文字上（未开伞时才踩歪/啃缺口）
                    if (!usedParachute && posY - fallStartY >= 52 && !reducedMotion()) {
                      performLocalMischief(hit, null, true, null, true);
                    }
                  } else {
                    posY = Math.max(4, hit.y - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
                    surface = 'ground';
                    imgEl.src = SPRITES.jump_crouch;
                    playRx('pf-jump-land');
                    if (showDropLine && !usedParachute) {
                      showAmbientBubble(randomOf(DROP_LINES), 1500, 0.35, 'react');
                    }
                  }
                  applyTransform();
                  afterSeq(110, () => onLand?.());
                  return;
                }
              }

              posY = nextY;
              const gy = getGroundY(posX, crSnapshot, posY);
              if (posY >= gy) {
                posY = gy;
                surface = 'ground';
                moveRaf = null;
                if (parachuteActive) clearParachute(false);
                imgEl.src = SPRITES.jump_crouch;
                playRx('pf-jump-land');
                if (showDropLine && !usedParachute) {
                  showAmbientBubble(randomOf(DROP_LINES), 1500, 0.35, 'react');
                }
                applyTransform();
                afterSeq(110, () => onLand?.());
                return;
              }
              applyTransform();
              moveRaf = window.requestAnimationFrame(step);
            };
            moveRaf = window.requestAnimationFrame(step);
          }

          function hopToLedge(targetLedge, onDone, allowDuringWork = false) {
            if (disposed || isDragging || targetLedge === null) return;
            stopMove();
            clearSeqTimers();
            const startX = posX;
            const startY = posY;
            let destX;
            if (targetLedge.kind === 'sidebar') {
              const pad = Math.min(6, (targetLedge.right - targetLedge.left) * 0.25);
              const minCx = targetLedge.left + pad;
              const maxCx = targetLedge.right - pad;
              const targetCx = maxCx > minCx ? randRange(minCx, maxCx) : (targetLedge.left + targetLedge.right) * 0.5;
              destX = Math.max(0, Math.min(window.innerWidth - PET_SIZE, targetCx - PET_SIZE * 0.5));
            } else {
              const maxL = Math.max(targetLedge.left + 2, targetLedge.right - PET_SIZE - 4);
              destX = Math.max(targetLedge.left + 2, Math.min(maxL, randRange(targetLedge.left + 8, maxL)));
            }
            const overlap = targetLedge.kind === 'composer' ? SLEEP_OVERLAP_BOTTOM : TEXT_FOOT_OVERLAP;
            const destY = Math.max(4, targetLedge.y - PET_SIZE + overlap);
            const dist = Math.hypot(destX - startX, destY - startY);
            const durationMs = Math.max(380, Math.min(820, 290 + dist * 1.35));
            const goingDown = destY > startY + 20;
            const arcH = goingDown
              ? Math.max(12, Math.min(28, dist * 0.16))
              : Math.max(18, Math.min(42, Math.abs(destY - startY) * 0.4 + 18));
            surface = 'air';
            activeLedge = null;
            mode = 'moving';
            facingLeft = destX < startX;
            stopFrameLoop();
            // 阶段 1：蓄力微蹲（jump_crouch, 105ms）
            imgEl.src = SPRITES.jump_crouch;
            playRx('pf-jump-crouch');
            showAmbientBubble(randomOf(PLATFORM_HOP_LINES), 1600, 0.16, 'normal');
            applyTransform();

            const launchJump = () => {
              if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
              setWrapAnim('');
              let lastJumpPose = 'jump_up';
              imgEl.src = SPRITES.jump_up;
              const t0 = performance.now();
              let prevY = startY;
              const step = (ts) => {
                if (disposed || isDragging || (!allowDuringWork && wasRunningInSession)) return;
                const p = Math.min(1, (ts - t0) / durationMs);
                const live = getLiveLedgeRect(targetLedge);
                const liveY = live !== null ? Math.max(4, live.y - PET_SIZE + overlap) : destY;
                posX = startX + (destX - startX) * p;
                posY = startY + (liveY - startY) * p - 4 * arcH * p * (1 - p);
                // 阶段 2/3：上升切 jump_up，过最高点下落切 jump_fall
                const curPose = posY <= prevY + 0.05 && p < 0.58 ? 'jump_up' : 'jump_fall';
                prevY = posY;
                if (curPose !== lastJumpPose) {
                  lastJumpPose = curPose;
                  imgEl.src = SPRITES[curPose];
                }
                applyTransform();
                if (p >= 1) {
                  moveRaf = null;
                  const cx = posX + PET_SIZE * 0.5;
                  if (targetLedge.kind === 'sidebar') {
                    if (live !== null && cx >= live.left - FOOT_HALF_TOL && cx <= live.right + FOOT_HALF_TOL) {
                      surface = 'ledge';
                      targetLedge.left = live.left;
                      targetLedge.right = live.right;
                      targetLedge.y = live.y;
                      targetLedge.bottom = live.bottom;
                      activeLedge = targetLedge;
                      lastLedgeKey = `${Math.round(live.y / 12)}:${Math.round(live.left / 16)}`;
                      posY = liveY;
                      // 阶段 4：落地缓冲（jump_crouch, 110ms）
                      imgEl.src = SPRITES.jump_crouch;
                      playRx('pf-jump-land');
                      applyTransform();
                      afterSeq(110, () => onDone?.());
                      return;
                    }
                    // 跳过去时文字已滚动/消失或偏到空白处，按重力掉下
                    dropToGround(() => {
                      if (allowDuringWork && wasRunningInSession) {
                        setWorkAction(pickWorkAction(), null, null, 0);
                        scheduleNextWorkIdle();
                      } else {
                        enterIdleActivity(null, false);
                      }
                    }, false, true);
                    return;
                  }
                  surface = 'ground';
                  activeLedge = null;
                  posY = liveY;
                  imgEl.src = SPRITES.jump_crouch;
                  playRx('pf-jump-land');
                  applyTransform();
                  afterSeq(110, () => onDone?.());
                  return;
                }
                moveRaf = window.requestAnimationFrame(step);
              };
              moveRaf = window.requestAnimationFrame(step);
            };
            if (reducedMotion()) {
              launchJump();
            } else {
              afterSeq(105, launchJump);
            }
          }

          function tryHopFromWallToLedge() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return false;
            if (surface !== 'leftWall') return false;
            const curY = posY + PET_SIZE - TEXT_FOOT_OVERLAP;
            const candidates = collectLedges().filter((l) => (
              l.kind === 'sidebar' &&
              l.left <= 180 &&
              l.y >= curY - 12 &&
              l.y <= curY + 130
            ));
            if (candidates.length === 0) return false;
            hopToLedge(randomOf(candidates), () => {
              if (Math.random() < 0.65 && performLocalMischief(activeLedge, null, true, () => enterIdleActivity(null, false))) return;
              enterIdleActivity(null, false);
            });
            return true;
          }

          function tryRoamToSidebarMischief() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return false;
            const allSide = collectLedges().filter((l) => l.kind === 'sidebar' && l.left <= 240);
            const freshSide = allSide.filter((l) => `${Math.round(l.y / 12)}:${Math.round(l.left / 16)}` !== lastLedgeKey);
            const pool = freshSide.length > 0 ? freshSide : allSide;
            if (pool.length === 0) return false;
            const target = randomOf(pool);
            const climbY = Math.max(20, target.y - PET_SIZE + TEXT_FOOT_OVERLAP);
            travelToWallAndClimb('leftWall', climbY, () => {
              const live = getLiveLedgeRect(target);
              if (live !== null) {
                target.left = live.left;
                target.right = live.right;
                target.y = live.y;
                target.bottom = live.bottom;
                hopToLedge(target, () => {
                  if (performLocalMischief(target, null, true, () => enterIdleActivity(null, false))) return;
                  enterIdleActivity(null, false);
                });
              } else {
                enterIdleActivity(null, false);
              }
            }, false);
            return true;
          }

          function startPlatformHop() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return;
            const ledges = collectLedges();
            if (ledges.length === 0) {
              startGroundStroll();
              return;
            }
            const curY = posY + PET_SIZE - (surface === 'ledge' ? TEXT_FOOT_OVERLAP : SLEEP_OVERLAP_BOTTOM);
            const curCx = posX + PET_SIZE * 0.5;
            const reachable = ledges.filter((l) => {
              if (surface === 'ledge' && isSameLedge(l, activeLedge)) return false;
              if (l.kind === 'sidebar' && `${Math.round(l.y / 12)}:${Math.round(l.left / 16)}` === lastLedgeKey) return false;
              const dx = horizDistToLedge(curCx, l);
              const dy = l.y - curY; // >0 在下面（往下跳），<0 在上面（往上跳）
              if (dy < -MAX_JUMP_UP_PX) return false; // 严禁从下面一下子跳到高处
              if (dy < -12) return dx <= MAX_HOP_DX_UP;
              if (dy <= 12) return l.kind === 'sidebar' && dx >= 8 && dx <= MAX_HOP_DX_SAME;
              return dy <= MAX_DROP_DOWN_PX && dx <= MAX_HOP_DX_DOWN;
            });

            if (surface === 'ledge') {
              const downLedges = reachable.filter((l) => l.y > curY + 12);
              const otherLedges = reachable.filter((l) => l.y <= curY + 12);
              if (downLedges.length > 0 && (otherLedges.length === 0 || Math.random() < 0.72)) {
                const picked = randomOf(downLedges);
                hopToLedge(picked, () => enterIdleActivity(picked.kind === 'composer' ? 'coffee' : null, false));
                return;
              }
              if (otherLedges.length > 0) {
                hopToLedge(randomOf(otherLedges), () => enterIdleActivity(null, false));
                return;
              }
              // 附近没有够得着的目标：若已在侧栏下方，主动爬左墙上去或走回输入框，不再原地掉在左下角
              if (curY >= window.innerHeight - 130) {
                if (Math.random() < 0.55) startRoamClimb();
                else {
                  surface = 'ground';
                  activeLedge = null;
                  startGroundStroll();
                }
                return;
              }
              dropToGround(() => enterIdleActivity(null, false), false, true);
              return;
            }

            // 在地面/输入框上：只允许跳上高度差 <= MAX_JUMP_UP_PX 的极近文字；否则散步或去爬墙
            const nearLow = reachable.filter((l) => l.kind === 'sidebar');
            if (nearLow.length > 0) {
              hopToLedge(randomOf(nearLow), () => enterIdleActivity(null, false));
              return;
            }
            if (Math.random() < 0.5) startRoamClimb();
            else startGroundStroll();
          }

          function startGoToSleep() {
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            isSlacking = false;
            if (reducedMotion()) {
              enterSleep(false);
              return;
            }
            if (surface !== 'ground') {
              dropToGround(startGoToSleep, false);
              return;
            }
            mode = 'goingToSleep';
            showAmbientBubble(randomOf(SLEEP_WALK_LINES), 1800, 0.35, 'normal');
            playRx('pf-pause-nod');

            const runYawnAndSleep = () => {
              stopMove();
              const spot = getSleepSpot();
              posX = spot.x;
              posY = spot.y;
              surface = 'ground';
              facingLeft = false;
              mode = 'yawning';
              setWrapAnim('pf-yawn-anim');
              startFrameLoop(['sleepy_yawn'], 900, false);
              showAmbientBubble(randomOf(SLEEP_YAWN_LINES), 1500, 0.30, 'normal');
              applyTransform();
              waitWrapAnimEnd(1050, () => {
                if (wasRunningInSession) return;
                mode = 'flopping';
                hideBubble();
                // 同图保持 sleepy_yawn，仅切换动画类名以无缝接续末帧姿态，避免重复换帧
                setWrapAnim('pf-flop-anim');
                waitWrapAnimEnd(360, () => {
                  if (wasRunningInSession) return;
                  enterSleep(true);
                  spawnParticles(['💤', '✨']);
                });
              });
            };

            const dest0 = getSleepSpot();
            if (Math.abs(dest0.y - posY) > 14) {
              // 不在输入框顶沿：先沿当前实地面平走到睡觉点正下方（或靠近处），再短跳上去，禁止横屏超远大跳
              const curTierY = getGroundTier(posX, posY) === 'composerInside' ? getComposerInsideY() : getFloorY();
              const hopUp = () => {
                if (wasRunningInSession) return;
                jumpToPoint(dest0.x, dest0.y, () => {
                  if (wasRunningInSession) return;
                  surface = 'ground';
                  afterSeq(240, runYawnAndSleep);
                }, false);
              };
              if (Math.abs(dest0.x - posX) <= 110) {
                hopUp();
                return;
              }
              mode = 'moving';
              facingLeft = dest0.x < posX;
              setWrapAnim('');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
              moveLinear(dest0.x, curTierY, GROUND_WALK_SPEED, hopUp);
              return;
            }
            const dist = Math.hypot(dest0.x - posX, dest0.y - posY);
            if (dist < 18) {
              afterSeq(360, runYawnAndSleep);
              return;
            }

            afterSeq(360, () => {
              if (wasRunningInSession) return;
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
              const willMidPause = dist > 210;
              let midPaused = false;
              let midDone = false;
              const startX = posX;
              let lastFrameTs = performance.now();

              const step = (ts) => {
                if (disposed || isDragging || wasRunningInSession) return;
                if (midPaused) {
                  lastFrameTs = ts;
                  moveRaf = window.requestAnimationFrame(step);
                  return;
                }
                const spot = getSleepSpot();
                const totalX = spot.x - startX;
                const dx = spot.x - posX;
                const dy = spot.y - posY;
                const rem = Math.hypot(dx, dy);
                if (willMidPause && !midDone && Math.abs(totalX) > 120 && Math.abs(posX - startX) / Math.abs(totalX) >= 0.48) {
                  midDone = true;
                  midPaused = true;
                  stopFrameLoop();
                  imgEl.src = SPRITES.sleepy_yawn;
                  facingLeft = false;
                  setWrapAnim('pf-pause-nod');
                  showAmbientBubble(randomOf(SLEEP_MID_LINES), 1500, 0.25, 'normal');
                  applyTransform();
                  afterSeq(SLEEP_MID_PAUSE_MS, () => {
                    if (wasRunningInSession) return;
                    setWrapAnim('');
                    startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                    lastFrameTs = performance.now();
                    midPaused = false;
                  });
                  moveRaf = window.requestAnimationFrame(step);
                  return;
                }
                const dt = Math.min(0.05, Math.max(0.001, (ts - lastFrameTs) / 1000));
                lastFrameTs = ts;
                if (rem <= GROUND_WALK_SPEED * dt) {
                  moveRaf = null;
                  runYawnAndSleep();
                  return;
                }
                const mv = GROUND_WALK_SPEED * dt;
                posX += (dx / rem) * mv;
                posY += (dy / rem) * mv;
                if (Math.abs(dx) > 1) facingLeft = dx < 0;
                applyTransform();
                moveRaf = window.requestAnimationFrame(step);
              };
              moveRaf = window.requestAnimationFrame(step);
            });
          }

          function startCeilingShimmy() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return;
            surface = 'ceiling';
            mode = 'moving';
            const minX = Math.max(12, leftWallX() + 36);
            const maxX = Math.max(minX + 40, rightWallX() - 36);
            const mid = (minX + maxX) * 0.5;
            const tx = posX < mid
              ? randRange(Math.max(posX + 120, mid), maxX)
              : randRange(minX, Math.min(posX - 120, mid));
            const targetX = Math.max(minX, Math.min(maxX, tx));
            facingLeft = targetX < posX;
            setWrapAnim('');
            startFrameLoop(CEIL_FRAMES, CEIL_FRAME_MS, false);
            showAmbientBubble(randomOf(CEILING_LINES), 1800, 0.22, 'normal');
            applyTransform();
            moveLinear(targetX, ceilingY(), GROUND_WALK_SPEED * 0.65, () => enterIdleActivity(null, false));
          }

          function startWallClimb() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return;
            if (surface !== 'leftWall' && surface !== 'rightWall') return;
            mode = 'moving';
            setWrapAnim('');
            const goUp = posY > window.innerHeight * 0.35 && Math.random() < 0.65;
            const ty = goUp ? ceilingY() : getGroundY(posX);
            facingLeft = surface === 'leftWall';
            startFrameLoop(CLIMB_FRAMES, CLIMB_FRAME_MS, false);
            showAmbientBubble(randomOf(CLIMB_LINES), 1800, 0.22, 'normal');
            applyTransform();
            moveLinear(posX, ty, CLIMB_SPEED, () => {
              if (wasRunningInSession || isDragging) return;
              if (goUp) startCeilingShimmy();
              else {
                surface = 'ground';
                enterIdleActivity();
              }
            });
          }

          function startRoamClimb() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return;
            if (surface === 'ceiling') {
              startCeilingShimmy();
              return;
            }
            if (surface === 'leftWall' || surface === 'rightWall') {
              startWallClimb();
              return;
            }
            mode = 'moving';
            setWrapAnim('');
            showAmbientBubble(randomOf(CLIMB_LINES), 1800, 0.20, 'normal');

            // 就近选墙：绝不无故横穿整屏去对面墙
            const side = Math.abs(posX - leftWallX()) <= Math.abs(posX - rightWallX()) ? 'leftWall' : 'rightWall';
            const wx = side === 'leftWall' ? leftWallX() : rightWallX();
            const gy = getGroundY(wx);
            const climbToCeiling = Math.random() < 0.48;
            const climbTargetY = climbToCeiling
              ? ceilingY()
              : randRange(Math.max(64, window.innerHeight * 0.16), Math.max(120, gy - 110));
            travelToWallAndClimb(side, climbTargetY, () => {
              if (climbToCeiling) startCeilingShimmy();
              else enterIdleActivity(null, true);
            }, false);
          }

          // ── 五重趣味互动实现（吹泡泡 / 小道具玩具 / 狂删字抱头 / 输入打盹 / 撑伞深海雪气泡雨）──
          function stopSoapBubbleLoop() {
            if (soapBubbleRaf !== null) {
              window.cancelAnimationFrame(soapBubbleRaf);
              soapBubbleRaf = null;
            }
          }

          function popSoapBubble(rec, byUser = false) {
            const idx = soapBubbles.indexOf(rec);
            if (idx === -1) return;
            soapBubbles.splice(idx, 1);
            rec.popped = true;
            const cx = rec.x + rec.size * 0.5;
            const cy = rec.y + rec.size * 0.5;
            rec.el.classList.add('pf-bubble-popping');
            window.setTimeout(() => rec.el.remove(), 200);
            if (!reducedMotion()) {
              const drops = rec.giant ? 12 : 5;
              const dMin = rec.giant ? 24 : 12;
              const dMax = rec.giant ? 48 : 22;
              for (let i = 0; i < drops; i += 1) {
                const ang = (Math.PI * 2 * i) / drops + randRange(-0.22, 0.22);
                const dist = randRange(dMin, dMax);
                const d = document.createElement('span');
                d.className = 'pf-bubble-drop';
                d.setAttribute('data-pf-ui', 'bubble-drop');
                const dropSz = rec.giant ? randRange(4.5, 7) : 4;
                d.style.width = `${dropSz.toFixed(1)}px`;
                d.style.height = `${dropSz.toFixed(1)}px`;
                d.style.left = `${(cx - dropSz * 0.5).toFixed(1)}px`;
                d.style.top = `${(cy - dropSz * 0.5).toFixed(1)}px`;
                d.style.setProperty('--pf-dx', `${(Math.cos(ang) * dist).toFixed(1)}px`);
                d.style.setProperty('--pf-dy', `${(Math.sin(ang) * dist).toFixed(1)}px`);
                document.body.append(d);
                window.setTimeout(() => d.remove(), 420);
              }
            }
            if (byUser) pfAudio.play('pop');
            if (byUser && !disposed && mode !== 'sleeping' && !isDragging) {
              if (rec.giant) {
                playRx('pf-react-jump');
                spawnParticles(['💦', '✨', '🫧']);
                showBubble('哇！超级大泡泡炸啦！', 1800, 'react');
              } else if (Math.random() < 0.35) {
                spawnParticles(['✨']);
              }
            }
            if (soapBubbles.length === 0) stopSoapBubbleLoop();
          }

          function stepSoapBubbles(ts) {
            if (disposed || soapBubbles.length === 0) {
              stopSoapBubbleLoop();
              return;
            }
            const dt = soapBubbleLastTs ? Math.min(0.05, Math.max(0.001, (ts - soapBubbleLastTs) / 1000)) : 0.016;
            soapBubbleLastTs = ts;
            const now = performance.now();
            for (let i = soapBubbles.length - 1; i >= 0; i -= 1) {
              const b = soapBubbles[i];
              b.age += dt * 1000;
              b.y -= b.vy * dt;
              b.x += Math.sin(b.age * (b.giant ? 0.0019 : 0.0028) + b.phase) * b.sway * dt + b.vx * dt;
              b.vx *= Math.pow(b.giant ? 0.22 : 0.28, dt);
              const growMs = b.giant ? 520 : 260;
              const growBase = b.giant ? 0.18 : 0.45;
              const baseScale = b.age < growMs ? (growBase + (1 - growBase) * (b.age / growMs)) : 1;
              if (b.giant && b.age >= growMs) {
                const wob = Math.sin(b.age * 0.0042 + b.phase) * 0.035;
                b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) scale(${(baseScale + wob).toFixed(3)}, ${(baseScale - wob).toFixed(3)})`;
              } else {
                b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0) scale(${baseScale.toFixed(3)})`;
              }
              if (b.y < -b.size - 16 || b.age >= b.lifeMs || now - b.bornPerf > b.lifeMs + 400) {
                popSoapBubble(b, false);
              }
            }
            if (soapBubbles.length > 0) soapBubbleRaf = window.requestAnimationFrame(stepSoapBubbles);
            else soapBubbleRaf = null;
          }

          let soapBubbleSeq = 0;
          function spawnSoapBubble(originX, originY, dirX = 1, giant = false) {
            if (disposed || reducedMotion()) return;
            while (soapBubbles.length >= MAX_SOAP_BUBBLES) popSoapBubble(soapBubbles[0], false);
            const size = giant ? randRange(54, 78) : randRange(13, 21);
            const gid = `pf-sb-${++soapBubbleSeq}`;
            const el = document.createElement('div');
            el.className = giant ? 'pf-soap-bubble pf-giant-bubble' : 'pf-soap-bubble';
            el.setAttribute('data-pf-ui', 'soap-bubble');
            el.style.width = `${size.toFixed(1)}px`;
            el.style.height = `${size.toFixed(1)}px`;
            el.title = giant ? '戳破超级大泡泡！' : '戳破泡泡';
            const strokeW = giant ? 1.5 : 3.4;
            el.innerHTML = [
              '<svg viewBox="0 0 100 100" fill="none">',
              '<defs>',
              `<radialGradient id="${gid}" cx="32%" cy="28%" r="68%">`,
              '<stop offset="0%" stop-color="rgba(255,255,255,0.92)"/>',
              '<stop offset="22%" stop-color="rgba(255,255,255,0.16)"/>',
              '<stop offset="60%" stop-color="rgba(147,197,253,0.18)"/>',
              '<stop offset="84%" stop-color="rgba(196,181,253,0.28)"/>',
              '<stop offset="100%" stop-color="rgba(56,189,248,0.48)"/>',
              '</radialGradient>',
              '</defs>',
              `<circle cx="50" cy="50" r="47" fill="url(#${gid})" stroke="rgba(186,230,253,0.88)" stroke-width="${strokeW}"/>`,
              '<path d="M26 39 A28 28 0 0 1 46 21" stroke="rgba(255,255,255,0.88)" stroke-width="5" stroke-linecap="round"/>',
              '<circle cx="68" cy="70" r="5" fill="rgba(255,255,255,0.48)"/>',
              '</svg>',
            ].join('');
            const rec = {
              el,
              size,
              giant,
              x: originX - size * 0.5,
              y: originY - size * 0.5,
              vx: dirX * (giant ? randRange(28, 46) : randRange(24, 52)),
              vy: giant ? randRange(12, 20) : randRange(22, 40),
              sway: giant ? randRange(18, 30) : randRange(14, 28),
              phase: Math.random() * Math.PI * 2,
              age: 0,
              lifeMs: giant ? randRange(9500, 12500) : randRange(6800, 9200),
              bornPerf: performance.now(),
              popped: false,
            };
            const onPop = (ev) => {
              ev.stopPropagation();
              if (!rec.popped) popSoapBubble(rec, true);
            };
            el.addEventListener('pointerenter', onPop);
            el.addEventListener('pointerdown', onPop);
            el.addEventListener('click', onPop);
            el.style.transform = `translate3d(${rec.x.toFixed(1)}px, ${rec.y.toFixed(1)}px, 0) scale(${giant ? '0.18' : '0.45'})`;
            document.body.append(el);
            soapBubbles.push(rec);
            if (soapBubbleRaf === null) {
              soapBubbleLastTs = 0;
              soapBubbleRaf = window.requestAnimationFrame(stepSoapBubbles);
            }
          }

          function startBlowBubbles(forceGiant = null, ignoreBusy = false) {
            if (disposed || (!ignoreBusy && (isDragging || isInteracting || wasRunningInSession)) || panicActive || dozeActive || reducedMotion() || !featureEnabled('soapBubbles')) return false;
            if (!ignoreBusy && surface !== 'ground' && surface !== 'ledge') return false;
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            mode = 'idle';
            currentAction = 'bubble';
            const dir = posX > window.innerWidth * 0.72 ? -1 : (posX < window.innerWidth * 0.18 ? 1 : (facingLeft ? -1 : 1));
            facingLeft = dir < 0;
            const blowGiant = forceGiant === null ? (Math.random() < GIANT_BUBBLE_CHANCE) : Boolean(forceGiant);
            const count = blowGiant ? (Math.random() < 0.5 ? 2 : 3) : (Math.random() < 0.5 ? 3 : 4);
            let elapsed = 0;
            stopFrameLoop();
            if (!blowGiant) showAmbientBubble(randomOf(BUBBLE_BLOW_LINES), 1800, 0.25, 'normal');
            applyTransform();
            for (let i = 0; i < count; i += 1) {
              const isGiantShot = blowGiant && i === count - 1;
              const tPrep = elapsed;
              afterSeq(tPrep, () => {
                if (disposed || isDragging || (!ignoreBusy && wasRunningInSession) || panicActive || dozeActive) return;
                imgEl.src = SPRITES.bubble_prep;
                syncHatVisibility();
                playRx('pf-bubble-prep-anim');
                if (isGiantShot) showAmbientBubble('呼——看我吹个超级大的！', 2200, 1, 'react');
              });
              const tBlow = tPrep + (isGiantShot ? 520 : 360);
              afterSeq(tBlow, () => {
                if (disposed || isDragging || (!ignoreBusy && wasRunningInSession) || panicActive || dozeActive) return;
                imgEl.src = SPRITES.bubble_blow;
                syncHatVisibility();
                playRx('pf-bubble-blow-anim');
                const mx = posX + (dir > 0 ? PET_SIZE * 0.78 : PET_SIZE * 0.22);
                const my = posY + PET_SIZE * 0.42;
                spawnSoapBubble(mx, my, dir, isGiantShot);
              });
              elapsed = tBlow + (isGiantShot ? 540 : 420);
            }
            afterSeq(elapsed + 180, () => {
              if (disposed || isDragging || (!ignoreBusy && wasRunningInSession) || panicActive || dozeActive) return;
              enterIdleActivity(null, false);
            });
            return true;
          }

          // ── 小鱼干 / 深海海星物理道具（可自己滚出追踢，也可鼠标甩飞让鲸娘追）──
          function getToyTier(x, y, cr = getComposerRect()) {
            if (cr !== null) {
              const cx = x + TOY_SIZE * 0.5;
              if (cx >= cr.left - 8 && cx <= cr.right + 8) {
                const topY = Math.max(4, cr.top - TOY_SIZE + 3);
                const insideY = Math.max(4, Math.min(window.innerHeight - TOY_SIZE - 1, cr.bottom - TOY_SIZE + 1));
                if (y <= topY + 10) return 'composerTop';
                if (y <= insideY + 8) return 'composerInside';
              }
            }
            return 'floor';
          }

          function getToyFloorY(x, cr = getComposerRect(), fromY = 0) {
            const floorY = Math.max(4, window.innerHeight - TOY_SIZE - 1);
            const tier = getToyTier(x, fromY, cr);
            if (tier === 'composerTop') return Math.max(4, cr.top - TOY_SIZE + 3);
            if (tier === 'composerInside') return Math.max(4, Math.min(floorY, cr.bottom - TOY_SIZE + 1));
            return floorY;
          }

          function getPetTierY(tier, cr = getComposerRect()) {
            if (tier === 'composerTop') return getComposerTopY(cr);
            if (tier === 'composerInside') return getComposerInsideY(cr);
            return getFloorY();
          }

          function getToyStrikeDestX(toy, cr, targetTier, approachSide = null) {
            const toyCx = toy.x + TOY_SIZE * 0.5;
            const side = approachSide !== null
              ? approachSide
              : (posX + PET_SIZE * 0.5 <= toyCx ? -1 : 1);
            const offset = Math.round(PET_SIZE * 0.25 + 6);
            let x = toyCx + side * offset - PET_SIZE * 0.5;
            // 目标在输入框顶沿或内部底栏时，夹紧宠物中心到可站立区间，避免跳到边缘外侧掉层
            if (cr !== null && targetTier !== 'floor') {
              const minStandX = cr.left - 14 - PET_SIZE * 0.5;
              const maxStandX = cr.right + 14 - PET_SIZE * 0.5;
              x = Math.max(minStandX, Math.min(maxStandX, x));
            }
            return Math.max(8, Math.min(window.innerWidth - PET_SIZE - 8, x));
          }

          function stopToyRaf() {
            if (toyRaf !== null) {
              window.cancelAnimationFrame(toyRaf);
              toyRaf = null;
            }
          }

          function removeToy(rec, immediate = false) {
            const idx = toys.indexOf(rec);
            if (idx !== -1) toys.splice(idx, 1);
            if (toyChasing === rec) toyChasing = null;
            window.clearTimeout(rec.lifeTimer);
            rec.cleanupDrag?.();
            if (immediate) {
              rec.el.remove();
            } else {
              rec.el.classList.add('pf-toy-out');
              window.setTimeout(() => rec.el.remove(), 340);
            }
            if (toys.length === 0) stopToyRaf();
          }

          function refreshToyLife(rec) {
            window.clearTimeout(rec.lifeTimer);
            rec.lifeTimer = window.setTimeout(() => {
              if (!rec.dragging) removeToy(rec, false);
            }, TOY_LIFE_MS);
          }

          function stepToysPhysics(ts) {
            if (disposed || toys.length === 0) {
              stopToyRaf();
              return;
            }
            const dt = toyLastTs ? Math.min(0.05, Math.max(0.001, (ts - toyLastTs) / 1000)) : 0.016;
            toyLastTs = ts;
            const cr = getComposerRect();
            const vw = window.innerWidth;
            for (let i = toys.length - 1; i >= 0; i -= 1) {
              const t = toys[i];
              if (t.dragging) continue;
              t.vy = Math.min(920, t.vy + GRAVITY_PX_S2 * 0.85 * dt);
              t.x += t.vx * dt;
              t.y += t.vy * dt;
              if (t.x <= 4) {
                t.x = 4;
                t.vx = Math.abs(t.vx) * 0.58;
              } else if (t.x >= vw - TOY_SIZE - 4) {
                t.x = vw - TOY_SIZE - 4;
                t.vx = -Math.abs(t.vx) * 0.58;
              }
              if (t.y <= 4) {
                t.y = 4;
                t.vy = Math.abs(t.vy) * 0.35;
              }
              const fy = getToyFloorY(t.x, cr, t.y);
              if (t.y >= fy) {
                t.y = fy;
                if (Math.abs(t.vy) > 95) {
                  t.vy = -t.vy * 0.42;
                  t.vx *= 0.80;
                } else {
                  t.vy = 0;
                  t.vx *= Math.pow(0.14, dt);
                  if (Math.abs(t.vx) < 8) t.vx = 0;
                }
              }
              t.rot = (t.rot + t.vx * dt * 2.4) % 360;
              t.el.style.transform = `translate3d(${t.x.toFixed(1)}px, ${t.y.toFixed(1)}px, 0) rotate(${t.rot.toFixed(1)}deg)`;
            }
            if (toys.length > 0) toyRaf = window.requestAnimationFrame(stepToysPhysics);
            else toyRaf = null;
          }

          function chaseAndPlayToy(toy, retryLeft = 2) {
            if (disposed || !toy || !toys.includes(toy) || toy.dragging || isDragging || isInteracting || wasRunningInSession || mode === 'sleeping' || panicActive || dozeActive || reducedMotion()) return false;
            if (surface !== 'ground') {
              if (Math.abs(toy.x - posX) <= 180) {
                dropToGround(() => {
                  if (!chaseAndPlayToy(toy, retryLeft) && !disposed && !isDragging && !wasRunningInSession && !panicActive && !dozeActive) {
                    enterIdleActivity(null, false);
                  }
                }, false, false);
                return true;
              }
              return false;
            }
            toyChasing = toy;
            let walkHopsLeft = 6;

            const abortChase = () => {
              if (toyChasing === toy) toyChasing = null;
              if (!disposed && !isDragging && !wasRunningInSession && !panicActive && !dozeActive && mode !== 'sleeping') {
                enterIdleActivity(null, false);
              }
            };

            const strikeToy = () => {
              if (disposed || isDragging || wasRunningInSession || panicActive || dozeActive) return;
              if (!toys.includes(toy) || toy.dragging) {
                abortChase();
                return;
              }
              const toyCx = toy.x + TOY_SIZE * 0.5;
              const toyCy = toy.y + TOY_SIZE * 0.5;
              const petCx = posX + PET_SIZE * 0.5;
              const petFootY = posY + PET_SIZE - SLEEP_OVERLAP_BOTTOM - TOY_SIZE * 0.5;
              const distNow = Math.hypot(toyCx - petCx, toyCy - petFootY);
              const hitRange = Math.max(52, PET_SIZE * 0.65 + 24);
              if (distNow > hitRange) {
                if (toyHitsLeft > 0 && retryLeft > 0) {
                  afterSeq(120, () => {
                    if (!chaseAndPlayToy(toy, retryLeft - 1)) abortChase();
                  });
                } else {
                  abortChase();
                }
                return;
              }
              stopMove();
              clearSeqTimers();
              mode = 'idle';
              const dir = toyCx >= petCx ? 1 : -1;
              facingLeft = dir < 0;
              const doKick = Math.random() < 0.45;
              stopFrameLoop();
              imgEl.src = doKick ? SPRITES.prop_kick : SPRITES.prop_bat;
              playRx(doKick ? 'pf-prop-kick-anim' : 'pf-prop-bat-anim');
              showAmbientBubble(randomOf(TOY_PLAY_LINES), 1500, 0.25, 'react');
              spawnParticles([doKick ? '⭐' : '✨']);
              applyTransform();
              afterSeq(doKick ? 140 : 120, () => {
                if (!toys.includes(toy) || toy.dragging) return;
                refreshToyLife(toy);
                if (doKick) {
                  toy.vx = dir * randRange(240, 390);
                  toy.vy = -randRange(260, 410);
                } else {
                  toy.vx = dir * randRange(130, 220);
                  toy.vy = -randRange(95, 165);
                }
                if (toyRaf === null) {
                  toyLastTs = 0;
                  toyRaf = window.requestAnimationFrame(stepToysPhysics);
                }
              });
              toyHitsLeft -= 1;
              afterSeq(doKick ? 560 : 480, () => {
                if (disposed || isDragging || wasRunningInSession || panicActive || dozeActive) return;
                if (toyHitsLeft > 0 && toys.includes(toy) && !toy.dragging) {
                  if (!chaseAndPlayToy(toy)) abortChase();
                } else {
                  toyChasing = null;
                  enterIdleActivity(null, false);
                }
              });
            };

            const walkAndStrike = () => {
              if (disposed || isDragging || wasRunningInSession || panicActive || dozeActive) return;
              if (!toys.includes(toy) || toy.dragging) {
                abortChase();
                return;
              }
              const crNow = getComposerRect();
              const liveTier = getToyTier(toy.x, toy.y, crNow);
              const liveTierY = getPetTierY(liveTier, crNow);
              const approachSide = posX + PET_SIZE * 0.5 <= toy.x + TOY_SIZE * 0.5 ? -1 : 1;
              const liveDestX = getToyStrikeDestX(toy, crNow, liveTier, approachSide);
              const myTierNow = getGroundTier(posX, posY, crNow);
              const myTierYNow = getPetTierY(myTierNow, crNow);
              if (Math.abs(liveTierY - posY) > 18) {
                if (walkHopsLeft <= 0) {
                  abortChase();
                  return;
                }
                walkHopsLeft -= 1;
                if (Math.abs(liveDestX - posX) <= 110) {
                  jumpToPoint(liveDestX, liveTierY, () => {
                    surface = 'ground';
                    strikeToy();
                  }, false);
                } else {
                  const midX = posX + (liveDestX > posX ? 1 : -1) * Math.min(Math.abs(liveDestX - posX), 110);
                  mode = 'moving';
                  facingLeft = midX < posX;
                  setWrapAnim('');
                  startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                  moveLinear(midX, myTierYNow, GROUND_WALK_SPEED * 1.15, () => {
                    if (disposed || isDragging || wasRunningInSession || panicActive || dozeActive) return;
                    if (!toys.includes(toy) || toy.dragging) {
                      abortChase();
                      return;
                    }
                    const crAfter = getComposerRect();
                    const toyTierAfter = getToyTier(toy.x, toy.y, crAfter);
                    const midCx = midX + PET_SIZE * 0.5;
                    const canStandOnComposer = crAfter !== null && midCx >= crAfter.left - 18 && midCx <= crAfter.right + 18;
                    if (toyTierAfter !== 'floor' && !canStandOnComposer) {
                      afterSeq(16, walkAndStrike);
                      return;
                    }
                    const destTierY = getPetTierY(toyTierAfter, crAfter);
                    jumpToPoint(midX, destTierY, () => {
                      surface = 'ground';
                      walkAndStrike();
                    }, false);
                  });
                }
                return;
              }
              mode = 'moving';
              facingLeft = liveDestX < posX;
              setWrapAnim('');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS - 10, false);
              moveLinear(liveDestX, liveTierY, GROUND_WALK_SPEED * 1.18, strikeToy, () => {
                const crTick = getComposerRect();
                const tickTier = getToyTier(toy.x, toy.y, crTick);
                const tx = getToyStrikeDestX(toy, crTick, tickTier, approachSide);
                return { x: tx, y: liveTierY };
              });
            };

            const cr = getComposerRect();
            const toyTier = getToyTier(toy.x, toy.y, cr);
            const toyTierY = getPetTierY(toyTier, cr);
            const destX = getToyStrikeDestX(toy, cr, toyTier);
            if (Math.abs(toyTierY - posY) > 18 && Math.abs(destX - posX) <= 110) {
              jumpToPoint(destX, toyTierY, () => {
                surface = 'ground';
                strikeToy();
              }, false);
              return true;
            }
            walkAndStrike();
            return true;
          }

          function spawnToyProp(forcedKind = null, xOverride = null, yOverride = null, vxOverride = null, vyOverride = null) {
            if (disposed || reducedMotion() || !featureEnabled('toys')) return null;
            while (toys.length >= TOY_MAX_ACTIVE) removeToy(toys[0], true);
            const kind = forcedKind || randomOf(TOY_KINDS);
            const cr = getComposerRect();
            const fromLeft = Math.random() < 0.5;
            const spawnX = xOverride !== null
              ? xOverride
              : (cr !== null
                ? Math.max(12, Math.min(window.innerWidth - TOY_SIZE - 12, fromLeft ? cr.left + 16 : cr.right - TOY_SIZE - 16))
                : (fromLeft ? 20 : window.innerWidth - TOY_SIZE - 20));
            const spawnY = yOverride !== null
              ? yOverride
              : (cr !== null ? Math.max(20, cr.bottom - TOY_SIZE - 10) : Math.max(20, window.innerHeight - TOY_SIZE - 24));
            const el = document.createElement('div');
            el.className = 'pf-toy-prop';
            el.setAttribute('data-pf-ui', 'toy-prop');
            el.title = '拖起来甩飞，看鲸娘追着踢';
            const img = document.createElement('img');
            img.src = SPRITES[kind];
            img.alt = '';
            img.draggable = false;
            el.append(img);
            const rec = {
              el,
              kind,
              x: spawnX,
              y: spawnY,
              vx: vxOverride !== null ? vxOverride : (fromLeft ? randRange(120, 190) : -randRange(120, 190)),
              vy: vyOverride !== null ? vyOverride : -randRange(180, 260),
              rot: 0,
              dragging: false,
              samples: [],
              lifeTimer: null,
              cleanupDrag: null,
            };
            let dStartX = 0, dStartY = 0, dOrigX = 0, dOrigY = 0;
            const onToyMove = (ev) => {
              if (!rec.dragging) return;
              if (ev.pointerType === 'mouse' && ev.buttons === 0) {
                onToyUp();
                return;
              }
              rec.x = Math.max(2, Math.min(window.innerWidth - TOY_SIZE - 2, dOrigX + (ev.clientX - dStartX)));
              rec.y = Math.max(2, Math.min(window.innerHeight - TOY_SIZE - 2, dOrigY + (ev.clientY - dStartY)));
              const nowPerf = performance.now();
              rec.samples.push({ x: rec.x, y: rec.y, t: nowPerf });
              while (rec.samples.length > 6 || (rec.samples.length > 2 && nowPerf - rec.samples[0].t > 120)) rec.samples.shift();
              rec.el.style.transform = `translate3d(${rec.x.toFixed(1)}px, ${rec.y.toFixed(1)}px, 0) rotate(${rec.rot.toFixed(1)}deg)`;
            };
            const onToyUp = () => {
              if (!rec.dragging) return;
              rec.dragging = false;
              window.removeEventListener('pointermove', onToyMove, true);
              window.removeEventListener('pointerup', onToyUp, true);
              window.removeEventListener('pointercancel', onToyUp, true);
              let vx = 0, vy = 0;
              if (rec.samples.length >= 2) {
                const f = rec.samples[0], l = rec.samples[rec.samples.length - 1];
                const dt = (l.t - f.t) / 1000;
                if (dt >= 0.012) {
                  vx = Math.max(-720, Math.min(720, (l.x - f.x) / dt));
                  vy = Math.max(-720, Math.min(720, (l.y - f.y) / dt));
                }
              }
              rec.samples = [];
              rec.vx = vx;
              rec.vy = vy;
              refreshToyLife(rec);
              if (toyRaf === null) {
                toyLastTs = 0;
                toyRaf = window.requestAnimationFrame(stepToysPhysics);
              }
              if (!wasRunningInSession && mode !== 'sleeping' && !isDragging && !panicActive && !dozeActive) {
                toyHitsLeft = Math.random() < 0.5 ? 2 : 3;
                afterSeq(260, () => chaseAndPlayToy(rec));
              }
            };
            const onToyDown = (ev) => {
              if (ev.button !== 0) return;
              ev.stopPropagation();
              ev.preventDefault();
              rec.dragging = true;
              dStartX = ev.clientX;
              dStartY = ev.clientY;
              dOrigX = rec.x;
              dOrigY = rec.y;
              rec.samples = [{ x: rec.x, y: rec.y, t: performance.now() }];
              refreshToyLife(rec);
              window.addEventListener('pointermove', onToyMove, true);
              window.addEventListener('pointerup', onToyUp, true);
              window.addEventListener('pointercancel', onToyUp, true);
            };
            el.addEventListener('pointerdown', onToyDown);
            rec.cleanupDrag = () => {
              el.removeEventListener('pointerdown', onToyDown);
              window.removeEventListener('pointermove', onToyMove, true);
              window.removeEventListener('pointerup', onToyUp, true);
              window.removeEventListener('pointercancel', onToyUp, true);
            };
            el.style.transform = `translate3d(${rec.x.toFixed(1)}px, ${rec.y.toFixed(1)}px, 0)`;
            document.body.append(el);
            toys.push(rec);
            refreshToyLife(rec);
            if (toyRaf === null) {
              toyLastTs = 0;
              toyRaf = window.requestAnimationFrame(stepToysPhysics);
            }
            if (!wasRunningInSession && mode !== 'sleeping' && !isDragging && !panicActive && !dozeActive) {
              toyHitsLeft = 2;
              afterSeq(680, () => chaseAndPlayToy(rec));
            }
            return rec;
          }

          function scheduleNextToySpawn(initial = false) {
            window.clearTimeout(toySpawnTimer);
            toySpawnTimer = null;
            if (disposed || !featureEnabled('toys')) return;
            const wait = initial ? randRange(30000, 42000) : randRange(TOY_SPAWN_MIN_MS, TOY_SPAWN_MAX_MS);
            toySpawnTimer = window.setTimeout(() => {
              toySpawnTimer = null;
              if (disposed || !featureEnabled('toys')) return;
              if (surface !== 'hooked' && !wasRunningInSession && mode !== 'sleeping' && !isDragging && !panicActive && !dozeActive && toys.length === 0 && !firstToyDone) {
                firstToyDone = true;
                spawnToyProp();
              } else if (surface !== 'hooked' && !wasRunningInSession && mode !== 'sleeping' && !isDragging && !panicActive && !dozeActive && toys.length === 0 && Math.random() < 0.65) {
                spawnToyProp();
              }
              scheduleNextToySpawn(false);
            }, wait);
          }

          // ── 狂删字抱头围观（仅监测 Backspace/Delete 节奏，不读取内容）──
          function stopBackspacePanic(resumeIdle = false) {
            window.clearTimeout(panicTimer);
            panicTimer = null;
            window.clearInterval(panicFxTimer);
            panicFxTimer = null;
            if (!panicActive) return;
            panicActive = false;
            if (resumeIdle && !disposed && !isDragging && !wasRunningInSession && mode === 'panic') {
              enterIdleActivity(null, false);
            }
          }

          function triggerBackspacePanic() {
            if (disposed || isDragging || mode === 'sleeping' || surface === 'hooked' || !featureEnabled('inputCompanion')) return;
            // 若非地面空闲，仅飘轻量 ❓ / ↩️ 不打断爬墙或工作
            if (wasRunningInSession || surface !== 'ground') {
              spawnParticles([Math.random() < 0.5 ? '❓' : '↩️']);
              return;
            }
            stopInputDoze(false);
            if (!panicActive) {
              panicActive = true;
              stopMove();
              clearSeqTimers();
              stopBehaviorTimer();
              mode = 'panic';
              currentAction = 'panic';
              facingLeft = false;
              setWrapAnim('pf-panic-shake');
              startFrameLoop(PANIC_FRAMES, PANIC_FRAME_MS, false);
              spawnParticles(['❓', '↩️']);
              applyTransform();
              window.clearInterval(panicFxTimer);
              panicFxTimer = window.setInterval(() => {
                if (!panicActive || disposed || isDragging) return;
                spawnParticles([Math.random() < 0.5 ? '❓' : '↩️']);
              }, 620);
            }
            window.clearTimeout(panicTimer);
            panicTimer = window.setTimeout(() => stopBackspacePanic(true), BACKSPACE_PANIC_HOLD_MS);
          }

          // ── 输入停顿 10 秒小鸡啄米打盹 ──
          function composerHasText(el) {
            if (!el) return false;
            const raw = (typeof el.value === 'string' ? el.value : el.textContent) || '';
            return raw.trim().length > 0;
          }

          function stopInputDoze(playWake = false) {
            window.clearTimeout(inputDozeTimer);
            inputDozeTimer = null;
            window.clearTimeout(dozeLoopTimer);
            dozeLoopTimer = null;
            if (!dozeActive) return;
            dozeActive = false;
            if (playWake && !disposed && !isDragging && mode === 'doze') {
              playRx('pf-react-wake');
              showAmbientBubble(randomOf(DOZE_WAKE_LINES), 1500, 0.35, 'normal');
              if (!wasRunningInSession) enterIdleActivity('inspect', false);
            }
          }

          function startInputDoze() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || mode === 'sleeping' || panicActive || surface !== 'ground' || reducedMotion()) return;
            const composer = findVisibleComposer();
            if (!composer) return;
            const inputEl = composer.querySelector('[contenteditable="true"], [contenteditable=""], textarea, input[type="text"], [data-composer-input]');
            if (!composerHasText(inputEl)) return;
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            dozeActive = true;
            mode = 'doze';
            currentAction = 'doze';
            facingLeft = false;

            const runNodLoop = () => {
              if (!dozeActive || disposed || isDragging || wasRunningInSession || panicActive) return;
              stopFrameLoop();
              imgEl.src = SPRITES.doze_f1;
              setWrapAnim('');
              applyTransform();
              dozeLoopTimer = window.setTimeout(() => {
                if (!dozeActive || disposed || isDragging || wasRunningInSession || panicActive) return;
                imgEl.src = SPRITES.doze_f2;
                playRx('pf-doze-nod');
                if (Math.random() < 0.65) spawnParticles(['💤']);
                dozeLoopTimer = window.setTimeout(() => {
                  if (!dozeActive || disposed || isDragging || wasRunningInSession || panicActive) return;
                  imgEl.src = SPRITES.doze_f1;
                  dozeLoopTimer = window.setTimeout(runNodLoop, 380);
                }, 380);
              }, 1350);
            };

            const cr = composer.getBoundingClientRect();
            const tier = getGroundTier(posX, posY, cr);
            if (tier === 'floor' && cr.bottom < window.innerHeight - 10) {
              const targetX = Math.max(cr.left + 18, Math.min(cr.right - PET_SIZE - 18, posX));
              const insideY = getComposerInsideY(cr);
              if (Math.abs(targetX - posX) <= 110) {
                jumpToPoint(targetX, insideY, () => { surface = 'ground'; runNodLoop(); }, false);
                return;
              }
            }
            runNodLoop();
          }

          function scheduleInputDoze(targetEl) {
            window.clearTimeout(inputDozeTimer);
            if (disposed || wasRunningInSession || mode === 'sleeping' || surface === 'hooked' || !featureEnabled('inputCompanion')) return;
            if (!composerHasText(targetEl)) return;
            inputDozeTimer = window.setTimeout(() => {
              inputDozeTimer = null;
              startInputDoze();
            }, INPUT_DOZE_MS);
          }

          // ── 举牌动态提醒 / 盘中余量预警 / 晕倒复活 / 钓鱼 / 捉虫 / 节日挂件 ──
          const SPRITE_KEY_BY_SRC = new Map(Object.entries(SPRITES).map(([k, v]) => [v, k]));
          const HAT_HIDE_SPRITES = new Set([
            'umbrella_walk1', 'umbrella_walk2', 'ceil_f1', 'ceil_f2', 'ceil_rest',
            'dizzy', 'sunglasses', 'doze_f1', 'doze_f2', 'panic_f1', 'panic_f2',
          ]);
          const HAT_ANCHORS = {
            w: { x: 50, y: 22, rot: -10 },
            pout: { x: 46, y: 22, rot: -10 },
            sign_hold: { x: 45, y: 22, rot: -10 },
            swim_f1: { x: 64, y: 25, rot: 14 },
            climb_f1: { x: 59, y: 22, rot: 4 },
            climb_f2: { x: 60, y: 22, rot: 4 },
            jump_up: { x: 50, y: 24, rot: -10 },
            jump_fall: { x: 52, y: 24, rot: -8 },
            jump_crouch: { x: 50, y: 27, rot: -10 },
            celebrate: { x: 51, y: 22, rot: -10 },
            coffee: { x: 51, y: 21, rot: -10 },
            thinking: { x: 51, y: 22, rot: -10 },
            typing: { x: 50, y: 22, rot: -10 },
            inspect: { x: 51, y: 21, rot: -10 },
            reading: { x: 50, y: 22, rot: -10 },
            peek: { x: 50, y: 22, rot: -8 },
          };
          function resolveHatAnchor(spriteKey) {
            if (!spriteKey) return { x: 50, y: 20, rot: -12 };
            if (spriteKey.startsWith('w_')) return HAT_ANCHORS.w;
            if (spriteKey.startsWith('typing_')) return HAT_ANCHORS.typing;
            return HAT_ANCHORS[spriteKey] || { x: 50, y: 20, rot: -12 };
          }
          function buildSeasonalHatMarkup(theme) {
            if (theme === 'christmas') {
              return [
                '<svg viewBox="0 0 64 50" fill="none">',
                '<defs>',
                '<linearGradient id="pf-shat-red" x1="16" y1="8" x2="48" y2="36" gradientUnits="userSpaceOnUse">',
                '<stop offset="0%" stop-color="#f87171"/>',
                '<stop offset="52%" stop-color="#dc2626"/>',
                '<stop offset="100%" stop-color="#991b1b"/>',
                '</linearGradient>',
                '<linearGradient id="pf-shat-fur" x1="10" y1="30" x2="50" y2="45" gradientUnits="userSpaceOnUse">',
                '<stop offset="0%" stop-color="#fffdf9"/>',
                '<stop offset="100%" stop-color="#eadfd6"/>',
                '</linearGradient>',
                '</defs>',
                // 帽身（柔和渐变圆润尖顶向右轻垂）
                '<path d="M12 37 C15 16, 30 5, 48 15 C53 18, 55 24, 54 28 C48 22, 42 25, 42 35 Z" fill="url(#pf-shat-red)" stroke="#7f1d1d" stroke-width="1.4" stroke-linejoin="round"/>',
                // 柔和受光高光
                '<path d="M19 29 C21 18, 29 12, 39 14" stroke="rgba(255,255,255,0.42)" stroke-width="2.4" stroke-linecap="round"/>',
                // 贴合头型的弧形毛绒帽檐
                '<path d="M9 38 C16 32, 34 31, 45 36 C47 37.5, 47 42.5, 43 43.5 C32 39.5, 19 40, 11 44 C7.5 44.5, 6.5 40, 9 38 Z" fill="url(#pf-shat-fur)" stroke="#c7b6a8" stroke-width="1.2" stroke-linejoin="round"/>',
                // 软萌绒球
                '<circle cx="54.5" cy="29.5" r="5.2" fill="url(#pf-shat-fur)" stroke="#c7b6a8" stroke-width="1.2"/>',
                '<circle cx="53" cy="28" r="1.6" fill="rgba(255,255,255,0.75)"/>',
                '</svg>',
              ].join('');
            }
            if (theme === 'coder') {
              return [
                '<svg viewBox="0 0 64 36" fill="none">',
                '<rect x="14" y="10" width="36" height="18" rx="6" fill="#0f172a" stroke="#38bdf8" stroke-width="1.6"/>',
                '<text x="32" y="23" text-anchor="middle" fill="#7dd3fc" font-size="11" font-weight="800" font-family="ui-monospace, monospace">1024</text>',
                '</svg>',
              ].join('');
            }
            if (theme === 'newyear') {
              return [
                '<svg viewBox="0 0 64 40" fill="none">',
                '<path d="M32 18 L18 10 C13 14, 13 24, 18 28 L32 20 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.3" stroke-linejoin="round"/>',
                '<path d="M32 18 L46 10 C51 14, 51 24, 46 28 L32 20 Z" fill="#dc2626" stroke="#991b1b" stroke-width="1.3" stroke-linejoin="round"/>',
                '<circle cx="32" cy="19" r="5.5" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>',
                '<path d="M27 24 L23 35 M37 24 L41 35" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/>',
                '</svg>',
              ].join('');
            }
            return '';
          }
          function syncHatVisibility() {
            if (!hatEl) return;
            const spriteKey = SPRITE_KEY_BY_SRC.get(imgEl.getAttribute('src') || '') || '';
            const hiddenBySprite = spriteKey.startsWith('sleep_') || HAT_HIDE_SPRITES.has(spriteKey);
            const show = (
              featureEnabled('seasonalProps') &&
              activeSeasonalTheme !== null &&
              surface !== 'ceiling' &&
              mode !== 'sleeping' &&
              mode !== 'dizzy' &&
              currentAction !== 'sunglasses' &&
              !hiddenBySprite
            );
            hatEl.classList.toggle('pf-hat-show', show);
            if (!show) return;
            const anchor = resolveHatAnchor(spriteKey);
            if (activeSeasonalTheme === 'christmas') {
              hatEl.style.setProperty('--pf-hat-x', `${anchor.x}%`);
              hatEl.style.setProperty('--pf-hat-y', `${anchor.y}%`);
              hatEl.style.setProperty('--pf-hat-w', '38%');
              hatEl.style.setProperty('--pf-hat-h', '30%');
              hatEl.style.setProperty('--pf-hat-rot', `${anchor.rot}deg`);
            } else if (activeSeasonalTheme === 'coder') {
              hatEl.style.setProperty('--pf-hat-x', `${Math.max(20, anchor.x - 16)}%`);
              hatEl.style.setProperty('--pf-hat-y', `${anchor.y + 4}%`);
              hatEl.style.setProperty('--pf-hat-w', '30%');
              hatEl.style.setProperty('--pf-hat-h', '17%');
              hatEl.style.setProperty('--pf-hat-rot', '-16deg');
            } else {
              hatEl.style.setProperty('--pf-hat-x', `${Math.min(80, anchor.x + 16)}%`);
              hatEl.style.setProperty('--pf-hat-y', `${anchor.y + 5}%`);
              hatEl.style.setProperty('--pf-hat-w', '30%');
              hatEl.style.setProperty('--pf-hat-h', '19%');
              hatEl.style.setProperty('--pf-hat-rot', '12deg');
            }
          }
          function refreshSeasonalHat(force = false) {
            const theme = featureEnabled('seasonalProps') ? detectSeasonalTheme(new Date()) : null;
            if (force || theme !== activeSeasonalTheme) {
              activeSeasonalTheme = theme;
              hatEl.innerHTML = theme ? buildSeasonalHatMarkup(theme) : '';
            }
            syncHatVisibility();
          }
          function hideSignCard(restorePose = false) {
            window.clearTimeout(signCardTimer);
            signCardTimer = null;
            signCardTone = '';
            signCardEl.classList.remove('pf-sign-show', 'pf-sign-warn', 'pf-sign-crit');
            if (signPoseActive) {
              signPoseActive = false;
              if (restorePose && !disposed && !isDragging && mode !== 'sleeping' && mode !== 'dizzy' && surface !== 'hooked') {
                if (wasRunningInSession) {
                  setWorkAction(pickWorkAction(), null, null, 0);
                  scheduleNextWorkIdle();
                } else {
                  enterIdleActivity(null, false);
                }
              }
            }
          }
          const SIGN_CARD_PRIORITY = Object.freeze({ crit: 5, approval: 4, warn: 3, friday: 2, normal: 1 });
          function showSignCard(text, tone = 'normal', durationMs = 4600, usePose = true) {
            if (disposed || !text) return false;
            // 高优先级举牌展示期间，低优先级提醒不直接顶掉
            if (signCardTimer !== null && signCardTone) {
              const curPri = SIGN_CARD_PRIORITY[signCardTone] || 1;
              const nextPri = SIGN_CARD_PRIORITY[tone] || 1;
              if (nextPri < curPri) return false;
            }
            window.clearTimeout(signCardTimer);
            signCardTimer = null;
            signCardTone = tone;
            signCardEl.textContent = text;
            signCardEl.classList.remove('pf-sign-warn', 'pf-sign-crit');
            if (tone === 'warn' || tone === 'approval') signCardEl.classList.add('pf-sign-warn');
            else if (tone === 'crit') signCardEl.classList.add('pf-sign-crit');
            signCardEl.classList.add('pf-sign-show');
            const canPose = usePose && !isDragging && surface !== 'hooked' && surface !== 'ceiling' && mode !== 'sleeping' && mode !== 'dizzy' && !fishingActive;
            if (canPose) {
              signPoseActive = true;
              currentAction = 'sign_hold';
              facingLeft = false;
              stopMove();
              clearSeqTimers();
              stopBehaviorTimer();
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['sign_hold'], 900, false);
              playRx('pf-react-jump');
              applyTransform();
            }
            signCardTimer = window.setTimeout(() => {
              hideSignCard(canPose);
            }, scaledBubbleMs(durationMs));
            return true;
          }
          function checkFridayCountdown() {
            if (disposed || !featureEnabled('seasonalProps') || isDragging || wasRunningInSession || mode === 'sleeping' || mode === 'dizzy' || surface === 'hooked' || fishingActive) return;
            const minsLeft = getFridayCountdownMinutes(new Date());
            if (minsLeft === null) return;
            const now = Date.now();
            if (now - lastFridaySignAt < 900000) return;
            lastFridaySignAt = now;
            showSignCard(`下班 ${minsLeft}m`, 'friday', 5200, true);
            showAmbientBubble(`再熬 ${minsLeft} 分钟就周五下班啦！`, 2600, 1, 'react');
          }
          function checkUsageAlerts() {
            if (disposed || submerged || !featureEnabled('usageAlert') || !wasRunningInSession) return;
            const now = Date.now();
            if (now - lastUsageAlertCheckAt < 4000) return;
            lastUsageAlertCheckAt = now;
            if (now - lastUsageAlertAt < USAGE_ALERT_COOLDOWN_MS) return;

            const quota = readQuotaSnapshot();
            if (quota !== null) {
              const level = quota.pct <= QUOTA_CRIT_PCT ? 2 : (quota.pct <= QUOTA_WARN_PCT ? 1 : 0);
              if (level > quotaAlertLevel) {
                quotaAlertLevel = level;
                lastUsageAlertAt = now;
                pfAudio.play('alert');
                const pctStr = `${Number(quota.pct.toFixed(0))}%`;
                if (surface === 'hooked') {
                  playRx('pf-hook-swing-sm');
                  spawnParticles([level === 2 ? '❗' : '💧']);
                  return;
                }
                showSignCard(`余量 ${pctStr}`, level === 2 ? 'crit' : 'warn', 5200, true);
                showBubble(randomOf(USAGE_ALERT_LINES), 3200, level === 2 ? 'error' : 'react');
                spawnParticles([level === 2 ? '❗' : '💧', '💦']);
                return;
              }
            }
            const usage = readComposerUsageSnapshot();
            if (usage.totalTokens !== null) {
              if (usage.totalTokens > sessionPeakContextTokens) {
                sessionPeakContextTokens = usage.totalTokens;
              }
              const level = usage.totalTokens >= CONTEXT_CRIT_TOKENS ? 2 : (usage.totalTokens >= CONTEXT_WARN_TOKENS ? 1 : 0);
              if (level > contextAlertLevel) {
                contextAlertLevel = level;
                lastUsageAlertAt = now;
                pfAudio.play('alert');
                if (surface === 'hooked') {
                  playRx('pf-hook-swing-sm');
                  spawnParticles(['🗜️']);
                  return;
                }
                showSignCard(level === 2 ? '/compact!' : '/compact', level === 2 ? 'crit' : 'warn', 5200, true);
                showBubble(`上下文已 ${formatTokenCount(usage.totalTokens)} tok，该 /compact 瘦身啦`, 3400, level === 2 ? 'error' : 'react');
                spawnParticles(['💦', '🗜️']);
              }
            }
          }
          function checkContextCompactCelebration() {
            if (disposed || submerged || !featureEnabled('compactCelebration')) return;
            const usage = readComposerUsageSnapshot();
            if (usage.totalTokens === null) return;
            if (usage.totalTokens > sessionPeakContextTokens) {
              sessionPeakContextTokens = usage.totalTokens;
            }
            const now = Date.now();
            if (!wasRunningInSession && usage.totalTokens >= CONTEXT_WARN_TOKENS && now - lastHighContextSweatAt >= 45000 && !isDragging && mode !== 'sleeping') {
              lastHighContextSweatAt = now;
              spawnParticles(['💧']);
              showAmbientBubble('上下文有点鼓了，记得 /compact 减减压～', 2400, 0.45, 'normal');
            }
            if (sessionPeakContextTokens >= CONTEXT_WARN_TOKENS && usage.totalTokens <= sessionPeakContextTokens * 0.6) {
              sessionPeakContextTokens = usage.totalTokens;
              contextAlertLevel = 0;
              hideSignCard(false);
              pendingCompactCelebrate = true;
            }
            if (pendingCompactCelebrate && !isDragging && surface !== 'hooked' && mode !== 'sleeping') {
              pendingCompactCelebrate = false;
              pfAudio.play('done');
              currentAction = 'celebrate';
              setWrapAnim('pf-cool-pose');
              startFrameLoop(['celebrate'], 900, false);
              playRx('pf-react-jump');
              spawnParticles(['✨', '🫧', '🎉']);
              showBubble('呼——上下文瘦身成功，深海一下子宽敞了！', 3200, 'react');
              applyTransform();
              afterSeq(2400, () => {
                if (!disposed && !isDragging && !wasRunningInSession && currentAction === 'celebrate') enterIdleActivity('coffee', false);
              });
            }
          }
          const APPROVAL_POS_RE = /^(允许|同意|批准|确认执行|始终允许|本次允许|继续|Allow|Approve|Accept|Confirm|Allow once|Allow always)$/i;
          const APPROVAL_NEG_RE = /^(拒绝|取消|不允许|跳过|Deny|Reject|Decline|Cancel)$/i;
          function findPendingApprovalCard() {
            const explicit = document.querySelectorAll('[data-permission-card], [data-approval-card], [role="alertdialog"]');
            for (const el of explicit) {
              if (el.hasAttribute('data-pf-ui') || el.closest('[data-pf-ui], aside, nav, [data-composer-card]')) continue;
              const r = el.getBoundingClientRect();
              if (r.width >= 160 && r.height >= 40 && r.bottom > 0 && r.top < window.innerHeight) return el;
            }
            const btns = document.querySelectorAll('button, [role="button"]');
            const posBtns = [];
            for (const b of btns) {
              if (b.disabled || b.getAttribute('aria-disabled') === 'true') continue;
              if (b.hasAttribute('data-pf-ui') || b.closest('[data-pf-ui], aside, nav, [data-composer-card], [role="dialog"]')) continue;
              const txt = (b.textContent || '').replace(/\s+/g, ' ').trim();
              if (!txt || txt.length > 18 || !APPROVAL_POS_RE.test(txt)) continue;
              const r = b.getBoundingClientRect();
              if (r.width === 0 || r.height === 0) continue;
              posBtns.push(b);
            }
            for (const pb of posBtns) {
              let box = pb.parentElement;
              for (let depth = 0; depth < 4 && box && box !== document.body; depth += 1) {
                const br = box.getBoundingClientRect();
                if (br.width >= 180 && br.width <= 980 && br.height >= 44 && br.height <= 480) {
                  const sibBtns = box.querySelectorAll('button, [role="button"]');
                  for (const sb of sibBtns) {
                    if (sb === pb || sb.disabled || sb.getAttribute('aria-disabled') === 'true') continue;
                    const st = (sb.textContent || '').replace(/\s+/g, ' ').trim();
                    if (st && st.length <= 18 && APPROVAL_NEG_RE.test(st)) return box;
                  }
                }
                box = box.parentElement;
              }
            }
            return null;
          }
          function clearApprovalRadar(resolved) {
            const hadAlert = approvalAlertedEl !== null;
            pendingApprovalEl = null;
            pendingApprovalSince = 0;
            approvalAlertedEl = null;
            if (signCardTone === 'approval') hideSignCard(true);
            if (resolved && hadAlert && !disposed && !submerged) {
              spawnParticles(['✨', '✓']);
              showAmbientBubble('审批点得真快，继续冲！', 1900, 0.85, 'react');
            }
          }
          function checkApprovalRadar() {
            if (disposed || submerged || !featureEnabled('approvalRadar')) {
              if (pendingApprovalEl !== null) clearApprovalRadar(false);
              return;
            }
            const now = Date.now();
            if (now - lastApprovalCheckAt < 1200) return;
            lastApprovalCheckAt = now;
            const card = findPendingApprovalCard();
            if (card === null) {
              if (pendingApprovalEl !== null) clearApprovalRadar(true);
              return;
            }
            if (card !== pendingApprovalEl) {
              pendingApprovalEl = card;
              pendingApprovalSince = now;
              return;
            }
            if (approvalAlertedEl === card) return;
            if (now - pendingApprovalSince < 5000) return;
            approvalAlertedEl = card;
            pfAudio.play('alert');
            triggerBackgroundAlert('approval', '等你批！', '有一条工具权限或确认卡片在等你点允许～');
            if (surface === 'hooked') {
              playRx('pf-hook-swing-md');
              spawnParticles(['❗', '✋']);
              return;
            }
            showSignCard('快批！', 'approval', 6200, !isDragging && mode !== 'sleeping');
            showBubble('卡在权限审批啦，点我一键跳过去！', 4200, 'react');
            spawnParticles(['❗', '👀']);
          }
          function checkEveningLedgerAutoReport() {
            if (disposed || submerged || !featureEnabled('dailyLedger') || !featureEnabled('speechBubbles') || wasRunningInSession || isDragging || mode === 'sleeping') return;
            const now = new Date();
            if (now.getHours() < 18) return;
            const summary = pfLedger.getSummary();
            if (summary.autoAnnounced || summary.rounds < 3) return;
            pfLedger.markAutoAnnounced();
            const text = pfLedger.formatReportText(formatTokenCount, formatReportDuration);
            showReportBubble(text, 7200, false);
          }
          function reviveFromDizzy() {
            if (mode !== 'dizzy') return;
            stopMove();
            clearSeqTimers();
            mode = surface === 'hooked' ? 'hooked' : 'idle';
            isInteracting = false;
            errorStreak = 0;
            hardFallTimes = [];
            hookPokeTimes = [];
            playRx('pf-react-jump');
            spawnParticles(['✨', '💗']);
            showBubble(randomOf(REVIVE_LINES), 1900, 'react');
            if (surface === 'hooked') {
              scheduleHookMood();
              return;
            }
            if (wasRunningInSession) {
              setWorkAction(pickWorkAction(), null, null, 0);
              scheduleNextWorkIdle();
            } else {
              enterIdleActivity('coffee', false);
            }
          }
          function enterDizzy(reasonText = null, durationMs = DIZZY_DURATION_MS) {
            if (disposed || isDragging) return;
            stopFishing(true);
            hideSignCard(false);
            stopBackspacePanic(false);
            stopInputDoze(false);
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            isSlacking = false;
            isInteracting = false;
            mode = 'dizzy';
            currentAction = 'dizzy';
            setWrapAnim('pf-dizzy-wobble');
            startFrameLoop(['dizzy'], 900, false);
            spawnParticles(['💫', '🌀']);
            showBubble(reasonText || randomOf(DIZZY_LINES), 2800, 'react');
            applyTransform();
            afterSeq(durationMs, () => {
              if (mode !== 'dizzy') return;
              reviveFromDizzy();
            });
          }

          // ── 深海钓鱼小剧场 ──
          function clearFishingTimers() {
            while (fishingTimers.length > 0) window.clearTimeout(fishingTimers.pop());
          }
          function repositionFishing() {
            // 鱼竿已挂在 .pf-pet-body 内，随鲸娘自动平移、翻转与浮动，无需手动重算绝对坐标
          }
          function stopFishing(immediate = false) {
            clearFishingTimers();
            fishingActive = false;
            if (fishingEl) {
              const old = fishingEl;
              fishingEl = null;
              if (immediate) old.remove();
              else {
                old.style.transition = 'opacity 220ms ease';
                old.style.opacity = '0';
                window.setTimeout(() => old.remove(), 240);
              }
            }
          }
          function startDeepSeaFishing() {
            if (disposed || reducedMotion() || !featureEnabled('fishing') || fishingActive || isDragging || isInteracting || wasRunningInSession || mode === 'sleeping' || mode === 'dizzy' || panicActive || dozeActive || surface !== 'ground') return false;
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            hideSignCard(false);
            fishingActive = true;
            const vw = window.innerWidth;
            // thinking.png 原图朝左：靠右侧时保持朝左(facingLeft=false)，靠左侧时镜像朝右(facingLeft=true)
            const faceRight = posX <= vw * 0.5;
            fishingFacingLeft = !faceRight;
            facingLeft = faceRight;
            mode = 'idle';
            currentAction = 'coffee';
            setWrapAnim('pf-gentle-float');
            startFrameLoop(['thinking'], 900, false);

            // 窗口最底边时缩短鱼线，防止浮漂掉出视口外
            const cr = getComposerRect();
            const isFloor = getGroundTier(posX, posY, cr) === 'floor';
            const bobY = isFloor ? 94 : 122;
            const tipX = -58;
            const tipY = 48;

            const layer = document.createElement('div');
            layer.className = 'pf-fishing-layer';
            layer.setAttribute('data-pf-ui', 'fishing-layer');
            layer.innerHTML = [
              '<svg viewBox="0 0 100 100" fill="none">',
              // 软木握柄（起点压在膝上左手 (48,66) 后方一点）
              '<path d="M54 70 L41 62" stroke="#784b26" stroke-width="3.2" stroke-linecap="round"/>',
              '<path d="M53.5 69.5 L42.5 62.8" stroke="#c08a52" stroke-width="1.6" stroke-linecap="round"/>',
              // 迷你渔轮
              '<circle cx="44" cy="67.5" r="2.6" fill="#334155" stroke="#e2e8f0" stroke-width="0.7"/>',
              '<circle cx="44" cy="67.5" r="0.9" fill="#fbbf24"/>',
              // 渐细竹竿主体与柔和弹性竿梢（向前上方优雅伸出）
              '<path d="M42 62 Q6 40 -26 40" stroke="#9e6d3d" stroke-width="1.7" stroke-linecap="round"/>',
              `<path d="M-26 40 Q-44 40 ${tipX} ${tipY}" stroke="#d6a76c" stroke-width="0.95" stroke-linecap="round"/>`,
              // 极细半透明鱼线
              `<line class="pf-fishing-line" x1="${tipX}" y1="${tipY}" x2="${tipX}" y2="${bobY - 4}" stroke="rgba(148,163,184,0.82)" stroke-width="0.9" stroke-linecap="round"/>`,
              // 精致圆浮漂与轻波纹
              '<g class="pf-fishing-bobber">',
              `<ellipse cx="${tipX}" cy="${bobY + 4}" rx="8.5" ry="2.2" stroke="rgba(56,189,248,0.48)" stroke-width="0.95" fill="none"/>`,
              `<circle cx="${tipX}" cy="${bobY}" r="4.4" fill="#fffdf9" stroke="rgba(148,163,184,0.45)" stroke-width="0.6"/>`,
              `<path d="M${tipX - 4.35} ${bobY} A4.35 4.35 0 0 1 ${tipX + 4.35} ${bobY} Z" fill="#ef4444"/>`,
              `<line x1="${tipX}" y1="${bobY - 8}" x2="${tipX}" y2="${bobY - 4}" stroke="#dc2626" stroke-width="1.3" stroke-linecap="round"/>`,
              `<circle cx="${tipX - 1.5}" cy="${bobY - 1.4}" r="1.1" fill="rgba(255,255,255,0.75)"/>`,
              '</g>',
              '</svg>',
            ].join('');
            bodyEl.append(layer);
            fishingEl = layer;
            applyTransform();
            showAmbientBubble(randomOf(FISHING_LINES), 2200, 0.72, 'normal');
            spawnParticles(['🎣']);

            const biteDelay = randRange(2800, 4600);
            fishingTimers.push(window.setTimeout(() => {
              if (!fishingActive || disposed || isDragging || wasRunningInSession) { stopFishing(true); return; }
              if (fishingEl) fishingEl.classList.add('pf-fishing-bite');
              playRx('pf-react-jump');
              spawnParticles(['❗', '💦']);
              fishingTimers.push(window.setTimeout(() => {
                if (!fishingActive || disposed || isDragging || wasRunningInSession) { stopFishing(true); return; }
                const roll = Math.random();
                const dropX = fishingFacingLeft
                  ? Math.max(12, posX - PET_SIZE * 0.58)
                  : Math.min(window.innerWidth - 36, posX + PET_SIZE * 1.45);
                const dropY = Math.max(20, posY + PET_SIZE * 0.2);
                stopFishing(false);
                pfAudio.play('fish');
                const rareEnabled = featureEnabled('fishingDex');
                const rareBonus = featureEnabled('moodEngine') ? pfMood.rareCatchBonus() : 0;
                const rareCutoff = rareEnabled ? (0.24 + rareBonus) : 0;
                if (rareEnabled && roll < rareCutoff) {
                  const rareItem = pickRareCatchItem();
                  const dexRes = pfLedger.recordDexCatch(rareItem.id);
                  if (featureEnabled('moodEngine')) pfMood.adjust(1);
                  spawnRareCatchProp(rareItem, dropX, Math.min(getFloorY() + PET_SIZE - 26, dropY + 12), fishingFacingLeft ? -1 : 1);
                  if (rareItem.spawnsToy && featureEnabled('toys')) {
                    spawnToyProp('prop_fish', dropX, dropY, fishingFacingLeft ? 80 : -80, -200);
                  }
                  const newTag = dexRes.isNew ? '【新图鉴！】' : '';
                  showBubble(`${newTag}${rareItem.bubble}`, 3200, 'react');
                  spawnParticles(rareItem.particles);
                  playRx('pf-react-jump');
                } else {
                  const rem = rareEnabled ? (roll - rareCutoff) / (1 - rareCutoff) : roll;
                  if (rem < 0.45) {
                    pfLedger.recordDexCatch('prop_fish');
                    if (featureEnabled('moodEngine')) pfMood.adjust(1);
                    if (featureEnabled('toys')) spawnToyProp('prop_fish', dropX, dropY, fishingFacingLeft ? 75 : -75, -180);
                    showBubble('🎣 钓到一条小鱼干！', 2200, 'react');
                    spawnParticles(['🐟', '✨']);
                  } else if (rem < 0.60) {
                    pfLedger.recordDexCatch('prop_starfish');
                    if (featureEnabled('moodEngine')) pfMood.adjust(1);
                    if (featureEnabled('toys')) spawnToyProp('prop_starfish', dropX, dropY, fishingFacingLeft ? 70 : -70, -190);
                    showBubble('🎣 哇，钓到海星啦！', 2200, 'react');
                    spawnParticles(['⭐', '✨']);
                  } else if (rem < 0.82) {
                    pfLedger.recordDexCatch('slipper');
                    spawnSlipperProp(dropX, Math.min(getFloorY() + PET_SIZE - 24, dropY + 12), fishingFacingLeft ? -1 : 1);
                    showBubble('…怎么是只破拖鞋', 2200, 'normal');
                    spawnParticles(['💦']);
                    playRx('pf-pout-anim');
                  } else {
                    pfLedger.recordDexCatch('crawl_bug');
                    if (featureEnabled('bugHunt')) spawnCrawlBug(dropX, Math.min(getFloorY() + PET_SIZE - 22, dropY + 18));
                    showBubble('完蛋，钓上来一只 BUG！', 2200, 'error');
                    spawnParticles(['🐛', '❗']);
                    playRx('pf-react-err');
                  }
                }
                afterSeq(1600, () => {
                  if (!wasRunningInSession && !isDragging && mode !== 'dizzy' && mode !== 'sleeping') enterIdleActivity(null, false);
                });
              }, 780));
            }, biteDelay));
            return true;
          }

          function spawnRareCatchProp(item, originX, originY, dirX = -1) {
            if (disposed || reducedMotion() || !item) return;
            const el = document.createElement('div');
            el.className = `pf-rare-catch${item.clickable ? ' pf-rare-clickable' : ''}`;
            el.setAttribute('data-pf-ui', 'rare-catch');
            el.style.left = `${Math.max(12, Math.min(window.innerWidth - 44, originX - 15)).toFixed(1)}px`;
            el.style.top = `${Math.max(20, Math.min(window.innerHeight - 40, originY - 13)).toFixed(1)}px`;
            el.style.setProperty('--pf-sx1', `${(dirX * 8).toFixed(1)}px`);
            el.style.setProperty('--pf-sx2', `${(dirX * 18).toFixed(1)}px`);
            el.style.setProperty('--pf-sx3', `${(dirX * 24).toFixed(1)}px`);
            el.innerHTML = item.svg;
            const removeSelf = () => {
              rareCatchEls.delete(el);
              el.remove();
            };
            let timerId = null;
            if (item.clickable) {
              el.title = `点击拆开「${item.name}」查看今日程序员签文`;
              el.addEventListener('click', (ev) => {
                ev.stopPropagation();
                window.clearTimeout(timerId);
                pfAudio.play('pop');
                const slip = randomOf(PIXEL_FISH_FORTUNE_SLIPS);
                showReportBubble(`🍾 ${slip}`, 6200, false);
                spawnParticles(['✨', '📜', '🫧']);
                playRx('pf-react-jump');
                removeSelf();
              });
              timerId = window.setTimeout(removeSelf, 14000);
            } else {
              el.title = item.name;
              timerId = window.setTimeout(removeSelf, 3300);
            }
            rareCatchEls.add(el);
            document.body.append(el);
          }

          function spawnSlipperProp(originX, originY, dirX = -1) {
            if (disposed || reducedMotion()) return;
            const el = document.createElement('div');
            el.className = 'pf-slipper-prop';
            el.setAttribute('data-pf-ui', 'slipper-prop');
            el.style.left = `${(originX - 14).toFixed(1)}px`;
            el.style.top = `${(originY - 11).toFixed(1)}px`;
            el.style.setProperty('--pf-sx1', `${(dirX * 8).toFixed(1)}px`);
            el.style.setProperty('--pf-sx2', `${(dirX * 18).toFixed(1)}px`);
            el.style.setProperty('--pf-sx3', `${(dirX * 24).toFixed(1)}px`);
            el.innerHTML = [
              '<svg viewBox="0 0 36 26" fill="none">',
              // 破旧灰蓝拖鞋鞋底
              '<ellipse cx="18" cy="14" rx="14" ry="8.2" fill="#e2e8f0" stroke="#64748b" stroke-width="1.3"/>',
              '<ellipse cx="18" cy="13.2" rx="11.5" ry="6.2" fill="#93c5fd" opacity="0.72"/>',
              // 破洞/裂痕细节
              '<path d="M9 12 L12.5 14.5 L10 17" stroke="#475569" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>',
              // 歪掉的蓝拖鞋带
              '<path d="M17 7 C20 11, 20 16, 17 20" stroke="#2563eb" stroke-width="2.4" stroke-linecap="round"/>',
              '<path d="M18 13.5 L26 11" stroke="#2563eb" stroke-width="1.8" stroke-linecap="round" stroke-dasharray="2.5 1.8"/>',
              // 挂着的一小撮海草
              '<path d="M27 12 C31 14, 30 20, 34 22" stroke="#16a34a" stroke-width="1.4" stroke-linecap="round"/>',
              '<path d="M28 14 C29 18, 27 21, 30 24" stroke="#22c55e" stroke-width="1.2" stroke-linecap="round"/>',
              // 小水滴
              '<circle cx="11" cy="7" r="1.4" fill="#38bdf8" opacity="0.85"/>',
              '</svg>',
            ].join('');
            document.body.append(el);
            window.setTimeout(() => el.remove(), 2700);
          }

          // ── 报错「捉虫」小游戏（复用现有 prop_bat 拍扁） ──
          function stopCrawlBugRaf() {
            if (crawlBugRaf !== null) {
              window.cancelAnimationFrame(crawlBugRaf);
              crawlBugRaf = null;
            }
          }
          function removeCrawlBug(rec, immediate = false) {
            if (!rec) return;
            const idx = crawlBugs.indexOf(rec);
            if (idx !== -1) crawlBugs.splice(idx, 1);
            if (bugChasing === rec) bugChasing = null;
            window.clearTimeout(rec.lifeTimer);
            rec.lifeTimer = null;
            rec.el.removeEventListener('click', rec.onClick);
            if (immediate) rec.el.remove();
            else {
              rec.el.classList.add('pf-bug-squished');
              window.setTimeout(() => rec.el.remove(), 420);
            }
            if (crawlBugs.length === 0) stopCrawlBugRaf();
          }
          function squishCrawlBug(rec, byPet = false) {
            if (!rec || rec.squished) return;
            rec.squished = true;
            pfAudio.play('squish');
            if (featureEnabled('dailyLedger')) pfLedger.recordBugSquish();
            if (!byPet && featureEnabled('moodEngine')) pfMood.adjust(2);
            rec.el.style.transform = `translate3d(${rec.x.toFixed(1)}px, ${(rec.y + 4).toFixed(1)}px, 0) scale(1.25, 0.35)`;
            if (byPet) {
              playRx('pf-prop-bat-anim');
              showAmbientBubble(randomOf(BUG_HUNT_LINES), 2000, 0.85, 'react');
              spawnParticles(['💥', '✨']);
            } else {
              spawnParticles(['+1', '✨']);
              if (!wasRunningInSession && !isDragging && mode !== 'sleeping' && mode !== 'dizzy') {
                playRx('pf-react-jump');
                showAmbientBubble('干得漂亮！帮你记一功', 1800, 0.7, 'react');
              }
            }
            removeCrawlBug(rec, false);
          }
          function stepCrawlBugs(ts) {
            if (disposed || crawlBugs.length === 0) {
              crawlBugRaf = null;
              return;
            }
            const dt = crawlBugLastTs ? Math.min(0.05, Math.max(0.001, (ts - crawlBugLastTs) / 1000)) : 0.016;
            crawlBugLastTs = ts;
            const vw = window.innerWidth;
            for (const rec of crawlBugs) {
              if (rec.squished) continue;
              rec.x += rec.vx * dt;
              if (rec.x <= 8) { rec.x = 8; rec.vx = Math.abs(rec.vx); }
              else if (rec.x >= vw - 26) { rec.x = vw - 26; rec.vx = -Math.abs(rec.vx); }
              rec.el.style.transform = `translate3d(${rec.x.toFixed(1)}px, ${rec.y.toFixed(1)}px, 0) scaleX(${rec.vx < 0 ? -1 : 1})`;
            }
            crawlBugRaf = window.requestAnimationFrame(stepCrawlBugs);
          }
          function spawnCrawlBug(xOverride = null, yOverride = null) {
            if (disposed || reducedMotion() || !featureEnabled('bugHunt')) return null;
            while (crawlBugs.length >= BUG_MAX_ACTIVE) removeCrawlBug(crawlBugs[0], true);
            const cr = getComposerRect();
            const vw = window.innerWidth;
            const spawnX = xOverride !== null ? xOverride : randRange(Math.max(24, cr ? cr.left + 12 : 40), Math.min(vw - 40, cr ? cr.right - 24 : vw - 60));
            const spawnY = yOverride !== null ? yOverride : (cr !== null ? Math.max(24, cr.top - 14) : Math.max(24, window.innerHeight - 24));
            const el = document.createElement('div');
            el.className = 'pf-crawl-bug';
            el.setAttribute('data-pf-ui', 'crawl-bug');
            el.title = '点我帮忙拍扁这只 BUG！';
            el.innerHTML = [
              '<svg viewBox="0 0 24 24" fill="none">',
              '<g class="pf-bug-legs" stroke="#334155" stroke-width="1.6" stroke-linecap="round">',
              '<line x1="7" y1="8" x2="3" y2="6"/><line x1="6" y1="12" x2="2" y2="12"/><line x1="7" y1="16" x2="3" y2="18"/>',
              '<line x1="17" y1="8" x2="21" y2="6"/><line x1="18" y1="12" x2="22" y2="12"/><line x1="17" y1="16" x2="21" y2="18"/>',
              '</g>',
              '<ellipse cx="12" cy="13" rx="5.5" ry="6.5" fill="#1e293b" stroke="#f59e0b" stroke-width="1.3"/>',
              '<line x1="12" y1="7" x2="12" y2="19" stroke="#f59e0b" stroke-width="1"/>',
              '<circle cx="10" cy="9" r="1" fill="#ef4444"/><circle cx="14" cy="9" r="1" fill="#ef4444"/>',
              '</svg>',
            ].join('');
            const rec = {
              el,
              x: spawnX,
              y: spawnY,
              vx: (Math.random() < 0.5 ? 1 : -1) * randRange(24, 42),
              squished: false,
              lifeTimer: null,
              onClick: null,
            };
            rec.onClick = (ev) => {
              ev.stopPropagation();
              squishCrawlBug(rec, false);
            };
            el.addEventListener('click', rec.onClick);
            el.style.transform = `translate3d(${rec.x.toFixed(1)}px, ${rec.y.toFixed(1)}px, 0)`;
            document.body.append(el);
            crawlBugs.push(rec);
            rec.lifeTimer = window.setTimeout(() => removeCrawlBug(rec, false), BUG_LIFE_MS);
            if (crawlBugRaf === null) {
              crawlBugLastTs = 0;
              crawlBugRaf = window.requestAnimationFrame(stepCrawlBugs);
            }
            return rec;
          }
          function chaseAndSquishBug(rec) {
            if (disposed || !rec || rec.squished || isDragging || isInteracting || wasRunningInSession || mode === 'sleeping' || mode === 'dizzy' || surface !== 'ground') return false;
            bugChasing = rec;
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            stopFishing(true);
            const tx = Math.max(8, Math.min(window.innerWidth - PET_SIZE - 8, rec.x - PET_SIZE * 0.5));
            const ty = Math.max(4, Math.min(getFloorY(), rec.y - PET_SIZE + 16));
            mode = 'moving';
            facingLeft = tx < posX;
            setWrapAnim('');
            startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
            moveLinear(tx, ty, GROUND_WALK_SPEED * 1.15, () => {
              if (!rec || rec.squished || disposed || isDragging) {
                bugChasing = null;
                enterIdleActivity(null, false);
                return;
              }
              stopFrameLoop();
              imgEl.src = SPRITES.prop_bat;
              squishCrawlBug(rec, true);
              bugChasing = null;
              afterSeq(520, () => {
                if (!wasRunningInSession && !isDragging && mode !== 'dizzy' && mode !== 'sleeping') enterIdleActivity(null, false);
              });
            }, () => ({
              x: Math.max(8, Math.min(window.innerWidth - PET_SIZE - 8, rec.x - PET_SIZE * 0.5)),
              y: Math.max(4, Math.min(getFloorY(), rec.y - PET_SIZE + 16)),
            }));
            return true;
          }

          // ── 像素雪 / 深海气泡雨 + 撑蕾丝洋伞慢走 ──
          function startUmbrellaStroll() {
            if (disposed || !weatherActive || isDragging || isInteracting || wasRunningInSession || mode === 'sleeping' || panicActive || dozeActive || surface !== 'ground') return;
            if (!actionEnabled('walk')) {
              enterIdleActivity(null, false);
              return;
            }
            umbrellaMode = true;
            const cr = getComposerRect();
            const tier = getGroundTier(posX, posY, cr);
            const minX = (tier === 'floor' || cr === null) ? 24 : Math.max(8, cr.left + 14);
            const maxX = (tier === 'floor' || cr === null)
              ? Math.max(60, window.innerWidth - PET_SIZE - 24)
              : Math.min(window.innerWidth - PET_SIZE - 8, cr.right - PET_SIZE - 14);
            const ty = tier === 'composerTop' ? getComposerTopY(cr) : (tier === 'composerInside' ? getComposerInsideY(cr) : getFloorY());
            let tx = randRange(minX, Math.max(minX + 10, maxX));
            if (Math.abs(tx - posX) < 55) tx = posX < (minX + maxX) * 0.5 ? maxX : minX;
            mode = 'moving';
            currentAction = 'umbrella';
            facingLeft = tx < posX;
            setWrapAnim('pf-umbrella-bob');
            startFrameLoop(UMBRELLA_FRAMES, UMBRELLA_FRAME_MS, false);
            moveLinear(tx, ty, GROUND_WALK_SPEED * 0.45, () => {
              if (!weatherActive || disposed || isDragging || wasRunningInSession || panicActive || dozeActive) return;
              mode = 'idle';
              startFrameLoop(['umbrella_walk1'], 900, false);
              setWrapAnim('pf-gentle-float');
              scheduleNextIdle();
            }, () => ({ x: tx, y: ty }));
          }

          function stopWeather(immediate = false) {
            window.clearTimeout(weatherEndTimer);
            weatherEndTimer = null;
            weatherActive = false;
            umbrellaMode = false;
            if (weatherLayerEl) {
              const old = weatherLayerEl;
              weatherLayerEl = null;
              if (immediate) old.remove();
              else {
                old.classList.remove('pf-weather-on');
                window.setTimeout(() => old.remove(), 950);
              }
            }
            if (!disposed && !isDragging && !wasRunningInSession && !panicActive && !dozeActive && currentAction === 'umbrella' && (surface === 'ground' || surface === 'ledge')) {
              enterIdleActivity('coffee', false);
            }
            if (!disposed && !immediate) scheduleNextWeather(false);
          }

          function startWeather(forcedKind = null) {
            if (disposed || reducedMotion() || !featureEnabled('weather')) return false;
            stopWeather(true);
            weatherActive = true;
            weatherKind = forcedKind || (Math.random() < (activeSeasonalTheme === 'christmas' ? 0.78 : 0.55) ? 'snow' : 'bubbles');
            const layer = document.createElement('div');
            layer.className = 'pf-weather-layer';
            layer.setAttribute('data-pf-ui', 'weather-layer');
            const count = weatherKind === 'snow' ? 28 : 22;
            for (let i = 0; i < count; i += 1) {
              const p = document.createElement('span');
              p.className = weatherKind === 'snow' ? 'pf-weather-flake' : 'pf-weather-bubble';
              p.style.left = `${(Math.random() * 100).toFixed(2)}%`;
              const sz = weatherKind === 'snow' ? randRange(3, 5) : randRange(4.5, 9);
              p.style.setProperty('--pf-sz', `${sz.toFixed(1)}px`);
              p.style.setProperty('--pf-dur', `${randRange(5.8, 9.8).toFixed(2)}s`);
              p.style.setProperty('--pf-delay', `${(-Math.random() * 8).toFixed(2)}s`);
              p.style.setProperty('--pf-drift', `${randRange(-36, 36).toFixed(1)}px`);
              layer.append(p);
            }
            document.body.append(layer);
            weatherLayerEl = layer;
            window.requestAnimationFrame(() => layer.classList.add('pf-weather-on'));
            if (!wasRunningInSession && mode !== 'sleeping' && !isDragging && !panicActive && !dozeActive) {
              if (surface === 'ground') {
                showAmbientBubble(randomOf(WEATHER_LINES), 1800, 0.55, 'normal');
                startUmbrellaStroll();
              } else if (surface === 'ledge') {
                showAmbientBubble(randomOf(WEATHER_LINES), 1800, 0.45, 'normal');
                enterIdleActivity(null, false);
              }
            }
            weatherEndTimer = window.setTimeout(() => stopWeather(false), randRange(WEATHER_DURATION_MIN_MS, WEATHER_DURATION_MAX_MS));
            return true;
          }

          function scheduleNextWeather(initial = false) {
            window.clearTimeout(weatherNextTimer);
            weatherNextTimer = null;
            if (disposed || !featureEnabled('weather')) return;
            const wait = initial ? randRange(18000, 26000) : randRange(WEATHER_MIN_MS, WEATHER_MAX_MS);
            weatherNextTimer = window.setTimeout(() => {
              weatherNextTimer = null;
              if (disposed || !featureEnabled('weather')) return;
              if (surface === 'hooked') {
                scheduleNextWeather(false);
                return;
              }
              if (initial && !firstWeatherDone) {
                firstWeatherDone = true;
                if (Math.random() < 0.72) {
                  if (startWeather()) return;
                }
              } else if (!weatherActive) {
                if (startWeather()) return;
              }
              scheduleNextWeather(false);
            }, wait);
          }

          function startGroundStroll() {
            if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion()) return;
            if (!actionEnabled('walk')) {
              enterIdleActivity(null, true);
              return;
            }
            if (surface === 'ledge') {
              const live = getLiveLedgeRect(activeLedge);
              if (live === null) {
                activeLedge = null;
                dropToGround(() => enterIdleActivity(null, false), false, true);
                return;
              }
              const textW = live.right - live.left;
              const minX = live.left - PET_SIZE * 0.5 + 4;
              const maxX = live.right - PET_SIZE * 0.5 - 4;
              if (textW < 24 || maxX - minX < 10) {
                // 短词（如「插件」）站不下长步散步：偶尔往空白处迈一步自然踩空掉下，或往下跳
                if (Math.random() < 0.65) {
                  const stepOutX = Math.max(4, Math.min(window.innerWidth - PET_SIZE - 4, live.right - PET_SIZE * 0.5 + FOOT_HALF_TOL + 8));
                  mode = 'moving';
                  facingLeft = stepOutX < posX;
                  setWrapAnim('');
                  startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                  moveLinear(stepOutX, live.y - PET_SIZE + TEXT_FOOT_OVERLAP, GROUND_WALK_SPEED * 0.72, () => {
                    activeLedge = null;
                    dropToGround(() => enterIdleActivity(null, false), false, true);
                  }, () => {
                    const cur = getLiveLedgeRect(activeLedge);
                    return { x: stepOutX, y: Math.max(4, (cur !== null ? cur.y : live.y) - PET_SIZE + TEXT_FOOT_OVERLAP) };
                  });
                } else {
                  startPlatformHop();
                }
                return;
              }
              let tx = randRange(minX, maxX);
              if (Math.abs(tx - posX) < 16) tx = posX < (minX + maxX) * 0.5 ? maxX : minX;
              mode = 'moving';
              facingLeft = tx < posX;
              setWrapAnim('');
              showAmbientBubble(randomOf(ACTIONS.walk.texts), 1700, 0.16, 'normal');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
              moveLinear(tx, live.y - PET_SIZE + TEXT_FOOT_OVERLAP, GROUND_WALK_SPEED * 0.75, () => enterIdleActivity(null, false), () => {
                const cur = getLiveLedgeRect(activeLedge);
                return { x: tx, y: Math.max(4, (cur !== null ? cur.y : live.y) - PET_SIZE + TEXT_FOOT_OVERLAP) };
              });
              return;
            }
            if (surface !== 'ground') {
              startRoamClimb();
              return;
            }
            const cr = getComposerRect();
            const tier = getGroundTier(posX, posY, cr);
            // 在输入框内部底栏、输入框顶沿、或窗口最底边各自水平散步
            const minX = (tier === 'floor' || cr === null) ? 20 : Math.max(6, cr.left + 12);
            const maxX = (tier === 'floor' || cr === null)
              ? Math.max(60, window.innerWidth - PET_SIZE - 20)
              : Math.min(window.innerWidth - PET_SIZE - 6, cr.right - PET_SIZE - 12);
            let tx = randRange(minX, Math.max(minX + 10, maxX));
            if (Math.abs(tx - posX) < 55) tx = posX < (minX + maxX) * 0.5 ? maxX : minX;
            const ty = tier === 'composerTop' ? getComposerTopY(cr) : (tier === 'composerInside' ? getComposerInsideY(cr) : getFloorY());
            if (Math.abs(ty - posY) > 14) {
              const curTierY = tier === 'composerTop' ? getComposerTopY(cr) : (tier === 'composerInside' ? getComposerInsideY(cr) : getFloorY());
              const doShortHop = () => {
                jumpToPoint(tx, ty, () => {
                  surface = 'ground';
                  enterIdleActivity();
                }, false, () => ({ x: tx, y: ty }));
              };
              if (Math.abs(tx - posX) <= 110) {
                doShortHop();
                return;
              }
              mode = 'moving';
              facingLeft = tx < posX;
              setWrapAnim('');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
              moveLinear(tx, curTierY, GROUND_WALK_SPEED, doShortHop);
              return;
            }
            mode = 'moving';
            facingLeft = tx < posX;
            const useSwim = (weatherActive && weatherKind === 'bubbles' && Math.random() < 0.55) || (tier === 'floor' && Math.random() < 0.30);
            if (useSwim) {
              currentAction = 'swim';
              setWrapAnim('pf-swim-glide');
              startFrameLoop(['swim_f1'], 900, false);
              spawnParticles(['🫧']);
            } else {
              setWrapAnim('');
              showAmbientBubble(randomOf(ACTIONS.walk.texts), 1800, 0.16, 'normal');
              startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
            }
            moveLinear(tx, ty, useSwim ? GROUND_WALK_SPEED * 0.72 : GROUND_WALK_SPEED, () => enterIdleActivity(), () => ({ x: tx, y: ty }));
          }

          // 会话结束后的多样化收工行为（仅在当前行上可见拍章/踢歪，绝不隔空触发）
          function handleSessionWrapUp(isLongTask, finishedRow = null, startSnap = null, elapsedSec = 0) {
            pfAudio.play('done');
            if (elapsedSec >= 15) {
              triggerBackgroundAlert('done', '跑完啦！', `本轮耗时 ${formatReportDuration(elapsedSec)}，回来验收成果吧～`);
            }
            if (!sessionHadError && featureEnabled('moodEngine')) {
              pfMood.adjust(1);
              if (pfMood.getSnapshot().state === 'happy') spawnParticles(['🌟', '✨']);
            }
            if (submerged) {
              presentSessionReport(startSnap, elapsedSec);
              return;
            }
            if (surface === 'hooked') {
              playRx('pf-hook-swing-sm');
              spawnParticles(['✓', '✨']);
              presentSessionReport(startSnap, elapsedSec);
              return;
            }
            const wasOnFinishedRow = finishedRow !== null && finishedRow.isConnected && perchedRunningRowEl === finishedRow && surface === 'ledge';
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            isSlacking = false;

            const continueWrapUp = () => {
              detachPerchedRunningRow();
              const report = presentSessionReport(startSnap, elapsedSec);
              const silentLine = report.shown;
              if (!featureEnabled('autoRoam')) {
                enterIdleActivity(report.tone === 'low' ? 'pout' : 'coffee', false);
                return;
              }
              const slot = currentTimeSlot();
              const sleepChance = slot === 'night' ? 0.32 : 0.10;
              const roll = Math.random();

              if (report.tone === 'low') {
                mode = 'idle';
                currentAction = actionEnabled('pout') ? 'pout' : 'coffee';
                setWrapAnim(currentAction === 'pout' ? 'pf-pout-anim' : 'pf-gentle-float');
                startFrameLoop([currentAction], 900, false);
                if (!silentLine) showAmbientBubble(randomOf(WRAP_UP_COFFEE_LINES), 2000, 0.35, 'normal');
                applyTransform();
                scheduleNextIdle();
                return;
              }

              if (report.tone === 'heavy' && actionEnabled('coffee')) {
                mode = 'idle';
                currentAction = 'coffee';
                setWrapAnim('pf-gentle-float');
                startFrameLoop(['coffee'], 900, false);
                if (!silentLine) showAmbientBubble(randomOf(WRAP_UP_COFFEE_LINES), 2000, 0.35, 'normal');
                applyTransform();
                scheduleNextIdle();
                return;
              }

              if (isLongTask) {
                if (elapsedSec >= COOL_TASK_SEC && !sessionHadError) {
                  mode = 'idle';
                  currentAction = 'sunglasses';
                  setWrapAnim('pf-cool-pose');
                  startFrameLoop(['sunglasses'], 900, false);
                  spawnParticles(['😎', '✨', '🏆']);
                  if (!silentLine) showBubble(randomOf(SUNGLASSES_LINES), 2600, 'react');
                  applyTransform();
                  afterSeq(2800, () => {
                    if (wasRunningInSession) return;
                    if (roll < sleepChance) startGoToSleep();
                    else if (roll < sleepChance + 0.42) startRoamClimb();
                    else enterIdleActivity('coffee', !reportBubbleActive);
                  });
                  return;
                }
                if (!actionEnabled('celebrate')) {
                  enterIdleActivity(null, !silentLine);
                  return;
                }
                setWorkAction('celebrate', silentLine ? null : randomOf(WRAP_UP_LONG_LINES), null, silentLine ? 0 : 2000, !silentLine);
                mode = 'idle';
                playRx('pf-react-jump');
                spawnParticles(['✨', '🎉']);
                afterSeq(2100, () => {
                  if (wasRunningInSession) return;
                  if (roll < sleepChance) startGoToSleep();
                  else if (roll < sleepChance + 0.42) startRoamClimb();
                  else enterIdleActivity('coffee', !reportBubbleActive);
                });
                return;
              }

              if (roll < sleepChance) {
                startGoToSleep();
                return;
              }
              if (roll < sleepChance + 0.34) {
                // 端咖啡摸鱼休息一会儿
                if (!actionEnabled('coffee')) {
                  enterIdleActivity(null, !silentLine);
                  return;
                }
                mode = 'idle';
                currentAction = 'coffee';
                setWrapAnim('pf-gentle-float');
                startFrameLoop(['coffee'], 900, false);
                if (!silentLine) showAmbientBubble(randomOf(WRAP_UP_COFFEE_LINES), 2000, 0.35, 'normal');
                applyTransform();
                scheduleNextIdle();
                return;
              }
              if (!actionEnabled('celebrate')) {
                enterIdleActivity(null, !silentLine);
                return;
              }
              // 得意收工后逛街或爬墙
              mode = 'idle';
              currentAction = 'celebrate';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['celebrate'], 900, false);
              if (!silentLine) showAmbientBubble(randomOf(WRAP_UP_DONE_LINES), 1800, 0.35, 'react');
              applyTransform();
              afterSeq(1600, () => {
                if (wasRunningInSession) return;
                if (Math.random() < 0.55) startRoamClimb();
                else startGroundStroll();
              });
            };

            // 仅当鲸娘就在刚完成的任务行上时，当场播可见拍章（并可选再播踢/歪动作）；不在该行则绝不隔空盖章
            if (wasOnFinishedRow && featureEnabled('mischief')) {
              const titleLedge = findRowTitleLedge(finishedRow);
              const stamp = isLongTask ? '🏆' : randomOf(DONE_STAMP_STICKERS);
              const afterStamp = () => {
                if (!reducedMotion() && finishedRow.isConnected && Math.random() < 0.58) {
                  if (Math.random() < 0.55 && playRowKickBadgeAction(finishedRow, continueWrapUp, { returnAfter: false })) return;
                  if (titleLedge !== null && playLedgeSkewAction(titleLedge, isLongTask, continueWrapUp)) return;
                }
                continueWrapUp();
              };
              if (playRowStampAction(finishedRow, stamp, 'done', STICKER_LIFE_MS, afterStamp, { titleLedge, returnAfter: false })) return;
            }
            continueWrapUp();
          }

          function wakeFromSleepAndRoam() {
            stopMove();
            clearSeqTimers();
            mode = 'idle';
            surface = 'ground';
            facingLeft = false;
            setWrapAnim('pf-stretch-wake');
            startFrameLoop(['sleepy_yawn'], 900, false);
            showAmbientBubble(randomOf(WAKE_STRETCH_LINES), 1800, 0.30, 'normal');
            applyTransform();
            afterSeq(1100, () => {
              if (wasRunningInSession) return;
              lastScript = 'sleep';
              activeScript = Math.random() < 0.6 ? 'composer' : 'wall';
              scriptStepsLeft = 2;
              scriptTierSwitched = false;
              if (activeScript === 'wall') startRoamClimb();
              else startGroundStroll();
            });
          }

          function pickNextIdleScript() {
            const slot = currentTimeSlot();
            const entries = slot === 'night'
              ? [{ key: 'composer', w: 30 }, { key: 'sidebar', w: 22 }, { key: 'wall', w: 20 }, { key: 'sleep', w: 28 }]
              : [{ key: 'composer', w: 40 }, { key: 'sidebar', w: 30 }, { key: 'wall', w: 20 }, { key: 'sleep', w: 10 }];
            const pool = entries.filter((e) => e.key !== lastScript);
            const total = pool.reduce((sum, e) => sum + e.w, 0);
            let roll = Math.random() * total;
            for (const e of pool) {
              roll -= e.w;
              if (roll <= 0) return e.key;
            }
            return pool[0].key;
          }

          function runIdleScriptStep() {
            if (surface === 'peek') return;
            // 下像素雪 / 深海气泡雨期间最高优先级：地面撑伞漫步，文字平台撑伞静候
            if (weatherActive && !panicActive && !dozeActive && mode !== 'sleeping') {
              if (surface === 'ground') {
                startUmbrellaStroll();
                return;
              }
              if (surface === 'ledge') {
                enterIdleActivity(null, false);
                return;
              }
            }
            // 若当前剧本步骤用完（或无活跃剧本），切换到一个不同的连贯剧本
            if (!activeScript || scriptStepsLeft <= 0) {
              if (activeScript) lastScript = activeScript;
              activeScript = pickNextIdleScript();
              scriptTierSwitched = false;
              scriptStepsLeft = activeScript === 'sidebar' ? (Math.random() < 0.5 ? 2 : 3) : (activeScript === 'sleep' ? 1 : 2);
            }
            scriptStepsLeft -= 1;

            // P4 小憩睡觉
            if (activeScript === 'sleep') {
              activeScript = null;
              lastScript = 'sleep';
              startGoToSleep();
              return;
            }

            // P2 侧栏串门捣乱（爬左墙 → 逛 2~3 行并捣乱 → 自然收尾）
            if (activeScript === 'sidebar') {
              if (surface === 'ledge') {
                const r = Math.random();
                if (r < 0.48 && performLocalMischief(activeLedge, null, false, () => enterIdleActivity(null, false))) {
                  return;
                }
                if (scriptStepsLeft > 0) startPlatformHop();
                else {
                  lastScript = 'sidebar';
                  activeScript = null;
                  startPlatformHop();
                }
                return;
              }
              if (tryRoamToSidebarMischief()) return;
              activeScript = 'composer';
            }

            // P3 飞檐走壁巡逻（就近上墙 → 抓顶横爬 + ceil_rest 闭眼歇脚 → 顺墙下或落回）
            if (activeScript === 'wall') {
              if (surface === 'ceiling') {
                if (scriptStepsLeft > 0) {
                  startCeilingShimmy();
                } else {
                  lastScript = 'wall';
                  activeScript = null;
                  dropToGround(() => enterIdleActivity(null, false), false, true);
                }
                return;
              }
              if (surface === 'leftWall' || surface === 'rightWall') {
                if (Math.random() < 0.25) { startEdgePeek(); return; }
                startRoamClimb();
                return;
              }
              startRoamClimb();
              return;
            }

            // P1 输入框摸鱼（默认主场：有走有歇，单次剧本内最多切换 1 次层，告别上下仰卧起坐）
            const crNow = getComposerRect();
            if (surface !== 'ground') {
              dropToGround(() => enterIdleActivity('coffee', false), false, true);
              return;
            }
            const tierNow = getGroundTier(posX, posY, crNow);
            const r = Math.random();
            // 优先追拍场上的报错小甲虫
            if (crawlBugs.length > 0 && featureEnabled('bugHunt') && chaseAndSquishBug(crawlBugs[0])) return;
            // 新鲜趣味摸鱼动作：吹泡泡给你戳 / 滚出小鱼干或海星追踢 / 深海钓鱼
            if (r < 0.22 && startBlowBubbles()) return;
            if (r >= 0.22 && r < 0.34 && toys.length === 0 && spawnToyProp()) return;
            if (r >= 0.34 && r < 0.46 && featureEnabled('fishing') && startDeepSeaFishing()) return;
            if (crNow !== null && !scriptTierSwitched && r < 0.58) {
              scriptTierSwitched = true;
              const tx = Math.max(crNow.left + 12, Math.min(crNow.right - PET_SIZE - 12, posX + randRange(-70, 70)));
              const destY = tierNow === 'composerTop'
                ? getComposerInsideY(crNow)
                : (tierNow === 'composerInside' ? (Math.random() < 0.5 ? getComposerTopY(crNow) : getFloorY()) : getComposerInsideY(crNow));
              if (Math.abs(tx - posX) <= 110) {
                jumpToPoint(tx, destY, () => { surface = 'ground'; enterIdleActivity(null, false); }, false);
              } else {
                const curY = tierNow === 'composerTop' ? getComposerTopY(crNow) : (tierNow === 'composerInside' ? getComposerInsideY(crNow) : getFloorY());
                mode = 'moving';
                facingLeft = tx < posX;
                setWrapAnim('');
                startFrameLoop(WALK_FRAMES, WALK_FRAME_MS, false);
                moveLinear(tx, curY, GROUND_WALK_SPEED, () => {
                  jumpToPoint(tx, destY, () => { surface = 'ground'; enterIdleActivity(null, false); }, false);
                });
              }
              return;
            }
            if (tierNow === 'composerInside' && r < 0.62 && sitOnSendButton()) return;
            if ((tierNow === 'floor' || tierNow === 'composerInside') && r < 0.70 && kickComposerStatPill()) return;
            if (tierNow === 'composerTop' && r < 0.58 && sitOnSendButton()) return;
            if (r < 0.86) startGroundStroll();
            else enterIdleActivity(null, true);
          }

          function scheduleNextIdle() {
            stopBehaviorTimer();
            if (disposed || submerged || isDragging || isInteracting || wasRunningInSession || surface === 'hooked' || reducedMotion() || !featureEnabled('autoRoam')) return;
            const wait = mode === 'sleeping'
              ? randRange(SLEEP_STIR_MIN_MS, SLEEP_STIR_MAX_MS)
              : randRange(IDLE_THINK_MIN_MS, IDLE_THINK_MAX_MS);
            behaviorTimer = window.setTimeout(() => {
              behaviorTimer = null;
              if (disposed || isDragging || isInteracting || wasRunningInSession || reducedMotion() || !featureEnabled('autoRoam')) return;
              if (mode === 'sleeping') {
                if (Math.random() < SLEEP_STIR_CHANCE) wakeFromSleepAndRoam();
                else scheduleNextIdle();
                return;
              }
              runIdleScriptStep();
            }, wait);
          }

          function scheduleNextWorkIdle() {
            stopBehaviorTimer();
            if (disposed || isDragging || isInteracting || !wasRunningInSession || surface === 'hooked' || !featureEnabled('autoRoam')) return;
            behaviorTimer = window.setTimeout(() => {
              behaviorTimer = null;
              if (disposed || isDragging || isInteracting || !wasRunningInSession || !featureEnabled('autoRoam')) return;
              // 执行中积极去盯梢/轻拍运行中任务标题，多任务时轮流巡检
              const runningRows = findRunningTaskRows();
              if (pinnedRunningRowEl && (!pinnedRunningRowEl.isConnected || !rowHasVisibleSpinner(pinnedRunningRowEl))) {
                pinnedRunningRowEl = null;
              }
              if (perchedRunningRowEl !== null && surface === 'ledge') {
                if (pinnedRunningRowEl === null && runningRows.length >= 2 && Math.random() < 0.38) {
                  if (tryVisitRunningTask()) return;
                }
                if (featureEnabled('mischief')) {
                  const resumeRowWork = () => {
                    if (wasRunningInSession && !isDragging && !isInteracting) {
                      setWorkAction(pickWorkAction(currentAction), null, null, 0);
                      scheduleNextWorkIdle();
                    }
                  };
                  if (isSlacking && Math.random() < 0.65) {
                    if (playRowStampAction(perchedRunningRowEl, randomOf(STALL_STAMP_STICKERS), 'stall', 18000, resumeRowWork)) return;
                  } else if (Math.random() < 0.45 && findRowTrailingBadge(perchedRunningRowEl) !== null) {
                    if (playRowKickBadgeAction(perchedRunningRowEl, resumeRowWork)) return;
                  } else if (Math.random() < 0.28) {
                    if (playRowStampAction(perchedRunningRowEl, randomOf(MISCHIEF_STICKERS), 'note', STICKER_LIFE_MS, resumeRowWork)) return;
                  }
                }
              } else if (pinnedRunningRowEl !== null && tryVisitRunningTask()) {
                return;
              } else if (perchedToolCardEl !== null && surface === 'toolCard') {
                playRx('pf-pause-nod');
                if (Math.random() < 0.35 && tryPerchOnToolCard()) return;
              } else {
                const wr = Math.random();
                if (wr < 0.34 && tryPerchOnToolCard()) return;
                if (wr < 0.72 && tryVisitRunningTask()) return;
              }
              setWorkAction(pickWorkAction(currentAction), null, null, 0);
              scheduleNextWorkIdle();
            }, 5000);
          }

          // ── 互动（戳部位 / 双击三连点加速 / 点胶囊切毒舌吐槽 / 全屏拖拽吸墙重力下落）──
          function registerPat() {
            const key = todayPatKey();
            const next = Number(safeGetStorage(key) || 0) + 1;
            safeSetStorage(key, String(next));
            if (featureEnabled('dailyLedger')) pfLedger.recordPat();
            if (featureEnabled('moodEngine')) pfMood.adjust(2);
            if (next === PAT_EGG_COUNT) {
              isInteracting = true;
              setWorkAction('celebrate', `今天都摸 ${PAT_EGG_COUNT} 次了，手不酸？`, null, 2400, true);
              playRx('pf-react-jump');
              spawnParticles(['🎉', '💙', '✨']);
              afterSeq(2600, () => {
                isInteracting = false;
                if (wasRunningInSession) { setWorkAction(pickWorkAction()); scheduleNextWorkIdle(); }
                else enterIdleActivity(null, false);
              });
              return true;
            }
            spawnParticles(['💙+1']);
            return false;
          }

          function triggerTurbo(label) {
            stopMove();
            clearSeqTimers();
            isInteracting = true;
            isSlacking = false;
            speedMul = 2.1;
            if (surface !== 'ground') {
              dropToGround(() => triggerTurbo(label), false);
              return;
            }
            setWorkAction('typing', label, 135, 2200, true);
            playRx('pf-react-jump');
            spawnParticles(['</>', '⚡', '✨', '💙']);
            afterSeq(3200, () => {
              isInteracting = false;
              speedMul = 1;
              if (wasRunningInSession) { setWorkAction(pickWorkAction()); scheduleNextWorkIdle(); }
              else enterIdleActivity(null, false);
            });
          }

          function onClickFigure(event) {
            if (movedDuringDrag || Date.now() < suppressClickUntil || submerged) return;
            if (pendingApprovalEl && pendingApprovalEl.isConnected && approvalAlertedEl === pendingApprovalEl) {
              try {
                pendingApprovalEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
                pendingApprovalEl.classList.add('pf-approval-ping');
                window.clearTimeout(approvalPingTimer);
                const targetRef = pendingApprovalEl;
                approvalPingTimer = window.setTimeout(() => targetRef.classList.remove('pf-approval-ping'), 1300);
              } catch {}
              playRx('pf-react-jump');
              spawnParticles(['👀', '✨']);
              return;
            }
            if (fishingActive) stopFishing(true);
            if (mode === 'dizzy') {
              reviveFromDizzy();
              return;
            }
            if (surface === 'hooked') {
              const nowHp = Date.now();
              hookPokeTimes = hookPokeTimes.filter((t) => nowHp - t < DIZZY_HOOK_WINDOW_MS);
              hookPokeTimes.push(nowHp);
              if (hookPokeTimes.length >= DIZZY_HOOK_POKES) {
                hookPokeTimes = [];
                enterDizzy('挂着被晃晕啦，快点我复活！', DIZZY_DURATION_MS);
                return;
              }
              playRx('pf-hook-swing-md');
              showBubble(randomOf(HOOK_POKE_LINES), 1500, 'react');
              scheduleHookMood();
              return;
            }
            if (!featureEnabled('clickReact') && !featureEnabled('turbo')) return;
            if (featureEnabled('clickReact')) {
              stopBackspacePanic(false);
              stopInputDoze(false);
            }
            const now = Date.now();
            recentClicks = recentClicks.filter((t) => now - t < 1300);
            recentClicks.push(now);
            if (recentClicks.length >= 3) {
              recentClicks = [];
              if (featureEnabled('turbo')) triggerTurbo(randomOf(TURBO_TRI_LINES));
              return;
            }
            if (!featureEnabled('clickReact')) return;
            if (mode === 'sleeping' && !wasRunningInSession) {
              playRx('pf-sleep-nudge');
              showBubble(randomOf(SLEEP_POKE_LINES), 1900, 'normal');
              spawnParticles(['💤', '✨']);
              return;
            }
            // 原地偷看时点一下：顺滑缩一下再原地冒出（绝不瞬移），连点 3 次恢复正常活动
            if (surface === 'peek') {
              peekClicks += 1;
              if (peekClicks >= 3) {
                peekClicks = 0;
                if (peekEdge === 'left') {
                  moveLinear(leftWallX(), posY, GROUND_WALK_SPEED * 0.65, () => {
                    surface = 'leftWall';
                    enterIdleActivity(null, false);
                  });
                } else if (peekEdge === 'right') {
                  moveLinear(rightWallX(), posY, GROUND_WALK_SPEED * 0.65, () => {
                    surface = 'rightWall';
                    enterIdleActivity(null, false);
                  });
                } else {
                  surface = 'ground';
                  enterIdleActivity(null, false);
                }
                return;
              }
              spawnParticles(['✨']);
              if (peekEdge === 'left') {
                moveLinear(-24, posY, GROUND_WALK_SPEED * 0.75, () => {
                  afterSeq(180, () => {
                    if (surface === 'peek' && !isDragging) moveLinear(-14, posY, GROUND_WALK_SPEED * 0.75);
                  });
                });
              } else if (peekEdge === 'right') {
                const vw = window.innerWidth;
                moveLinear(vw - PET_SIZE + 24, posY, GROUND_WALK_SPEED * 0.75, () => {
                  afterSeq(180, () => {
                    if (surface === 'peek' && !isDragging) moveLinear(vw - PET_SIZE + 14, posY, GROUND_WALK_SPEED * 0.75);
                  });
                });
              } else {
                playRx('pf-react-shy');
              }
              return;
            }
            // 鼓脸生气时：摸头（上方 36%）才能哄好，继续戳其他地方就继续瞪你
            const rect0 = figureEl.getBoundingClientRect();
            const ry0 = rect0.height > 0 ? (event.clientY - rect0.top) / rect0.height : 0.5;
            if (mode === 'pout') {
              if (ry0 < 0.36) {
                playRx('pf-react-shy');
                spawnParticles(['💗', '✨']);
                showBubble(randomOf(SOOTHE_LINES), 1800, 'normal');
                mode = 'idle';
                afterSeq(900, () => {
                  if (wasRunningInSession) { setWorkAction(pickWorkAction()); scheduleNextWorkIdle(); }
                  else enterIdleActivity('coffee', false);
                });
              } else {
                playRx('pf-pout-anim');
                spawnParticles(['💢']);
                showBubble('哼，摸头才行！', 1400, 'react');
              }
              return;
            }
            pokeTimestamps = pokeTimestamps.filter((t) => now - t < 4000);
            pokeTimestamps.push(now);
            if (pokeTimestamps.length >= 4 && !wasRunningInSession) {
              pokeTimestamps = [];
              enterPout(POUT_DURATION_MS, '再戳我就罢工！');
              return;
            }
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            isInteracting = true;
            isSlacking = false;
            if (registerPat()) return;

            // 若界面上有她弄歪的文字或贴纸，轻戳鲸娘有概率让她老实摆正
            if ((mischiefStates.size > 0 || stickers.length > 0) && Math.random() < 0.55) {
              restoreAllMischief(true);
              playRx('pf-react-shy');
              afterSeq(1600, () => {
                isInteracting = false;
                if (wasRunningInSession) { setWorkAction(pickWorkAction()); scheduleNextWorkIdle(); }
                else enterIdleActivity(null, false);
              });
              return;
            }

            const rect = figureEl.getBoundingClientRect();
            const rx = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0.5;
            const ry = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0.5;
            speedMul = 1;
            if (ry < 0.30) {
              setWorkAction('coffee', randomOf(HEAD_POKE_LINES), null, 1900, true);
              playRx('pf-react-shy');
              spawnParticles(['💗', '✨']);
            } else if (rx > 0.68 && ry > 0.44) {
              setWorkAction('inspect', randomOf(TAIL_POKE_LINES), null, 1900, true);
              playRx('pf-react-tail');
              spawnParticles(['💦', '✨']);
            } else {
              const enabledReactions = CLICK_REACTIONS.filter((item) => actionEnabled(item.action));
              const rxObj = randomOf(enabledReactions.length > 0 ? enabledReactions : CLICK_REACTIONS);
              setWorkAction(rxObj.action, randomOf(CLICK_REACTION_LINES), null, 1900, true);
              playRx(rxObj.anim);
              spawnParticles(rxObj.fx);
            }
            afterSeq(2400, () => {
              isInteracting = false;
              if (wasRunningInSession) { setWorkAction(pickWorkAction()); scheduleNextWorkIdle(); }
              else enterIdleActivity(null, false);
            });
          }

          function onDblClickFigure(event) {
            event.stopPropagation();
            if (surface === 'hooked') {
              // 挂钩上连点鲸娘用于触发晃晕；摘下请双击上方小章鱼或直接拖走
              return;
            }
            if (!featureEnabled('turbo')) return;
            recentClicks = [];
            if (mischiefStates.size > 0 || stickers.length > 0) restoreAllMischief(true);
            triggerTurbo(randomOf(TURBO_DBL_LINES));
          }

          function onClickBubble(event) {
            event.stopPropagation();
            if (bgDoneTargetRow && bgDoneTargetRow.isConnected && thoughtEl.getAttribute('data-pf-jump-row') === '1') {
              const target = bgDoneTargetRow;
              bgDoneTargetRow = null;
              thoughtEl.removeAttribute('data-pf-jump-row');
              hideBubble();
              try { target.click(); } catch {}
              spawnParticles(['✨']);
              return;
            }
            if (!featureEnabled('bubbleJokes') || !featureEnabled('speechBubbles') || BUBBLE_JOKES.length === 0) return;
            jokeIdx = (jokeIdx + 1) % BUBBLE_JOKES.length;
            showBubble(BUBBLE_JOKES[jokeIdx], 2600, 'normal');
          }

          function bindDragWindowListeners() {
            window.addEventListener('pointermove', onPointerMove, true);
            window.addEventListener('pointerup', onPointerUp, true);
            window.addEventListener('pointercancel', onPointerUp, true);
            window.addEventListener('mouseup', onPointerUp, true);
            window.addEventListener('blur', onPointerUp);
          }
          function unbindDragWindowListeners() {
            window.removeEventListener('pointermove', onPointerMove, true);
            window.removeEventListener('pointerup', onPointerUp, true);
            window.removeEventListener('pointercancel', onPointerUp, true);
            window.removeEventListener('mouseup', onPointerUp, true);
            window.removeEventListener('blur', onPointerUp);
          }

          function onPointerDown(event) {
            if (event.button !== 0 || reducedMotion() || !featureEnabled('drag')) return;
            event.preventDefault();
            isDragging = true;
            movedDuringDrag = false;
            dragStartX = event.clientX;
            dragStartY = event.clientY;
            dragOriginX = posX;
            dragOriginY = posY;
            dragSamples = [{ x: posX, y: posY, t: performance.now() }];
            bindDragWindowListeners();
          }
          function onPointerMove(event) {
            if (!isDragging) return;
            if (event.pointerType === 'mouse' && event.buttons === 0) {
              onPointerUp();
              return;
            }
            const dx = event.clientX - dragStartX;
            const dy = event.clientY - dragStartY;
            if (!movedDuringDrag && Math.hypot(dx, dy) > 6) {
              movedDuringDrag = true;
              isInteracting = true;
              clearHookTimers();
              stopFishing(true);
              hideSignCard(false);
              stopBackspacePanic(false);
              stopInputDoze(false);
              stopMove();
              clearSeqTimers();
              stopBehaviorTimer();
              facingLeft = false;
              surface = 'air';
              mode = 'moving';
              pinnedRunningRowEl = null;
              perchedToolCardEl = null;
              detachSendBtn();
              detachPerchedRunningRow();
              setHookState(true, false, false);
              petEl.classList.add('pf-is-dragging');
              hideBubble();
              setWrapAnim('');
              startFrameLoop(DRAG_STRUGGLE_FRAMES, DRAG_STRUGGLE_FRAME_MS, false);
              spawnParticles(['💢']);
              window.clearInterval(dragFxTimer);
              dragFxTimer = window.setInterval(() => {
                if (!isDragging || disposed) return;
                spawnParticles([Math.random() < 0.55 ? '💦' : '💢']);
              }, 860);
            }
            if (movedDuringDrag) {
              posX = Math.max(0, Math.min(window.innerWidth - PET_SIZE, dragOriginX + dx));
              posY = Math.max(0, Math.min(window.innerHeight - PET_SIZE, dragOriginY + dy));
              const nowPerf = performance.now();
              dragSamples.push({ x: posX, y: posY, t: nowPerf });
              while (dragSamples.length > 6 || (dragSamples.length > 2 && nowPerf - dragSamples[0].t > 120)) {
                dragSamples.shift();
              }
              const hookAnchor = updateHookPosition();
              const nearHook = Math.hypot((posX + PET_SIZE * 0.5) - hookAnchor.x, (posY + 4) - hookAnchor.y) < HOOK_SNAP_PX;
              setHookState(true, nearHook, false);
              applyTransform();
            }
          }
          function onPointerUp() {
            if (!isDragging) return;
            isDragging = false;
            window.clearInterval(dragFxTimer);
            dragFxTimer = null;
            unbindDragWindowListeners();
            petEl.classList.remove('pf-is-dragging');
            if (!movedDuringDrag) return;
            isInteracting = false;
            movedDuringDrag = false;
            // 阻止拖拽松手后紧随而来的合成 click 打断掉落/贴墙动作
            suppressClickUntil = Date.now() + 260;

            const hookAnchor = getHookAnchor();
            if (Math.hypot((posX + PET_SIZE * 0.5) - hookAnchor.x, (posY + 4) - hookAnchor.y) < HOOK_SNAP_PX) {
              hangOnHook();
              return;
            }
            setHookState(false, false, false);

            const lx = leftWallX();
            const rx = rightWallX();
            const cy = ceilingY();
            if (posX <= WALL_SNAP_PX) {
              posX = lx;
              surface = 'leftWall';
              facingLeft = true;
              mode = 'idle';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['climb_f1'], 900, false);
              showAmbientBubble(randomOf(WALL_STICK_LINES), 1500, 0.40, 'react');
              applyTransform();
              if (!wasRunningInSession && !reducedMotion()) afterSeq(600, startWallClimb);
              else scheduleNextIdle();
              return;
            }
            if (posX >= rx - WALL_SNAP_PX) {
              posX = rx;
              surface = 'rightWall';
              facingLeft = false;
              mode = 'idle';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['climb_f1'], 900, false);
              showAmbientBubble(randomOf(WALL_STICK_LINES), 1500, 0.40, 'react');
              applyTransform();
              if (!wasRunningInSession && !reducedMotion()) afterSeq(600, startWallClimb);
              else scheduleNextIdle();
              return;
            }
            if (posY <= WALL_SNAP_PX) {
              posY = cy;
              surface = 'ceiling';
              mode = 'idle';
              setWrapAnim('pf-gentle-float');
              startFrameLoop(['ceil_rest'], 900, false);
              showAmbientBubble(randomOf(CEILING_LINES), 1600, 0.40, 'react');
              applyTransform();
              if (!wasRunningInSession && !reducedMotion()) afterSeq(600, startCeilingShimmy);
              else scheduleNextIdle();
              return;
            }

            // 仅吸附脚掌正下方附近的可见文字（空白处或文字下方都不会吸住，按重力掉下）
            const snapLedge = findNearestLedgeBelow(posX, posY);
            if (snapLedge !== null) {
              const targetY = Math.max(4, snapLedge.y - PET_SIZE + TEXT_FOOT_OVERLAP);
              if (targetY - posY <= 18) {
                posY = targetY;
                surface = 'ledge';
                activeLedge = snapLedge;
                playRx('pf-react-wake');
                applyTransform();
                // 拖放到正在转圈的运行中任务行：钦点盯梢并立即开启呼吸高亮
                const droppedRow = snapLedge.kind === 'sidebar'
                  ? findSidebarRowFromEl(snapLedge.items?.[0]?.node?.parentElement || null, getSidebarMaxRight())
                  : null;
                const isDroppedRunning = droppedRow !== null && (rowHasVisibleSpinner(droppedRow) || (wasRunningInSession && droppedRow === lastRunningRowEl));
                if (isDroppedRunning) {
                  pinnedRunningRowEl = droppedRow;
                  lastRunningRowEl = droppedRow;
                  attachPerchedRunningRow(droppedRow);
                  thumpRow(droppedRow);
                  showBubble('收到，我盯紧这行', 1600, 'react');
                  setWorkAction('inspect', null, null, 0);
                  scheduleNextWorkIdle();
                  return;
                }
                showAmbientBubble(randomOf(PLATFORM_LAND_LINES), 1500, 0.35, 'react');
                // 直接拖放到侧栏文字上：大概率立刻踩歪/踢时间戳/拍贴纸
                if (!reducedMotion() && Math.random() < 0.65) {
                  performLocalMischief(snapLedge, null, true);
                }
                if (wasRunningInSession) {
                  setWorkAction(pickWorkAction(), null, null, 0);
                  scheduleNextWorkIdle();
                } else {
                  enterIdleActivity(null, false);
                }
                return;
              }
            }

            // 计算松手甩出速度：快甩走抛投弹跳物理，轻放走普通重力掉落
            let throwVx = 0;
            let throwVy = 0;
            if (dragSamples.length >= 2) {
              const first = dragSamples[0];
              const last = dragSamples[dragSamples.length - 1];
              const dt = (last.t - first.t) / 1000;
              if (dt >= 0.012) {
                throwVx = (last.x - first.x) / dt;
                throwVy = (last.y - first.y) / dt;
              }
            }
            dragSamples = [];
            if (Math.hypot(throwVx, throwVy) >= THROW_MIN_SPEED) {
              throwWithVelocity(throwVx, throwVy);
              return;
            }

            dropToGround(() => {
              if (wasRunningInSession) {
                setWorkAction(pickWorkAction());
                scheduleNextWorkIdle();
              } else {
                enterIdleActivity(null, false);
              }
            }, true, true);
          }

          // ── 输入框打字陪写（保持 IME 兼容）──
          function isComposerTarget(rawTarget) {
            const el = rawTarget instanceof Element
              ? rawTarget
              : (rawTarget && rawTarget.parentElement ? rawTarget.parentElement : null);
            if (el === null) return false;
            if (el.closest('[data-composer-card], [data-composer-input]') === null) return false;
            return el.closest('[contenteditable="true"], [contenteditable=""], textarea, input[type="text"], [data-composer-input]') !== null;
          }
          function onComposerInput(event) {
            if (!featureEnabled('inputCompanion') || surface === 'hooked' || !isComposerTarget(event.target)) return;
            lastComposerInputAt = Date.now();
            stopInputDoze(dozeActive);
            if (!isInteracting && !isDragging && mode !== 'sleeping' && mode !== 'falling' && !panicActive && surface === 'ground') {
              isComposerTyping = true;
              isSlacking = false;
              const line = randomOf(COMPOSER_WATCH_LINES);
              if (weatherActive && !wasRunningInSession) {
                // 下雪/气泡雨期间打字不强制收伞，仅保持撑伞姿态并轻飘气泡
                if (currentAction !== 'umbrella') {
                  currentAction = 'umbrella';
                  umbrellaMode = true;
                  setWrapAnim('pf-gentle-float');
                  startFrameLoop(['umbrella_walk1'], 900, false);
                }
                showAmbientBubble(line, 1800, 0.16, 'normal');
              } else if (currentAction !== 'inspect' && currentAction !== 'thinking') {
                setWorkAction('inspect', line, null, 1800);
              } else {
                showAmbientBubble(line, 1800, 0.18, 'normal');
              }
              window.clearTimeout(inputIdleTimer);
              inputIdleTimer = window.setTimeout(() => {
                isComposerTyping = false;
                if (!isInteracting && !isDragging) {
                  if (wasRunningInSession) setWorkAction('typing');
                  else if (weatherActive && surface === 'ground' && !panicActive && !dozeActive) enterIdleActivity(null, false);
                }
              }, 2400);
            }
            scheduleInputDoze(event.target);
          }
          function onComposerKeyDown(event) {
            if (!featureEnabled('inputCompanion') || surface === 'hooked' || !isComposerTarget(event.target)) return;
            // 狂删字抱头围观：只检测按键节奏，不读取文本内容
            if ((event.key === 'Backspace' || event.key === 'Delete') && !event.isComposing) {
              const nowBs = Date.now();
              backspaceTimes = backspaceTimes.filter((t) => nowBs - t <= BACKSPACE_PANIC_WINDOW_MS);
              backspaceTimes.push(nowBs);
              stopInputDoze(false);
              if (backspaceTimes.length >= BACKSPACE_PANIC_COUNT) {
                triggerBackspacePanic();
              }
              window.setTimeout(() => {
                if (!disposed) scheduleInputDoze(event.target);
              }, 10);
              return;
            }
            if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
            if (event.target instanceof Element && event.target.closest('[data-composer-composing]') !== null) return;
            if (isDragging) return;
            isComposerTyping = false;
            backspaceTimes = [];
            stopBackspacePanic(false);
            stopInputDoze(false);
            window.clearTimeout(inputIdleTimer);
            // 坐在发送按钮上时被「火箭发射」弹飞；其余情况原地轻跳
            if (sittingOnSendBtn && launchFromSendButton()) return;
            playSubmitSendFx();
          }
          function onKeyDown(event) {
            if (!featureEnabled('clickReact') && !featureEnabled('turbo')) return;
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onClickFigure(event);
            }
          }

          function normalizeStepSig(sig) {
            return String(sig || '')
              .replace(/持续了\s*\d+\s*秒|\d+\s*(?:小时|分钟|秒|时|分)|\d+:\d+/g, '#')
              .replace(/\s+/g, ' ')
              .trim();
          }
          function resetStallMilestones() {
            lastStableStepSig = '';
            lastProgressAt = Date.now();
            stallMilestoneIdx = 0;
          }
          function checkStallMilestones() {
            if (disposed || isDragging || !wasRunningInSession || mode === 'sleeping') return;
            if (stallMilestoneIdx >= STALL_MILESTONES_SEC.length) return;
            const stalledSec = (Date.now() - lastProgressAt) / 1000;
            const nextRule = STALL_MILESTONE_ALERTS[stallMilestoneIdx];
            if (!nextRule || stalledSec < nextRule.sec) return;
            // 跨过多个阈值（例如标签页从后台切回）时只播最高档提醒一次，不连弹刷屏
            let rule = nextRule;
            while (stallMilestoneIdx + 1 < STALL_MILESTONES_SEC.length && stalledSec >= STALL_MILESTONE_ALERTS[stallMilestoneIdx + 1].sec) {
              stallMilestoneIdx += 1;
              rule = STALL_MILESTONE_ALERTS[stallMilestoneIdx];
            }
            stallMilestoneIdx += 1;
            if (surface === 'hooked') {
              // 挂在挂钩上时保持静音，仅在 3m/5m 轻晃并飘提示图标
              if (rule.sec >= 180) {
                playRx(rule.sec >= 300 ? 'pf-hook-swing-md' : 'pf-hook-swing-sm');
                spawnParticles(rule.sec >= 300 ? ['❗'] : ['⏳']);
              }
              return;
            }
            playRx(rule.rx);
            spawnParticles(rule.particles);
            showBubble(rule.text, rule.ms, rule.style);
          }

          // ── 工具步骤联动 & 会话感知 ──
          function updateToolContext(runNode) {
            if (disposed || isInteracting || isDragging || isComposerTyping || (mode !== 'working' && surface !== 'hooked')) return;
            const scope = runNode.parentElement;
            let sig = '';
            let stepNode = null;
            if (scope !== null) {
              const siblings = Array.from(scope.children);
              for (let i = siblings.length - 1; i >= 0; i -= 1) {
                const sib = siblings[i];
                if (sib === runNode || sib.contains(runNode)) continue;
                const txt = (sib.textContent || '').trim();
                if (txt) { sig = txt.slice(0, 120); stepNode = sib; break; }
              }
            }
            const native = runNode.querySelector('[class*="runningContent"]');
            const nativeTxt = native === null ? '' : (native.textContent || '').trim();
            if (!sig) { sig = nativeTxt.slice(0, 120); stepNode = runNode; }

            if (sig !== '' && sig !== lastStepSig) {
              lastStepSig = sig;
              lastStepAt = Date.now();
              const stableSig = normalizeStepSig(sig);
              if (stableSig !== '' && stableSig !== lastStableStepSig) {
                lastStableStepSig = stableSig;
                lastProgressAt = lastStepAt;
                stallMilestoneIdx = 0;
              }
              const kind = classifyToolText(sig);
              const detectToolIntent = (raw) => {
                if (/\brm\s+-[rf]{1,2}\b|drop\s+table|reset\s+--hard|清空目录/i.test(raw)) return 'danger';
                if (/\b(vitest|jest|pytest|mocha|go\s+test|cargo\s+test|npm\s+(?:run\s+)?test)\b|单元测试|跑测/i.test(raw)) return 'test';
                if (/\bgit\s+(commit|push|merge|rebase)\b|推送|提交代码/i.test(raw)) return 'git';
                return null;
              };
              const toolIntent = featureEnabled('toolEasterEggs') ? detectToolIntent(sig) : null;
              // 恢复到正常步骤时自动撕掉报错红签并清零连错计数
              if (kind !== 'error') {
                errorStreak = 0;
                if (pendingGitStep && toolIntent !== 'git') {
                  pendingGitStep = false;
                  spawnParticles(['🎉', '✨']);
                  showAmbientBubble('提交稳稳落地，没翻车！', 2200, 0.85, 'react');
                }
                if (pendingTestStep && toolIntent !== 'test') {
                  pendingTestStep = false;
                  spawnParticles(['✅', '✨']);
                }
                if (errorStickerRec !== null) {
                  removeSticker(errorStickerRec, false, false);
                  errorStickerRec = null;
                  spawnParticles(['✨']);
                }
              }
              if (toolIntent && !submerged && surface !== 'hooked' && Date.now() - (lastToolIntentAtByKind[toolIntent] || 0) >= 18000) {
                lastToolIntentAtByKind[toolIntent] = Date.now();
                if (toolIntent === 'git') {
                  pendingGitStep = true;
                  setWorkAction('inspect', '屏息盯梢中，这波提交可别翻车…', null, 2400, true);
                } else if (toolIntent === 'test') {
                  pendingTestStep = true;
                  showSignCard('求全绿!', 'normal', 2600, false);
                  showAmbientBubble('跑单测中，本鲸替你祈祷全绿！', 2200, 0.9, 'react');
                } else if (toolIntent === 'danger') {
                  setWorkAction('inspect', '这步删下去真的能跑吗…我先退半步', null, 2600, true);
                  spawnParticles(['💦', '👀']);
                }
              }
              // M2: 每推进一个正常工具步骤，在蹲守的工具卡片上小跳拍手 + 偶尔播拍章动作盖迷你 ✓
              if (kind !== 'error' && surface === 'toolCard' && perchedToolCardEl && perchedToolCardEl.isConnected) {
                const nowStamp = Date.now();
                if (featureEnabled('mischief') && nowStamp - lastToolStampAt >= 6000) {
                  lastToolStampAt = nowStamp;
                  const crTool = perchedToolCardEl.getBoundingClientRect();
                  if (playRowStampAction(perchedToolCardEl, '✓', 'done', 12000, () => {
                    if (wasRunningInSession && !isDragging && !isInteracting) {
                      setWorkAction(kind || currentAction || 'typing');
                      scheduleNextWorkIdle();
                    }
                  }, { offsetX: Math.max(12, crTool.width - 28), skipWalk: true, returnAfter: false })) return;
                }
                playRx('pf-react-jump');
                spawnParticles(['✨']);
              }
              if (surface === 'hooked' && kind !== 'error') return;
              if (isSlacking) {
                isSlacking = false;
                setWorkAction(kind === 'error' ? 'thinking' : (kind || 'typing'), randomOf(WAKE_WORK_LINES), null, 1800);
                playRx('pf-react-wake');
                spawnParticles(['⚡', '✨']);
                return;
              }
              if (kind === 'error') {
                const now = Date.now();
                if (stepNode !== null && seenErrorNodes.has(stepNode)) return;
                if (now - lastErrorAt < ERROR_COOLDOWN_MS) return;
                if (stepNode !== null) seenErrorNodes.add(stepNode);
                lastErrorAt = now;
                sessionHadError = true;
                errorStreak += 1;
                pfAudio.play('alert');
                triggerBackgroundAlert('error', '报错啦！', '工具执行报错了，快回来看看吧～');
                const bugChance = pendingTestStep ? 1 : 0.72;
                pendingTestStep = false;
                pendingGitStep = false;
                if (featureEnabled('bugHunt') && Math.random() < bugChance) spawnCrawlBug();
                if (errorStreak >= DIZZY_ERROR_STREAK && surface !== 'hooked') {
                  errorStreak = 0;
                  if (featureEnabled('moodEngine')) pfMood.adjust(-2);
                  enterDizzy('连环报错三连击…本鲸先晕一会儿', DIZZY_DURATION_MS);
                  return;
                }
                if (surface === 'hooked') {
                  playRx('pf-hook-swing-md');
                  spawnParticles(['❗']);
                  return;
                }
                const errRow = perchedRunningRowEl || pinnedRunningRowEl || lastRunningRowEl || findActiveTaskRow();
                const showErrorReaction = () => {
                  setWorkAction('thinking', randomOf(ERROR_LINES), null, 2400, true);
                  thoughtEl.classList.remove('pf-is-reacting');
                  thoughtEl.classList.add('pf-is-error');
                  playRx('pf-react-err');
                  spawnParticles(['❗', '💦']);
                };
                if (errRow && errRow.isConnected && perchedRunningRowEl === errRow && surface === 'ledge' && featureEnabled('mischief')) {
                  if (errorStickerRec !== null) removeSticker(errorStickerRec, true, false);
                  if (playRowStampAction(errRow, '!', 'error', 60000, () => {
                    if (!disposed && !isDragging) showErrorReaction();
                  }, {
                    returnAfter: false,
                    onStamped: (rec) => { errorStickerRec = rec; },
                  })) return;
                }
                showErrorReaction();
                return;
              }
              if (kind && kind !== currentAction && surface !== 'hooked') setWorkAction(kind);
              return;
            }

            if (surface === 'hooked') return;
            if (!isSlacking && !reducedMotion() && Date.now() - lastStepAt >= STALL_COFFEE_MS) {
              isSlacking = true;
              setWorkAction('coffee', randomOf(STALL_COFFEE_LINES), null, 0);
              spawnParticles(['☕', '～']);
            }
          }

          function syncTurnElapsed(elapsed) {
            const existing = Array.from(document.querySelectorAll('[data-pf-ui="elapsed-stat"]'));
            const rendered = (node) => node.getClientRects().length > 0;
            const ttfTs = Array.from(document.querySelectorAll('[data-composer-stat="ttft"]'));
            const stats = Array.from(document.querySelectorAll('[data-composer-stat]'));
            const anchor = ttfTs.find(rendered) ?? stats.find(rendered) ?? null;
            const dock = anchor === null ? Array.from(document.querySelectorAll('[data-composer-dock]')).find(rendered) ?? null : null;
            const parent = anchor === null ? dock : anchor.parentNode;
            if (elapsed === '' || parent === null) {
              for (const node of existing) node.remove();
              return;
            }
            let node = existing.find((candidate) => candidate.parentNode === parent);
            for (const candidate of existing) {
              if (candidate !== node) candidate.remove();
            }
            if (node === undefined) node = fromHTML(ELAPSED_STAT_MARKUP);
            if (anchor === null) {
              if (parent.lastElementChild !== node) parent.append(node);
            } else if (anchor.previousElementSibling !== node) {
              parent.insertBefore(node, anchor);
            }
            const value = node.querySelector('[data-pf-elapsed-value]');
            if (value.textContent !== elapsed) value.textContent = elapsed;
          }

          function keepPetInBounds() {
            repositionStickers();
            repositionUserNotes();
            const vw = window.innerWidth;
            const vh = window.innerHeight;
            const cr = getComposerRect();
            if (isDragging || mode === 'moving' || mode === 'falling' || mode === 'goingToSleep') return;
            if (surface === 'hooked') {
              const anchor = updateHookPosition(cr);
              posX = anchor.x - PET_SIZE * 0.5;
              posY = anchor.y - 2;
              applyTransform();
              return;
            }
            if (surface === 'peek') {
              const vw = window.innerWidth;
              const vh = window.innerHeight;
              if (peekEdge === 'left') posX = -14;
              else if (peekEdge === 'right') posX = vw - PET_SIZE + 14;
              posY = Math.max(4, Math.min(vh - PET_SIZE, posY));
              applyTransform();
              return;
            }
            if (surface === 'leftWall') {
              posX = leftWallX();
              posY = Math.max(2, Math.min(vh - PET_SIZE, posY));
            } else if (surface === 'rightWall') {
              posX = rightWallX();
              posY = Math.max(2, Math.min(vh - PET_SIZE, posY));
            } else if (surface === 'ceiling') {
              posY = ceilingY();
              posX = Math.max(2, Math.min(vw - PET_SIZE - 2, posX));
            } else if (surface === 'ledge') {
              const live = getLiveLedgeRect(activeLedge);
              if (live !== null && live.y >= 20 && live.y <= vh - 24) {
                const cx = posX + PET_SIZE * 0.5;
                if (cx < live.left - FOOT_HALF_TOL || cx > live.right + FOOT_HALF_TOL) {
                  activeLedge = null;
                  detachPerchedRunningRow();
                  dropToGround(() => enterIdleActivity(null, false), false, true);
                  return;
                }
                activeLedge.left = live.left;
                activeLedge.right = live.right;
                activeLedge.y = live.y;
                activeLedge.bottom = live.bottom;
                posY = Math.max(4, live.y - PET_SIZE + TEXT_FOOT_OVERLAP);
              } else {
                activeLedge = null;
                detachPerchedRunningRow();
                dropToGround(() => enterIdleActivity(null, false), false, true);
                return;
              }
            } else if (surface === 'toolCard') {
              if (perchedToolCardEl && perchedToolCardEl.isConnected && perchedToolCardEl.getClientRects().length > 0) {
                const tr = perchedToolCardEl.getBoundingClientRect();
                if (tr.top < 24 || tr.bottom > vh - 16) {
                  perchedToolCardEl = null;
                  dropToGround(() => {
                    if (wasRunningInSession) { setWorkAction(pickWorkAction(), null, null, 0); scheduleNextWorkIdle(); }
                    else enterIdleActivity(null, false);
                  }, false, true);
                  return;
                }
                posX = Math.max(4, Math.min(vw - PET_SIZE - 4, tr.right - PET_SIZE - 8));
                posY = Math.max(4, tr.top - PET_SIZE + SLEEP_OVERLAP_BOTTOM);
              } else {
                perchedToolCardEl = null;
                dropToGround(() => {
                  if (wasRunningInSession) { setWorkAction(pickWorkAction(), null, null, 0); scheduleNextWorkIdle(); }
                  else enterIdleActivity(null, false);
                }, false, true);
                return;
              }
            } else {
              detachPerchedRunningRow();
              if (sittingOnSendBtn && sendBtnEl && sendBtnEl.isConnected) {
                const br = sendBtnEl.getBoundingClientRect();
                posX = Math.max(4, Math.min(vw - PET_SIZE - 4, br.left + (br.width - PET_SIZE) * 0.5));
                posY = Math.max(4, br.top - PET_SIZE + 8);
              } else if (mode === 'sleeping' || mode === 'yawning' || mode === 'flopping') {
                const spot = getSleepSpot(cr);
                posX = spot.x;
                posY = spot.y;
              } else {
                posX = Math.max(4, Math.min(vw - PET_SIZE - 4, posX));
                posY = getGroundY(posX, cr, posY);
              }
            }
            applyTransform();
          }

          const composerResizeObserver = typeof window.ResizeObserver === 'function'
            ? new window.ResizeObserver(keepPetInBounds)
            : null;

          function beginWorking() {
            window.clearTimeout(finishDebounceTimer);
            finishDebounceTimer = null;
            resetStallMilestones();
            if (surface === 'hooked') {
              lastStepAt = Date.now();
              playRx('pf-hook-swing-sm');
              return;
            }
            // 若刚在输入框发完消息（含通过其它快捷方式触发），先让抬手小跳演完再切回敲键盘
            const nowWork = Date.now();
            if (nowWork >= submitFxUntil && featureEnabled('inputCompanion') && surface === 'ground' && mode !== 'sleeping' && mode !== 'falling' && !sittingOnSendBtn && nowWork - lastSubmitFxAt > 800 && (isComposerTyping || nowWork - lastComposerInputAt < 5000)) {
              playSubmitSendFx();
            }
            if (Date.now() < submitFxUntil) {
              const remain = Math.max(80, submitFxUntil - Date.now());
              window.setTimeout(() => {
                if (!disposed && wasRunningInSession && !isDragging) beginWorking();
              }, remain);
              return;
            }
            // 若刚从发送按钮被「火箭发射」弹飞，先让她飞完落地，不半空截停
            if (mode === 'falling') {
              afterSeq(900, () => {
                if (wasRunningInSession && !isDragging) beginWorking();
              });
              return;
            }
            detachSendBtn();
            stopFishing(true);
            hideSignCard(false);
            stopBackspacePanic(false);
            stopInputDoze(false);
            stopMove();
            clearSeqTimers();
            stopBehaviorTimer();
            isSlacking = false;
            lastStepAt = Date.now();
            const startWork = () => {
              const slot = currentTimeSlot();
              const initLine = (slot && Math.random() < 0.45) ? randomOf(TIME_LINES[slot]) : null;
              setWorkAction(slot === 'morning' && Math.random() < 0.35 ? 'coffee' : 'typing', initLine, null, 0);
              if (Math.random() < 0.55) {
                afterSeq(2200, () => {
                  if (wasRunningInSession && !isDragging && !isInteracting) {
                    if (!tryVisitRunningTask()) scheduleNextWorkIdle();
                  }
                });
              } else {
                scheduleNextWorkIdle();
              }
            };
            if (surface === 'ledge' || surface === 'toolCard') {
              startWork();
              return;
            }
            if (surface !== 'ground') {
              dropToGround(startWork, false);
              return;
            }
            startWork();
          }

          function syncAll() {
            if (disposed) return;
            const composer = findVisibleComposer();
            if (composer !== observedComposer && composerResizeObserver !== null) {
              if (observedComposer !== null) composerResizeObserver.unobserve(observedComposer);
              if (composer !== null) composerResizeObserver.observe(composer);
              observedComposer = composer;
            }

            const runNodes = Array.from(document.querySelectorAll('[data-chat-running]')).filter((n) => !n.hasAttribute('data-holding'));
            let activeElapsed = '';
            for (const rn of runNodes) {
              if (rn.getAttribute('data-pf-variant') !== LANE_MARK) rn.setAttribute('data-pf-variant', LANE_MARK);
              const native = rn.querySelector('[class*="runningContent"]');
              const elapsed = readElapsed(native === null ? '' : native.textContent);
              if (elapsed !== '') {
                activeElapsed = elapsed;
                const sec = parseElapsedSeconds(elapsed);
                if (sec > lastRunElapsedSec) {
                  lastRunElapsedSec = sec;
                  lastRunElapsedText = elapsed;
                }
              }
            }
            const isRunningNow = runNodes.length > 0;
            const sessionKey = getActiveSessionKey();
            const nowTs = Date.now();
            // 后台多任务监控：哪怕当前会话没在跑，也检测左侧栏刚结束转圈的任务并跨会话播报/偷偷盖验收章
            if (nowTs - lastBgRowScanAt >= 1800) {
              lastBgRowScanAt = nowTs;
              const curRows = findRunningTaskRows();
              const curSet = new Set(curRows);
              const readSidebarRowTitle = (rowEl) => {
                const raw = (rowEl && rowEl.textContent ? rowEl.textContent : '').replace(/\s+/g, ' ').trim();
                const cleaned = raw.replace(/\b\d+[smhd]\b/gi, '').trim();
                const chars = Array.from(cleaned);
                return chars.length > 14 ? `${chars.slice(0, 14).join('')}…` : (cleaned || '后台会话');
              };
              for (const r of curRows) {
                if (!runningRowTitles.has(r)) runningRowTitles.set(r, readSidebarRowTitle(r));
              }
              const vh = window.innerHeight;
              for (const oldRow of prevRunningRowsSet) {
                if (curSet.has(oldRow) || !oldRow || !oldRow.isConnected) continue;
                if (oldRow === lastRunningRowEl && wasRunningInSession) continue; // 当前会话由 handleSessionWrapUp 负责
                const rr = oldRow.getBoundingClientRect();
                if (rr.width === 0 || rr.top < 36 || rr.top > vh - 24) continue;
                if (rowHasVisibleSpinner(oldRow)) continue;
                const activeRow = findActiveTaskRow();
                if (oldRow !== activeRow && featureEnabled('bgTaskAlert')) {
                  const rowTitle = runningRowTitles.get(oldRow) || readSidebarRowTitle(oldRow);
                  pfAudio.play('done');
                  triggerBackgroundAlert('bgRowDone', '隔壁跑完啦！', `后台会话「${rowTitle}」已完成运行。`);
                  if (!submerged && featureEnabled('speechBubbles') && !isDragging && mode !== 'sleeping') {
                    bgDoneTargetRow = oldRow;
                    bgDoneProtectedUntil = Date.now() + 3500;
                    thoughtEl.setAttribute('data-pf-jump-row', '1');
                    facingLeft = true;
                    applyTransform();
                    showBubble(`隔壁「${rowTitle}」跑完啦（点我切过去）`, 5200, 'react');
                    spawnParticles(['🔔', '✨']);
                  }
                }
                // 仅当鲸娘正好蹲守在该行上时当场拍章盖 ✓，避免后台任务静默隔空出章
                if (featureEnabled('mischief') && perchedRunningRowEl === oldRow && surface === 'ledge' && !isDragging && mode !== 'sleeping') {
                  stopBehaviorTimer();
                  playRowStampAction(oldRow, '✓', 'done', STICKER_LIFE_MS, () => {
                    if (disposed || isDragging || isInteracting || mode === 'sleeping') return;
                    if (wasRunningInSession) {
                      setWorkAction(pickWorkAction(currentAction), null, null, 0);
                      scheduleNextWorkIdle();
                    } else {
                      enterIdleActivity(null, false);
                    }
                  });
                }
              }
              prevRunningRowsSet = curSet;
              if (isRunningNow && (lastRunningRowEl === null || !lastRunningRowEl.isConnected)) {
                const detected = curRows[0] || findActiveTaskRow();
                if (detected !== null) lastRunningRowEl = detected;
              }
            }
            if (isRunningNow) {
              if (lastRunningRowEl === null || !lastRunningRowEl.isConnected || nowTs - lastRunningRowScanAt >= 2000) {
                lastRunningRowScanAt = nowTs;
                const runningRows = findRunningTaskRows();
                const detected = runningRows[0] || findActiveTaskRow();
                if (detected !== null) lastRunningRowEl = detected;
              }
            }

            if (sessionKey !== lastSessionKey) {
              lastSessionKey = sessionKey;
              window.clearTimeout(finishDebounceTimer);
              finishDebounceTimer = null;
              clearReportRefreshTimers();
              stopFishing(true);
              hideSignCard(false);
              quotaAlertLevel = 0;
              contextAlertLevel = 0;
              sessionPeakContextTokens = 0;
              pendingCompactCelebrate = false;
              pendingGitStep = false;
              pendingTestStep = false;
              clearApprovalRadar(false);
              errorStreak = 0;
              sessionHadError = false;
              detachPerchedRunningRow();
              pinnedRunningRowEl = null;
              if (errorStickerRec !== null) { removeSticker(errorStickerRec, true, false); errorStickerRec = null; }
              longCoffeeShownForKey = '';
              if (longCoffeeSticker) removeSticker(longCoffeeSticker, true, false);
              lastRunningRowScanAt = Date.now();
              lastRunningRowEl = isRunningNow ? (findRunningTaskRows()[0] || findActiveTaskRow()) : null;
              lastRunElapsedSec = 0;
              lastRunElapsedText = '';
              lastStepSig = '';
              resetStallMilestones();
              sessionStartSnapshot = isRunningNow ? captureUsageSnapshot() : null;
              wasRunningInSession = isRunningNow;
              if (isRunningNow) {
                if (!isDragging) beginWorking();
              } else if (mode === 'working') {
                enterIdleActivity(null, false);
              }
            } else if (!wasRunningInSession && isRunningNow) {
              window.clearTimeout(finishDebounceTimer);
              finishDebounceTimer = null;
              clearReportRefreshTimers();
              wasRunningInSession = true;
              lastRunningRowScanAt = 0;
              lastRunElapsedSec = 0;
              lastRunElapsedText = '';
              sessionStartSnapshot = captureUsageSnapshot();
              quotaAlertLevel = 0;
              contextAlertLevel = 0;
              errorStreak = 0;
              sessionHadError = false;
              if (!isDragging) beginWorking();
            } else if (wasRunningInSession && !isRunningNow) {
              if (finishDebounceTimer === null) {
                const isLongTask = lastRunElapsedSec >= LONG_TASK_STAMP_SEC;
                const stampedText = isLongTask ? lastRunElapsedText : '';
                const capturedKey = sessionKey;
                const capturedRow = lastRunningRowEl && lastRunningRowEl.isConnected ? lastRunningRowEl : findActiveTaskRow();
                const capturedStartSnap = sessionStartSnapshot;
                const capturedElapsedSec = lastRunElapsedSec;
                finishDebounceTimer = window.setTimeout(() => {
                  finishDebounceTimer = null;
                  if (disposed || getActiveSessionKey() !== capturedKey) return;
                  const stillRunning = Array.from(document.querySelectorAll('[data-chat-running]')).some((n) => !n.hasAttribute('data-holding'));
                  if (stillRunning) return;
                  wasRunningInSession = false;
                  lastRunningRowEl = null;
                  pinnedRunningRowEl = null;
                  sessionStartSnapshot = null;
                  if (errorStickerRec !== null) { removeSticker(errorStickerRec, false, false); errorStickerRec = null; }
                  longCoffeeShownForKey = '';
                  if (longCoffeeSticker) removeSticker(longCoffeeSticker, false, false);
                  if (stampedText) showDoneStamp(stampedText);
                  lastRunElapsedSec = 0;
                  lastRunElapsedText = '';
                  resetStallMilestones();
                  if (!isDragging) handleSessionWrapUp(isLongTask, capturedRow, capturedStartSnap, capturedElapsedSec);
                }, SESSION_FINISH_DELAY_MS);
              }
            } else if (isRunningNow && runNodes.length > 0) {
              if (featureEnabled('mischief') && lastRunElapsedSec >= LONG_COFFEE_SEC && longCoffeeShownForKey !== sessionKey) {
                const composerEl = findVisibleComposer();
                if (composerEl !== null) {
                  longCoffeeShownForKey = sessionKey;
                  if (longCoffeeSticker) removeSticker(longCoffeeSticker, true, false);
                  longCoffeeSticker = placeSticker(composerEl, Math.max(12, composerEl.getBoundingClientRect().width - 54), -18, '2m+', 'coffee', 600000);
                }
              }
              updateToolContext(runNodes[runNodes.length - 1]);
              checkStallMilestones();
              checkUsageAlerts();
              checkContextCompactCelebration();
            } else {
              checkFridayCountdown();
              checkContextCompactCelebration();
              checkEveningLedgerAutoReport();
            }

            checkApprovalRadar();
            keepPetInBounds();
            syncTurnElapsed(activeElapsed);
          }

          let scheduled = false;
          function schedule() {
            if (scheduled || disposed) return;
            scheduled = true;
            queueMicrotask(() => {
              scheduled = false;
              syncAll();
            });
          }

          function onCopyFlash() {
            if (disposed || isDragging || mode === 'sleeping' || surface === 'hooked' || !featureEnabled('inputCompanion')) return;
            spawnParticles(['📋', '✨']);
            playRx('pf-pause-nod');
          }

          function onGlobalScroll(event) {
            keepPetInBounds();
            if (disposed || isDragging || reducedMotion() || surface !== 'ledge') return;
            const target = event.target instanceof Element ? event.target : document.documentElement;
            const curTop = target.scrollTop || 0;
            const prevTop = scrollLastTop.get(target);
            scrollLastTop.set(target, curTop);
            if (prevTop === undefined) return;
            const delta = Math.abs(curTop - prevTop);
            const now = performance.now();
            if (now - scrollBurstTs > 220) scrollBurstAccum = 0;
            scrollBurstTs = now;
            scrollBurstAccum += delta;
            if (scrollBurstAccum >= SCROLL_FALL_DELTA) {
              scrollBurstAccum = 0;
              activeLedge = null;
              detachPerchedRunningRow();
              showAmbientBubble(randomOf(SCROLL_FALL_LINES), 1500, 0.50, 'react');
              dropToGround(() => {
                if (wasRunningInSession) { setWorkAction(pickWorkAction()); scheduleNextWorkIdle(); }
                else enterIdleActivity(null, false);
              }, false, true);
            } else if (scrollBurstAccum >= SCROLL_WOBBLE_DELTA) {
              playRx('pf-surf-wobble');
              spawnParticles(['💦']);
            }
          }

          function onWindowFocusOrVisible() {
            if (document.visibilityState === 'visible') restoreDocumentTitle();
          }
          function onBossKeyDown(event) {
            if (disposed || !petSettings.bossKey) return;
            if (!matchesPixelFishShortcut(event, petSettings.bossKey)) return;
            event.preventDefault();
            event.stopPropagation();
            setSubmerged(!submerged);
          }
          function onGlobalGestureClick(event) {
            if (disposed || submerged || !featureEnabled('gestureFeed') || !featureEnabled('toys')) return;
            if (!event.altKey || event.button !== 0 || event.ctrlKey || event.metaKey) return;
            const t = event.target instanceof Element ? event.target : null;
            if (t && t.closest('input, textarea, [contenteditable="true"], button, a, [data-pf-ui], [role="dialog"]')) return;
            const now = Date.now();
            if (now - lastGestureClickAt < 1200) return;
            lastGestureClickAt = now;
            event.preventDefault();
            gestureToggle += 1;
            const kind = gestureToggle % 2 === 1 ? 'prop_fish' : 'prop_starfish';
            const toy = spawnToyProp(kind, event.clientX - TOY_SIZE * 0.5, event.clientY - TOY_SIZE * 0.5, randRange(-90, 90), -180);
            if (toy) {
              pfAudio.play('pop');
              if (featureEnabled('moodEngine')) pfMood.adjust(1);
              spawnParticles([kind === 'prop_fish' ? '🐟' : '⭐', '✨']);
            }
          }
          function onGlobalGestureMove(event) {
            if (disposed || submerged || isDragging || wasRunningInSession || mode === 'sleeping' || !featureEnabled('gestureFeed') || !featureEnabled('toys')) return;
            if (event.buttons !== 0) return;
            const now = performance.now();
            if (now - lastGestureShakeAt < 10000) return;
            shakeSamples.push({ x: event.clientX, y: event.clientY, t: now });
            while (shakeSamples.length > 0 && now - shakeSamples[0].t > 450) shakeSamples.shift();
            if (shakeSamples.length < 6) return;
            let reversals = 0;
            let totalDx = 0;
            let lastDir = 0;
            for (let i = 1; i < shakeSamples.length; i += 1) {
              const dx = shakeSamples[i].x - shakeSamples[i - 1].x;
              if (Math.abs(dx) < 6) continue;
              totalDx += Math.abs(dx);
              const dir = dx > 0 ? 1 : -1;
              if (lastDir !== 0 && dir !== lastDir) reversals += 1;
              lastDir = dir;
            }
            if (reversals >= 4 && totalDx >= 280) {
              lastGestureShakeAt = now;
              shakeSamples = [];
              const toy = spawnToyProp('prop_fish', event.clientX - TOY_SIZE * 0.5, event.clientY - TOY_SIZE * 0.5, randRange(-110, 110), -200);
              if (toy) {
                pfAudio.play('pop');
                if (featureEnabled('moodEngine')) pfMood.adjust(1);
                spawnParticles(['🐟', '✨']);
                showBubble('晃逗鱼棒呢？看我来接住！', 1900, 'react');
              }
            }
          }
          function onClickSurfaceFin(event) {
            event.stopPropagation();
            setSubmerged(false);
          }

          figureEl.addEventListener('click', onClickFigure);
          figureEl.addEventListener('dblclick', onDblClickFigure);
          figureEl.addEventListener('pointerdown', onPointerDown);
          figureEl.addEventListener('pointerenter', onHoverHooked);
          figureEl.addEventListener('keydown', onKeyDown);
          hookEl.addEventListener('dblclick', onDblClickHook);
          surfaceFinEl.addEventListener('click', onClickSurfaceFin);
          thoughtEl.addEventListener('click', onClickBubble);
          thoughtEl.addEventListener('pointerenter', onReportBubbleEnter);
          thoughtEl.addEventListener('pointerleave', onReportBubbleLeave);
          document.addEventListener('input', onComposerInput, true);
          document.addEventListener('compositionstart', onComposerInput, true);
          document.addEventListener('compositionupdate', onComposerInput, true);
          document.addEventListener('keydown', onComposerKeyDown, true);
          document.addEventListener('copy', onCopyFlash, true);
          document.addEventListener('click', onGlobalGestureClick, true);
          document.addEventListener('visibilitychange', onWindowFocusOrVisible);
          window.addEventListener('focus', onWindowFocusOrVisible);
          window.addEventListener('keydown', onBossKeyDown, true);
          window.addEventListener('pointermove', onGlobalGestureMove, { passive: true });
          window.addEventListener('resize', keepPetInBounds);
          window.addEventListener('scroll', onGlobalScroll, true);

          const observer = new MutationObserver(schedule);
          observer.observe(document.documentElement, { childList: true, subtree: true });
          const timer = window.setInterval(syncAll, 250);

          const initialSnapshot = settingsForm.getSnapshot();
          let settingsWereReady = initialSnapshot.status === 'ready';
          if (settingsWereReady) applyPetSettings(initialSnapshot.value, true);
          const unsubscribeSettings = typeof settingsForm.subscribe === 'function'
            ? settingsForm.subscribe(() => {
                if (disposed) return;
                const nextSnapshot = settingsForm.getSnapshot();
                if (nextSnapshot.status === 'ready') {
                  settingsWereReady = true;
                  applyPetSettings(nextSnapshot.value, false);
                } else if (nextSnapshot.status === 'unavailable' && settingsWereReady) {
                  settingsWereReady = false;
                  applyPetSettings(null, false);
                }
              })
            : () => {};

          const initialRunning = Array.from(document.querySelectorAll('[data-chat-running]')).some((n) => !n.hasAttribute('data-holding'));
          if (initialRunning) {
            wasRunningInSession = true;
            beginWorking();
          } else {
            // 初次启动不再死板睡觉：白天先清醒端咖啡/看书陪伴，深夜且允许自主活动时小憩
            const slot = currentTimeSlot();
            if (slot === 'night' && featureEnabled('autoRoam')) enterSleep(false);
            else enterIdleActivity('coffee', false);
          }
          function runPreviewAction(id) {
            if (disposed) return { ok: false, kind: 'warn', message: '鲸娘尚未挂载。' };
            if (submerged && id !== 'submerge' && id !== 'pomodoro' && id !== 'quickNote') {
              return { ok: false, kind: 'warn', message: '鲸娘当前处于潜海隐身状态，请先点击右下角小背鳍或按老板键浮出。' };
            }
            const prepareGround = () => {
              clearHookTimers();
              setHookState(false, false, false);
              stopFishing(true);
              hideSignCard(false);
              stopBackspacePanic(false);
              stopInputDoze(false);
              stopMove();
              clearSeqTimers();
              stopBehaviorTimer();
              detachPerchedRunningRow();
              detachSendBtn();
              perchedToolCardEl = null;
              isInteracting = false;
              isSlacking = false;
              if (surface !== 'ground') {
                const cr = getComposerRect();
                surface = 'ground';
                activeLedge = null;
                posX = Math.max(24, Math.min(window.innerWidth - PET_SIZE - 24, posX));
                posY = getFloorY();
                if (cr !== null) posY = getGroundY(posX, cr, posY);
                applyTransform();
              }
              mode = 'idle';
            };
            const needMotion = () => reducedMotion()
              ? { ok: false, kind: 'warn', message: '系统已开启“减少动态效果”，动画试播已跳过。' }
              : null;

            switch (id) {
              case 'giantBubble': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('soapBubbles')) return { ok: false, kind: 'warn', message: '请先在上方开启「吹泡泡」后再试播。' };
                prepareGround();
                const ok = startBlowBubbles(true, true);
                return ok ? { ok: true, message: '已试播：蓄力吹出超级大泡泡。' } : { ok: false, kind: 'warn', message: '当前状态暂无法吹泡泡。' };
              }
              case 'bubbles': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('soapBubbles')) return { ok: false, kind: 'warn', message: '请先在上方开启「吹泡泡」后再试播。' };
                prepareGround();
                const ok = startBlowBubbles(false, true);
                return ok ? { ok: true, message: '已试播：连吹一串正圆泡泡。' } : { ok: false, kind: 'warn', message: '当前状态暂无法吹泡泡。' };
              }
              case 'fishing': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('fishing')) return { ok: false, kind: 'warn', message: '请先在上方开启「深海钓鱼」后再试播。' };
                if (wasRunningInSession) return { ok: false, kind: 'warn', message: '当前有任务运行中，请等任务结束后再试播钓鱼。' };
                prepareGround();
                const ok = startDeepSeaFishing();
                return ok ? { ok: true, message: '已试播：甩竿钓鱼中，关闭设置即可观看起竿。' } : { ok: false, kind: 'warn', message: '当前状态暂无法钓鱼。' };
              }
              case 'spawnBug': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('bugHunt')) return { ok: false, kind: 'warn', message: '请先在上方开启「报错捉虫」后再试播。' };
                const rec = spawnCrawlBug();
                return rec ? { ok: true, message: '已放出 SVG 小甲虫，可以直接点它拍扁。' } : { ok: false, kind: 'warn', message: '小甲虫生成失败。' };
              }
              case 'signHold': {
                prepareGround();
                showSignCard('试播中!', 'warn', 5200, true);
                return { ok: true, message: '已试播：举起动态文字木框牌（5 秒）。' };
              }
              case 'dizzy': {
                stopFishing(true);
                hideSignCard(false);
                enterDizzy('试播：天旋地转，快点我复活！', DIZZY_DURATION_MS);
                return { ok: true, message: '已试播：蚊香眼晕倒（点鲸娘可立即复活）。' };
              }
              case 'sunglasses': {
                prepareGround();
                currentAction = 'sunglasses';
                setWrapAnim('pf-cool-pose');
                startFrameLoop(['sunglasses'], 900, false);
                spawnParticles(['😎', '✨', '🏆']);
                showBubble(randomOf(SUNGLASSES_LINES), 2600, 'react');
                applyTransform();
                afterSeq(3600, () => {
                  if (!disposed && !isDragging && mode === 'idle' && currentAction === 'sunglasses') enterIdleActivity('coffee', false);
                });
                return { ok: true, message: '已试播：墨镜叉腰酷炫收工。' };
              }
              case 'swim': {
                const m = needMotion(); if (m) return m;
                prepareGround();
                const cr = getComposerRect();
                const floorY = getFloorY();
                const tx = posX > window.innerWidth * 0.5 ? Math.max(24, posX - 180) : Math.min(window.innerWidth - PET_SIZE - 24, posX + 180);
                const ty = cr !== null && posY <= getComposerTopY(cr) + 12 ? getComposerTopY(cr) : floorY;
                mode = 'moving';
                currentAction = 'swim';
                facingLeft = tx < posX;
                setWrapAnim('pf-swim-glide');
                startFrameLoop(['swim_f1'], 900, false);
                spawnParticles(['🫧']);
                moveLinear(tx, ty, GROUND_WALK_SPEED * 0.72, () => enterIdleActivity(null, false));
                return { ok: true, message: '已试播：侧身浮游吐泡泡。' };
              }
              case 'snow': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('weather')) return { ok: false, kind: 'warn', message: '请先在上方开启「深海天气」后再试播。' };
                const ok = startWeather('snow');
                return ok ? { ok: true, message: '已试播：深海像素雪。' } : { ok: false, kind: 'warn', message: '像素雪未能启动。' };
              }
              case 'bubbleRain': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('weather')) return { ok: false, kind: 'warn', message: '请先在上方开启「深海天气」后再试播。' };
                const ok = startWeather('bubbles');
                return ok ? { ok: true, message: '已试播：深海气泡雨。' } : { ok: false, kind: 'warn', message: '气泡雨未能启动。' };
              }
              case 'umbrella': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('weather')) return { ok: false, kind: 'warn', message: '请先在上方开启「深海天气」后再试播。' };
                if (wasRunningInSession) return { ok: false, kind: 'warn', message: '当前有任务运行中，请等任务结束后再试播撑伞漫步。' };
                prepareGround();
                startWeather('snow');
                startUmbrellaStroll();
                return { ok: true, message: '已试播：深海雪 + 撑蕾丝洋伞漫步。' };
              }
              case 'toyFish': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('toys')) return { ok: false, kind: 'warn', message: '请先在上方开启「小鱼干与海星」后再试播。' };
                const toy = spawnToyProp('prop_fish');
                return toy ? { ok: true, message: '已扔出一条小鱼干，关闭设置即可拖甩或看她追踢。' } : { ok: false, kind: 'warn', message: '小鱼干生成失败。' };
              }
              case 'toyStarfish': {
                const m = needMotion(); if (m) return m;
                if (!featureEnabled('toys')) return { ok: false, kind: 'warn', message: '请先在上方开启「小鱼干与海星」后再试播。' };
                const toy = spawnToyProp('prop_starfish');
                return toy ? { ok: true, message: '已扔出一颗海星，关闭设置即可拖甩或看她追踢。' } : { ok: false, kind: 'warn', message: '海星生成失败。' };
              }
              case 'pout': {
                prepareGround();
                enterPout(POUT_DURATION_MS, '哼，试播也不许戳太重！');
                return { ok: true, message: '已试播：抱胸鼓脸（摸头上半区哄好）。' };
              }
              case 'sleep': {
                prepareGround();
                enterSleep(true);
                return { ok: true, message: '已试播：去角落呼吸熟睡。' };
              }
              case 'dailyReport': {
                prepareGround();
                const text = pfLedger.formatReportText(formatTokenCount, formatReportDuration);
                showReportBubble(text, 6800, false);
                return { ok: true, message: '已播报今日 AI 搬砖战报。' };
              }
              case 'pomodoro': {
                const st = pfWellness.togglePomodoro();
                if (st.phase === 'focus') {
                  pfAudio.play('pop');
                  showSignCard('专注 25m', 'normal', 3200, false);
                  showBubble('🍅 25 分钟番茄钟启动！专心干活吧～', 2400, 'react');
                  return { ok: true, message: '已启动 25 分钟番茄钟（悬停鲸娘可看倒计时）。' };
                }
                showBubble('番茄钟已暂停，随时再叫我。', 1800, 'normal');
                return { ok: true, message: '已停止当前番茄钟。' };
              }
              case 'rareCatch': {
                const m = needMotion(); if (m) return m;
                prepareGround();
                const bottle = PIXEL_FISH_RARE_CATCHES.find((c) => c.id === 'todo_bottle') || pickRareCatchItem();
                pfLedger.recordDexCatch(bottle.id);
                pfAudio.play('fish');
                spawnRareCatchProp(bottle, Math.min(window.innerWidth - 60, posX + PET_SIZE + 28), Math.max(40, posY + 10), 1);
                showBubble(bottle.bubble, 3200, 'react');
                spawnParticles(bottle.particles);
                return { ok: true, message: '已捞出一只祖传 TODO 漂流瓶，点击它即可拆开看运势签！' };
              }
              case 'quickNote': {
                if (!featureEnabled('userNotes')) return { ok: false, kind: 'warn', message: '请先开启「鲸娘代贴便签」功能。' };
                openQuickNoteBar();
                return { ok: true, message: '已打开快捷贴便签输入框，输入后回车即贴上。' };
              }
              case 'submerge': {
                setSubmerged(!submerged);
                return { ok: true, message: submerged ? '鲸娘已潜海隐身，点击右下角小背鳍或再按老板键即可浮出。' : '鲸娘已浮出水面！' };
              }
              case 'approvalDemo': {
                prepareGround();
                pfAudio.play('alert');
                showSignCard('快批！', 'warn', 5200, true);
                showBubble('卡在权限审批啦，点我直达审批卡片！', 3400, 'react');
                spawnParticles(['❗', '👀']);
                return { ok: true, message: '已试播：权限审批举牌提醒。' };
              }
              default:
                return { ok: false, kind: 'warn', message: `未知试播项：${id}` };
            }
          }
          previewHandler = runPreviewAction;
          runtimeBridge = {
            getLedgerSummary: () => pfLedger.getSummary(),
            formatLedgerText: () => pfLedger.formatReportText(formatTokenCount, formatReportDuration),
            announceLedger: () => runPreviewAction('dailyReport'),
            resetLedger: () => { pfLedger.resetToday(); },
            getFishingDex: () => pfLedger.getDex(),
            getMoodSnapshot: () => pfMood.getSnapshot(),
            getPomodoroState: () => pfWellness.getState(),
            togglePomodoro: () => runPreviewAction('pomodoro'),
            getUserNotes: () => pfUserNotes.list(),
            addUserNote: (text) => {
              const res = pfUserNotes.add(text);
              if (res.ok && !submerged) {
                playRx('pf-react-jump');
                spawnParticles(['📌', '✨']);
                showBubble(`帮你在输入框旁贴好「${res.note.text}」啦！`, 2400, 'react');
              }
              return res;
            },
            removeUserNote: (id) => pfUserNotes.remove(id),
            isSubmerged: () => submerged,
            toggleSubmerged: () => { setSubmerged(!submerged); return submerged; },
            playSampleSound: () => pfAudio.play('done', true),
            subscribe: (fn) => {
              runtimeListeners.add(fn);
              return () => { runtimeListeners.delete(fn); };
            },
          };

          renderUserNotes();
          syncPomoBadge();
          scheduleNextWeather(true);
          scheduleNextToySpawn(true);
          refreshSeasonalHat(true);
          seasonalCheckTimer = window.setInterval(() => refreshSeasonalHat(false), 60000);
          syncAll();

          return () => {
            disposed = true;
            if (previewHandler === runPreviewAction) previewHandler = null;
            runtimeBridge = null;
            runtimeListeners.clear();
            restoreDocumentTitle();
            pfWellness.dispose();
            pfAudio.dispose();
            closeQuickNoteBar();
            window.clearTimeout(approvalPingTimer);
            for (const el of rareCatchEls) el.remove();
            rareCatchEls.clear();
            unsubscribeSettings();
            observer.disconnect();
            window.clearInterval(timer);
            window.clearTimeout(finishDebounceTimer);
            window.clearTimeout(inputIdleTimer);
            window.clearInterval(dragFxTimer);
            dragFxTimer = null;
            window.clearTimeout(toySpawnTimer);
            toySpawnTimer = null;
            window.clearTimeout(weatherNextTimer);
            weatherNextTimer = null;
            window.clearInterval(seasonalCheckTimer);
            seasonalCheckTimer = null;
            stopFishing(true);
            hideSignCard(false);
            while (crawlBugs.length > 0) removeCrawlBug(crawlBugs[0], true);
            stopCrawlBugRaf();
            stopBackspacePanic(false);
            stopInputDoze(false);
            clearHookTimers();
            clearParachute(true);
            clearReportRefreshTimers();
            stopWeather(true);
            while (soapBubbles.length > 0) {
              const b = soapBubbles.pop();
              b.popped = true;
              b.el.remove();
            }
            stopSoapBubbleLoop();
            while (toys.length > 0) removeToy(toys[0], true);
            stopToyRaf();
            stopMove();
            stopFrameLoop();
            stopBehaviorTimer();
            clearSeqTimers();
            hideBubble();
            detachPerchedRunningRow();
            detachSendBtn();
            perchedToolCardEl = null;
            restoreAllMischief(false);
            for (const t of thumpTimers) window.clearTimeout(t);
            thumpTimers.clear();
            for (const fp of footprints) fp.remove();
            footprints.length = 0;
            unbindDragWindowListeners();
            if (composerResizeObserver !== null) composerResizeObserver.disconnect();
            for (const t of toastTimers) window.clearTimeout(t);
            toastTimers.clear();
            for (const t of particleTimers) window.clearTimeout(t);
            particleTimers.clear();
            figureEl.removeEventListener('click', onClickFigure);
            figureEl.removeEventListener('dblclick', onDblClickFigure);
            figureEl.removeEventListener('pointerdown', onPointerDown);
            figureEl.removeEventListener('pointerenter', onHoverHooked);
            figureEl.removeEventListener('keydown', onKeyDown);
            hookEl.removeEventListener('dblclick', onDblClickHook);
            surfaceFinEl.removeEventListener('click', onClickSurfaceFin);
            thoughtEl.removeEventListener('click', onClickBubble);
            thoughtEl.removeEventListener('pointerenter', onReportBubbleEnter);
            thoughtEl.removeEventListener('pointerleave', onReportBubbleLeave);
            document.removeEventListener('input', onComposerInput, true);
            document.removeEventListener('compositionstart', onComposerInput, true);
            document.removeEventListener('compositionupdate', onComposerInput, true);
            document.removeEventListener('keydown', onComposerKeyDown, true);
            document.removeEventListener('copy', onCopyFlash, true);
            document.removeEventListener('click', onGlobalGestureClick, true);
            document.removeEventListener('visibilitychange', onWindowFocusOrVisible);
            window.removeEventListener('focus', onWindowFocusOrVisible);
            window.removeEventListener('keydown', onBossKeyDown, true);
            window.removeEventListener('pointermove', onGlobalGestureMove);
            window.removeEventListener('resize', keepPetInBounds);
            window.removeEventListener('scroll', onGlobalScroll, true);
            petEl.remove();
            hookEl.remove();
            surfaceFinEl.remove();
            userMemoWrapEl.remove();
            style.remove();
            document.body.classList.remove('pf-preview-front');
            for (const node of document.querySelectorAll('[data-pf-ui], .pf-done-toast, .pf-drag-ghost')) node.remove();
            for (const node of document.querySelectorAll('[data-pf-variant], [data-pf-done], [data-pf-seconds], [data-pf-a11y]')) {
              node.removeAttribute('data-pf-variant');
              node.removeAttribute('data-pf-done');
              node.removeAttribute('data-pf-seconds');
              if (node.getAttribute('data-pf-a11y') === 'done') node.removeAttribute('aria-label');
              node.removeAttribute('data-pf-a11y');
            }
          };
        }, 'pixel-fish: global sharp-tongued free-roaming whale maid pet');
      }

      return { inject, apply };
    },
  });
})();
