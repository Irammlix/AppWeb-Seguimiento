'use client'
import { useEffect, useState } from 'react'

/** Número que sube hasta su valor al entrar. */
export function CountUp({ value, suffix = '', testId }: { value: number; suffix?: string; testId?: string }) {
  const [shown, setShown] = useState(value)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const start = performance.now()
    let frame = requestAnimationFrame(function step(t) {
      const k = Math.min(1, (t - start) / 900)
      setShown(Math.round(value * k))
      if (k < 1) frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [value])
  return <div className="big" data-testid={testId}>{shown}{suffix}</div>
}
