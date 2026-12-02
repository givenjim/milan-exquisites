import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/*
  Real 3D car models (public/models/*.glb) — see public/models/LICENSE.txt
  Innerscene 3D Parts Library, CC0 1.0 (public domain), unbranded.
    compact -> hatchback.glb, sedan -> sedan.glb, suv -> suv.glb, large -> suv.glb (scaled up)

  The body shell of each model is a single mesh, so the nine selectable panels are resolved
  per fragment from the car-space position (same function on the GPU for the highlight and
  on the CPU for picking).
*/

const PI = Math.PI
const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
const BASE = import.meta.env.BASE_URL || '/'

const MODEL_FOR = { compact: 'hatchback', sedan: 'sedan', suv: 'suv', large: 'suv' }
const SIZE_SCALE = { compact: 1, sedan: 1, suv: 1, large: 1.1 }
const MODEL_K = 0.948 // metres -> scene units (sedan 4.85 m -> 4.6)

const ZK = ['bumperF', 'hood', 'fenders', 'mirrors', 'doors', 'roof', 'quarters', 'boot', 'bumperR']
const Z = Object.fromEntries(ZK.map((k, i) => [k, i]))

const DEFAULT_PAINT = new THREE.Color(0x26426e)

// direction (unit-ish) + distance factor
const VIEWS = {
  iso: [[0.56, 0.27, 0.64], 1],
  front: [[0.001, 0.1, 1], 0.95],
  side: [[1, 0.1, 0.001], 1.12],
  rear: [[0.001, 0.12, -1], 0.95],
  top: [[0.001, 1, 0.001], 1.3],
}

/* ---------- panel zoning (CPU) ---------- */
function zoneOf(c, x, y, z, ny) {
  const ax = Math.abs(x)
  if (y > c.belt + 0.02 && z > c.roofBack && z < c.cowl - 0.03) return Z.roof
  if (z > c.zf - 0.11 * c.L && y < c.bumpHi) return Z.bumperF
  if (z < c.zr + 0.11 * c.L && y < c.bootLow) return Z.bumperR
  if (z >= c.cowl - 0.03) return ax < 0.6 * c.W && ny > 0.45 ? Z.hood : Z.fenders
  if (z <= c.roofBack + 0.02) return ax < 0.82 * c.W ? Z.boot : Z.quarters
  return z < c.doorRear ? Z.quarters : Z.doors
}

/* ---------- panel zoning (GPU) ---------- */
const GLSL_ZONE = /* glsl */ `
uniform vec4 uC0; // cowl, roofBack, zf, zr
uniform vec4 uC1; // belt, bumpHi, bootLow, W
uniform vec4 uC2; // doorRear, L
uniform float uTint;
uniform float uSel[9];
uniform float uHov[9];
uniform float uFl[9];
uniform vec3 uCol[9];
varying vec3 vCP;
varying vec3 vCN;
varying float vZF;
int zoneOf(vec3 p, float ny){
  float ax = abs(p.x);
  if (p.y > uC1.x + 0.02 && p.z > uC0.y && p.z < uC0.x - 0.03) return 5;
  if (p.z > uC0.z - 0.11 * uC2.y && p.y < uC1.y) return 0;
  if (p.z < uC0.w + 0.11 * uC2.y && p.y < uC1.z) return 8;
  if (p.z >= uC0.x - 0.03) return (ax < 0.6 * uC1.w && ny > 0.45) ? 1 : 2;
  if (p.z <= uC0.y + 0.02) return ax < 0.82 * uC1.w ? 7 : 6;
  return p.z < uC2.x ? 6 : 4;
}
int zoneAt(vec3 p, float ny){ return vZF >= 0.0 ? int(vZF + 0.5) : zoneOf(p, ny); }
`
const GLSL_VERT_DECL = 'attribute float aZ;\nvarying vec3 vCP;\nvarying vec3 vCN;\nvarying float vZF;\n'

