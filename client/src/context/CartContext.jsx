import { createContext, useContext, useEffect, useState } from "react";

const CartContext = createContext(null);
const STORAGE_KEY = "anoora_cart";

// Read the saved cart once, when the app starts
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return []; // corrupted or unavailable storage: start empty
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);
  const [isOpen, setIsOpen] = useState(false);

  // Save every change
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage full or blocked: the cart still works until refresh
    }
  }, [items]);

  // newItem: { variantId, productId, slug, name, color, size, unitPrice, image, stock }
  function addItem(newItem, quantity = 1) {
    setItems((prev) => {
      const existing = prev.find((i) => i.variantId === newItem.variantId);

      if (existing) {
        return prev.map((i) =>
          i.variantId === newItem.variantId
            ? {
                ...i,
                stock: newItem.stock,
                quantity: Math.min(i.quantity + quantity, newItem.stock),
              }
            : i,
        );
      }
      return [
        ...prev,
        { ...newItem, quantity: Math.min(quantity, newItem.stock) },
      ];
    });
    setIsOpen(true);
  }

  function updateQuantity(variantId, quantity) {
    setItems((prev) =>
      prev.map((i) =>
        i.variantId === variantId
          ? { ...i, quantity: Math.min(Math.max(quantity, 1), i.stock) }
          : i,
      ),
    );
  }

  function removeItem(variantId) {
    setItems((prev) => prev.filter((i) => i.variantId !== variantId));
  }

  function clearCart() {
    setItems([]);
  }

  // Derived values: computed from `items`, never stored separately
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const value = {
    items,
    itemCount,
    subtotal,
    isOpen,
    openCart: () => setIsOpen(true),
    closeCart: () => setIsOpen(false),
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// The hook every component uses to read the cart
export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used inside <CartProvider>");
  }
  return context;
}
