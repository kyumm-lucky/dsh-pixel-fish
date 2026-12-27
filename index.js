import Schema from '@deepseek-ai/schemastery';

export const Config = Schema.object({
  size: Schema.number().default(44).description('鲸娘显示尺寸（28–96 px）'),
  bubbleScale: Schema.number().default(1).description('气泡停留时长倍率（0.5–2.0）'),
  disabledActions: Schema.array(Schema.string()).default([]).description('停用的鲸娘动作标识'),
  disabledFeatures: Schema.array(Schema.string()).default([]).description('关闭的互动与特效标识'),
  messages: Schema.dict(Schema.array(Schema.string())).default({}).description('按场景覆盖的对白，每项为若干行文案'),
  soundEnabled: Schema.boolean().default(false).description('启用 8-bit 轻像素音效（默认关闭）'),
  bgNotifyEnabled: Schema.boolean().default(true).description('切窗后台时通过标题与系统通知提醒完工或审批'),
  waterReminderMins: Schema.number().default(0).description('久坐喝水提醒间隔分钟数（0 为关闭，可选 30/45/60/90）'),
  persona: Schema.string().default('tsundere').description('人设对白预设（tsundere / chill / reviewer / minimal）'),
  bossKey: Schema.string().default('Alt+Shift+P').description('一键潜海隐身老板键快捷键（留空禁用）'),
}).default({}).volatile();

export function apply() {}
