// An unofficial fan theme: Clawd is Anthropic's mascot, and this is not made by or affiliated with
// Anthropic. It lives in its own repo, never in the ClaudeFolio themes collection.
// Clawd Sketch Live. A sheet of dark sketchbook paper with Clawd drawn on it in white and orange
// pencil, at a desk behind a laptop, arms tapping away at the keys. A thought bubble over its
// head shows the screen: a terminal window where a prompt is typed, an answer comes back line by
// line, and an orange cursor blinks. A mug steams on the desk. On the other side of the page a
// wall clock keeps time, books and a plant sit on a shelf, a light bulb glows with an idea, and
// balls of paper lie round a basket. The lines are redrawn a few times a second, each time a
// hair differently, the way hand-drawn animation boils. Clawd has moods: busy while it types,
// watching while the answer comes in, pleased with a heart over its head, then sleepy, thrilled,
// or grumpy in turn. Its eyes follow the pointer, and a press startles it into a hop and sends a
// ring out across the page.
// One pass, plain numbers. Every mark is a distance to a line, a ring or an outline in one of
// four pencils; the nearest of each colour is drawn with a broken, grainy stroke.
import { abs, clamp, floor, fract, max, min, mix, picture, pointers, shader, sin, size, sqrt, time, values, vec4 } from 'claude-code/shader'

// Where the wall clock's hands point, set by the theme from this computer's time once a minute:
// each hand as the two parts of its direction, so a hand never has to swing back round the dial.
const hands = values({ hourX: [-1, 1], hourY: [-1, 1], minuteX: [-1, 1], minuteY: [-1, 1] })

// A well-mixed number from 0 to 1 for a pair of whole numbers, with no trigonometry.
const hash = (x: number, y: number) => {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.1031)
  const d = a * (b + 33.33) + b * (a + 33.33) + a * (a + 33.33)
  return fract((a + b + 2 * d) * (a + d))
}

