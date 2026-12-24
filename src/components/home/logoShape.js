import { logoPath } from '../LogoSvg'

// Half the width of the square the logo sits in, where the logo's half-height is 1.
export const EXTENT = 1.3

const SIZE = 512
const FAR = 1e20
const PATH_CENTER_X = 133.5
const PATH_CENTER_Y = 127.5
const PATH_HALF_HEIGHT = 92.5
const UNITS_PER_PIXEL = (2 * EXTENT) / SIZE
const PIXELS_PER_PATH_UNIT = 1 / (UNITS_PER_PIXEL * PATH_HALF_HEIGHT)

// Felzenszwalb and Huttenlocher's squared distance transform along one row or column.
function transformLine(grid, offset, stride, line, hull, bounds) {
  for (let i = 0; i < SIZE; i++) line[i] = grid[offset + i * stride]

  let last = 0
  hull[0] = 0
  bounds[0] = -FAR
  bounds[1] = FAR
  for (let i = 1; i < SIZE; i++) {
    let crossing
    do {
      const vertex = hull[last]
      crossing = (line[i] - line[vertex] + i * i - vertex * vertex) / (i - vertex) / 2
    } while (crossing <= bounds[last] && --last > -1)
    last++
    hull[last] = i
    bounds[last] = crossing
    bounds[last + 1] = FAR
  }

  for (let i = 0, k = 0; i < SIZE; i++) {
    while (bounds[k + 1] < i) k++
    const distance = i - hull[k]
    grid[offset + i * stride] = line[hull[k]] + distance * distance
  }
}

function transform(grid) {
  const line = new Float64Array(SIZE)
  const hull = new Uint16Array(SIZE)
  const bounds = new Float64Array(SIZE + 1)
  for (let x = 0; x < SIZE; x++) transformLine(grid, x, SIZE, line, hull, bounds)
  for (let y = 0; y < SIZE; y++) transformLine(grid, y * SIZE, 1, line, hull, bounds)
}

// Averaging neighbors hides the pixel steps that would otherwise show up in reflections.
function soften(values) {
  const { length } = values
  const source = new Float64Array(length)
  for (const stride of [1, SIZE, 1, SIZE, 1, SIZE, 1, SIZE, 1, SIZE, 1, SIZE]) {
    source.set(values)
    for (let i = 2 * stride; i < length - 2 * stride; i++) {
      values[i] = (source[i - 2 * stride] + source[i + 2 * stride]
        + 4 * (source[i - stride] + source[i + stride]) + 6 * source[i]) / 16
    }
  }
  return values
}

// Signed distance to an outline: negative inside it, positive outside.
function measureOutline(ctx, path) {
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, SIZE, SIZE)
  ctx.translate(SIZE / 2, SIZE / 2)
  ctx.scale(PIXELS_PER_PATH_UNIT, PIXELS_PER_PATH_UNIT)
  ctx.translate(-PATH_CENTER_X, -PATH_CENTER_Y)
  ctx.fill(new Path2D(path), 'evenodd')
  const { data } = ctx.getImageData(0, 0, SIZE, SIZE)

  const outside = new Float64Array(SIZE * SIZE)
  const inside = new Float64Array(SIZE * SIZE)
  for (let i = 0; i < outside.length; i++) {
    const coverage = data[i * 4 + 3] / 255
    const edge = 0.5 - coverage
    outside[i] = coverage === 1 ? 0 : coverage === 0 ? FAR : Math.max(0, edge) ** 2
    inside[i] = coverage === 1 ? FAR : coverage === 0 ? 0 : Math.max(0, -edge) ** 2
  }
  transform(outside)
  transform(inside)
  return soften(outside.map((value, i) => (Math.sqrt(value) - Math.sqrt(inside[i])) * UNITS_PER_PIXEL))
}

// Two distances per pixel: to the letters themselves, and to the outer D with its cut-outs filled in.
export function createLogoShape() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = SIZE
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  const letters = measureOutline(ctx, logoPath)
  const outerEdge = measureOutline(ctx, logoPath.slice(0, logoPath.indexOf('Z') + 1))
  const distances = new Float32Array(SIZE * SIZE * 2)
  for (let i = 0; i < letters.length; i++) {
    distances[i * 2] = letters[i]
    distances[i * 2 + 1] = outerEdge[i]
  }
  return { size: SIZE, distances }
}
