// The strip's shaders. The curve is a line-for-line port of curve() in math.ts: keep the two in step.
// Each vertex carries its page Y (aPy, px) and its place across the strip (aU, 0..1); the shader places it
// on the flat screen plane (uMorph 0) or on the C-curve (uMorph 1), and anywhere between.

export const VERT = /* glsl */ `
uniform float uScroll, uAnchor, uUPX, uA, uRAD, uTM, uMorph, uVH, uHW, uTileTop, uTileH;
attribute float aPy;
attribute float aU;
varying float vS;
varying float vU;
varying float vV;

vec3 curveAt(float s) {
  if (s < uA) return vec3(0., 0., -s);
  float t = s - uA, ARC = uTM * uRAD;
  if (t < ARC) { float th = t / uRAD; return vec3(0., uRAD * (1. - cos(th)), -(uA + uRAD * sin(th))); }
  float u = t - ARC, c = cos(uTM), sn = sin(uTM);
  return vec3(0., uRAD * (1. - c) + u * sn, -(uA + uRAD * sn) - u * c);
}

void main() {
  float x = (aU * 2. - 1.) * uHW;
  float s = (uScroll + uAnchor - aPy) / uUPX;
  vec3 c = curveAt(s);
  vec3 curved = vec3(x, c.y, c.z);
  vec3 flatPos = vec3(x, -(aPy - uScroll) / uUPX + uVH / 2., 0.);
  vS = s;
  vU = aU;
  vV = (aPy - uTileTop) / uTileH;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(mix(flatPos, curved, uMorph), 1.);
}
`;

export const FRAG = /* glsl */ `
uniform sampler2D map;
uniform float uA, uRAD, uTM, uMorph;
varying float vS;
varying float vU;
varying float vV;

void main() {
  // The bitmap is flipped at creation (imageOrientation: flipY), so v runs bottom-up like a normal texture.
  vec4 c = texture2D(map, vec2(vU, 1. - vV));
  // Shading fades in with the tilt so the flat frame is the page, untouched.
  float far = smoothstep(uA + 1.2, uA + uTM * uRAD + 3.4, vS);
  float edge = min(vU, 1. - vU);
  float shade = (1. - .28 * far) * mix(.82, 1., smoothstep(0., .03, edge));
  c.rgb *= mix(1., shade, uMorph);
  gl_FragColor = c;
  #include <colorspace_fragment>
}
`;
