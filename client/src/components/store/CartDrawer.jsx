import { useEffect } from "react";
import { Link } from "react-router-dom";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { imageUrl } from "../../utils/imageUrl";
import { tintFor } from "../../utils/tints";

function CartDrawer() {
  const { items, subtotal, isOpen, closeCart, updateQuantity, removeItem } =
    useCart();

  // Close with the Escape key while the drawer is open
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e) {
      if (e.key === "Escape") closeCart();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeCart]);

  return (
    <>
      {/* Dark overlay: clicking it closes the drawer */}
      <div
        onClick={closeCart}
        className={`fixed inset-0 z-40 bg-black/30 transition-opacity ${
          isOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Panel */}
      <aside
        aria-hidden={!isOpen}
        className={`fixed top-0 right-0 z-50 flex h-full w-full max-w-md flex-col bg-white shadow-xl transition-all duration-300 ${
          isOpen ? "visible translate-x-0" : "invisible translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-5">
          <h2 className="font-display text-3xl">Your cart</h2>
          <button
            onClick={closeCart}
            aria-label="Close cart"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-line"
          >
            <X size={16} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-muted">Your cart is empty.</p>
            <Link
              to="/shop"
              onClick={closeCart}
              className="rounded-full bg-blush px-7 py-3 text-sm font-semibold"
            >
              Start shopping
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {items.map((item) => {
                const image = imageUrl(item.image);
                return (
                  <li key={item.variantId} className="flex gap-4">
                    <Link
                      to={`/product/${item.slug}`}
                      onClick={closeCart}
                      className={`h-24 w-20 shrink-0 overflow-hidden rounded-2xl ${tintFor(item.productId)}`}
                    >
                      {image && (
                        <img
                          src={image}
                          alt={item.name}
                          className="h-full w-full object-cover"
                        />
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col">
                      <div className="flex justify-between gap-2">
                        <p className="text-sm">{item.name}</p>
                        <button
                          onClick={() => removeItem(item.variantId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-muted hover:text-wine"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                      <p className="text-xs text-muted">
                        {item.color} · {item.size}
                      </p>

                      <div className="mt-auto flex items-center justify-between">
                        <div className="flex items-center gap-3 rounded-full border border-line px-3 py-1">
                          <button
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity - 1)
                            }
                            disabled={item.quantity <= 1}
                            aria-label="Decrease quantity"
                            className="disabled:opacity-30"
                          >
                            <Minus size={12} />
                          </button>
                          <span className="w-4 text-center text-sm">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() =>
                              updateQuantity(item.variantId, item.quantity + 1)
                            }
                            disabled={item.quantity >= item.stock}
                            aria-label="Increase quantity"
                            className="disabled:opacity-30"
                          >
                            <Plus size={12} />
                          </button>
                        </div>
                        <p className="text-sm font-semibold text-berry">
                          {item.unitPrice * item.quantity} DA
                        </p>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-line px-6 py-5">
              <div className="mb-1 flex justify-between text-sm">
                <span>Subtotal</span>
                <span className="font-semibold">{subtotal} DA</span>
              </div>
              <p className="mb-4 text-xs text-muted">
                Delivery fee is calculated at checkout.
              </p>
              <Link
                to="/checkout"
                onClick={closeCart}
                className="block rounded-full bg-blush py-3 text-center text-sm font-semibold"
              >
                Checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </>
  );
}

export default CartDrawer;
