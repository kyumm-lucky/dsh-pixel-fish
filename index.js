import Schema from '@deepseek-ai/schemastery';

export const Config = Schema.object({
  size: Schema.number().default(44).description('鲸娘显示尺寸（28–96 px）'),
  bubbleScale: Schema.number().default(1).description('气泡停留时长倍率（0.5–2.0）'),
  disabledActions: Schema.array(Schema.string()).default([]).description('停用的鲸娘动作标识'),
  disabledFeatures: Schema.array(Schema.string()).default([]).description('关闭的互动与特效标识'),
  messages: Schema.dict(Schema.array(Schema.string())).default({}).description('按场景覆盖的对白，每项为若干行文案'),
}).default({}).volatile();

export function apply() {}
