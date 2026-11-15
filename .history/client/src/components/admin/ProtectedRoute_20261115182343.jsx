import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

function ProtectedRoute() {
  const { admin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="px-6 py-20 text-center">Loading...</p>;
  }

  if (!admin) {
    // Remember where they wanted to go, so we can return after login
    return (
      <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
    );
  }

  return <Outlet />;
}

export default ProtectedRoute;
