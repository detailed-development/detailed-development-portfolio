import { createLogoShape } from './logoShape'
import { beamShader, sceneShader, vertexShader } from './logoShaders'

const { PI, abs, cos, exp, max, min, sin, sqrt } = Math

const REST_TURN = -0.34
const REST_TILT = 0.05
const INTRO_MS = 2600
const SPIN_MS = 1500
const BEAM_SCALE = 1 / 3
const MAX_PIXELS = 2.6e6
const BACKDROP = [5 / 255, 8 / 255, 6 / 255]
const uniformNames = [
  'uShape', 'uBeams', 'uCenter', 'uScale', 'uTurn', 'uLight', 'uPower', 'uSize', 'uBackdrop', 'uSweep',
]

const easeOut = (t) => 1 - (1 - t) ** 4
const easeInOut = (t) => (1 - cos(t * PI)) / 2
const progress = (now, start, duration) => min(1, max(0, (now - start) / duration))

function createProgram(gl, fragmentSource) {
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertexShader], [gl.FRAGMENT_SHADER, fragmentSource]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  const uniforms = Object.fromEntries(uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]))
  return { program, uniforms }
}

function createTexture(gl) {
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  return texture
}

// Column-major rotation: tilt around x after turning around y.
function rotation(turn, tilt) {
  const [cy, sy, cx, sx] = [cos(turn), sin(turn), cos(tilt), sin(tilt)]
  return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]
}

