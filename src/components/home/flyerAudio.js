const NOTES = [330, 494, 440, 660, 330, 494]
const ATTACK = 0.009
const RELEASE = 0.22
const FLOOR = 0.0001

export function createFlyerAudio() {
  const Audio = window.AudioContext ?? window.webkitAudioContext
  if (!Audio) return null
  const context = new Audio()
  const volume = context.createGain()
  volume.gain.value = 0.21
  volume.connect(context.destination)
  const notes = new Set()
  let playback = 0

  function stop() {
    playback++
    for (const note of notes) note.stop()
    notes.clear()
  }

  async function play(elapsed) {
    stop()
    const currentPlayback = playback
    await context.resume()
    if (playback !== currentPlayback || context.state !== 'running') return

    const now = context.currentTime
    const offset = elapsed()
    for (let i = 0; i < 24; i++) {
      const delay = i * 0.25 - offset
      const age = Math.max(0, -delay)
      if (age >= RELEASE) continue

      const when = now + Math.max(0, delay)
      const beat = i % 2 === 0
      const peak = beat ? 0.85 : 0.14
      const oscillator = context.createOscillator()
      const envelope = context.createGain()
      oscillator.type = beat ? 'sine' : 'triangle'
      if (beat) {
        const pitch = 144 * (46 / 144) ** Math.min(1, age / 0.11)
        oscillator.frequency.setValueAtTime(pitch, when)
        if (age < 0.11) oscillator.frequency.exponentialRampToValueAtTime(46, when + 0.11 - age)
      } else {
        oscillator.frequency.setValueAtTime(NOTES[Math.floor(i / 2) % NOTES.length], when)
      }
      const level = age < ATTACK
        ? FLOOR * (peak / FLOOR) ** (age / ATTACK)
        : peak * (FLOOR / peak) ** ((age - ATTACK) / (RELEASE - ATTACK))
      envelope.gain.setValueAtTime(level, when)
      if (age < ATTACK) envelope.gain.exponentialRampToValueAtTime(peak, when + ATTACK - age)
      envelope.gain.exponentialRampToValueAtTime(FLOOR, when + RELEASE - age)
      oscillator.connect(envelope)
      envelope.connect(volume)
      oscillator.onended = () => {
        oscillator.disconnect()
        envelope.disconnect()
        notes.delete(oscillator)
      }
      notes.add(oscillator)
      oscillator.start(when)
      oscillator.stop(when + 0.23 - age)
    }
  }

  return {
    resume: () => context.resume(),
    play,
    stop,
    dispose() {
      stop()
      volume.disconnect()
      context.close().catch(() => {})
    },
  }
}
