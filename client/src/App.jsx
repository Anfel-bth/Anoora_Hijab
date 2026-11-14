import { BrowserRouter, Routes, Route } from "react-router-dom";
import StoreLayout from "./layouts/StoreLayout";
import AdminLayout from "./layouts/AdminLayout";
import PlaceholderPage from "./components/ui/PlaceholderPage";
import Home from "./pages/store/Home";
import Shop from "./pages/store/Shop";
import Product from "./pages/store/Product";
import { CartProvider } from "./context/CartContext";

function App() {
  return (
    <CartProvider>
      <BrowserRouter>
        <Routes>
          {/* Customer store */}
          <Route element={<StoreLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/product/:slug" element={<Product />} />
            <Route
              path="/categories"
              element={<PlaceholderPage title="Categories" />}
            />
            <Route
              path="/checkout"
              element={<PlaceholderPage title="Checkout" />}
            />
            <Route path="/about" element={<PlaceholderPage title="About" />} />
            <Route
              path="/contact"
              element={<PlaceholderPage title="Contact" />}
            />
          </Route>

          {/* Admin dashboard */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route
              index
              element={<PlaceholderPage title="Overview & Analytics" />}
            />
            <Route
              path="products"
              element={<PlaceholderPage title="Products & Categories" />}
            />
            <Route
              path="orders/new"
              element={<PlaceholderPage title="New orders" />}
            />
            <Route
              path="orders/confirmed"
              element={<PlaceholderPage title="Confirmed orders" />}
            />
            <Route
              path="orders/cancelled"
              element={<PlaceholderPage title="Cancelled orders" />}
            />
            <Route
              path="settings"
              element={<PlaceholderPage title="Settings" />}
            />
          </Route>

          {/* Anything else */}
          <Route
            path="*"
            element={<PlaceholderPage title="Page not found" />}
          />
        </Routes>
      </BrowserRouter>
    </CartProvider>
  );
}

export default App;
