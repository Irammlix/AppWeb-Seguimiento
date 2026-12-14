'use client'
import { useEffect, useSyncExternalStore } from 'react'

// Voz, efectos y música. Voz y sonido se recuerdan; la música empieza siempre apagada.
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
const changed = () => listeners.forEach((listener) => listener())
const stored = (key: string) => { try { return localStorage.getItem(key) !== 'no' } catch { return true } }
const toggle = (key: string) => { try { localStorage.setItem(key, stored(key) ? 'no' : 'si') } catch {} changed() }

let speech: HTMLAudioElement | undefined
let effects: AudioContext | undefined
let music: AudioContext | null = null

export const speaking = () => !!speech && !speech.paused && !speech.ended
export const hush = () => speech?.pause()

/** Reproduce una de las cinco frases. Devuelve false si el navegador la bloqueó. */
export async function speak(audio: number): Promise<boolean> {
  speech ??= new Audio()
  speech.pause()
  if (!stored('voz')) return true
  speech.src = `/voz/liz-${audio}.mp3`
  try {
    await speech.play()
    return true
  } catch (error) {
    return (error as Error).name !== 'NotAllowedError'
  }
}

function beep(notes: number[]) {
  if (!stored('sonido')) return
  effects ??= new AudioContext()
  void effects.resume()
  notes.forEach((hz, i) => {
    const oscillator = effects!.createOscillator()
    const gain = effects!.createGain()
    const start = effects!.currentTime + i * 0.09
    oscillator.type = 'triangle'
    oscillator.frequency.value = hz
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(0.12, start + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.16)
    oscillator.connect(gain).connect(effects!.destination)
    oscillator.start(start)
    oscillator.stop(start + 0.18)
  })
}

/** Música de suspenso generada aquí mismo: un zumbido grave con pulso lento. */
function startMusic() {
  const context = new AudioContext()
  const out = context.createGain()
  const filter = context.createBiquadFilter()
  out.gain.value = 0.06
  filter.type = 'lowpass'
  filter.frequency.value = 500
  filter.connect(out).connect(context.destination)
  const tone = (hz: number, type: OscillatorType, volume: number) => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.value = hz
    gain.gain.value = volume
    oscillator.connect(gain).connect(filter)
    oscillator.start()
    return gain
  }
  tone(55, 'sawtooth', 0.5)
  tone(55.6, 'sawtooth', 0.4)
  const tension = tone(77.8, 'triangle', 0.3)
  const pulse = context.createOscillator()
  const strength = context.createGain()
  pulse.frequency.value = 0.12
  strength.gain.value = 0.3
  pulse.connect(strength).connect(tension.gain)
  pulse.start()
  return context
}

function stopMusic() {
  void music?.close()
  music = null
  changed()
}

export function AudioSettings() {
  const musicOn = useSyncExternalStore(subscribe, () => !!music, () => false)
  const voiceOn = useSyncExternalStore(subscribe, () => stored('voz'), () => true)
  const soundOn = useSyncExternalStore(subscribe, () => stored('sonido'), () => true)

  useEffect(() => {
    const click = (e: MouseEvent) => {
      const target = (e.target as Element).closest('nav a, button')
      if (!target) return
      const saves = target instanceof HTMLButtonElement && !!target.form && target.type === 'submit' && !target.closest('#ajustes')
      beep(saves ? [523, 659, 784, 1047] : [440])
    }
    document.addEventListener('click', click)
    return () => { document.removeEventListener('click', click); stopMusic() }
  }, [])

  return (
    <>
      <button type="button" className="secondary" aria-pressed={musicOn} onClick={() => { if (music) stopMusic(); else { music = startMusic(); changed() } }}>
        {musicOn ? 'Música: activada' : 'Música: apagada'}
      </button>
      <button type="button" className="secondary" aria-pressed={voiceOn} onClick={() => { toggle('voz'); hush() }}>
        {voiceOn ? 'Voz: activada' : 'Voz: apagada'}
      </button>
      <button type="button" className="secondary" aria-pressed={soundOn} onClick={() => toggle('sonido')}>
        {soundOn ? 'Sonido: activado' : 'Sonido: apagado'}
      </button>
    </>
  )
}