// Draws the DD logo over `canvas`, placed wherever `mark` sits in the layout.
// Returns null when the browser can't run it, so the caller can show the SVG logo.
export function createLogoScene(canvas, mark) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false })
  if (!gl) return null
  const beamPass = createProgram(gl, beamShader)
  const scenePass = createProgram(gl, sceneShader)
  const shape = createLogoShape()
  if (!beamPass || !scenePass || !shape) return null

  const shapeTexture = createTexture(gl)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, shape.size, shape.size, 0, gl.RG, gl.FLOAT, shape.distances)
  const beamTexture = createTexture(gl)
  const beamTarget = gl.createFramebuffer()
  gl.bindVertexArray(gl.createVertexArray())

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const layout = { width: 0, height: 0, beamWidth: 0, beamHeight: 0, x: 0, y: 0, scale: 1 }
  const pointer = { x: 0, y: 0 }
  const eased = { x: 0, y: 0, scroll: 0 }
  const introStart = performance.now()
  let spinStart = -Infinity
  let lastFrame = introStart
  let frame = 0
  let visible = true

  function measure() {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return false
    const ratio = min(window.devicePixelRatio || 1, 2, sqrt(MAX_PIXELS / (clientWidth * clientHeight)))
    const width = Math.round(clientWidth * ratio)
    const height = Math.round(clientHeight * ratio)
    if (layout.width !== width || layout.height !== height) {
      canvas.width = layout.width = width
      canvas.height = layout.height = height
      layout.beamWidth = Math.ceil(clientWidth * BEAM_SCALE)
      layout.beamHeight = Math.ceil(clientHeight * BEAM_SCALE)
      gl.bindTexture(gl.TEXTURE_2D, beamTexture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, layout.beamWidth, layout.beamHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, beamTarget)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, beamTexture, 0)
    }
    const stage = canvas.getBoundingClientRect()
    const box = mark.getBoundingClientRect()
    layout.x = (box.left + box.width / 2 - stage.left) / clientWidth
    layout.y = 1 - (box.top + box.height / 2 - stage.top) / clientHeight
    layout.scale = (box.height * 0.4) / clientHeight
    return true
  }

  function drawPass({ program, uniforms }, target, width, height, pose) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.viewport(0, 0, width, height)
    gl.useProgram(program)
    gl.uniform1i(uniforms.uShape, 0)
    gl.uniform1i(uniforms.uBeams, 1)
    gl.uniform2f(uniforms.uCenter, layout.x * width, layout.y * height)
    gl.uniform1f(uniforms.uScale, layout.scale * height)
    gl.uniform2f(uniforms.uSize, width, height)
    gl.uniformMatrix3fv(uniforms.uTurn, false, pose.turn)
    gl.uniform3fv(uniforms.uLight, pose.light)
    gl.uniform1f(uniforms.uPower, pose.power)
    gl.uniform1f(uniforms.uSweep, pose.sweep)
    gl.uniform3fv(uniforms.uBackdrop, BACKDROP)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function draw(now) {
    if (!layout.width || gl.isContextLost()) return
    const still = reducedMotion.matches
    const intro = still ? 1 : progress(now, introStart, INTRO_MS)
    const spin = still ? 1 : progress(now, spinStart, SPIN_MS)
    const arrival = easeOut(intro)
    const turn = REST_TURN - (1 - arrival) * 1.5 + easeInOut(spin) * 2 * PI
      + eased.x * 0.42 + eased.scroll * 0.7
    const pose = {
      turn: rotation(turn, REST_TILT + eased.y * 0.2 - eased.scroll * 0.16),
      light: [-0.12 - eased.x * 0.55, 0.6 - eased.y * 0.35, -1.05],
      power: easeInOut(min(1, intro * 1.35)),
      sweep: -4.6 + arrival * 2.2 + eased.x * 2.4,
    }

    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, shapeTexture)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, null)
    drawPass(beamPass, beamTarget, layout.beamWidth, layout.beamHeight, pose)
    gl.bindTexture(gl.TEXTURE_2D, beamTexture)
    drawPass(scenePass, null, layout.width, layout.height, pose)
  }

  function follow(now) {
    const step = 1 - exp(-min(64, now - lastFrame) / 170)
    const scroll = min(1, max(0, window.scrollY / max(1, canvas.clientHeight)))
    let moving = false
    for (const [key, target] of [['x', pointer.x], ['y', pointer.y], ['scroll', scroll]]) {
      const gap = target - eased[key]
      if (abs(gap) < 0.0015) eased[key] = target
      else {
        eased[key] += gap * step
        moving = true
      }
    }
    return moving
  }

  function animate(now) {
    frame = 0
    const moving = follow(now)
    lastFrame = now
    draw(now)
    if (moving || now - introStart < INTRO_MS || now - spinStart < SPIN_MS) wake()
  }

  // The logo only animates while something is changing, so an idle page does no work.
  function wake() {
    if (frame || !visible || document.hidden) return
    if (reducedMotion.matches) {
      draw(performance.now())
      return
    }
    frame = requestAnimationFrame(animate)
  }

  function restart() {
    lastFrame = performance.now()
    wake()
  }

  function onPointerMove(event) {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) return
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    pointer.y = (event.clientY / window.innerHeight) * 2 - 1
    if (!frame) restart()
  }

  function onScroll() {
    if (!frame && !reducedMotion.matches) restart()
  }

  function onMotionChange() {
    cancelAnimationFrame(frame)
    frame = 0
    pointer.x = pointer.y = eased.x = eased.y = eased.scroll = 0
    restart()
  }

  const resize = new ResizeObserver(() => {
    if (!measure()) return
    draw(performance.now())
    restart()
  })
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) restart()
  })

  resize.observe(canvas)
  resize.observe(mark)
  intersection.observe(canvas)
  window.addEventListener('pointermove', onPointerMove, { passive: true })
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', restart)
  reducedMotion.addEventListener('change', onMotionChange)

  return {
    spin() {
      const now = performance.now()
      if (reducedMotion.matches || now - spinStart < SPIN_MS) return
      spinStart = now
      restart()
    },
    dispose() {
      cancelAnimationFrame(frame)
      resize.disconnect()
      intersection.disconnect()
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('scroll', onScroll)
      document.removeEventListener('visibilitychange', restart)
      reducedMotion.removeEventListener('change', onMotionChange)
      // Browsers cap live contexts, so free this one when the visitor leaves the page.
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
