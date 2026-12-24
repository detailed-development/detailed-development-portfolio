import { seededRandom } from './seededRandom.js'

const { sin, cos, exp, pow, sqrt, min, max, ceil, floor, PI } = Math
const TAU = PI * 2
const WIDTH = 800
const HEIGHT = 1000
const SAMPLE_COUNT = 800
const curve = Array.from({ length: SAMPLE_COUNT }, (_, index) => {
  const t = index * TAU / SAMPLE_COUNT
  return [68 * (sin(t) + 2 * sin(2 * t)), 68 * (cos(t) - 2 * cos(2 * t)), -80 * sin(3 * t), 5 * t]
})

function makeCanvas(width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function createBackdrop() {
  const random = seededRandom(7941)
  const canvas = makeCanvas(WIDTH, HEIGHT)
  const ctx = canvas.getContext('2d', { alpha: false })
  const gradient = ctx.createRadialGradient(392, 500, 8, 390, 480, 542)
  const colors = ['#556868', '#304546', '#1b2526', '#10171a', '#06090c']
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color))
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  const noise = ctx.getImageData(0, 0, WIDTH, HEIGHT)
  for (let i = 0; i < noise.data.length; i += 4) {
    const value = 12 * (random() - 0.5)
    noise.data[i] += value
    noise.data[i + 1] += value
    noise.data[i + 2] += value
  }
  ctx.putImageData(noise, 0, 0)

  ctx.strokeStyle = '#c1e7db44'
  ctx.lineWidth = 1.2
  ctx.save()
  ctx.translate(400, 512)
  for (const radius of [246, 286, 326]) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, TAU)
    ctx.stroke()
  }
  ctx.beginPath()
  for (let i = 0; i < 120; i++) {
    const angle = i * TAU / 120
    const length = i % 10 ? 304 : 318
    ctx.moveTo(299 * cos(angle), 299 * sin(angle))
    ctx.lineTo(length * cos(angle), length * sin(angle))
  }
  ctx.stroke()
  ctx.restore()

  ctx.fillStyle = '#eff3ec'
  for (const x of [51, 749]) {
    for (const y of [46, 860]) {
      ctx.fillRect(x - 10, y - 1, 20, 2)
      ctx.fillRect(x - 1, y - 10, 2, 20)
    }
  }
  ctx.fillStyle = '#d9e8e359'
  for (let i = 0; i < 290; i++) {
    const size = random() * 3
    ctx.fillRect(random() * WIDTH, 180 + random() * 650, size, size)
  }
  return canvas
}

function createChrome(size) {
  const canvas = makeCanvas(size, size)
  const ctx = canvas.getContext('2d')
  const image = ctx.createImageData(size, size)
  const pixels = image.data
  const depth = new Float32Array(size * size)
  const scale = size / 576
  const center = size / 2

  function slope(index, step) {
    return ((depth[index - step] - depth[index + step]) * 5
      + (depth[index - step * 2] - depth[index + step * 2]) * 4
      + depth[index - step * 3] - depth[index + step * 3]) / 32
  }

  function render(angle, pulse, accent) {
    depth.fill(-1000)
    pixels.fill(0)
    const red = parseInt(accent.slice(1, 3), 16)
    const green = parseInt(accent.slice(3, 5), 16)
    const blue = parseInt(accent.slice(5, 7), 16)
    const darkest = min(red, green, blue)
    const range = max(1, max(red, green, blue) - darkest)
    const tintRed = (red - darkest) / range
    const tintGreen = (green - darkest) / range
    const tintBlue = (blue - darkest) / range
    const pitch = 0.3 + 0.26 * sin(angle)
    const roll = 0.45 + 0.46 * sin(angle - 0.16)
    const yawCos = cos(angle)
    const yawSin = sin(angle)
    const pitchCos = cos(pitch)
    const pitchSin = sin(pitch)
    const rollCos = cos(roll)
    const rollSin = sin(roll)

    // Project overlapping spheres along the trefoil and keep the nearest surface.
    for (const [curveX, curveY, curveZ, radiusPhase] of curve) {
      const turnedX = yawCos * curveX + yawSin * curveZ
      const turnedZ = -yawSin * curveX + yawCos * curveZ
      const tiltedY = pitchCos * curveY - pitchSin * turnedZ
      const x = center + scale * (rollCos * turnedX - rollSin * tiltedY)
      const y = center + scale * (rollSin * turnedX + rollCos * tiltedY)
      const z = scale * (pitchSin * curveY + pitchCos * turnedZ)
      const radius = scale * (48 + 9 * cos(radiusPhase + angle * 2) + pulse * 3)
      const radiusSquared = radius * radius
      const lastRow = min(size - 1, floor(y + radius))
      for (let row = max(0, ceil(y - radius)); row <= lastRow; row++) {
        const dy = row - y
        const slice = radiusSquared - dy * dy
        const halfWidth = sqrt(slice)
        const end = min(size - 1, floor(x + halfWidth))
        const rowOffset = row * size
        for (let column = max(0, ceil(x - halfWidth)); column <= end; column++) {
          const index = rowOffset + column
          const dx = column - x
          const heightSquared = slice - dx * dx
          const previousHeight = depth[index] - z
          // Overlapping spheres mostly sit behind the surface already in the buffer.
          if (previousHeight > 0 && previousHeight * previousHeight >= heightSquared) continue
          depth[index] = z + sqrt(max(0, heightSquared))
        }
      }
    }

    // Estimate surface normals from the depth buffer and reflect bands of white and tinted light.
    for (let y = 3; y < size - 3; y++) {
      for (let x = 3; x < size - 3; x++) {
        const index = y * size + x
        const z = depth[index]
        if (z < -900) continue

        const dx = slope(index, 1)
        const dy = slope(index, size)
        const normalZ = 1 / sqrt(dx * dx + dy * dy + 1)
        const reflectX = dx * normalZ * normalZ * 2
        const reflectY = dy * normalZ * normalZ * 2
        const reflectZ = normalZ * normalZ * 2 - 1
        const reflection = reflectY + 0.28 * reflectX + 0.12 * sin(8 * reflectX + reflectZ * 3 + angle)
          + 0.16 * reflectZ
        const bands = 0.5 + 0.5 * cos(13 * reflection + 2.8 * sin(reflectX * 3) + angle)
        const rim = pow(1 - normalZ, 2.5)
        const bandsSquared = bands * bands
        const bandsFourth = bandsSquared * bandsSquared
        const shine = bandsFourth * bandsFourth * bands * 0.74 + bandsSquared * 0.27
        const sheen = exp(-25 * (reflection + 0.54) ** 2) * 0.7 + exp(-100 * (reflectX + 0.6) ** 2) * 0.35
        const light = 14 + 219 * (shine + sheen) + rim * 158 + 19 * (1 - reflectY)
        const tint = exp(-25 * (reflection - 0.45) ** 2) + 0.63 * exp(-49 * (reflectX - 0.62) ** 2)
        const weight = min(1, max(0.31, 0.82 + z / scale * 0.0016))
        const pixel = index * 4
        const shaded = light * (1 - tint * 0.32)
        const reflected = tint * (light * 0.32 + 146)
        pixels[pixel] = weight * (shaded * 0.95 + reflected * tintRed)
        pixels[pixel + 1] = weight * (shaded + reflected * tintGreen)
        pixels[pixel + 2] = weight * (shaded * 1.04 + reflected * tintBlue)
        pixels[pixel + 3] = 255
      }
    }
    ctx.putImageData(image, 0, 0)
  }

  return { canvas, render }
}

