// A soft two-note notification tone, made with the Web Audio API (no sound file).
// Browsers only allow sound after the person has clicked or typed on the page once,
// so the audio is unlocked on the first click/key press and is ready from then on.

let ctx: AudioContext | null = null

function unlock() {
  try {
    ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    if (ctx.state === 'suspended') void ctx.resume()
  } catch {
    /* no audio on this device */
  }
}
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'touchstart'] as const) window.addEventListener(ev, unlock, { passive: true })
}

let last = 0
export function playChime() {
  const now = Date.now()
  if (now - last < 1500) return // several notices at once → one tone
  last = now
  try {
    unlock()
    if (!ctx || ctx.state !== 'running') return
    const t0 = ctx.currentTime + 0.02
    const notes: [number, number][] = [
      [880, 0], // A5
      [1318.5, 0.16], // E6
    ]
    for (const [freq, at] of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.value = freq
      gain.gain.setValueAtTime(0, t0 + at)
      gain.gain.linearRampToValueAtTime(0.07, t0 + at + 0.015) // gentle, quiet
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + at + 0.45)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t0 + at)
      osc.stop(t0 + at + 0.5)
    }
  } catch {
    /* ignore */
  }
}
