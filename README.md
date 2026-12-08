# Clawd Sketch Live

A hand-drawn theme for the Claude Code desktop app: Clawd at a laptop, drawn in white and orange pencil on dark sketchbook paper and kept moving live on your graphics card.

![Clawd drawn in orange pencil at a desk behind a laptop, with a terminal window in a thought bubble](assets/preview.gif)

> **Unofficial fan theme.** Clawd is Anthropic's mascot. This theme is not made by, endorsed by, or affiliated with Anthropic.

## What it does

- **Clawd at work.** It sits behind a laptop with its arms on the keys. A thought bubble shows its screen: a terminal where a prompt is typed, an answer comes back line by line, and an orange cursor blinks.
- **Moods.** They follow the work on the screen, in rounds of fifteen seconds.

  | Mood | When | What you see |
  | --- | --- | --- |
  | Busy | while a prompt is typed | arms tapping fast |
  | Watching | while the answer comes in | eyes up at the screen, three dots |
  | Pleased | after the second answer | arched eyes and a heart |
  | Sleepy, thrilled, or grumpy | the rest of the round, one per round in turn | closed eyes and z's, or star eyes with arms up, or slanted brows and a scribble |
  | Startled | when you press | wide eyes, a hop, and a "!" |

- **Your pointer.** Clawd's eyes follow it, and a press sends a ring across the page.
- **The rest of the page.** A wall clock whose hour and minute hands show the real time on your computer, a shelf of books with a plant, a light bulb that glows, a steaming mug, and a paper basket.
- **Hand-drawn look.** Every line is redrawn a few times a second, each time a hair differently, the way hand-drawn animation boils.
- **Sound (optional).** A still room, soft key taps, and a chime. Turn it on with the speaker in the session's title bar.

Use dark mode. With Reduce Motion on, or on a Claude Code from before shaders, a still drawing of the same page shows instead.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install clawd-sketch-live --marketplace claudefoliothemes/clawd-sketch-live
```

From a shell:

```
claude plugin install clawd-sketch-live --marketplace claudefoliothemes/clawd-sketch-live
```

In the desktop app, click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `claudefoliothemes/clawd-sketch-live`, then **Add plugin**. Restart the app if the theme does not show straight away.

To remove it:

```
claude plugin uninstall clawd-sketch-live
```

## What is in it

| File | What it does |
| --- | --- |
| `hooks/register.tsx` | Sets the colors, the sound, and the backdrop |
| `hooks/shader.ts` | Draws the page live on the graphics card |
| `hooks/scene.js` | The still drawing of the same page |
| `hooks/make-colors.js` | Builds the full color set from a few base colors |

The theme runs no commands and makes no network calls. It costs about 4.4 milliseconds a frame on a fast graphics card.

## More themes

This one stands on its own. The ClaudeFolio collection of original themes is at [claudefolio.com/themes](https://claudefolio.com/themes).

## License

The code is MIT licensed. The license covers the code and this drawing of the page; it grants nothing in the Clawd character, which belongs to Anthropic.
