// Fotografa o modelo 3D em 2D: cor chapada + contorno de caneta (borda por peça e por dobra), com o mesmo tremor da versão 1.
(function (g) {
  const N = g.CENA; const { M, Fig, V, zera } = g.MOD3D; const PX = N.TW / Math.SQRT2; // pixels por unidade 3D
  let R = null;
  const vs = 'varying vec2 u; void main(){u=uv; gl_Position=vec4(position.xy,0.,1.);}';
  const fs = `varying vec2 u; uniform sampler2D tc,ti,tn,tf; uniform vec2 px; uniform float e; uniform float temFundo; uniform vec3 traco;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  bool fino(vec4 a){return abs(a.a-.75)<.06;} bool liso(vec4 a){return abs(a.a-.5)<.06;}
  void main(){ vec2 q=u/px/e; vec2 w=vec2(n(q/15.)-.5+.5*(n(q/6.)-.5),n(q/15.+40.)-.5+.5*(n(q/6.+70.)-.5))*2.3*e*px; vec2 p=u+w;
    vec4 id=texture2D(ti,p); vec3 nn=texture2D(tn,p).xyz; float g=0.,m=0.,d=0.; float k=.82+.5*n(q/28.+9.);
    for(int i=0;i<16;i++){ float a=float(i)*.3927; vec2 o=vec2(cos(a),sin(a))*px*e; vec4 j=texture2D(ti,p+o*1.05*k); if(abs(j.b-id.b)>.002) g=max(g,(fino(j)||fino(id))?step(.002,abs(texture2D(ti,p+o*.62*k).b-id.b)):1.);
      j=texture2D(ti,p+o*.8*k); if(abs(j.b-id.b)<.002&&!liso(j)&&!liso(id)){ if(abs(j.r-id.r)+abs(j.g-id.g)>.002) m=max(m,(fino(j)||fino(id))?step(.002,abs(texture2D(ti,p+o*.45*k).r-id.r)):1.); else if(!fino(id)&&distance(texture2D(tn,p+o*.7*k).xyz,nn)>.34&&id.a>0.) d=1.; } }
    if(d>0.&&n(q/9.+20.)>.80) d=0.;
    float l=max(g,max(m,d*.92)); vec4 c=texture2D(tc,p); float dentro=step(.002,id.a+id.b); vec3 cor=c.rgb; float al=dentro;
    if(dentro<.5){ if(temFundo>.5) {cor=texture2D(tf,u).rgb*min(vec3(1.),c.rgb+.02); al=1.;} else { al=0.; } }
    cor=mix(cor,traco,l); al=max(al,l); gl_FragColor=vec4(cor*al,al); }`;
  function prepara() { const r = new THREE.WebGLRenderer({ antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true }); r.outputColorSpace = THREE.LinearSRGBColorSpace; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.NoToneMapping; return r; }
  // figs: [Fig]; alvo = tamanho em px; ox, oy = onde cai o ponto (0,0,0)
  function foto(figs, { W, H, ox, oy, k, fundo }) { const SS = fundo ? 2 : 4, mapa = fundo ? 4096 : 1024; // figura solta: mais nitida e com mapa de sombra menor
    R = R || prepara(); const w = Math.round(W * SS), h = Math.round(H * SS); R.setPixelRatio(1); R.setSize(w, h, false);
    const cena = new THREE.Scene(); for (const f of figs) cena.add(f.g);
    const chao = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ color: '#ffffff' })); chao.rotation.x = -Math.PI / 2; chao.receiveShadow = true; chao.userData = { grupo: 0, parte: 0 }; cena.add(chao);
    const leg = R.useLegacyLights === true ? 1 : Math.PI; cena.add(new THREE.AmbientLight(new THREE.Color(.80, .775, .845), leg)); const sol = new THREE.DirectionalLight(new THREE.Color(.24, .25, .17), leg);
    // no centro da vista
    const u = (W / 2 / k - ox) / 64, v = (H / 2 / k - oy) / 32; const alvo = V((u + v) / 2, (v - u) / 2, 0); const c30 = Math.cos(Math.PI / 6); const cam = new THREE.OrthographicCamera(-W / k / PX / 2, W / k / PX / 2, H / k / PX / 2, -H / k / PX / 2, .1, 120); cam.position.copy(alvo).add(new THREE.Vector3(c30 / Math.SQRT2, .5, c30 / Math.SQRT2).multiplyScalar(50)); cam.lookAt(alvo);
    sol.position.copy(alvo).add(V(-N.SOMBRA[0], -N.SOMBRA[1], 1).multiplyScalar(20)); sol.target.position.copy(alvo); cena.add(sol, sol.target); sol.castShadow = true; sol.shadow.mapSize.set(mapa, mapa); const q = Math.max(W, H) / k / PX * .75; Object.assign(sol.shadow.camera, { left: -q, right: q, top: q, bottom: -q, near: 1, far: 60 }); sol.shadow.bias = -.0006; sol.shadow.normalBias = .02;
    // chao: Lambert daria meio tom; a luz e compensada para o chao claro valer 1
    chao.material.color.setRGB(1 / (.80 + .24 * .78), 1 / (.775 + .25 * .78), 1 / (.845 + .17 * .78));
    const rt = f => new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f, type: THREE.UnsignedByteType }); const A = rt(THREE.LinearFilter), B = rt(THREE.NearestFilter), D = rt(THREE.NearestFilter);
    R.setClearColor(0, 0); R.setRenderTarget(A); R.clear(); R.render(cena, cam);
    // peças e dobras
    const guard = []; cena.traverse(m => { if (m.isMesh) { guard.push([m, m.material]); const { grupo, parte, tipo } = m.userData; const pr = (parte * 40503 >>> 0) % 65521; m.material = new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, uniforms: { c: { value: new THREE.Vector4((pr & 255) / 255, (pr >> 8 & 255) / 255, grupo ? (grupo % 255 + 1) / 255 : 0, grupo ? (tipo || 1) : 0) } }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec4 c; void main(){gl_FragColor=c;}' }); } });
    R.setRenderTarget(B); R.clear(); R.render(cena, cam); for (const [m, a] of guard) { m.material.dispose(); m.material = a; }
    cena.overrideMaterial = new THREE.MeshNormalMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending }); R.setRenderTarget(D); R.clear(); R.render(cena, cam); cena.overrideMaterial = null;
    let tf = null; if (fundo) { tf = new THREE.CanvasTexture(fundo); tf.minFilter = THREE.LinearFilter; tf.generateMipmaps = false; tf.colorSpace = THREE.NoColorSpace; }
    const mp = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, premultipliedAlpha: true, depthTest: false, blending: THREE.NoBlending, uniforms: { tc: { value: A.texture }, ti: { value: B.texture }, tn: { value: D.texture }, tf: { value: tf }, temFundo: { value: fundo ? 1 : 0 }, px: { value: new THREE.Vector2(1 / w, 1 / h) }, e: { value: SS * k }, traco: { value: new THREE.Color(N.COR.traco) } } });
    const s2 = new THREE.Scene(); s2.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mp)); R.setRenderTarget(null); R.clear(); R.render(s2, new THREE.Camera()); [A, B, D].forEach(t => t.dispose()); tf && tf.dispose();
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; let de = R.domElement, a = w, b = h; while (a > W * 2) { const m = document.createElement('canvas'); a /= 2; b /= 2; m.width = a; m.height = b; const y = m.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(de, 0, 0, a, b); de = m; } x.drawImage(de, 0, 0, W, H); return c;
  }
  function figura(nome, o = {}, x = 0, y = 0) { const f = new Fig(); M[nome](f, o, x, y); f.g.position.copy(V(x, y, o.z || 0)); return f; }
  function cena(c, o) { zera(); const f = document.createElement('canvas'); f.width = o.W; f.height = o.H; const fx = f.getContext('2d', { willReadFrequently: true }); fx.scale(o.k, o.k); fx.translate(o.ox, o.oy); g.CENA1.chao(new g.Traco(fx, o.velha ? 4 : 9), o.velha, o.W / o.k, o.H / o.k, o.ox, o.oy);
    const l = g.CENA1.itens(o.velha); let s = 0; const figs = l.map(i => figura(i.nome, { ...i.o, s: ++s }, i.x, i.y)); const im = foto(figs, { ...o, fundo: f }); const ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(im, 0, 0); g.CENA1.clima(ctx, o.velha); }
  g.FOTO = { cena, foto, figura };
})(window);
