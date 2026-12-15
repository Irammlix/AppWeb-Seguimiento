import { SeeAll } from './see-all'

/** Máximo 5 a la vista. La lista completa se abre en una ventana flotante. */
export function Capped({ title, items, className }: { title: string; items: React.ReactNode[]; className?: string }) {
  return (
    <>
      {items.slice(0, 5)}
      {items.length > 5 && <SeeAll title={title} items={items} className={className} />}
    </>
  )
}
