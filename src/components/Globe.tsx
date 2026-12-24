import { useEffect, useRef, useState } from 'react'
import earthUrl from '../assets/earth.jpg'
import earthSmUrl from '../assets/earth-sm.jpg'
import stillUrl from '../assets/globe-still.webp'
import nightUrl from '../assets/earth-night.jpg'
import nightSmUrl from '../assets/earth-night-sm.jpg'
import heightUrl from '../assets/earth-height.png'
import heightSmUrl from '../assets/earth-height-sm.png'

// Relief: land heights from real elevation data, ocean depths from NASA's shaded-relief bathymetry.
// Heights are stored as 128 = sea level, 255 = highest peak, 0 = deepest trench, and exaggerated so they show.
const LAND_UP = 0.032
const SEA_DOWN = 0.022

/**
 * Real rotating Earth (NASA Blue Marble with shaded relief and bathymetry) in 3D relief, on its real 23.44° axis,
 * with day and night where they really are right now, and a marker on Lahore.
 * three.js is loaded only when this component mounts, so other pages stay light.
 * Drag to spin it. Stops when the tab is hidden; still image if the user prefers reduced motion.
 */
const LAHORE = { lat: 31.55, lon: 74.34 }

/** Where the Sun is overhead right now (subsolar point), as a direction in the globe's own coordinates. */
function sunNow(THREE: typeof import('three')) {
  const now = new Date()
  const start = Date.UTC(now.getUTCFullYear(), 0, 0)
  const day = (now.getTime() - start) / 864e5 // day of the year, with fraction
  const g = ((2 * Math.PI) / 365.25) * (day - 1)
  // declination and equation of time (NOAA approximation)
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g)
  const eot = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g)) // minutes
  const utcMin = now.getUTCHours() * 60 + now.getUTCMinutes() + now.getUTCSeconds() / 60
  const lon = -(utcMin + eot - 720) / 4 // degrees east
  const lat = THREE.MathUtils.radToDeg(decl)
  const ph = THREE.MathUtils.degToRad(90 - lat)
  const th = THREE.MathUtils.degToRad(lon + 180)
  return new THREE.Vector3(-Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).normalize()
}

