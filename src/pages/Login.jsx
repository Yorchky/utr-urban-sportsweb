import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const navigate = useNavigate();
  const { login, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email.trim() || !password) {
      alert("Completa tu correo y contraseña.");
      return;
    }

    try {
      const user = await login(email.trim(), password);

      alert("¡Inicio de sesión exitoso!");

      if (String(user?.rol || "").toUpperCase() === "ADMIN") {
        navigate("/admin");
      } else {
        navigate("/inventario");
      }
    } catch (error) {
      alert(error.message);
    }
  };

  return (
    <main className="login-container">
      <section className="login-card">
        <h1>URBAN SPORTS</h1>
        <h2>Iniciar sesión</h2>

        <form onSubmit={handleSubmit}>
          <label>Correo electrónico</label>
          <input
            type="email"
            placeholder="Ingresa tu correo"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <label>Contraseña</label>
          <input
            type="password"
            placeholder="Ingresa tu contraseña"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? "Iniciando sesión..." : "Entrar"}
          </button>
        </form>

        <p>
          ¿No tienes cuenta? <Link to="/registro">Regístrate</Link>
        </p>
      </section>
    </main>
  );
}

export default Login;
