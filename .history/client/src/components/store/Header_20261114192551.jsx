import { NavLink, Link } from "react-router-dom";
import { Search, Heart, ShoppingBag } from "lucide-react";
import { useCart } from "../../context/CartContext";

const links = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/categories", label: "Categories" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
];

function Header() {
  const { itemCount, openCart } = useCart();

  return (
    <header>
      <div className="bg-blush-soft py-2 text-center text-xs">
        Free delivery to all 58 wilayas on orders over [AMOUNT] DA
      </div>

      <div className="border-b border-line">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link to="/" className="font-display text-4xl text-blush">
            Anóora
          </Link>

          <nav className="hidden gap-8 text-sm md:flex">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  isActive ? "font-medium text-berry" : "hover:text-berry"
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <button className="flex h-9 w-9 items-center justify-center rounded-full border border-line">
              <Search size={16} />
            </button>

            <button className="flex h-9 w-9 items-center justify-center rounded-full border border-line">
              <Heart size={16} />
            </button>

            {/* Shopping bag with cart count */}
            <button
              onClick={openCart}
              aria-label="Open cart"
              className="relative flex h-9 w-9 items-center justify-center rounded-full bg-blush"
            >
              <ShoppingBag size={16} />

              {itemCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[10px] font-semibold text-white">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
