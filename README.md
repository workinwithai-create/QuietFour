# QuietFour

Four-bar quiet desk for bedroom producers and AI-music finishers.

Generators dump full energy into the next section.
Session players write four live bars of deliberate quiet — hats off, bass pedal, one chair, half pocket — so the hook can slam.

Live samples only — FluidR3 acoustic grand, upright bass, nylon guitar, trumpet, violin, and acoustic kit from the PreEight sample CDN pinned to commit `d58301e4a494555f411a2afbc448b724136eee76`.
No oscillators.
Audio never leaves the tab.

## Distinct from yesterday and the rest of the line

| Tool | Job |
| --- | --- |
| TagFour | Four-bar last-line tag |
| LiftTwo | Two-bar pre-hook lift |
| ModEight | Last-chorus key change |
| PreEight | Eight-bar pre-chorus |
| AfterHook | Eight bars after the hook |
| EndEight | Last eight bars |
| LastHook | Money chorus |
| SpaceFour / BreakFour / AirFour | Space or air for slam |
| MuteEight | Subtraction for drop |
| **QuietFour** | Four bars of deliberate quiet so the next section can slam |

Yesterday's nearby ships cover tags, lifts, space, and breaks.
QuietFour is the intentional hush that makes the return land.

## Form

1–8 pocket · 9–12 quiet

## Play

- A · Pocket loop
- B · Pocket + quiet
- 8 · Quiet only

## Pricing

Free. (One-time $19 planned for gated build; currently free with full exports.)

## Stack

Static HTML/CSS/JS.
Deploy on Vercel team `release-forge`.
Live: https://quietfour.vercel.app

## License

MIT.
workinwithai-create.

## Acceptance notes

Lookahead scheduler on audio clock.
Live mutable state.
Exports: OfflineAudioContext, exact grid length, folded tail, 48 kHz 24-bit stereo WAV, first downbeat at sample 0, peak ≤ -1 dBFS.
MIDI multi-track (tempo + chairs).
Samples pinned to SHA.
No @main.
User BPM/key persist in localStorage.
