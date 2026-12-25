/* A small engine for scenes made of brush strokes standing in 3D. One level camera; painting pixels map to world space. */
import * as THREE from 'three';
export { THREE };
export function studio({ F, HZ, EYE, CX, brush, seed = 1, light = '' }) {
  let sd = seed; const R = () => { sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const rr = (a, b) => a + (b - a) * R(), G = () => (R() + R() + R() - 1.5) / 1.5, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const at = (px, py, d) => V((px - CX) / F * d, EYE + (HZ - py) / F * d, -d), gd = (py, h = 0) => (EYE - h) * F / (py - HZ), on = (px, py, h = 0) => at(px, py, gd(py, h));
  const vary = (c, a = .05) => { const l = G() * a, w = G() * a * .6; return [c[0] + l + w, c[1] + l, c[2] + l - w]; }, mixc = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const scene = new THREE.Scene(), U = { tB: { value: brush }, uClip: { value: -99 }, uT: { value: 0 } }, set = () => ({ p: [], d: [], n: [], s: [], c: [] }), main = set();
  // n given: the stroke lies on that surface; otherwise it faces the viewer
  function dab(p, dir, len, wid, c, n = null, S = main) { S.p.push(p.x, p.y, p.z); S.d.push(dir.x, dir.y, dir.z, n ? 1 : 0); S.n.push(n ? n.x : 0, n ? n.y : 0, n ? n.z : 1); S.s.push(len, wid, Math.floor(R() * 16), R()); S.c.push(...c); }
  const VERT = (decl = '', colour = 'vC=iC;', grow = '1.') => `attribute vec3 iP,iN,iC; attribute vec4 iD,iS; varying vec2 vUv; varying vec3 vC,vW; varying float vR; uniform float uT; ${decl}
void main(){ vec4 vp=viewMatrix*vec4(iP,1.); vec3 dv=normalize((viewMatrix*vec4(iD.xyz,0.)).xyz); vec2 q=position.xy; vec3 ac;
 if(iD.w<.5){ dv=normalize(vec3(dv.xy,0.)+vec3(1e-4,0.,0.)); ac=vec3(-dv.y,dv.x,0.);} else ac=normalize(cross((viewMatrix*vec4(iN,0.)).xyz,dv));
 vp.xyz+=(dv*q.x*iS.x+ac*q.y*iS.y)*${grow}; ${colour} vR=iS.w; vW=iP; vUv=(vec2(mod(iS.z,4.),floor(iS.z/4.))+.02+.96*(q+.5))/4.; gl_Position=projectionMatrix*vp; }`;
  const FRAG = `uniform sampler2D tB; uniform float uClip; varying vec2 vUv; varying vec3 vC,vW; varying float vR;
void main(){ if(vW.y<uClip) discard; vec3 b=texture2D(tB,vUv).rgb; if(b.g<.5) discard; vec3 c=vC*(.90+.17*b.r)+(b.b-.5)*vec3(.08,.07,.05)+(b.r-.5)*vec3(.03,.03,.03); ${light} gl_FragColor=vec4(c,b.r*.8+.1+.1*vR); }`;
  const quad = new THREE.PlaneGeometry(1, 1);
  function strokes(S = main, o = {}) { const g = new THREE.InstancedBufferGeometry(); g.index = quad.index; g.setAttribute('position', quad.attributes.position);
    for (const [n, a, k] of [['iP', S.p, 3], ['iD', S.d, 4], ['iN', S.n, 3], ['iS', S.s, 4], ['iC', S.c, 3]]) g.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(a), k)); g.instanceCount = S.p.length / 3;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: { ...U, ...o.uniforms }, vertexShader: VERT(o.decl, o.colour, o.grow), fragmentShader: FRAG })); m.frustumCulled = false; if (o.water) m.name = 'water'; scene.add(m); return m; }
  const ground = [], quadT = (a, b, c, d) => [a, b, c, a, c, d]; function under(tris, c) { ground.push([tris, c]); }
  function layGround() { const p = [], k = []; for (const [t, c] of ground) for (const v of t) { p.push(v.x, v.y, v.z); k.push(...c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(k, 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ side: 2, uniforms: U, vertexShader: 'attribute vec3 k; varying vec3 vW,c; void main(){vW=position; c=k; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uClip; varying vec3 vW,c; void main(){ if(vW.y<uClip) discard; gl_FragColor=vec4(c,.25);}' })); m.frustumCulled = false; scene.add(m); }
  function line(a, b, wid, c, n = 0, j = .05) { const L = a.distanceTo(b), d = b.clone().sub(a).normalize(); n ||= Math.ceil(L / wid * 1.6); for (let i = 0; i < n; i++) dab(a.clone().lerp(b, (i + R()) / n).add(V(G() * wid * .12, G() * wid * .12, .012 * R())), d.clone().add(V(G() * j, G() * j, 0)), wid * rr(2, 3.6), wid * rr(.7, 1.05), vary(c, .045)); }
  const refl = new THREE.WebGLRenderTarget(1600, 1600, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), RP = new THREE.Matrix4();
  /* camera, reflection, varnish */
  function show(canvas, { x0, x1, y0, y1, rwin, clear = 0x334422 }) {
    const ren = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); ren.outputColorSpace = THREE.LinearSRGBColorSpace; ren.setClearColor(clear, .3);
    const cam = new THREE.PerspectiveCamera(), rcam = new THREE.PerspectiveCamera(), flip = new THREE.Matrix4().makeScale(1, -1, 1); cam.matrixAutoUpdate = rcam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = rcam.matrixWorldAutoUpdate = false; let rt;
    const post = new THREE.ShaderMaterial({ depthTest: false, uniforms: { t: { value: null }, r: { value: new THREE.Vector2() } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `uniform sampler2D t; uniform vec2 r; varying vec2 u; float h(vec2 p){return texture2D(t,p).a;}
      void main(){ vec2 e=1./r; vec3 c=texture2D(t,u).rgb; float hx=h(u+vec2(e.x,0.))-h(u-vec2(e.x,0.)),hy=h(u+vec2(0.,e.y))-h(u-vec2(0.,e.y)); vec2 px=u*r; float lit=clamp(-hx*.55+hy*.75,-.5,.5),L=dot(c,vec3(.3,.59,.11));
      c+=lit*(.05+.10*L); c+=(sin(px.x*2.1)*sin(px.y*2.1))*.010; c=mix(vec3(L),c,1.05); c=(c-.5)*1.04+.5; vec2 q=u-.5; c*=1.-.26*dot(q,q); gl_FragColor=vec4(c,1.);}` });
    const ps = new THREE.Scene(); ps.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post)); ps.children[0].frustumCulled = false;
    const proj = (c, a, b, t, m) => { const n = .3, k = n / F; c.projectionMatrix.makePerspective((a - CX) * k, (b - CX) * k, (HZ - t) * k, (HZ - m) * k, n, 200); c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); };
    function size(s = 2) { const w = innerWidth, h = innerHeight; ren.setPixelRatio(s); ren.setSize(w, h, false); rt?.dispose(); rt = new THREE.WebGLRenderTarget(w * s, h * s, { minFilter: THREE.LinearFilter }); post.uniforms.t.value = rt.texture; post.uniforms.r.value.set(w * s, h * s); }
    function draw(x = 0, y = EYE, z = 0) { const H = y1 - y0, W = H * innerWidth / innerHeight, m = (x0 + x1) / 2; cam.matrixWorld.makeTranslation(x, y, z); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); proj(cam, m - W / 2, m + W / 2, y0, y1);
      rcam.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip); rcam.matrixWorld.copy(rcam.matrixWorldInverse).invert(); proj(rcam, ...rwin); RP.multiplyMatrices(rcam.projectionMatrix, cam.matrixWorldInverse);
      const wat = scene.children.filter(o => o.name === 'water'); if (wat.length) { wat.forEach(o => o.visible = false); U.uClip.value = 0; ren.setRenderTarget(refl); ren.clear(); ren.render(scene, rcam); } wat.forEach(o => o.visible = true); U.uClip.value = -99; ren.setRenderTarget(rt); ren.clear(); ren.render(scene, cam); ren.setRenderTarget(null); ren.render(ps, cam); }
    return { size, draw }; }
  return { R, rr, G, mix, cl, V, at, gd, on, vary, mixc, scene, U, set, main, dab, strokes, under, quadT, layGround, line, refl, RP, show };
}
