import { NavLink } from 'react-router-dom'
import type { NavigationItem } from '../navigation'

interface SidebarItemProps {
  item: NavigationItem
  onNavigate?: () => void
}

export function SidebarItem({ item, onNavigate }: SidebarItemProps) {
  const Icon = item.icon

  return (
    <NavLink
      to={item.to}
      onClick={onNavigate}
      aria-label={item.label}
      title={item.label}
      className={({ isActive }) =>
        [
          'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-300 focus-visible:ring-offset-2 focus-visible:ring-offset-sage-900',
          isActive
            ? 'bg-sage-100 text-sage-900 shadow-sm'
            : 'text-sage-100/80 hover:bg-sage-800/70 hover:text-white',
        ].join(' ')
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 ${isActive ? 'text-sage-700' : 'text-sage-200'}`}
          />
          <span className="truncate">{item.label}</span>
        </>
      )}
    </NavLink>
  )
}