export function createFlyer(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) return null
  const backdrop = createBackdrop()
  // Render fewer sculpture pixels for small displays while keeping the type crisp.
  const resolution = min(512, max(288, Math.round(canvas.clientWidth * 1.25)))
  const chrome = createChrome(resolution)
  let lastProgress
  let lastAccent

  function letter(text, x, y, size, weight, width, color, spacing, align = 'center') {
    ctx.fillStyle = color
    ctx.textAlign = align
    ctx.font = `${weight} ${size}px Inter, Arial, sans-serif`
    ctx.letterSpacing = `${spacing}px`
    ctx.fillText(text, x, y, width)
  }

  return function draw({ eventName, date, venue, accent }, progress = 0) {
    const pulse = progress > 0 && progress < 1 ? pow(1 - (progress * 12 % 1), 4) : 0
    if (progress !== lastProgress || accent !== lastAccent) chrome.render(0.16 + TAU * progress, pulse, accent)
    lastProgress = progress
    lastAccent = accent

    ctx.drawImage(backdrop, 0, 0)
    const size = 672 + pulse * 13
    ctx.drawImage(chrome.canvas, 400 - size / 2, 506 - size / 2, size, size)
    letter('S O U N D    S E R I E S', 400, 54, 20, 600, 635, accent, 2.5)
    const title = eventName.trim().toUpperCase() || 'EVENT NAME'
    ctx.font = '855 136px Inter, Arial, sans-serif'
    ctx.letterSpacing = '-8px'
    // Split longer titles at a space near the midpoint.
    const titleWidth = ctx.measureText(title).width
    if (titleWidth > 1200 && title.includes(' ')) {
      const middle = title.length / 2
      const split = title.lastIndexOf(' ', middle)
      const next = title.indexOf(' ', middle)
      const cut = split < 0 || (next > 0 && next - middle < middle - split) ? next : split
      letter(title.slice(0, cut), 400, 116, 64, 830, 730, '#f5f8f4', -3)
      letter(title.slice(cut + 1), 400, 178, 64, 830, 730, '#f5f8f4', -3)
    } else {
      const fontSize = min(116, max(54, 136 * 838 / titleWidth))
      letter(title, 400, 130 + fontSize * 0.37, fontSize, 820, 694, '#f5f8f4', -fontSize * 0.053)
    }
    ctx.fillStyle = accent
    for (let i = 0; i < 86; i++) {
      const height = 6 + 34 * pow(sin(i * 0.16 + progress * TAU * 3), 4)
        * (0.4 + 0.6 * cos(i * 0.37 + progress * TAU * 6) ** 2) + pulse * 12
      ctx.fillRect(145 + i * 6, 860 - height * 0.5, 3, height)
    }
    letter(date.trim().toUpperCase() || 'DATE', 49, 934, 40, 660, 318, '#f4f6f5', -1.8, 'left')
    letter(venue.trim().toUpperCase() || 'VENUE', 751, 934, 40, 660, 354, accent, -1.8, 'right')
  }
}
