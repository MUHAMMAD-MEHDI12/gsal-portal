import { useEffect, useRef, useState } from 'react'
import earthUrl from '../assets/earth.jpg'
import earthSmUrl from '../assets/earth-sm.jpg'

/**
 * Real rotating Earth (NASA Blue Marble imagery) with a marker on Lahore.
 * three.js is loaded only when this component mounts, so other pages stay light.
 * Drag to spin it. Stops when the tab is hidden; still image if the user prefers reduced motion.
 */
const LAHORE = { lat: 31.55, lon: 74.34 }

export default function Globe({ className }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let disposed = false
    let cleanup = () => {}
    ;(async () => {
      // let the page paint first (the quick globe below shows meanwhile), then load 3D
      await new Promise((r) => ('requestIdleCallback' in window ? (window as unknown as { requestIdleCallback(f: () => void, o: object): void }).requestIdleCallback(() => r(null), { timeout: 800 }) : setTimeout(r, 150)))
      const THREE = await import('three')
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
      camera.position.set(0, 0, 4.1)

      const tex = await new THREE.TextureLoader().loadAsync(light ? earthSmUrl : earthUrl)
      if (disposed) return
      tex.colorSpace = THREE.SRGBColorSpace
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy()

      const tilt = new THREE.Group()
      tilt.rotation.z = THREE.MathUtils.degToRad(-23.4) // Earth's axial tilt
      tilt.rotation.x = THREE.MathUtils.degToRad(12)
      scene.add(tilt)

      const earth = new THREE.Mesh(new THREE.SphereGeometry(1, light ? 48 : 96, light ? 48 : 96), new THREE.MeshPhongMaterial({ map: tex, shininess: 12, specular: new THREE.Color(0x223355) }))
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
      const pos = new THREE.Vector3(-Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)).multiplyScalar(1.005)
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
      let lastX = 0
      let spin = 0
      const down = (e: PointerEvent) => {
        dragging = true
        lastX = e.clientX
        renderer.domElement.setPointerCapture(e.pointerId)
      }
      const move = (e: PointerEvent) => {
        if (!dragging) return
        spin = (e.clientX - lastX) * 0.006
        earth.rotation.y += spin
        lastX = e.clientX
      }
      const up = () => (dragging = false)
      renderer.domElement.addEventListener('pointerdown', down)
      renderer.domElement.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      renderer.domElement.style.cursor = 'grab'
      renderer.domElement.style.touchAction = 'pan-y'

      const ro = new ResizeObserver(() => renderer.setSize(size(), size()))
      ro.observe(el)

      let raf = 0
      let t = 0
      const tick = () => {
        raf = requestAnimationFrame(tick)
        if (document.hidden) return
        t += 1
        if (!dragging && !still) {
          spin *= 0.95
          earth.rotation.y += 0.0016 + spin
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
        renderer.domElement.remove()
      }
    })()
    return () => {
      disposed = true
      cleanup()
    }
  }, [])

  return (
    <div className={className}>
      <div className="relative aspect-square w-full" role="img" aria-label="Rotating Earth with a marker on Lahore">
        {/* Instant, light globe (plain CSS with the same NASA image) until the 3D one is ready */}
        <div
          aria-hidden
          className={'gsal-quick-globe absolute inset-[9%] rounded-full transition-opacity duration-700 ' + (ready ? 'opacity-0' : 'opacity-100')}
          style={{ backgroundImage: `url(${earthSmUrl})` }}
        />
        <div ref={host} className={'absolute inset-0 transition-opacity duration-700 ' + (ready ? 'opacity-100' : 'opacity-0')} />
      </div>
    </div>
  )
}
