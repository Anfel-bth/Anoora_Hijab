import { BrowserRouter, Routes, Route } from "react-router-dom";
import { CartProvider } from "./context/CartContext";
import { AuthProvider } from "./context/AuthContext";
import StoreLayout from "./layouts/StoreLayout";
import AdminLayout from "./layouts/AdminLayout";
import ProtectedRoute from "./components/admin/ProtectedRoute";
import PlaceholderPage from "./components/ui/PlaceholderPage";
import Home from "./pages/store/Home";
import Shop from "./pages/store/Shop";
import Product from "./pages/store/Product";
import Checkout from "./pages/store/Checkout";
import AdminLogin from "./pages/admin/Login";

function App() {
  return (
    <CartProvider>
      <AuthProvider>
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
              <Route path="/checkout" element={<Checkout />} />
              <Route
                path="/about"
                element={<PlaceholderPage title="About" />}
              />
              <Route
                path="/contact"
                element={<PlaceholderPage title="Contact" />}
              />
            </Route>

            {/* Admin login (public) */}
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* Admin dashboard (protected) */}
            <Route path="/admin" element={<ProtectedRoute />}>
              <Route element={<AdminLayout />}>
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
            </Route>

            {/* Anything else */}
            <Route
              path="*"
              element={<PlaceholderPage title="Page not found" />}
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </CartProvider>
  );
}

export default App;
