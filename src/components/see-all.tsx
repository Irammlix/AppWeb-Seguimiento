'use client'
import { useRef, useState } from 'react'

/** Botón que abre una ventana flotante con la lista completa. Con `names` se puede buscar. */
export function SeeAll({ title, label = 'Ver más', items, names, className }: {
  title: string; label?: string; items: React.ReactNode[]; names?: string[]; className?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const text = query.trim().toLowerCase()
  const shown = names && text ? items.filter((_, i) => names[i].toLowerCase().includes(text)) : items
  return (
    <>
      <button type="button" className="secondary see-all" aria-haspopup="dialog" onClick={() => { setOpen(true); dialog.current?.showModal() }}>{label}</button>
      <dialog ref={dialog} className="window" aria-label={title} onClose={() => { setOpen(false); setQuery('') }} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close() }}>
        {open && (
          <>
            <div className="head">
              <div className="title">
                <h2>{title}</h2>
                <button type="button" className="secondary" onClick={() => dialog.current?.close()}>Cerrar</button>
              </div>
              {names && <input type="search" aria-label="Buscar integrante" placeholder="Buscar integrante" value={query} onChange={(e) => setQuery(e.target.value)} />}
            </div>
            <div className="inside">
              <div className={className}>{shown}</div>
              {!shown.length && <p className="muted">Nadie coincide con la búsqueda.</p>}
            </div>
          </>
        )}
      </dialog>
    </>
  )
}
