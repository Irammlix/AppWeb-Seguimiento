'use client'
import { useEffect, useRef, useState } from 'react'
import type { Line } from '@/lib/domain/guide'
import { hush, speak, speaking } from './voice'

/** La guía: globo de diálogo y personaje 3D (public/guia.vrm). */
export function Guide({ lines, celebrate }: { lines: (Pick<Line, 'text'> & Partial<Line>)[]; celebrate: boolean }) {
  const [turn, setTurn] = useState(0)
  const [state, setState] = useState<'cargando' | 'listo' | 'error'>('cargando')
  const box = useRef<HTMLDivElement>(null)

  const greeting = lines[0].audio

  // Saluda al abrir; si el navegador lo bloquea, con el primer toque o tecla.
  useEffect(() => {
    if (greeting === undefined) return // sin voz
    let gone = false
    const retry = () => { stop(); void speak(greeting) }
    const stop = () => { removeEventListener('pointerdown', retry); removeEventListener('keydown', retry) }
    void speak(greeting).then((played) => {
      if (played || gone) return
      addEventListener('pointerdown', retry)
      addEventListener('keydown', retry)
    })
    return () => { gone = true; stop(); hush() }
  }, [greeting])

  useEffect(() => {
    const host = box.current
    if (!host) return
    let stopped = false
    let cleanup = () => {}
    async function start() {
      const [THREE, { GLTFLoader }, { VRMLoaderPlugin, VRMUtils }] = await Promise.all([
        import('three'), import('three/addons/loaders/GLTFLoader.js'), import('@pixiv/three-vrm'),
      ])
      if (stopped) return
      const still = matchMedia('(prefers-reduced-motion: reduce)').matches
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
      host!.append(renderer.domElement)
      const scene = new THREE.Scene()
      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50)
      scene.add(new THREE.AmbientLight(0xffffff, 1.2))
      const light = new THREE.DirectionalLight(0xffffff, 1.6)
      light.position.set(1, 2, 3)
      const gaze = new THREE.Object3D()
      scene.add(light, gaze)
      const observer = new ResizeObserver(() => {
        const { clientWidth: w, clientHeight: h } = host!
        renderer.setSize(w, h, false)
        camera.aspect = w / h
        camera.updateProjectionMatrix()
      })
      observer.observe(host!)
      const pointer = { x: 0, y: 0 }
      const move = (e: PointerEvent) => { pointer.x = e.clientX / innerWidth - 0.7; pointer.y = 0.4 - e.clientY / innerHeight }
      addEventListener('pointermove', move)
      cleanup = () => {
        renderer.setAnimationLoop(null)
        observer.disconnect()
        removeEventListener('pointermove', move)
        renderer.dispose()
        renderer.domElement.remove()
      }

      const loader = new GLTFLoader()
      loader.register((parser) => new VRMLoaderPlugin(parser))
      const vrm = (await loader.loadAsync('/guia.vrm')).userData.vrm as import('@pixiv/three-vrm').VRM
      if (stopped) return
      VRMUtils.rotateVRM0(vrm)
      vrm.scene.traverse((o) => { o.frustumCulled = false })
      scene.add(vrm.scene)
      vrm.scene.updateMatrixWorld(true)
      const height = new THREE.Box3().setFromObject(vrm.scene).max.y
      if (vrm.lookAt) vrm.lookAt.target = gaze

      const sign = vrm.meta.metaVersion === '0' ? -1 : 1
      const turnBone = (name: Parameters<typeof vrm.humanoid.getNormalizedBoneNode>[0], x: number, y: number, z: number) =>
        vrm.humanoid.getNormalizedBoneNode(name)?.rotation.set(x * sign, y, z * sign)
      const clock = new THREE.Clock()
      let t = 0, wave = 3, party = celebrate ? 2.5 : 0
      renderer.setAnimationLoop(() => {
        const dt = Math.min(clock.getDelta(), 0.05)
        if (!still) t += dt
        wave = Math.max(0, wave - dt)
        party = Math.max(0, party - dt)
        const breath = Math.sin(t * 1.8)
        const raised = still ? 0 : Math.min(1, wave * 2.5)
        // Pose desafiante: una mano en la cadera y saludo al entrar.
        turnBone('leftUpperArm', 0, 0, -0.82 + breath * 0.02)
        turnBone('leftLowerArm', 0, -0.35, -1.45)
        turnBone('rightUpperArm', 0, 0, THREE.MathUtils.lerp(1.28, 0.35, raised))
        turnBone('rightLowerArm', 0, 0, THREE.MathUtils.lerp(0.08, -1.7 + Math.sin(t * 9) * 0.35, raised))
        turnBone('spine', breath * 0.015, -0.08, 0.03)
        turnBone('head', 0, pointer.x * 0.25, -0.07 + Math.sin(t * 0.7) * 0.02)
        turnBone('hips', 0, 0, -0.04)
        vrm.scene.position.y = party > 0 && !still ? Math.abs(Math.sin(party * 7)) * 0.04 : 0
        vrm.expressionManager?.setValue('blink', t % 3.6 < 0.14 ? 1 : 0)
        vrm.expressionManager?.setValue('happy', party > 0 ? 0.8 : 0)
        vrm.expressionManager?.setValue('aa', speaking() ? Math.abs(Math.sin(performance.now() / 70)) * 0.7 : 0)
        const from = height * 0.5, to = height * 1.08, middle = (from + to) / 2
        const distance = Math.max(to - from, 0.8 / camera.aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(14))
        camera.position.set(0, middle, distance)
        camera.lookAt(0, middle, 0)
        gaze.position.set(pointer.x * 3, height * 0.9 + pointer.y * 1.5, distance)
        vrm.update(dt)
        renderer.render(scene, camera)
      })
      setState('listo')
    }
    start().catch(() => { if (!stopped) setState('error') })
    return () => { stopped = true; cleanup() }
  }, [celebrate])

  return (
    <>
      <button type="button" className="bubble" aria-live="polite" title={lines.length > 1 ? 'Toca para otro mensaje' : undefined} onClick={() => { setTurn(turn + 1); const { audio } = lines[(turn + 1) % lines.length]; if (audio !== undefined) void speak(audio) }}>
        <b>Hachimi</b>{lines[turn % lines.length].text}
      </button>
      <div ref={box} className="guide" data-testid="guide" data-state={state} aria-hidden="true" />
    </>
  )
}
