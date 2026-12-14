'use client'
import { useEffect, useRef } from 'react'

/** Fondo animado: código que cae y una red de puntos que se enlaza con el puntero. */
export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const x = canvas?.getContext('2d')
    if (!canvas || !x) return
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const random = (n: number) => Math.random() * n
    let w = 0, h = 0, frame = 0, mx = -999, my = -999
    let dots: { x: number; y: number; vx: number; vy: number }[] = []
    let drops: { x: number; y: number; v: number }[] = []
    function measure() {
      w = canvas!.width = innerWidth
      h = canvas!.height = innerHeight
      dots = Array.from({ length: Math.min(110, Math.round((w * h) / 14000)) }, () => ({ x: random(w), y: random(h), vx: random(0.5) - 0.25, vy: random(0.5) - 0.25 }))
      drops = Array.from({ length: Math.round(w / 34) }, (_, i) => ({ x: i * 34 + 8, y: random(h), v: 0.5 + random(1.3) }))
    }
    function paint(t: number) {
      x!.clearRect(0, 0, w, h)
      x!.font = '13px ui-monospace, monospace'
      for (const d of drops) {
        d.y = (d.y + d.v) % (h + 260)
        for (let k = 0; k < 14; k++) {
          x!.fillStyle = `rgba(255,93,143,${(0.55 - k * 0.038) * 0.7})`
          x!.fillText('0123456789ABCDEF'[Math.floor(d.x + k * 7 + t / 400) % 16], d.x, d.y - k * 18)
        }
      }
      for (const p of dots) {
        p.x = (p.x + p.vx + w) % w
        p.y = (p.y + p.vy + h) % h
        x!.fillStyle = '#ff5d8fcc'
        x!.fillRect(p.x - 1.5, p.y - 1.5, 3, 3)
      }
      const all = [...dots, { x: mx, y: my }]
      for (let i = 0; i < all.length; i++) {
        for (let j = i + 1; j < all.length; j++) {
          const distance = Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y)
          if (distance >= 130) continue
          x!.strokeStyle = `rgba(230,57,70,${(1 - distance / 130) * 0.55})`
          x!.beginPath()
          x!.moveTo(all[i].x, all[i].y)
          x!.lineTo(all[j].x, all[j].y)
          x!.stroke()
        }
      }
      if (!still) frame = requestAnimationFrame(paint)
    }
    const move = (e: PointerEvent) => { mx = e.clientX; my = e.clientY }
    const resize = () => { measure(); if (still) paint(0) }
    measure()
    frame = requestAnimationFrame(paint)
    addEventListener('pointermove', move)
    addEventListener('resize', resize)
    return () => { cancelAnimationFrame(frame); removeEventListener('pointermove', move); removeEventListener('resize', resize) }
  }, [])

  return <canvas ref={ref} className="backdrop" aria-hidden="true" />
}
