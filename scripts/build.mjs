import { readFileSync, readdirSync, writeFileSync } from 'node:fs'

const SPRITE_DIR = new URL('../assets/sprites/', import.meta.url)
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const ACTION_SPRITES = [
  'typing_f1', 'typing_f2', 'typing_f3', 'typing_f4_blink',
  'thinking', 'inspect', 'reading', 'coffee', 'celebrate', 'sleepy_yawn',
  'climb_f1', 'climb_f2', 'ceil_f1', 'ceil_f2',
  'peek', 'pout', 'ceil_rest',
  'jump_crouch', 'jump_up', 'jump_fall',
  'bubble_prep', 'bubble_blow',
  'panic_f1', 'panic_f2',
  'doze_f1', 'doze_f2',
  'prop_bat', 'prop_kick',
  'umbrella_walk1', 'umbrella_walk2',
  'prop_parachute_jelly',
  'sign_hold', 'dizzy', 'sunglasses', 'swim_f1',
]
const PROP_SPRITES = ['prop_fish', 'prop_starfish']
const WALK_SPRITES = Array.from({ length: 12 }, (_, index) => `w_${String(index).padStart(2, '0')}`)
const SLEEP_SPRITES = Array.from({ length: 12 }, (_, index) => `sleep_${String(index).padStart(2, '0')}`)
const SPRITE_NAMES = [...ACTION_SPRITES, ...PROP_SPRITES, ...WALK_SPRITES, ...SLEEP_SPRITES]

const onDisk = readdirSync(SPRITE_DIR).filter((name) => name.endsWith('.png')).map((name) => name.slice(0, -4)).sort()
const expected = [...SPRITE_NAMES].sort()
if (onDisk.length !== expected.length || onDisk.some((name, index) => name !== expected[index])) {
  throw new Error(`精灵目录应恰好包含 ${expected.length} 张帧，实际为：${onDisk.join(', ')}`)
}

const sprites = {}
for (const name of SPRITE_NAMES) {
  const buf = readFileSync(new URL(`${name}.png`, SPRITE_DIR))
  if (!buf.subarray(0, 8).equals(PNG_SIGNATURE)) throw new Error(`${name} 不是 PNG`)
  const size = name.startsWith('sleep_') ? 160 : (name.startsWith('w_') ? 220 : (PROP_SPRITES.includes(name) ? 96 : 240))
  if (buf.readUInt32BE(16) !== size || buf.readUInt32BE(20) !== size) throw new Error(`${name} 应为 ${size}×${size}`)
  if (buf[24] !== 8 || buf[25] !== 6) throw new Error(`${name} 应为 8 位 RGBA 透明通道`)
  sprites[name] = `data:image/png;base64,${buf.toString('base64')}`
}

const template = readFileSync(new URL('../src/client.template.js', import.meta.url), 'utf8')
const spriteToken = '__PF_SPRITES__'
const presetsToken = '/* __PF_PRESETS__ */'
const extrasToken = '/* __PF_EXTRAS__ */'
const settingsToken = '/* __PF_SETTINGS__ */'
for (const token of [spriteToken, presetsToken, extrasToken, settingsToken]) {
  if (template.split(token).length !== 2) throw new Error(`模板应恰好含一处占位 ${token}`)
}
const presets = readFileSync(new URL('../src/pet-presets.js', import.meta.url), 'utf8')
const extras = readFileSync(new URL('../src/pet-extras.js', import.meta.url), 'utf8')
const settings = readFileSync(new URL('../src/pet-settings.js', import.meta.url), 'utf8')
const built = template
  .split(spriteToken).join(JSON.stringify(sprites))
  .split(presetsToken).join(presets)
  .split(extrasToken).join(extras)
  .split(settingsToken).join(settings)
if (/__PF_[A-Z_]+__/.test(built)) throw new Error('构建产物仍有未替换的占位符')
for (const needle of [
  'class="pf-global-pet"',
  'class="pf-pet-figure"',
  'class="pf-pet-thought"',
  'data-pf-ui="elapsed-stat"',
  'createPixelFishSettingsView',
  'createPixelFishAudio',
  'createPixelFishLedger',
  'PIXEL_FISH_PERSONA_LIST',
  'form.mutate(ops)',
  'applyPixelFishTextSettings',
]) {
  if (!built.includes(needle)) throw new Error(`产物缺少必要节点 ${needle}`)
}
writeFileSync(new URL('../client.js', import.meta.url), built)
console.log(`已生成 client.js：${SPRITE_NAMES.length} 张透明精灵（${ACTION_SPRITES.length} 张 240×240 动作帧 + ${PROP_SPRITES.length} 张 96×96 道具帧 + ${WALK_SPRITES.length} 张 220×220 走动帧 + ${SLEEP_SPRITES.length} 张 160×160 睡觉帧）+ 人设/扩展/设置模块，产物 ${Buffer.byteLength(built)} 字节。`)
