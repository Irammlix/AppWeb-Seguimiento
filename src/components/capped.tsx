/** Máximo 5 a la vista. El resto se despliega en una caja con desplazamiento, sin alargar la pantalla. */
export function Capped({ items }: { items: React.ReactNode[] }) {
  return (
    <>
      {items.slice(0, 5)}
      {items.length > 5 && (
        <details className="more">
          <summary className="button secondary">Ver más</summary>
          <div className="rest">{items.slice(5)}</div>
        </details>
      )}
    </>
  )
}