function patchMaterial(mat, U, mode) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U)
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + GLSL_VERT_DECL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n vCP = position; vCN = normal; vZF = aZ;')
    // vertex declares its own varyings; strip duplicates from the shared fragment block
    const fragDecl = GLSL_ZONE
    if (mode === 'paint') {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + fragDecl)
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          { int zz = zoneAt(vCP, normalize(vCN).y);
            diffuseColor.rgb = uCol[zz]; }`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          { int zz = zoneAt(vCP, normalize(vCN).y);
            totalEmissiveRadiance += vec3(0.36, 0.56, 0.77) * (uHov[zz] * 0.45 + uFl[zz] * 0.9) + vec3(0.05, 0.11, 0.2) * uSel[zz] * uTint; }`
        )
    } else {
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\n' + fragDecl + '\nuniform float uOv;\n')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          {
            float ny = normalize(vCN).y;
            int zz = zoneAt(vCP, ny);
            vec3 dx = dFdx(vCP) * 1.3; vec3 dy = dFdy(vCP) * 1.3;
            int z2 = zoneAt(vCP + dx, ny); int z3 = zoneAt(vCP + dy, ny);
            int z4 = zoneAt(vCP - dx, ny); int z5 = zoneAt(vCP - dy, ny);
            float edge = (z2 != zz || z3 != zz || z4 != zz || z5 != zz) ? 1.0 : 0.0;
            if (vZF >= 0.0) edge = 0.0;
            float s = uSel[zz], h = uHov[zz];
            float a = s * (uOv + edge * 0.8) + h * (0.1 + edge * 0.55) * (1.0 - s * 0.5) + uFl[zz] * 0.25;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.78, 0.93, 1.0), edge);
            diffuseColor.a = clamp(a, 0.0, 0.92);
          }`
        )
    }
  }
  mat.customProgramCacheKey = () => 'ppf-' + mode
}

function platformTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const g = c.getContext('2d')
  const rg = g.createRadialGradient(512, 512, 0, 512, 512, 512)
  rg.addColorStop(0, 'rgba(40,90,150,.55)')
  rg.addColorStop(0.55, 'rgba(14,38,66,.5)')
  rg.addColorStop(1, 'rgba(7,24,42,0)')
  g.fillStyle = rg
  g.beginPath(); g.arc(512, 512, 512, 0, 7); g.fill()
  g.lineWidth = 2
  ;[470, 400, 300].forEach((r, i) => {
    g.strokeStyle = 'rgba(168,205,242,' + [0.5, 0.22, 0.14][i] + ')'
    g.beginPath(); g.arc(512, 512, r, 0, 7); g.stroke()
  })
  for (let a = 0; a < 360; a += 5) {
    const r0 = 470, r1 = a % 30 === 0 ? 440 : 455, t = (a * PI) / 180
    g.strokeStyle = 'rgba(168,205,242,' + (a % 30 === 0 ? 0.7 : 0.3) + ')'
    g.beginPath(); g.moveTo(512 + Math.cos(t) * r0, 512 + Math.sin(t) * r0); g.lineTo(512 + Math.cos(t) * r1, 512 + Math.sin(t) * r1); g.stroke()
  }
  g.strokeStyle = '#e8323c'; g.lineWidth = 6
  g.beginPath(); g.arc(512, 512, 484, PI * 0.46, PI * 0.54); g.stroke()
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}
function shadowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  const rg = g.createRadialGradient(128, 128, 0, 128, 128, 128)
  rg.addColorStop(0, 'rgba(0,0,0,.85)'); rg.addColorStop(0.5, 'rgba(0,0,0,.45)'); rg.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = rg; g.fillRect(0, 0, 256, 256)
  return new THREE.CanvasTexture(c)
}

export default function Car3D({ selected, hover, colored, paint, size, viewCmd, onToggle, onHover, onFail }) {
  const wrap = useRef(null)
  const live = useRef({})
  const api = useRef({ sync() {}, view() {} })
  const [busy, setBusy] = useState(true)
  live.current = { selected, hover, colored, paint, size, onToggle, onHover }

  useEffect(() => {
    const host = wrap.current
    let renderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch (e) {
      onFail && onFail()
      return
    }
    let dead = false
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    const canvas = renderer.domElement
    canvas.className = 'car3d-canvas'
    host.appendChild(canvas)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = envRT.texture
    scene.environmentIntensity = 0.7
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100)
    let fitD = 7.2
    const viewPos = (name) => { const [d, f] = VIEWS[name]; return new THREE.Vector3(...d).normalize().multiplyScalar(fitD * f).add(controls.target) }
    camera.position.set(4.9, 2.3, 5.6)

    // wheel must not hijack page scroll: only ctrl/cmd + wheel zooms (pinch on trackpads sets ctrlKey)
    const wheelGate = (e) => {
      if (!(e.ctrlKey || e.metaKey)) e.stopImmediatePropagation()
    }
    canvas.addEventListener('wheel', wheelGate, { capture: true, passive: true })
    const controls = new OrbitControls(camera, canvas)
    controls.target.set(0, 0.7, 0)
    controls.enablePan = false
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.minDistance = 4.5
    controls.maxDistance = 16
    controls.minPolarAngle = 0.02
    controls.maxPolarAngle = 1.5
    controls.autoRotate = true
    controls.autoRotateSpeed = 0.9
    let resumeT = 0
    let tween = null
    controls.addEventListener('start', () => { controls.autoRotate = false; clearTimeout(resumeT); tween = null })
    controls.addEventListener('end', () => { clearTimeout(resumeT); resumeT = setTimeout(() => (controls.autoRotate = true), 4500) })

    // lights
    const key = new THREE.DirectionalLight(0xffffff, 1.1); key.position.set(-4, 7, 5); scene.add(key)
    const rim = new THREE.DirectionalLight(0x6aa8ff, 2.4); rim.position.set(5, 3, -6); scene.add(rim)
    const red = new THREE.PointLight(0xe8323c, 5, 9); red.position.set(-3, 1.2, -3.2); scene.add(red)

    // stage
    const plat = new THREE.Mesh(new THREE.CircleGeometry(4.2, 96), new THREE.MeshBasicMaterial({ map: platformTexture(), transparent: true, depthWrite: false }))
    plat.rotation.x = -PI / 2; plat.position.y = 0.002; scene.add(plat)
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 6.4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }))
    shadow.rotation.x = -PI / 2; shadow.position.y = 0.004; scene.add(shadow)

    const car = new THREE.Group()
    scene.add(car)

    // shared per-panel uniforms
    const U = {
      uC0: { value: new THREE.Vector4() },
      uC1: { value: new THREE.Vector4() },
      uC2: { value: new THREE.Vector4() },
      uSel: { value: new Float32Array(9) },
      uHov: { value: new Float32Array(9) },
      uFl: { value: new Float32Array(9) },
      uCol: { value: ZK.map(() => DEFAULT_PAINT.clone()) },
      uOv: { value: 0.2 },
      uTint: { value: 1 },
    }
    const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.65, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.95 })
    patchMaterial(paintMat, U, 'paint')
    const filmMat = new THREE.MeshPhysicalMaterial({ color: 0xcfe6fb, transparent: true, opacity: 1, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0, envMapIntensity: 2.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    patchMaterial(filmMat, U, 'film')

    const disposables = []
    const models = {} // key -> { group, pickables, glass, cfg, len }
    const loader = new GLTFLoader()

    function build(gltf) {
      const root = gltf.scene
      root.updateMatrixWorld(true)
      const raw = new THREE.Box3().setFromObject(root)
      const ctr = raw.getCenter(new THREE.Vector3())
      // model faces -X; scene wants +Z, grounded and centred
      const M = new THREE.Matrix4()
        .makeRotationY(PI / 2)
        .multiply(new THREE.Matrix4().makeScale(MODEL_K, MODEL_K, MODEL_K))
        .multiply(new THREE.Matrix4().makeTranslation(-ctr.x, -raw.min.y, -ctr.z))

      const group = new THREE.Group()
      const byMat = new Map()
      const paintGeos = []
      const shellDark = []
      const glassMeshes = []
      const named = {}
      const keep = (g) => {
        for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') g.deleteAttribute(n)
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
        if (g.index) g = g.toNonIndexed ? g : g
        return g
      }
      root.traverse((o) => {
        if (!o.isMesh) return
        let g = o.geometry.clone()
        g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M, o.matrixWorld))
        g = keep(g)
        g.computeBoundingBox()
        const m = o.material
        const nm = o.name || ''
        named[nm.replace(/\./g, '')] = g.boundingBox
        if (m.name === 'paint') {
          const forced = /mirror/i.test(nm) ? Z.mirrors : -1
          g.setAttribute('aZ', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(forced), 1))
          paintGeos.push(g)
        } else {
          if (/body_shell/.test(nm)) {
            const og = g.clone()
            og.setAttribute('aZ', new THREE.BufferAttribute(new Float32Array(og.attributes.position.count).fill(-1), 1))
            shellDark.push(og)
          }
          if (m.transmission) { m.transmission = 0; m.transparent = true; m.opacity = /glass/.test(m.name) ? 0.42 : 0.7; m.depthWrite = false; m.envMapIntensity = 1.4 }
          m.envMapIntensity = m.envMapIntensity || 1
          if (!byMat.has(m)) byMat.set(m, [])
          byMat.get(m).push(g)
          if (/glass/.test(m.name)) glassMeshes.push(g)
        }
      })

      // merge static parts per material (few draw calls)
      byMat.forEach((geos, m) => {
        // all attributes unified → mergeable (indexed/non-indexed mix handled)
        const prep = geos.map((g) => (g.index ? g.toNonIndexed() : g))
        const merged = mergeGeometries(prep, false)
        const mesh = new THREE.Mesh(merged, m)
        if (m.transparent) mesh.renderOrder = 1
        mesh.userData.glass = /glass/.test(m.name)
        group.add(mesh)
        disposables.push(merged)
        if (mesh.userData.glass) glassMeshes.length = 0, glassMeshes.push(mesh)
      })
      const glassList = group.children.filter((c) => c.userData.glass)

      const pickables = []
      paintGeos.forEach((g) => {
        const base = new THREE.Mesh(g, paintMat)
        const film = new THREE.Mesh(g, filmMat)
        film.renderOrder = 2
        group.add(base, film)
        pickables.push(base)
        disposables.push(g)
      })

      shellDark.forEach((g) => {
        const film = new THREE.Mesh(g, filmMat)
        film.renderOrder = 2
        group.add(film)
        pickables.push(film)
        disposables.push(g)
      })

      // stations (car space: +Z front, +Y up)
      const all = new THREE.Box3().setFromObject(group)
      const bb = (n) => named[n.replace(/\./g, '')]
      const find = (re) => Object.entries(named).filter(([k]) => re.test(k)).map(([, v]) => v)
      const wind = find(/Raked_laminated_windshield$/)[0]
      const rdoor = find(/Rear_side_door_glass$/)[0]
      const roof = find(/Crowned_roof_pressing/)[0]
      const hoodLine = find(/Hood_shut_line/)[0]
      const shell = find(/body_shell/)[0]
      const cfg = {
        zf: all.max.z,
        zr: all.min.z,
        L: all.max.z - all.min.z,
        W: shell ? shell.max.x : 0.9,
        cowl: wind ? wind.max.z : 0.9,
        belt: (rdoor ? rdoor.min.y : 0.95) - 0.0,
        roofBack: roof ? roof.min.z : -0.8,
        doorRear: rdoor ? rdoor.min.z - 0.03 : -1,
        bumpHi: hoodLine ? hoodLine.min.y : 0.9,
      }
      cfg.bootLow = cfg.belt * 0.62
      return { group, pickables, glass: glassList, cfg }
    }

    const loading = {}
    const loadModel = (name) => {
      if (models[name]) return Promise.resolve(models[name])
      if (!loading[name]) {
        loading[name] = loader.loadAsync(`${BASE}models/${name}.glb`).then((g) => {
          if (dead) return null
          const m = build(g)
          m.group.visible = false
          car.add(m.group)
          models[name] = m
          return m
        })
      }
      return loading[name]
    }

    let active = null, activeName = null, wantName = null
    const show = (name) => {
      const m = models[name]
      if (!m) return
      if (active) active.group.visible = false
      active = m; activeName = name
      m.group.visible = true
      const c = m.cfg
      U.uC0.value.set(c.cowl, c.roofBack, c.zf, c.zr)
      U.uC1.value.set(c.belt, c.bumpHi, c.bootLow, c.W)
      U.uC2.value.set(c.doorRear, c.L, 0, 0)
      shadow.scale.set(1.12, (c.L / 4.6) * 1.0, 1)
      car.scale.setScalar(0.9) // pop-in
      setBusy(false)
    }
    const request = (sizeKey) => {
      const name = MODEL_FOR[sizeKey] || 'sedan'
      wantName = name
      if (name !== activeName && !models[name]) setBusy(true)
      loadModel(name)
        .then(() => { if (!dead && wantName === name && activeName !== name) show(name) })
        .catch((e) => { console.error('car model failed', e); if (!dead) onFail && onFail() })
    }

    // ---- interaction ----
    const ray = new THREE.Raycaster()
    const ndc = new THREE.Vector2()
    const tmpP = new THREE.Vector3()
    const tmpN = new THREE.Vector3()
    const pick = (e) => {
      if (!active) return null
      const r = canvas.getBoundingClientRect()
      ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ray.setFromCamera(ndc, camera)
      car.updateMatrixWorld(true)
      const hit = ray.intersectObjects(active.pickables, false)[0]
      if (!hit) return null
      const g = ray.intersectObjects(active.glass, false)[0]
      if (g && g.distance < hit.distance - 0.005) return null
      const forced = hit.object.geometry.attributes.aZ.getX(hit.face.a)
      if (forced >= 0) return ZK[forced]
      active.group.worldToLocal(tmpP.copy(hit.point))
      tmpN.copy(hit.face.normal)
      const i = zoneOf(active.cfg, tmpP.x, tmpP.y, tmpP.z, tmpN.y)
      return ZK[i]
    }
    let down = null, lastHover = null
    const flash = Object.fromEntries(ZK.map((k) => [k, 0]))
    const onDown = (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() } }
    const onUp = (e) => {
      if (!down) return
      const d = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t
      down = null
      if (d < 6 && dt < 600) {
        const k = pick(e)
        if (k) { live.current.onToggle && live.current.onToggle(k); flash[k] = 1 }
      }
    }
    const onMove = (e) => {
      if (e.buttons) return
      const k = pick(e)
      if (k !== lastHover) {
        lastHover = k
        canvas.style.cursor = k ? 'pointer' : 'grab'
        live.current.onHover && live.current.onHover(k)
      }
    }
    const onLeave = () => { if (lastHover) { lastHover = null; live.current.onHover && live.current.onHover(null) } }
    canvas.addEventListener('pointerdown', onDown)
    canvas.addEventListener('pointerup', onUp)
    canvas.addEventListener('pointermove', onMove)
    canvas.addEventListener('pointerleave', onLeave)
    canvas.style.cursor = 'grab'

    // ---- state sync ----
    const st = Object.fromEntries(ZK.map((k) => [k, { sel: 0, hov: 0, tSel: 0, col: DEFAULT_PAINT.clone(), tCol: DEFAULT_PAINT.clone() }]))
    const targetScale = new THREE.Vector3(1, 1, 1)
    let hoverKey = null, lastSize = null
    const tmpC = new THREE.Color()
    api.current.sync = () => {
      const L = live.current
      hoverKey = L.hover
      targetScale.setScalar(SIZE_SCALE[L.size] || 1)
      ZK.forEach((k) => {
        const s = st[k]
        s.tSel = L.selected.has(k) ? 1 : 0
        s.tCol = L.colored && s.tSel ? tmpC.set(L.paint).clone() : DEFAULT_PAINT.clone()
      })
      U.uOv.value = L.colored ? 0.12 : 0.2
      U.uTint.value = L.colored ? 0 : 1
      if (L.size !== lastSize) { lastSize = L.size; request(L.size) }
    }
    api.current.view = (name) => {
      if (!VIEWS[name]) return
      const from = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
      const dst = new THREE.Spherical().setFromVector3(viewPos(name).sub(controls.target))
      let dTheta = dst.theta - from.theta
      dTheta = Math.atan2(Math.sin(dTheta), Math.cos(dTheta))
      tween = { from, dst, dTheta, t0: performance.now(), dur: 950 }
      controls.autoRotate = false
      clearTimeout(resumeT)
      resumeT = setTimeout(() => (controls.autoRotate = true), 6500)
    }
    api.current.sync()

    // ---- size + loop ----
    let fitDone = false
    const resize = () => {
      const w = host.clientWidth, h = host.clientHeight
      if (!w || !h) return
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.fov = 36
      camera.updateProjectionMatrix()
      const nd = 7.2 * Math.max(1, 1.08 / camera.aspect)
      if (!fitDone) { camera.position.setLength(nd); fitDone = true }
      fitD = nd
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    let visible = true, raf = 0, last = performance.now()
    const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting }, { threshold: 0 })
    io.observe(host)
    const frame = (now) => {
      raf = requestAnimationFrame(frame)
      if (!visible || document.hidden) { last = now; return }
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (tween) {
        const k = clamp((now - tween.t0) / tween.dur, 0, 1), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2
        const sph = new THREE.Spherical(
          tween.from.radius + (tween.dst.radius - tween.from.radius) * e,
          tween.from.phi + (tween.dst.phi - tween.from.phi) * e,
          tween.from.theta + tween.dTheta * e
        )
        camera.position.setFromSpherical(sph).add(controls.target)
        if (k >= 1) tween = null
      }
      controls.update()
      car.scale.lerp(targetScale, Math.min(1, dt * 6))
      const f = Math.min(1, dt * 7)
      ZK.forEach((k, i) => {
        const s = st[k]
        s.sel += (s.tSel - s.sel) * f
        s.hov += ((hoverKey === k ? 1 : 0) - s.hov) * Math.min(1, dt * 12)
        flash[k] = Math.max(0, flash[k] - dt * 2.2)
        s.col.lerp(s.tCol, f)
        U.uSel.value[i] = s.sel
        U.uHov.value[i] = s.hov
        U.uFl.value[i] = flash[k]
        U.uCol.value[i].copy(s.col)
      })
      key.intensity = 1.1 + Math.sin(now * 0.0007) * 0.1
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(frame)

    return () => {
      dead = true
      cancelAnimationFrame(raf); clearTimeout(resumeT)
      ro.disconnect(); io.disconnect(); controls.dispose()
      canvas.removeEventListener('wheel', wheelGate, { capture: true })
      canvas.removeEventListener('pointerdown', onDown)
      canvas.removeEventListener('pointerup', onUp)
      canvas.removeEventListener('pointermove', onMove)
      canvas.removeEventListener('pointerleave', onLeave)
      disposables.forEach((g) => g.dispose())
      scene.traverse((o) => { if (o.material) { const m = o.material; (Array.isArray(m) ? m : [m]).forEach((x) => { Object.values(x).forEach((v) => v && v.isTexture && v.dispose()); x.dispose() }) } })
      envRT.dispose(); pmrem.dispose(); renderer.dispose()
      if (canvas.parentNode === host) host.removeChild(canvas)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => { api.current.sync() }, [selected, hover, colored, paint, size])
  useEffect(() => { if (viewCmd) api.current.view(viewCmd.name) }, [viewCmd])

  return (
    <div className="car3d" ref={wrap}>
      {busy && <div className="car3d-load"><i></i>Loading model…</div>}
    </div>
  )
}
