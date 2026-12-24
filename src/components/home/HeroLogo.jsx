import { useEffect, useRef, useState } from 'react'
import GlowingLogo from '../GlowingLogo'

export default function HeroLogo() {
  const canvas = useRef(null)
  const mark = useRef(null)
  const scene = useRef(null)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const stage = canvas.current
    let disposed = false

    function showFallback() {
      if (!disposed) setUnavailable(true)
    }

    import('./logoScene').then(({ createLogoScene }) => {
      if (disposed) return
      scene.current = createLogoScene(stage, mark.current)
      if (!scene.current) showFallback()
    }).catch(showFallback)
    stage.addEventListener('webglcontextlost', showFallback)

    return () => {
      disposed = true
      stage.removeEventListener('webglcontextlost', showFallback)
      scene.current?.dispose()
      scene.current = null
    }
  }, [])

  if (unavailable) return <GlowingLogo />

  return (
    <>
      <canvas className="hero-stage" ref={canvas} width="1" height="1" aria-hidden="true" />
      <button
        type="button"
        className="hero-mark"
        ref={mark}
        aria-label="Spin the Detailed Development logo"
        title="Spin the DD logo"
        onClick={() => scene.current?.spin()}
      />
    </>
  )
}
