import { EXTENT } from './logoShape'

export const vertexShader = `#version 300 es
void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(corner * 2.0 - 1.0, 0.0, 1.0);
}`

const shared = `#version 300 es
precision highp float;
precision highp sampler2D;

uniform sampler2D uShape;
uniform vec2 uCenter;
uniform float uScale;
uniform mat3 uTurn;
uniform vec3 uLight;
uniform float uPower;
out vec4 color;

const float CAMERA = 6.0;
const float DEPTH = 0.17;

vec2 shapes(vec2 p) {
  return texture(uShape, vec2(p.x, -p.y) / ${(2 * EXTENT).toFixed(2)} + 0.5).rg;
}

float shape(vec2 p) {
  return shapes(p).r;
}

float noise(vec2 p) {
  return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715))));
}

vec3 viewRay(vec2 pixel) {
  return normalize(vec3((pixel - uCenter) / uScale, -CAMERA));
}
`

// Light from behind the logo, scattered in the air on either side of it. Drawn small, then scaled up.
export const beamShader = `${shared}
const int STEPS = 88;

// x: light that clears the letters. y: only the light that came through their cut-outs.
vec2 passes(vec3 from, vec3 to, float plane) {
  float a = from.z - plane;
  float b = to.z - plane;
  if (a * b >= 0.0) return vec2(1.0);
  vec2 d = shapes(mix(from.xy, to.xy, a / (a - b)));
  float clear = smoothstep(-0.004, 0.022, d.x);
  return vec2(clear, clear * (1.0 - step(0.0, d.y)));
}

void main() {
  vec3 eye = vec3(0.0, 0.0, CAMERA);
  vec3 ray = viewRay(gl_FragCoord.xy);
  vec3 light = uLight * uTurn;
  float facing = sign((eye * uTurn).z);
  float start = (CAMERA - 3.4) / -ray.z;
  float stride = 5.4 / -ray.z / float(STEPS);
  float front = 0.0;
  float back = 0.0;

  for (int i = 0; i < STEPS; i++) {
    vec3 at = eye + ray * (start + (float(i) + noise(gl_FragCoord.xy)) * stride);
    vec3 local = at * uTurn;
    vec3 away = at - uLight;
    float reach = dot(away, away);
    vec2 open = passes(local, light, DEPTH) * passes(local, light, -DEPTH);
    if (local.z * facing > DEPTH) front += (open.y + open.x * 0.05) * exp(-0.055 * reach) / (0.75 + reach * 0.17);
    else back += open.x * exp(-0.8 * reach) / (0.3 + reach);
  }

  color = vec4(sqrt(vec2(front, back) * stride * 0.5), 0.0, 1.0);
}`

export const sceneShader = `${shared}
uniform sampler2D uBeams;
uniform vec2 uSize;
uniform vec3 uBackdrop;
uniform float uSweep;

const float BEVEL = 0.034;
const vec3 GREEN = vec3(0.09, 0.80, 0.36);
const vec3 MINT = vec3(0.74, 1.0, 0.86);

float solid(vec3 p) {
  vec2 d = vec2(shape(p.xy), abs(p.z) - DEPTH) + BEVEL;
  return min(max(d.x, d.y), 0.0) + length(max(d, 0.0)) - BEVEL;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.009, -0.009);
  return normalize(
    e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx) +
    e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx)
  );
}

float panel(vec3 from, vec3 dir, vec3 center, vec2 halfSize, float blur) {
  if (dir.z < 0.0001) return 0.0;
  float t = (center.z - from.z) / dir.z;
  vec2 d = abs(from.xy + dir.xy * t - center.xy) - halfSize;
  return (1.0 - smoothstep(-blur, blur, d.x)) * (1.0 - smoothstep(-blur, blur, d.y));
}

// A dark studio with a broad overhead panel and a narrow light that slides across the metal.
vec3 studio(vec3 from, vec3 dir) {
  vec3 light = mix(vec3(0.27, 0.34, 0.31), vec3(0.72, 0.76, 0.745), smoothstep(-0.75, 0.6, dir.y));
  light += vec3(0.52, 0.54, 0.53) * panel(from, dir, vec3(-3.2, 2.0, 4.6), vec2(3.0, 2.3), 2.2);
  light += vec3(1.0) * panel(from, dir, vec3(uSweep, 0.0, 4.2), vec2(0.16, 5.0), 0.34);
  light += GREEN * 0.5 * panel(from, dir, vec3(3.6, -2.4, 3.6), vec2(1.6, 2.2), 1.4);
  return light;
}

// Averages the 3x3 pattern the beam pass uses to spread its samples.
vec2 beamsAt(vec2 uv) {
  vec2 texel = 1.0 / vec2(textureSize(uBeams, 0));
  vec2 sum = vec2(0.0);
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 value = texture(uBeams, uv + vec2(x, y) * texel).rg;
      sum += value * value;
    }
  }
  return sum / 9.0;
}

vec3 backlit(float amount) {
  return mix(GREEN, MINT, smoothstep(0.1, 1.15, amount)) * amount;
}

void main() {
  vec3 eye = vec3(0.0, 0.0, CAMERA);
  vec3 ray = viewRay(gl_FragCoord.xy);
  vec2 beams = beamsAt(gl_FragCoord.xy / uSize) * 1.75 * uPower;

  float cover = 0.0;
  vec3 result = uBackdrop + backlit(beams.y * 0.5);

  vec3 from = eye * uTurn;
  vec3 dir = ray * uTurn;
  vec3 bounds = vec3(0.92, 1.05, DEPTH + 0.03);
  vec3 slope = mix(dir, vec3(0.00001), lessThan(abs(dir), vec3(0.00001)));
  vec3 a = (-bounds - from) / slope;
  vec3 b = (bounds - from) / slope;
  vec3 low = min(a, b);
  vec3 high = max(a, b);
  float t = max(max(low.x, low.y), low.z);
  float end = min(min(high.x, high.y), high.z);

  if (t < end) {
    float nearest = 1.0;
    float nearestAt = t;
    for (int i = 0; i < 72 && t < end; i++) {
      float d = solid(from + dir * t);
      if (d < nearest) {
        nearest = d;
        nearestAt = t;
      }
      if (d < 0.0006) break;
      t += d * 0.92;
    }

    cover = 1.0 - smoothstep(0.0, 1.3 / uScale, nearest - 0.0006);
    if (cover > 0.0) {
      vec3 at = from + dir * nearestAt;
      vec3 localNormal = normalAt(at);
      vec3 p = uTurn * at;
      vec3 n = uTurn * localNormal;
      vec3 toLight = uLight - p;
      float edge = clamp(1.0 - dot(n, -ray), 0.0, 1.0);
      float fresnel = edge * edge * edge * edge;
      vec3 metal = studio(p, reflect(ray, n)) * mix(0.93, 1.25, fresnel);
      float wash = max(dot(n, normalize(toLight)), 0.0) / (0.35 + dot(toLight, toLight) * 0.55);
      metal += mix(GREEN, MINT, 0.35) * wash * 1.5 * uPower;
      metal *= mix(0.16, 1.0, uPower);
      result = mix(result, metal, cover);
    }
  }

  result += backlit(beams.x * mix(1.0, 0.16, cover));
  result = mix(result, 1.0 - exp(-result * 1.6), smoothstep(0.35, 1.2, max(result.r, max(result.g, result.b))));
  color = vec4(result + (noise(gl_FragCoord.xy + 17.0) - 0.5) / 255.0, 1.0);
}`
