import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function AppHeader({ active }) {
  const navigate = useNavigate();
  const { user, logout, isAdmin } = useAuth();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      <h2>UTR SPORTS</h2>
      <span className="brand-separator">/</span>

      <nav>
        <Link
          className={active === "inventory" ? "active" : ""}
          to="/inventario"
        >
          Inventory
        </Link>

        {!isAdmin && (
          <Link
            className={active === "loans" ? "active" : ""}
            to="/mis-prestamos"
          >
            My Loans
          </Link>
        )}

        {isAdmin && (
          <Link
            className={active === "admin" ? "active" : ""}
            to="/admin"
          >
            Administration
          </Link>
        )}
      </nav>

      <div className="user-menu">
        <span>
          {user?.nombre || user?.email || "Usuario"} · {isAdmin ? "ADMIN" : "USER"}
        </span>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>
    </header>
  );
}
