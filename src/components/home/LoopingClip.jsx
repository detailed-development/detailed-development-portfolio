import { useEffect, useRef, useState } from 'react'
import HomeIcon from './HomeIcon'

// A silent project clip. It plays while on screen unless the visitor pauses it,
// asks for reduced motion, or is saving data. `startAt` skips a dark opening the first time through.
export default function LoopingClip({ src, poster, width, height, label, startAt = 0 }) {
  const video = useRef(null)
  const wanted = useRef(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const clip = video.current
    wanted.current ??= !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      && !navigator.connection?.saveData
    const intersection = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) clip.pause()
      else if (wanted.current) clip.play().catch(() => { /* The poster and play button stay in place. */ })
    }, { threshold: 0.4 })
    intersection.observe(clip)
    return () => {
      intersection.disconnect()
      clip.pause()
    }
  }, [])

  function toggle() {
    wanted.current = video.current.paused
    if (wanted.current) video.current.play().catch(() => {})
    else video.current.pause()
  }

  return (
    <div className="work-clip">
      <video
        ref={video}
        src={src}
        poster={poster}
        width={width}
        height={height}
        muted
        loop
        playsInline
        preload="none"
        aria-label={label}
        onLoadedMetadata={(event) => { if (startAt) event.currentTarget.currentTime = startAt }}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      <button type="button" aria-label={`${playing ? 'Pause' : 'Play'} ${label}`} onClick={toggle}>
        <HomeIcon name={playing ? 'pause' : 'play'} />
      </button>
    </div>
  )
}
