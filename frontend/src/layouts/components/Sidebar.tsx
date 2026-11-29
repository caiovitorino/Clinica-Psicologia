import { HeartHandshake, X } from 'lucide-react'
import { useEffect } from 'react'
import { useAuth } from '../../features/auth/hooks/useAuth'
import { PROFILE_LABELS } from '../../features/auth/permissions'
import { initialsFor } from '../../features/auth/utils/user'
import { navigationItemsFor } from '../navigation'
import { SidebarItem } from './SidebarItem'

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

interface SidebarContentProps {
  onNavigate?: () => void
  onClose?: () => void
  showCloseButton?: boolean
}

function SidebarContent({ onNavigate, onClose, showCloseButton = false }: SidebarContentProps) {
  const { user } = useAuth()
  const items = navigationItemsFor(user?.perfil ?? null)

  return (
    <div className="flex h-full flex-col bg-sage-900 text-sage-100">
      <div className="flex items-center justify-between gap-3 px-5 py-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage-100 text-sage-800">
            <HeartHandshake aria-hidden="true" className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-base font-semibold tracking-tight text-white">Psicogestão</p>
            <p className="truncate text-xs text-sage-200">Gestão clínica</p>
          </div>
        </div>

        {showCloseButton && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu lateral"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sage-100 transition-colors hover:bg-sage-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-300 lg:hidden"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav aria-label="Navegação principal" className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((item) => (
          <SidebarItem key={item.to} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="border-t border-sage-800 px-5 py-4">
        {user && (
          <div className="mb-4 flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-sage-700 text-xs font-semibold text-white"
            >
              {initialsFor(user.nome)}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-white">{user.nome}</p>
              <p className="truncate text-[11px] text-sage-300">{PROFILE_LABELS[user.perfil]}</p>
            </div>
          </div>
        )}
        <p className="text-xs font-medium text-white/90">Psicogestão</p>
        <p className="mt-1 text-[11px] text-sage-300">Sistema de gestão clínica</p>
      </div>
    </div>
  )
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, onClose])

  return (
    <>
      <aside
        aria-label="Menu de navegação"
        className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-sage-800 lg:block"
      >
        <SidebarContent onNavigate={onClose} />
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Fechar overlay do menu"
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default bg-ink-900/45"
          />
          <aside
            id="app-sidebar"
            aria-label="Menu de navegação mobile"
            className="absolute inset-y-0 left-0 w-[min(20rem,85vw)] max-w-full shadow-2xl"
          >
            <SidebarContent showCloseButton onClose={onClose} onNavigate={onClose} />
          </aside>
        </div>
      )}
    </>
  )
}
