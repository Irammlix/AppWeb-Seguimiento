'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

/** Enlace del menú que marca la sección actual. */
export function NavLink({ href, children, ...props }: { href: string; children: React.ReactNode; className?: string; title?: string }) {
  const path = usePathname()
  const section = href.split('?')[0]
  const current = section === '/' ? path === '/' : path.startsWith(section)
  return <Link href={href} aria-current={current ? 'page' : undefined} {...props}>{children}</Link>
}
