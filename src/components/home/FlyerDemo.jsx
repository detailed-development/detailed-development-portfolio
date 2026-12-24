import { useEffect, useEffectEvent, useRef, useState } from 'react'
import HomeIcon from './HomeIcon'
import { createFlyerAudio } from './flyerAudio'
import './Flyer.css'

const MOTION_QUERY = '(prefers-reduced-motion: reduce)'
const PREVIEW_MS = 6000
const SEEK_STEP = 100
const FRAME_INTERVAL = 1000 / 30 - 1

const fields = [
  { name: 'eventName', label: 'Event name', maxLength: 22 },
  { name: 'date', label: 'Date', maxLength: 18 },
  { name: 'venue', label: 'Venue', maxLength: 22 },
]
const accents = [
  { name: 'Lime', color: '#bafe7b' },
  { name: 'Blue', color: '#75ccff' },
  { name: 'Gold', color: '#ffd479' },
  { name: 'Coral', color: '#ff9d8b' },
]
const playLabels = {
  idle: 'Play preview',
  playing: 'Pause',
  paused: 'Resume',
  ended: 'Replay',
}

export default function FlyerDemo({ details, example, onChange }) {
  const preview = useRef(null)
  const canvas = useRef(null)
  const renderer = useRef(null)
  const audio = useRef(null)
  const frame = useRef(0)
  const start = useRef(null)
  const position = useRef(0)
  const [renderStatus, setRenderStatus] = useState('loading')
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia(MOTION_QUERY).matches)
  const [alternate, setAlternate] = useState(false)
  const [playback, setPlayback] = useState('idle')
  const [elapsed, setElapsed] = useState(0)
  const [sound, setSound] = useState(false)
  const [soundError, setSoundError] = useState(false)

  function stopPlayback(status) {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    start.current = null
    audio.current?.stop()
    setPlayback(status)
  }

  function showFrame(ms) {
    position.current = ms
    renderer.current?.(details, ms / PREVIEW_MS)
    setElapsed(Math.floor(ms / SEEK_STEP) * SEEK_STEP)
  }

  const repaint = useEffectEvent(() => {
    if (!document.hidden && start.current === null) {
      renderer.current?.(details, position.current / PREVIEW_MS)
    }
  })

  const pauseOffscreen = useEffectEvent(() => {
    if (start.current !== null) stopPlayback('paused')
  })

  const updateMotion = useEffectEvent((matches) => {
    stopPlayback('idle')
    setAlternate(false)
    setReducedMotion(matches)
    if (matches) {
      setSound(false)
      setSoundError(false)
      audio.current?.dispose()
      audio.current = null
    }
    showFrame(0)
  })

  useEffect(() => {
    const target = canvas.current
    const motion = window.matchMedia(MOTION_QUERY)
    let disposed = false

    // Load the renderer when the dialog opens, even if the poster is still below its fold.
    const preload = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      preload.disconnect()
      import('./drawFlyer.js').then(({ createFlyer }) => {
        if (disposed) return
        renderer.current = createFlyer(target)
        repaint()
        setRenderStatus(renderer.current ? 'ready' : 'unavailable')
        document.fonts?.ready.then(() => {
          if (!disposed) repaint()
        })
      }).catch(() => {
        if (!disposed) setRenderStatus('unavailable')
      })
    }, { rootMargin: '300px' })

    const intersection = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) pauseOffscreen()
    })

    function onVisibilityChange() {
      if (document.hidden) pauseOffscreen()
      else repaint()
    }

    function onMotionChange(event) {
      updateMotion(event.matches)
    }

    preload.observe(target.closest('dialog') ?? target)
    intersection.observe(target)
    document.addEventListener('visibilitychange', onVisibilityChange)
    motion.addEventListener('change', onMotionChange)
    return () => {
      disposed = true
      preload.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange', onVisibilityChange)
      motion.removeEventListener('change', onMotionChange)
      cancelAnimationFrame(frame.current)
      frame.current = 0
      start.current = null
      renderer.current = null
      const player = audio.current
      audio.current = null
      player?.dispose()
    }
  }, [])

  function updateDetails(next) {
    if (start.current !== null) stopPlayback('paused')
    onChange(next)
    renderer.current?.(next, position.current / PREVIEW_MS)
  }

  function changeField(event) {
    const { name, value } = event.target
    updateDetails({ ...details, [name]: value })
  }

  function handleSoundError(player) {
    if (audio.current !== player) return
    player.dispose()
    audio.current = null
    setSound(false)
    setSoundError(true)
  }

  function startSound(player) {
    player.play(() => (performance.now() - start.current) / 1000)
      .catch(() => handleSoundError(player))
  }

  function toggleSound() {
    if (sound) {
      const player = audio.current
      audio.current = null
      player?.dispose()
      setSound(false)
      return
    }

    try {
      audio.current ??= createFlyerAudio()
    } catch {
      setSoundError(true)
      return
    }
    if (!audio.current) {
      setSoundError(true)
      return
    }
    const player = audio.current
    setSound(true)
    setSoundError(false)
    if (start.current !== null) startSound(player)
    else player.resume().catch(() => handleSoundError(player))
  }

  function seek(event) {
    const ms = event.target.valueAsNumber
    stopPlayback(ms === PREVIEW_MS ? 'ended' : 'paused')
    showFrame(ms)
  }

  function togglePlayback() {
    if (!renderer.current) return
    if (start.current !== null) {
      stopPlayback('paused')
      return
    }

    if (window.matchMedia('(max-width: 720px)').matches) {
      preview.current.scrollIntoView({ behavior: 'instant', block: 'nearest' })
    }
    if (reducedMotion) {
      showFrame(alternate ? 0 : PREVIEW_MS * 0.113)
      setAlternate(!alternate)
      return
    }

    if (position.current === PREVIEW_MS) showFrame(0)
    start.current = performance.now() - position.current
    setPlayback('playing')
    if (sound && audio.current) startSound(audio.current)
    let lastFrame = -Infinity

    function animate(now) {
      const ms = Math.max(0, now - start.current)
      if (ms >= PREVIEW_MS) {
        showFrame(PREVIEW_MS)
        stopPlayback('ended')
        return
      }
      if (now - lastFrame >= FRAME_INTERVAL) {
        showFrame(ms)
        lastFrame = now
      }
      frame.current = requestAnimationFrame(animate)
    }

    frame.current = requestAnimationFrame(animate)
  }

  const ready = renderStatus === 'ready'
  const isCustomized = fields.some(({ name }) => details[name] !== example[name]) || details.accent !== example.accent
  const playLabel = reducedMotion ? (alternate ? 'Change still' : 'Preview still') : playLabels[playback]
  const description = fields.map(({ name }) => details[name].trim()).filter(Boolean)

  return (
    <>
      <div className="flyer-copy">
        <h2 id="flyer-title">Make a sample flyer</h2>
        <p>Change the event details or color, then press play. Nothing you type leaves this page.</p>
        <form className="flyer-form" onSubmit={(event) => event.preventDefault()}>
          <div className="flyer-fields">
            {fields.map(({ name, label, maxLength }) => (
              <label key={name}>
                {label}
                <input name={name} value={details[name]} maxLength={maxLength} autoComplete="off" onChange={changeField} />
              </label>
            ))}
          </div>
          <div className="flyer-edit-actions">
            <fieldset className="flyer-accents">
              <legend>Accent color</legend>
              <div className="flyer-swatches">
                {accents.map(({ name, color }) => (
                  <label key={name} title={name} style={{ '--flyer-swatch': color }}>
                    <input
                      type="radio"
                      name="flyer-accent"
                      value={color}
                      aria-label={name}
                      checked={details.accent === color}
                      onChange={() => updateDetails({ ...details, accent: color })}
                    />
                    <span aria-hidden="true" />
                  </label>
                ))}
              </div>
            </fieldset>
            <button type="button" className="flyer-reset" aria-label="Reset to example" disabled={!isCustomized} onClick={() => updateDetails(example)}>
              <HomeIcon name="reset" /> Reset
            </button>
          </div>
        </form>
        <div className="flyer-actions">
          <button type="button" className="home-action flyer-play" disabled={!ready} onClick={togglePlayback}>
            <HomeIcon name={playback === 'playing' && !reducedMotion ? 'pause' : 'play'} /> {playLabel}
          </button>
          {!reducedMotion && (
            <button
              type="button"
              className="flyer-sound"
              aria-pressed={sound}
              disabled={!ready}
              onClick={toggleSound}
            >
              <HomeIcon name={sound ? 'sound' : 'muted'} /> Sound {sound ? 'on' : 'off'}
            </button>
          )}
        </div>
        {!reducedMotion && (
          <div className="flyer-timeline">
            <input
              type="range"
              aria-label="Seek flyer preview"
              aria-valuetext={`${(elapsed / 1000).toFixed(1)} of 6 seconds`}
              min="0"
              max={PREVIEW_MS}
              step={SEEK_STEP}
              style={{ '--flyer-progress': `${(elapsed / PREVIEW_MS) * 100}%` }}
              value={elapsed}
              disabled={!ready}
              onChange={seek}
            />
            <span aria-hidden="true">{(elapsed / 1000).toFixed(1)}s / 6.0s</span>
          </div>
        )}
        {soundError && <p className="flyer-status" role="status">Sound is unavailable in this browser.</p>}
      </div>
      <div className="flyer-preview" ref={preview}>
        <figure className="flyer-poster" data-ready={ready} style={{ '--flyer-accent': details.accent }}>
          <canvas
            ref={canvas}
            width="800"
            height="1000"
            role="img"
            aria-label={description.length ? `Sample flyer for ${description.join(', ')}` : 'Sample motion flyer'}
          />
          {renderStatus === 'unavailable' && <figcaption role="status">The flyer preview couldn’t load.</figcaption>}
        </figure>
      </div>
    </>
  )
}