const page = picture(p => {
  // The page is measured in hundredths of its height, so the drawing keeps its proportions.
  const unit = size.y / 100
  const wide = size.x / unit
  const rawX = p.point.x / unit
  const rawY = p.point.y / unit

  // The boil: five times a second every line is traced again, a little off.
  const pass = floor(time * 5)
  const x = rawX + 0.12 * (sin(p.point.y * 0.045 + pass * 2.4) + sin(p.point.x * 0.071 + pass * 1.3))
  const y = rawY + 0.12 * (sin(p.point.x * 0.052 + pass * 3.1) + sin(p.point.y * 0.063 + pass * 0.7))

  // The nearest mark in each pencil so far, and how thickly a place is coloured in.
  let white = 99
  let orange = 99
  let sky = 99
  let gold = 99
  let orangeFill = 0
  let goldFill = 0
  let glow = 0
  // How far a point is from a straight stroke between two others.
  const line = (px: number, py: number, ax: number, ay: number, bx: number, by: number) => {
    const qx = px - ax
    const qy = py - ay
    const lx = bx - ax
    const ly = by - ay
    const t = clamp((qx * lx + qy * ly) / (lx * lx + ly * ly), 0, 1)
    return sqrt((qx - lx * t) * (qx - lx * t) + (qy - ly * t) * (qy - ly * t))
  }
  const stroke = (ax: number, ay: number, bx: number, by: number) => line(x, y, ax, ay, bx, by)
  // How far outside a box it is (below 0 inside), from the box's middle and half its size.
  const box = (cx: number, cy: number, hw: number, hh: number) => max(abs(x - cx) - hw, abs(y - cy) - hh)
  const round = (cx: number, cy: number, r: number) => sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) - r

  // Where the pointer is, for Clawd to look at, the hop a press gives it, and the ring it sends.
  const clawdX = wide * 0.89
  let seen = 0
  let ptrX = clawdX
  let ptrY = 42
  let hop = 0
  for (const finger of pointers) {
    const here = clamp(finger.age / 0.4, 0, 1) * (1 - clamp(finger.gone / 1.5, 0, 1))
    seen = max(seen, here)
    ptrX = mix(ptrX, finger.at.x / unit, here)
    ptrY = mix(ptrY, finger.at.y / unit, here)
    const press = finger.down * clamp(1 - finger.age / 0.6, 0, 1)
    hop = max(hop, press * (1 - press) * 4)
    const dx = x - finger.at.x / unit
    const dy = y - finger.at.y / unit
    white = min(white, finger.down > 0.5 && finger.age < 1.4 ? abs(sqrt(dx * dx + dy * dy) - finger.age * 55) + finger.age * 0.25 : 99)
  }

  // Clawd, in the right margin: a blocky body coloured in orange, two tall eyes that look at the
  // pointer and blink, and two stubby arms that take turns on the keys. A laptop stands in front
  // of it on the desk, seen from behind, with a star on its lid.
  const cx = x - clawdX
  // Clawd's mood follows the work on its screen, which runs in rounds of fifteen seconds. It is
  // busy while a prompt is typed, watches while the answer comes in, is pleased with the second
  // answer, and then rests: sleepy one round, thrilled the next, grumpy the one after. A press
  // startles it out of any of them.
  const turnAt = fract(time / 15) * 10
  const spell = floor(time / 15) - 3 * floor(floor(time / 15) / 3)
  const startled = hop > 0.02 ? 1 : 0
  const calm = 1 - startled
  const busy = calm * (turnAt < 1 || (turnAt > 4 && turnAt < 5) ? 1 : 0)
  const watching = calm * (turnAt >= 1 && turnAt <= 4 ? 1 : 0)
  const pleased = calm * (turnAt >= 5 && turnAt < 7 ? 1 : 0)
  const resting = calm * (turnAt >= 7 ? 1 : 0)
  const sleepy = resting * (spell < 0.5 ? 1 : 0)
  const thrilled = resting * (spell > 0.5 && spell < 1.5 ? 1 : 0)
  const grumpy = resting * (spell > 1.5 ? 1 : 0)
  const up = 3 * hop + thrilled * 1.3 * abs(sin(time * 6))
  if (abs(cx) < 23 && y > 10 && y < 59) {
    const lid = box(clawdX, 27.2, 8.6, 4.9)
    white = min(white, abs(lid) - 0.05)
    white = min(white, min(abs(y - 22) * (cx > -22 ? 1 : 99), min(stroke(clawdX - 19, 22, clawdX - 19.6, 12), stroke(clawdX + 15.5, 22, clawdX + 16, 12))))
    gold = min(gold, min(max(abs(cx) - 1.5, abs(y - 27.2)), max(abs(cx), abs(y - 27.2) - 1.5)) * 0.9)
    gold = min(gold, max(abs(cx) + abs(y - 27.2) - 1.1, 0) * 0.9)
    if (lid > 0.3) {
      const body = box(clawdX, 40 + up, 11, 10)
      // The arms tap fast when it is busy and idly when it is pleased, and go up when it is
      // thrilled or startled.
      const tap = (0.9 * busy + 0.35 * pleased) * sin(time * 9)
      const raised = 3.2 * thrilled + 2.2 * startled
      const armLeft = box(clawdX - 13.2, 34.4 + up + tap + raised, 2.3, 1.9)
      const armRight = box(clawdX + 13.2, 34.4 + up - tap + raised, 2.3, 1.9)
      const shape = min(body, min(armLeft, armRight))
      // It looks at the pointer; with none about, it looks up at its screen while it watches.
      const lookX = mix(-0.3 * watching, clamp((ptrX - clawdX) / 40, -1, 1), seen)
      const lookY = mix(1.1 * watching, clamp((ptrY - 42) / 40, -1, 1) * 0.8, seen)
      const shut = fract(time / 4.7) < 0.035 ? 1 : 0
      // Each eye, measured from its own middle: across (outward from the nose) and up.
      const ex = abs(cx - lookX) - 4.6
      const ey = y - 42.6 - up - lookY
      // Open eyes are tall boxes: wider when startled, a low flat line when sleepy or blinking.
      const open = max(abs(ex) - 1.15 - 0.35 * startled, abs(ey + 0.9 * sleepy) - mix(2.7 + 0.6 * startled, 0.2, max(shut, sleepy)))
      // Pleased eyes are two little arches, and thrilled eyes are stars.
      const drawn = pleased + thrilled > 0.5 ? 1 : 0
      const eye = drawn > 0.5 ? 99 : open
      orange = min(orange, y > 22.4 ? abs(shape) : 99)
      orangeFill = max(orangeFill, shape < -0.25 && eye > 0.35 && y > 22.6 ? 0.85 : 0)
      white = min(white, drawn > 0.5 ? 99 : abs(open))
      white = min(white, pleased > 0.5 ? line(abs(ex), ey, 0, 1.3, 1.7, -1.1) - 0.1 : 99)
      const twinkle = 2 + 0.4 * sin(time * 8)
      white = min(white, thrilled > 0.5 ? min(sqrt(max(abs(ex) - twinkle, 0) * max(abs(ex) - twinkle, 0) + ey * ey), sqrt(ex * ex + max(abs(ey) - twinkle, 0) * max(abs(ey) - twinkle, 0))) - 0.1 : 99)
      // Grumpy brows slope down toward the nose.
      white = min(white, grumpy > 0.5 ? line(ex, ey, 2, 4.9, -1.5, 3.5) - 0.08 : 99)
      // Cheeks: a little pink-orange scribble under each eye.
      orangeFill = max(orangeFill, shape < -0.3 && abs(abs(cx) - 7.6) < 1.3 && abs(y - 36.6 - up) < 0.9 ? 1 : 0)
    }
    // What goes with each mood, over its head at the right: three dots while it watches, a heart
    // when it is pleased, letters drifting up when it is sleepy, a spark each side when it is
    // thrilled, a scribble when it is grumpy, and a mark of surprise when it is startled.
    if (y > 50.6 && cx > 3) {
      const mx = cx - 8.6
      const dot = (k: number) => round(clawdX + 6.8 + k * 1.8, 53.6 + 0.4 * sin(time * 4 - k), 0.32)
      white = min(white, watching > 0.5 ? min(dot(0), min(dot(1), dot(2))) : 99)
      const hx = abs(mx)
      const hy = y - 54.8 - 0.5 * sin(time * 3)
      const lobe = sqrt((hx - 0.85) * (hx - 0.85) + hy * hy) - 0.95
      const upper = lobe < -0.1 ? 1 : 0
      const lower = hx < 1.7 * (hy + 2.5) / 2.1 - 0.1 && hy > -2.4 ? 1 : 0
      orange = min(orange, pleased > 0.5 ? (hy > -0.4 ? abs(lobe) : line(hx, hy, 1.7, -0.4, 0, -2.5)) : 99)
      orangeFill = max(orangeFill, pleased * (hy > -0.4 ? upper : lower))
      const drift = fract(time * 0.3)
      const zed = (ox: number, oy: number, s: number) => min(min(line(x, y, ox - s, oy + s, ox + s, oy + s), line(x, y, ox + s, oy + s, ox - s, oy - s)), line(x, y, ox - s, oy - s, ox + s, oy - s))
      white = min(white, sleepy > 0.5 ? min(zed(clawdX + 6.6 + drift, 52.6 + drift, 0.85), zed(clawdX + 10 + drift, 55.6 + drift, 0.6)) : 99)
      white = min(white, grumpy > 0.5 && hx < 3.2 ? abs(y - 54.4 - 0.9 * sin(x * 5 + time * 7) - 0.5 * sin(x * 2.3 - time * 5)) * 0.9 : 99)
      gold = min(gold, startled > 0.5 ? min(line(x, y, clawdX + 8.6, 57.6, clawdX + 8.6, 54.4), round(clawdX + 8.6, 52.8, 0.3)) - 0.1 : 99)
    }
    if (thrilled > 0.5 && y > 44) {
      const gx = abs(abs(cx) - 15.5)
      const gy = abs(y - 51 - up)
      const arm = 1.2 + 0.6 * sin(time * 7)
      gold = min(gold, min(sqrt(max(gx - arm, 0) * max(gx - arm, 0) + gy * gy), sqrt(gx * gx + max(gy - arm, 0) * max(gy - arm, 0))))
    }
    // A mug on the desk with steam curling off it.
    const mug = box(clawdX - 14.2, 24.3, 1.9, 2.2)
    white = min(white, min(abs(mug), cx < -16 ? abs(round(clawdX - 16.2, 24.4, 1.3)) : 99))
    const rise = y - 27.4
    white = min(white, rise > 0 && rise < 8 ? abs(cx + 14.2 - (0.4 + 0.1 * rise) * sin(rise * 0.9 - time * 1.6)) * 1.5 + rise * 0.04 : 99)
  }

  // The thought bubble: two small rounds rising from Clawd's head to a terminal window, where a
  // prompt is typed, an answer comes back line by line, and the cursor blinks.
  const wx = x - clawdX + 0.5
  const wy = y - 75
  if (abs(wx) < 15.5 && y > 51 && y < 93) {
    white = min(white, min(abs(round(clawdX - 3, 53.2, 0.8)), abs(round(clawdX - 4.6, 56, 1.15))))
    const qx = abs(wx) - 11.5
    const qy = abs(wy) - 14
    const frame = sqrt(max(qx, 0) * max(qx, 0) + max(qy, 0) * max(qy, 0)) + min(max(qx, qy), 0) - 2
    white = min(white, abs(frame))
    if (frame < -0.4) {
      white = min(white, abs(y - 86.6))
      white = min(white, min(abs(round(clawdX - 8.4, 88.8, 0.6)), abs(round(clawdX - 6.2, 88.8, 0.6))))
      orange = min(orange, round(clawdX - 10.6, 88.8, 0.62))
      // Seven lines of writing. One is worked out for each pixel: the one whose row it is on.
      const typed = fract(time / 15) * 10
      const rowAt = clamp(floor((84.8 - y) / 3.5), 0, 6)
      const lineY = 83 - rowAt * 3.5
      const asked = rowAt < 0.5 || (rowAt > 3.5 && rowAt < 4.5) ? 1 : 0
      const from = clawdX - 11.6 + (asked > 0.5 ? 2.6 : 1.2)
      const long = (8 + 11 * hash(rowAt, 5)) * clamp(typed - rowAt, 0, 1)
      const along = x - from
      const scrawl = along > 0 && along < long ? abs(y - lineY - 0.38 * sin(x * 4.4 + rowAt * 2 + 2 * sin(x * 1.3))) * 0.8 : 99
      const answer = rowAt > 0.5 && rowAt < 3.5 ? 1 : 0
      white = min(white, answer > 0.5 ? 99 : scrawl)
      sky = min(sky, answer > 0.5 ? scrawl : 99)
      const mark = line(x, y, clawdX - 11.2, lineY + 0.9, clawdX - 10.1, lineY)
      orange = min(orange, asked > 0.5 && typed > rowAt ? min(mark, line(x, y, clawdX - 10.1, lineY, clawdX - 11.2, lineY - 0.9)) : 99)
      const writing = clamp(floor(typed), 0, 6)
      const cursor = max(abs(along - long - 1) - 0.45, abs(y - lineY) - 1.05)
      const blink = fract(time * 1.3) < 0.6 && abs(rowAt - writing) < 0.5 ? 1 : 0
      orange = min(orange, blink > 0.5 ? cursor : 99)
      glow = glow + blink * clamp(1 - (cursor + 0.5) / 3, 0, 1) * 0.35
    }
  }

  // The other side of the page: a wall clock that keeps time, a shelf of books with a plant, a
  // light bulb that glows, and a basket with balls of paper round it.
  const leftX = wide * 0.25
  const lx = x - leftX
  if (abs(lx) < 16 && y > 10 && y < 92) {
    // The clock: a face, four ticks, an hour hand and a minute hand that show the real time, and a
    // second hand in orange that ticks on the shader's own count of seconds.
    const kx = lx + 5.5
    const ky = y - 79.5
    if (abs(kx) < 8.5 && abs(ky) < 8.5) {
      const far = sqrt(kx * kx + ky * ky)
      white = min(white, min(abs(far - 6.8), far - 0.4))
      const a = max(abs(kx), abs(ky))
      const b = min(abs(kx), abs(ky))
      white = min(white, a > 5.3 && a < 6.2 ? b : 99)
      const hand = (turn: number, reach: number) => line(kx, ky, 0, 0, reach * sin(turn), reach * sin(turn + 1.5708))
      const hourLong = sqrt(hands.hourX * hands.hourX + hands.hourY * hands.hourY) + 0.001
      const minuteLong = sqrt(hands.minuteX * hands.minuteX + hands.minuteY * hands.minuteY) + 0.001
      white = min(white, min(line(kx, ky, 0, 0, 3 * hands.hourX / hourLong, 3 * hands.hourY / hourLong), line(kx, ky, 0, 0, 4.7 * hands.minuteX / minuteLong, 4.7 * hands.minuteY / minuteLong)))
      orange = min(orange, hand(floor(time) * 0.10472, 5.4) * 1.2)
    }
    // The shelf: a board on two brackets, books standing along it, and a plant at the end.
    if (y > 54 && y < 72) {
      white = min(white, abs(lx) < 14.5 ? abs(y - 57) : 99)
      white = min(white, min(line(abs(lx), y, 11, 57, 11, 54.6), line(abs(lx), y, 11, 54.6, 13, 57)))
      const book = floor((lx + 13) / 2.3)
      if (book > -0.5 && book < 7.5) {
        const pick = hash(book, 11)
        const tall = 6 + 4.2 * pick
        const spine = max(abs(lx + 13 - (book + 0.5) * 2.3) - 0.95, abs(y - 57.3 - tall * 0.5) - tall * 0.5)
        white = min(white, abs(spine))
        orangeFill = max(orangeFill, spine < -0.2 && pick > 0.62 ? 0.75 : 0)
        goldFill = max(goldFill, spine < -0.2 && pick < 0.22 ? 0.7 : 0)
        white = min(white, spine < -0.2 ? abs(y - 59.2) * 1.4 : 99)
      }
      const leaf = 0.5 * sin(time * 0.8)
      white = min(white, abs(max(abs(lx - 10.6) - 1.6 + (60.4 - y) * 0.2, abs(y - 58.8) - 1.6)))
      sky = min(sky, min(stroke(leftX + 10.6, 60.4, leftX + 8.2 + leaf, 65.6), min(stroke(leftX + 10.6, 60.4, leftX + 10.9 + leaf, 67.4), stroke(leftX + 10.6, 60.4, leftX + 13.4 + leaf, 65))))
    }
    // The light bulb: glass, a screw cap, and rays that come and go.
    const bx = lx - 4.5
    const by = y - 40
    if (abs(bx) < 8 && abs(by) < 9) {
      const lit = 0.5 + 0.5 * sin(time * 1.6)
      const glass = sqrt(bx * bx + by * by) - 3.2
      gold = min(gold, by > -2.6 ? abs(glass) : 99)
      goldFill = max(goldFill, glass < -0.3 && by > -2.4 ? 0.35 + 0.5 * lit : 0)
      white = min(white, abs(max(abs(bx) - 1.5, abs(by + 3.9) - 1.3)))
      const a = max(abs(bx), abs(by))
      const b = min(abs(bx), abs(by))
      const along = clamp((a + b) * 0.7071, 4.6, 5.6 + lit)
      gold = min(gold, by > -1 ? min(sqrt(max(max(4.6 - a, a - 5.6 - lit), 0) * max(max(4.6 - a, a - 5.6 - lit), 0) + b * b), sqrt((a - along * 0.7071) * (a - along * 0.7071) + (b - along * 0.7071) * (b - along * 0.7071))) : 99)
      glow = glow + clamp(1 - (bx * bx + by * by) / 40, 0, 1) * (0.1 + 0.16 * lit)
    }
    // The basket, and three balls of paper that missed it.
    if (y < 25) {
      white = min(white, abs(max(abs(lx + 6) - 3.2 - (y - 12) * 0.12, abs(y - 16.4) - 4.4)))
      white = min(white, abs(lx + 6) < 3.4 + (y - 12) * 0.12 && y > 12.4 && y < 20.4 ? abs(fract((lx + y) / 1.7) - 0.5) * 1.7 * 1.3 : 99)
      white = min(white, min(abs(round(leftX + 1.2, 13.3, 1.3)), min(abs(round(leftX + 4.6, 13, 1)), abs(round(leftX - 5.2, 22, 1.2)))))
    }
  }

  // The floor, and small stars here and there that grow and shrink.
  white = min(white, abs(y - 12) * 1.1)
  const cell = 26
  const sc = floor(x / cell)
  const sr = floor(y / cell)
  const sp = hash(sc + 5, sr + 2)
  if (sp > 0.55 && y > 14 && abs(lx) > 16 && (abs(cx) > 23 || y > 93)) {
    const dx = abs(x - (sc + 0.25 + 0.5 * fract(sp * 13.7)) * cell)
    const dy = abs(y - (sr + 0.25 + 0.5 * fract(sp * 47.3)) * cell)
    const arm = 0.9 + 0.7 * sin(time * (0.8 + sp) + sp * 40)
    const plus = min(sqrt(max(dx - arm, 0) * max(dx - arm, 0) + dy * dy), sqrt(dx * dx + max(dy - arm, 0) * max(dy - arm, 0)))
    gold = min(gold, fract(sp * 91.1) > 0.5 ? plus : 99)
    white = min(white, fract(sp * 91.1) > 0.5 ? 99 : plus)
  }

  // The paper: dark, warm, a little lighter in the middle, with a tooth to it.
  const tooth = hash(floor(p.point.x / 1.5), floor(p.point.y / 1.5))
  const edgeX = p.point.x / size.x - 0.5
  const edgeY = p.point.y / size.y - 0.5
  const fibre = 0.5 + 0.5 * sin(rawX * 0.05 + 2.2 * sin(rawY * 0.04 + 1) + 1.5 * sin(rawX * 0.017))
  const sheet = (1 + 0.3 * fibre + 0.35 * (tooth - 0.5)) * (1 - 0.7 * (edgeX * edgeX + edgeY * edgeY))
  let r = 0.088 * sheet
  let g = 0.078 * sheet
  let b = 0.074 * sheet
  const paint = (pr: number, pg: number, pb: number, cover: number) => {
    r = mix(r, pr, cover)
    g = mix(g, pg, cover)
    b = mix(b, pb, cover)
  }
  // Pencil: a broken stroke with a little dust beside it, and hatched colouring-in.
  const bite = 0.45 + 0.55 * tooth
  const hatch = clamp(1 - abs(fract((x - y * 0.6) / 0.9) - 0.5) * 3.6, 0, 1)
  const pencil = (d: number, cr: number, cg: number, cb: number, fill: number) => {
    const mark = max(clamp(1.3 - d / 0.3, 0, 1) * bite, fill * (0.35 + 0.65 * hatch) * bite * 0.85)
    paint(cr, cg, cb, clamp(mark + 0.08 * clamp(1 - d / 1.5, 0, 1), 0, 1))
  }
  pencil(orange, 0.93, 0.5, 0.35, orangeFill)
  pencil(gold, 0.98, 0.84, 0.42, goldFill)
  pencil(sky, 0.55, 0.82, 0.86, 0)
  pencil(white, 0.94, 0.93, 0.9, 0)
  return vec4(clamp(r + glow, 0, 1), clamp(g + glow * 0.7, 0, 1), clamp(b + glow * 0.3, 0, 1), 1)
})

export default shader({ fps: 30, passes: [page] })
