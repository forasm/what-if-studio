// THE LOOK: two flat tones + one ink line. Nothing shiny, no gradients on people.
import * as THREE from 'three';
export const INK = '#17122e';
// what white becomes in shadow. Everything in shadow is multiplied by this, so shadows are never grey or black
export const SHADE = new THREE.Color('#a9a4da');
const two = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255, 255, 255, 255, 255]), 2, 1); two.minFilter = two.magFilter = THREE.NearestFilter; two.needsUpdate = true;
export const cel = (color, o = {}) => new THREE.MeshToonMaterial({ color, gradientMap: two, ...o });
export function lights(scene, dir = [-4, 6, 5]) {            // ambient = the shadow colour, sun = the rest. Lit white comes out as clean white
  const a = new THREE.AmbientLight(SHADE, Math.PI), s = new THREE.DirectionalLight(new THREE.Color(1 - SHADE.r, 1 - SHADE.g, 1 - SHADE.b), Math.PI);
  s.position.set(...dir).multiplyScalar(3); s.castShadow = true; s.shadow.mapSize.set(4096, 4096); s.shadow.radius = 1; s.shadow.bias = -.0006; s.shadow.normalBias = .03; const k = s.shadow.camera; k.left = k.bottom = -9; k.right = k.top = 9; k.near = 1; k.far = 60; scene.add(a, s, s.target); return s;
}
// ink line = the same shape again, a bit fatter, seen from the inside. World size, so the line grows with the person, but never thinner than MINPX
export const inkU = { minPx: { value: 1.4 }, resH: { value: 1080 } };
export const inkMat = (w = .016, color = INK) => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { w: { value: w }, c: { value: new THREE.Color(color) }, minPx: inkU.minPx, resH: inkU.resH },
  vertexShader: `uniform float w,minPx,resH; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*normal); float px=-m.z*2./(projectionMatrix[1][1]*resH); m.xyz+=n*max(w,minPx*px); gl_Position=projectionMatrix*m; }`,
  fragmentShader: `uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.); #include <colorspace_fragment>
 }`.replace('; #include', ';\n#include') });
export function inked(geo, mat, w = .016, color) { const m = new THREE.Mesh(geo, mat), l = new THREE.Mesh(geo, inkMat(w, color)); m.castShadow = m.receiveShadow = true; l.userData.ink = true; m.add(l); return m; }
// a soft tube through points, with its own thickness along the way. Arms, legs, hair. No elbow, so nothing can twist
export function tube(pts, rad, seg = 28, ring = 14) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), P = [], N = [], I = []; const F = c.computeFrenetFrames(seg, false);
  const len = c.getLength(), at = i => (1 - Math.cos(i / seg * Math.PI)) / 2, round = u => { const r = rad(u), d = Math.min(u, 1 - u) * len; return d < r ? Math.sqrt(Math.max(.0004, 1 - (1 - d / r) ** 2)) : 1; };   // ends are round, never cut off
  for (let i = 0; i <= seg; i++) { const u = at(i), p = c.getPointAt(u), r = rad(u) * round(u), f = Math.max(0, seg * u), t = c.getTangentAt(u); for (let j = 0; j < ring; j++) { const a = j / ring * Math.PI * 2, n = F.normals[Math.round(f)].clone().addScaledVector(t, -F.normals[Math.round(f)].dot(t)).normalize(); { const q = t.clone().cross(n); n.multiplyScalar(Math.cos(a)).addScaledVector(q, Math.sin(a)); } P.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); { const e = round(u), k = Math.sqrt(1 - Math.min(1, e * e)) * (u < .5 ? -1 : 1); N.push(n.x * e + t.x * k, n.y * e + t.y * k, n.z * e + t.z * k); } } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < ring; j++) { const a = i * ring + j, b = i * ring + (j + 1) % ring, d = a + ring, e = b + ring; I.push(a, b, d, b, e, d); }
  for (const [i, s] of [[0, -1], [seg, 1]]) { const p = c.getPointAt(i / seg), t = F.tangents[i], k = P.length / 3; P.push(p.x + t.x * s * .001, p.y + t.y * s * .001, p.z + t.z * s * .001); N.push(t.x * s, t.y * s, t.z * s); for (let j = 0; j < ring; j++) { const a = i * ring + j, b = i * ring + (j + 1) % ring; s < 0 ? I.push(k, b, a) : I.push(k, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}
export const canvasTex = (w, h, draw) => { const k = document.createElement('canvas'); k.width = w; k.height = h; draw(k.getContext('2d'), w, h); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