export default function Globe({ className, stillOnly }: { className?: string; stillOnly?: boolean }) {
  const host = useRef<HTMLDivElement>(null)
  const tip = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (stillOnly) return
    let disposed = false
    let cleanup = () => {}
    ;(async () => {
      // let the page paint first (the quick globe below shows meanwhile), then load 3D
      await new Promise((r) => ('requestIdleCallback' in window ? (window as unknown as { requestIdleCallback(f: () => void, o: object): void }).requestIdleCallback(() => r(null), { timeout: 800 }) : setTimeout(r, 150)))
      const [THREE, geo] = await Promise.all([import('three'), import('../lib/countries')])
      const el = host.current
      if (!el || disposed) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      } catch {
        return // no WebGL: leave the space empty
      }
      const size = () => Math.max(1, el.clientWidth)
      // phones / small screens: smaller texture, fewer polygons, lower pixel density -> smooth
      const light = window.innerWidth < 768 || ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 4
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, light ? 1.5 : 2))
      renderer.setSize(size(), size())
      renderer.outputColorSpace = THREE.SRGBColorSpace
      el.appendChild(renderer.domElement)

      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100)
      // seen from a little above the equator (about 22°N, like looking down on Pakistan), so the real 23.44° tilt shows and Lahore sits near the middle
      const view = THREE.MathUtils.degToRad(22)
      camera.position.set(0, 4.1 * Math.sin(view), 4.1 * Math.cos(view))
      camera.lookAt(0, 0, 0)

      const loader = new THREE.TextureLoader()
      const [tex, night, hmap] = await Promise.all([loader.loadAsync(light ? earthSmUrl : earthUrl), loader.loadAsync(light ? nightSmUrl : nightUrl), loader.loadAsync(light ? heightSmUrl : heightUrl)])
      if (disposed) return
      // heights readable here too, so outlines and the Lahore pin sit on the relief
      const hImg = hmap.image as HTMLImageElement
      const hc = document.createElement('canvas')
      hc.width = hImg.width
      hc.height = hImg.height
      const hctx = hc.getContext('2d', { willReadFrequently: true })!
      hctx.drawImage(hImg, 0, 0)
      const hData = hctx.getImageData(0, 0, hc.width, hc.height).data
      const lift = (lon: number, lat: number) => {
        const x = Math.min(hc.width - 1, Math.max(0, Math.floor(((lon + 180) / 360) * hc.width)))
        const y = Math.min(hc.height - 1, Math.max(0, Math.floor(((90 - lat) / 180) * hc.height)))
        const v = hData[(y * hc.width + x) * 4] / 255 - 0.502
        return v > 0 ? (v / 0.498) * LAND_UP : (v / 0.502) * SEA_DOWN
      }
      for (const t of [tex, night]) {
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = renderer.capabilities.getMaxAnisotropy()
      }

      const tilt = new THREE.Group()
      tilt.rotation.z = THREE.MathUtils.degToRad(-23.44) // Earth's real axial tilt; it turns only about this axis
      scene.add(tilt)

      const seg = light ? 192 : 384
      const earth = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), new THREE.ShaderMaterial({
          // 3D relief (mountains up, trenches down), lit by the Sun where it really is now; night side with city lights
          uniforms: {
            dayMap: { value: tex }, nightMap: { value: night }, heightMap: { value: hmap }, sunDir: { value: sunNow(THREE) },
            texel: { value: new THREE.Vector2(1 / hImg.width, 1 / hImg.height) },
          },
          vertexShader: `uniform sampler2D heightMap; varying vec2 vUv; varying vec3 vN;
            float lift(float h){ float v = h - 0.502; return v > 0.0 ? v / 0.498 * ${LAND_UP.toFixed(3)} : v / 0.502 * ${SEA_DOWN.toFixed(3)}; }
            void main(){
              vUv = uv; vN = normalize(normal);
              vec3 p = position * (1.0 + lift(texture2D(heightMap, uv).r));
              gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
            }`,
          fragmentShader: `uniform sampler2D dayMap; uniform sampler2D nightMap; uniform sampler2D heightMap; uniform vec3 sunDir; uniform vec2 texel; varying vec2 vUv; varying vec3 vN;
            void main(){
              vec3 n0 = normalize(vN);
              // slope of the relief: east and north directions on the sphere
              vec3 east = normalize(vec3(n0.z, 0.0, -n0.x) + 1e-5);
              vec3 north = normalize(cross(n0, east));
              float hE = texture2D(heightMap, vUv + vec2(texel.x, 0.0)).r, hW = texture2D(heightMap, vUv - vec2(texel.x, 0.0)).r;
              float hN = texture2D(heightMap, vUv + vec2(0.0, texel.y)).r, hS = texture2D(heightMap, vUv - vec2(0.0, texel.y)).r;
              float h0 = texture2D(heightMap, vUv).r;
              float k = h0 > 0.5 ? 9.0 : 6.0; // land relief stronger; the sea floor is already shaded in NASA's image
              vec3 n = normalize(n0 - k * ((hE - hW) * east + (hN - hS) * north));
              float d0 = dot(n0, sunDir);
              float d = dot(n, sunDir);
              float day = smoothstep(-0.08, 0.14, d0);
              vec3 dayC = texture2D(dayMap, vUv).rgb * (h0 > 0.5 ? 1.0 : 1.35) * (0.28 + 1.0 * max(d, 0.0)); // sea floor a little brighter so trenches show
              vec3 nightC = texture2D(nightMap, vUv).rgb * 1.15; // dark night with city lights
              vec3 c = mix(nightC, dayC, day);
              gl_FragColor = vec4(c, 1.0);
              #include <colorspace_fragment>
            }`,
        }))
      tilt.add(earth)

      // Atmosphere glow
      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(1.06, light ? 32 : 64, light ? 32 : 64),
        new THREE.ShaderMaterial({
          transparent: true,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
          fragmentShader: 'varying vec3 vN; void main(){ float i = pow(0.72 - dot(vN, vec3(0.0,0.0,1.0)), 3.0); gl_FragColor = vec4(0.35,0.62,1.0,1.0) * i; }',
        }),
      )
      scene.add(glow)

      // Marker on Lahore
      const phi = THREE.MathUtils.degToRad(90 - LAHORE.lat)
      const theta = THREE.MathUtils.degToRad(LAHORE.lon + 180)
      const pos = new THREE.Vector3(-Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)).multiplyScalar(1.005 + Math.max(0, lift(LAHORE.lon, LAHORE.lat)))
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 16), new THREE.MeshBasicMaterial({ color: 0xff3b3b }))
      pin.position.copy(pos)
      earth.add(pin)
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.03, 0.045, 32), new THREE.MeshBasicMaterial({ color: 0xff6b6b, transparent: true, side: THREE.DoubleSide }))
      ring.position.copy(pos)
      ring.lookAt(pos.clone().multiplyScalar(2))
      earth.add(ring)

      scene.add(new THREE.AmbientLight(0xffffff, 0.55))
      const sun = new THREE.DirectionalLight(0xffffff, 2.2)
      sun.position.set(-3, 1.5, 4)
      scene.add(sun)

      // Start with Pakistan facing the viewer
      earth.rotation.y = -THREE.MathUtils.degToRad(LAHORE.lon + 90) - 0.15

      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      let dragging = false
      let moved = 0
      let lastX = 0
      let lastY = 0
      let spin = 0
      let spinX = 0
      let hovering = false

      // ---- hover: name and outline of the country under the cursor ----
      const ray = new THREE.Raycaster()
      const ndc = new THREE.Vector2()
      let outline: InstanceType<typeof THREE.LineSegments> | null = null
      let shown: string | undefined
      const toVec = (lon: number, lat: number, r = 1.004 + Math.max(0, lift(lon, lat))) => {
        const ph = THREE.MathUtils.degToRad(90 - lat)
        const th = THREE.MathUtils.degToRad(lon + 180)
        return new THREE.Vector3(-Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th)).multiplyScalar(r)
      }
      const outlineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 })
      const setOutline = (c?: { polygons: [number, number][][][] }) => {
        if (outline) {
          earth.remove(outline)
          outline.geometry.dispose()
          outline = null
        }
        if (!c) return
        const pts: InstanceType<typeof THREE.Vector3>[] = []
        for (const poly of c.polygons)
          for (const ringPts of poly)
            for (let i = 0; i < ringPts.length - 1; i++) pts.push(toVec(...ringPts[i]), toVec(...ringPts[i + 1]))
        outline = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), outlineMat)
        earth.add(outline)
      }
      const hideTip = () => {
        if (tip.current) tip.current.style.opacity = '0'
        if (shown !== undefined) setOutline()
        shown = undefined
      }
      const pick = (e: PointerEvent) => {
        const r = renderer.domElement.getBoundingClientRect()
        ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
        ray.setFromCamera(ndc, camera)
        const hit = ray.intersectObject(earth, false)[0]
        if (!hit) return hideTip()
        const v = earth.worldToLocal(hit.point.clone()).normalize()
        const lat = 90 - THREE.MathUtils.radToDeg(Math.acos(Math.max(-1, Math.min(1, v.y))))
        let lon = THREE.MathUtils.radToDeg(Math.atan2(v.z, -v.x)) - 180
        if (lon < -180) lon += 360
        const c = geo.countryAt(lon, lat)
        if (!c) return hideTip()
        if (c.name !== shown) {
          shown = c.name
          setOutline(c)
        }
        const t = tip.current
        if (t) {
          t.textContent = c.name
          t.style.left = `${e.clientX - r.left}px`
          t.style.top = `${e.clientY - r.top}px`
          t.style.opacity = '1'
        }
      }

      const down = (e: PointerEvent) => {
        dragging = true
        moved = 0
        lastX = e.clientX
        lastY = e.clientY
        renderer.domElement.setPointerCapture(e.pointerId)
        pick(e) // a tap on a phone shows the name too
      }
      const move = (e: PointerEvent) => {
        if (!dragging) {
          hovering = true
          pick(e)
          return
        }
        // drag in any direction: left/right turns the Earth, up/down tips it toward you
        spin = (e.clientX - lastX) * 0.006
        spinX = (e.clientY - lastY) * 0.006
        earth.rotation.y += spin
        earth.rotation.x = Math.max(-1.3, Math.min(1.3, earth.rotation.x + spinX))
        moved += Math.abs(e.clientX - lastX) + Math.abs(e.clientY - lastY)
        lastX = e.clientX
        lastY = e.clientY
        if (moved > 4) hideTip()
      }
      const up = () => (dragging = false)
      const leave = () => {
        hovering = false
        hideTip()
      }
      renderer.domElement.addEventListener('pointerdown', down)
      renderer.domElement.addEventListener('pointermove', move)
      renderer.domElement.addEventListener('pointerleave', leave)
      window.addEventListener('pointerup', up)
      renderer.domElement.style.cursor = 'grab'
      renderer.domElement.style.touchAction = 'none' // let a finger turn the globe any way

      const ro = new ResizeObserver(() => renderer.setSize(size(), size()))
      ro.observe(el)

      let raf = 0
      let t = 0
      const tick = () => {
        raf = requestAnimationFrame(tick)
        if (document.hidden) return
        t += 1
        if (t % 1800 === 0) (earth.material as InstanceType<typeof THREE.ShaderMaterial>).uniforms.sunDir.value = sunNow(THREE) // keep day and night real
        if (!dragging && !still && !hovering) {
          spin *= 0.95
          spinX *= 0.9
          earth.rotation.y += 0.0016 + spin // west to east, like the real Earth
          earth.rotation.x = Math.max(-1.3, Math.min(1.3, earth.rotation.x + spinX)) * 0.96 // settle back onto the real axis
        }
        const s = 1 + 0.5 * ((t % 90) / 90)
        ring.scale.setScalar(s)
        ;(ring.material as InstanceType<typeof THREE.MeshBasicMaterial>).opacity = 1 - (t % 90) / 90
        renderer.render(scene, camera)
      }
      tick()
      setReady(true)

      cleanup = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        window.removeEventListener('pointerup', up)
        renderer.dispose()
        tex.dispose()
        night.dispose()
        hmap.dispose()
        renderer.domElement.remove()
      }
    })()
    return () => {
      disposed = true
      cleanup()
    }
  }, [stillOnly])

  return (
    <div className={className}>
      <div className="relative aspect-square w-full" role="img" aria-label="Rotating Earth with a marker on Lahore">
        {/* While the 3D globe loads: a still picture of that same globe in the same place, so only one globe is ever seen */}
        <img
          src={stillUrl}
          alt=""
          aria-hidden
          draggable={false}
          className={'absolute inset-0 size-full transition-opacity duration-700 ' + (ready ? 'opacity-0' : 'opacity-100')}
          style={{ filter: 'drop-shadow(0 0 18px rgba(89,150,253,0.45))' }}
        />
        <div ref={host} className={'absolute inset-0 transition-opacity duration-700 ' + (ready ? 'opacity-100' : 'opacity-0')} />
        {/* country name on hover */}
        <div
          ref={tip}
          aria-hidden
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-[160%] text-[0.7rem] font-semibold tracking-[0.12em] whitespace-nowrap text-white uppercase opacity-0 transition-opacity duration-150 [text-shadow:0_1px_3px_rgba(0,0,0,0.95),0_0_8px_rgba(0,0,0,0.7)]"
        />
      </div>
    </div>
  )
}
