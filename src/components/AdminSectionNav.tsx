import { NavLink } from 'react-router'

// Switches between the two parts of the staff portal.
export function AdminSectionNav() {
  return (
    <nav className="admin-section-nav" aria-label="Administration">
      <NavLink to="/admin" end>Kurstillfällen</NavLink>
      <NavLink to="/admin/forfragningar">Förfrågningar</NavLink>
    </nav>
  )
}
