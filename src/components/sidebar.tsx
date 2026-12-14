'use client'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const KEY = 'menu'
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener) } }
// El navegador puede tener el almacenamiento bloqueado: entonces simplemente no se recuerda.
const readFolded = () => { try { return localStorage.getItem(KEY) === 'plegado' } catch { return false } }

/** Barra lateral: se pliega en computadora y es un cajón hasta 700 px. */
export function Sidebar({ children }: { children: React.ReactNode }) {
  const folded = useSyncExternalStore(subscribe, readFolded, () => false)
  const [open, setOpen] = useState(false)
  const opener = useRef<HTMLButtonElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const main = document.querySelector('main')
    const back = opener.current
    main?.setAttribute('inert', '')
    toggle.current?.focus()
    const wide = matchMedia('(min-width: 701px)')
    const close = () => setOpen(false)
    // Con Ajustes abierto, Escape cierra primero esa ventana.
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector(':popover-open')) close() }
    addEventListener('keydown', key)
    wide.addEventListener('change', close)
    return () => {
      main?.removeAttribute('inert')
      removeEventListener('keydown', key)
      wide.removeEventListener('change', close)
      back?.focus()
    }
  }, [open])

  function press() {
    if (!matchMedia('(min-width: 701px)').matches) return setOpen(false)
    try { localStorage.setItem(KEY, folded ? '' : 'plegado') } catch { return }
    listeners.forEach((listener) => listener())
  }

  return (
    <>
      <button ref={opener} className="open-menu secondary" aria-label="Abrir el menú" aria-expanded={open} onClick={() => setOpen(true)}>☰</button>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <nav aria-label="Menú principal" className={`${folded ? 'folded' : ''} ${open ? 'open' : ''}`}
        onClick={(e) => { if ((e.target as Element).closest('a')) setOpen(false) }}>
        <button ref={toggle} className="toggle secondary" aria-label="Mostrar u ocultar el menú" onClick={press}>☰</button>
        {children}
      </nav>
    </>
  )
}
