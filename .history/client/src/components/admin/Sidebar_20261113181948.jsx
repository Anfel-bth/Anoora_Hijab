import { NavLink, Link } from "react-router-dom";

const links = [
  { to: "/admin", label: "Overview & Analytics", end: true },
  { to: "/admin/products", label: "Products & Categories" },
  { to: "/admin/orders/new", label: "New orders" },
  { to: "/admin/orders/confirmed", label: "Confirmed" },
  { to: "/admin/orders/cancelled", label: "Cancelled" },
  { to: "/admin/settings", label: "Settings" },
];

function Sidebar() {
  return (
    <aside className="w-64 shrink-0 border-r border-line bg-white p-4">
      <Link
        to="/admin"
        className="mb-8 block px-3 font-display text-4xl text-blush"
      >
        Anóora
      </Link>

      <nav className="flex flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `rounded-xl px-3 py-2.5 text-sm ${
                isActive
                  ? "bg-blush-soft font-semibold text-wine"
                  : "text-muted hover:bg-canvas"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}

export default Sidebar;
