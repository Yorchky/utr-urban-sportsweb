import AppHeader from "../components/AppHeader";

import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { apiFetch } from "../services/api";

function RequestLoan() {
  const navigate = useNavigate();
  const location = useLocation();

  const selectedItem = location.state || {};

  const [formData, setFormData] = useState({
    quantity: 1,
    canchaOActividad: "",
  });

  const [loading, setLoading] = useState(false);

  const available = selectedItem.available ?? 0;

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedItem.itemId) {
      alert("Selecciona un artÃ­culo desde el inventario.");
      return;
    }

    if (
      !formData.canchaOActividad.trim() ||
      !formData.quantity
    ) {
      alert("Completa todos los campos.");
      return;
    }

    const quantity = Number(formData.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      alert("La cantidad debe ser un nÃºmero entero mayor que cero.");
      return;
    }

    if (quantity > available) {
      alert(`Solo hay ${available} unidades disponibles.`);
      return;
    }

    try {
      setLoading(true);

      await apiFetch("/api/sports/loans", {
        method: "POST",
        body: JSON.stringify({
          itemId: selectedItem.itemId,
          cantidad: quantity,
          canchaOActividad: formData.canchaOActividad.trim(),
        }),
      });

      alert("Solicitud de prestamo registrada correctamente.");
      navigate("/mis-prestamos");
    } catch (error) {
      alert(error.message || "No se pudo registrar el prestamo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dashboard">
      <AppHeader active="inventory" />

      <main className="loan-content">
        <Link className="back-link" to="/inventario">
          ⬅ Inventory
        </Link>

        <h1>Request Loan</h1>

        <form className="loan-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Equipment</label>
            <input
              type="text"
              value={selectedItem.equipment || "No equipment selected"}
              disabled
            />
          </div>

          <div className="form-group">
            <label>Available quantity</label>
            <input type="number" value={available} disabled />
          </div>

          <div className="form-group">
            <label>Quantity</label>
            <input
              type="number"
              name="quantity"
              min="1"
              max={available}
              value={formData.quantity}
              onChange={handleChange}
              disabled={!selectedItem.itemId || available <= 0}
            />
          </div>

          <div className="form-group">
            <label>Court or activity</label>
            <input
              type="text"
              name="canchaOActividad"
              placeholder="Example: Basketball court"
              value={formData.canchaOActividad}
              onChange={handleChange}
            />
          </div>

          <p className="availability-text">
            Available units: {available}
          </p>

          <div className="loan-actions">
            <button
              type="submit"
              disabled={loading || !selectedItem.itemId || available <= 0}
            >
              {loading ? "Sending..." : "Submit Request"}
            </button>

            <button
              type="button"
              className="cancel-button"
              onClick={() => navigate("/inventario")}
            >
              Cancel
            </button>
          </div>
        </form>
      </main>

      <footer className="dashboard-footer">
        <span>Universidad Tecnológica El Retoño</span>
        <span>Prestamo de equipo deportivo</span>
      </footer>
    </div>
  );
}

export default RequestLoan;

