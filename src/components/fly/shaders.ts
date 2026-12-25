// The page wheel's shaders. The bend is bend() in math.ts: keep the two in step.

export const VERT = /* glsl */ `#version 300 es
uniform mat4 uVP;
uniform float uOff, uH, uHW, uK;
in vec2 aUV;
out vec2 vUV;
out float vA;
void main() {
  float s = (uOff + aUV.y - .5) * uH, a = s * uK;
  bool flat_ = abs(a) < 1e-4;
  vUV = aUV;
  vA = a;
  gl_Position = uVP * vec4((aUV.x * 2. - 1.) * uHW, flat_ ? -s : -sin(a) / uK, flat_ ? 0. : (cos(a) - 1.) / uK, 1.);
}
`;

// uBlur: how much of a page goes by in one frame. Spinning pages smear along the turn and glow towards one burgundy,
// with only a little of their own light and dark left: pages of very different brightness going past must not flash
// (WCAG 2.3.1: no more than three a second, a flash being a swing of a tenth in relative luminance).
export const FRAG = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uMap;
uniform float uMorph, uBlur, uFast;
in vec2 vUV;
in float vA;
out vec4 o;
void main() {
  vec3 c;
  if (uBlur < .003) c = texture(uMap, vUV).rgb;
  else {
    c = vec3(0.);
    for (int i = 0; i < 9; i++) c += texture(uMap, vec2(vUV.x, clamp(vUV.y + (float(i) / 8. - .5) * uBlur, .004, .996)), uFast * 1.5).rgb;
    c /= 9.;
  }
  float k = min(1., uFast * 1.6);
  c = mix(c, vec3(.42, .115, .14) + .17 * sqrt(c), k);
  // Light from the front and above; the inside of the wheel is in the dark. All of it comes with the curl, so a flat
  // page is the page, untouched.
  float lit = gl_FrontFacing ? .42 + .72 * max(0., cos(vA + .3)) : .34;
  c *= mix(1., min(lit, 1.1), uMorph);
  // the cut edge of the sheet catches the light
  vec2 e = min(vUV, 1. - vUV), px = fwidth(vUV);
  float rim = max(1. - smoothstep(.5, 2.2, e.x / px.x), (1. - smoothstep(.5, 2.2, e.y / px.y)) * (1. - uFast));
  o = vec4(mix(c, vec3(.96, .945, .918), rim * uMorph * (gl_FrontFacing ? .75 : .35)), 1.);
}
`;
