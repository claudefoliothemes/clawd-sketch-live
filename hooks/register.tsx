import type { ElementConstructor, EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { SCENE } from './scene.js'

const SCENE_NAME = 'clawd-sketch-live'

const { theme, problems } = makeColors({
  label: 'Clawd Sketch Live',
  only: 'dark',
  roles: { accent: '#ee8059', danger: '#ff6b7a', success: '#7fd89a', warning: '#fad66b', pro: '#8cd1db' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#151211',
        'surface-1': '#1b1716',
        'surface-2': '#211d1b',
        'surface-3': '#272220',
        'text-primary': '#f4efe8',
        'text-secondary': '#d6cdc4',
        'text-muted': '#9d928a',
      },
    },
  },
})

// On Windows the backdrop shows only with Settings > Personalization > Colors > Transparency
// effects on (anthropics/claude-code#109853). No blur on the glass: blurring a moving backdrop
// costs CPU on every change underneath.
const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_NAME, glass: { blur: 0, tint: '#13100f', opacity: 0.4 } },
}

// The theme's sound. It is numbers, never a recording: the desktop app makes it from these layers
// of tones and noise once the person turns theme sound on with the speaker in the title bar.
// Typed off ThemeSetArgs, so the numbers are checked wherever this Claude Code knows sound.
type Sound = ThemeSetArgs extends { sound?: infer Known } ? NonNullable<Known> : object
const SOUND: Sound = { ambience: { reverb: 0.35, layers: [{ wave: 'pink', drone: true, gain: 0.14, filter: { type: 'bandpass', hz: 170, to: 340 }, tremolo: { hz: 0.05, depth: 0.4 } }, { wave: 'pink', scatter: 1.4, attack: 0.001, release: 0.03, gain: 0.05, filter: { type: 'bandpass', hz: 3400 } }, { wave: 'sine', notes: ['D5', 'F#5', 'A5', 'B5'], scatter: 0.03, attack: 0.004, release: 1.3, gain: 0.06 }] }, cues: { click: { reverb: 0.2, layers: [{ wave: 'pink', attack: 0.001, release: 0.05, gain: 0.24, filter: { type: 'bandpass', hz: 3200 } }, { wave: 'sine', notes: ['A5', 'B5', 'D6'], attack: 0.003, release: 0.3, gain: 0.12 }] }, send: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D5', 'A5'], step: 0.07, attack: 0.003, release: 0.35, gain: 0.16 }] }, done: { reverb: 0.5, layers: [{ wave: 'sine', notes: ['D5', 'F#5', 'A5', 'D6'], step: 0.11, attack: 0.004, release: 1.2, gain: 0.15 }] }, ask: { reverb: 0.4, layers: [{ wave: 'sine', notes: ['B5', 'F#5', 'B5'], step: 0.13, attack: 0.003, release: 0.5, gain: 0.16 }] }, error: { reverb: 0.3, layers: [{ wave: 'sine', notes: ['D4'], glide: -5, attack: 0.01, release: 0.5, gain: 0.26 }] } } }
// Set once a Claude Code from before theme sound has refused it.
let isSoundRefused = false


// Where the scene's clock hands point at this computer's time: each hand as the two parts of its
// direction (across, then up), which is what the shader's `values` take.
const clockHands = (): { hourX: number; hourY: number; minuteX: number; minuteY: number } => {
  const now = new Date()
  const minute = now.getMinutes() + now.getSeconds() / 60
  const hourTurn = (((now.getHours() % 12) + minute / 60) / 12) * 2 * Math.PI
  const minuteTurn = (minute / 60) * 2 * Math.PI

  return { hourX: Math.sin(hourTurn), hourY: Math.cos(hourTurn), minuteX: Math.sin(minuteTurn), minuteY: Math.cos(minuteTurn) }
}
// Set once the minute timer is running, so a second session.start does not start another.
let isTicking = false
// The theme stands for the session; re-send it when a client attaches so one that joined late gets it.
async function applyLook($: EngineInterface): Promise<void> {
  let set: Awaited<ReturnType<EngineInterface['theme']['set']>> | undefined
  if (!isSoundRefused) {
    try {
      set = await $.theme.set({ ...LOOK, sound: SOUND } as ThemeSetArgs)
    } catch {
      isSoundRefused = true
    }
  }
  set ??= await $.theme.set(LOOK)

  $.ui.status(set.isDrawn ? undefined : set.reason)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await applyLook($)
    if (!isTicking) {
      isTicking = true
      $.clock.every(60_000, () => $.ui.invalidate('ui.render'))
    }

    return next(e)
  })

  on('session.attach', async ($, e, next) => {
    const result = await next(e)

    await applyLook($)

    return result
  })

  // Drawn once, as a plain image (cheaper than isInteractive's frame); the scene's own CSS moves it.
  // Never redraw it on a timer: each redraw blanks the backdrop and slows the app.
  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== $.plugin.name || e.props.scene !== SCENE_NAME) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const still = <Svg source={SCENE} alt="A dark sketchbook page with a hand-drawn orange blocky Clawd at a desk behind a laptop, a thought bubble holding a terminal window with lines of text, a mug, a wall clock, a shelf of books with a plant, a glowing light bulb, and a paper basket" />
    // A shader (./shader.ts) draws the scene live on the GPU and answers the pointer. A Claude Code
    // from before shaders gives no Shader, and the Svg is then the whole scene; the app also falls
    // back to it under Reduce Motion or on a weak GPU, so it is a finished picture by itself.
    // The engine finds the file by reading this source: the element must be named Shader and the
    // path written out as a string.
    const { Shader } = $.ui.resolve(e) as unknown as { Shader?: ElementConstructor<{ module: string; values?: Record<string, number> }> }

    return Shader === undefined ? still : <Shader module="./shader.ts" values={clockHands()}>{still}</Shader>
  })
}
