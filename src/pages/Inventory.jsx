import AppHeader from "../components/AppHeader";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { apiFetch } from "../services/api";

function Inventory() {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [search, setSearch] = useState("");
  const [sport, setSport] = useState("All Sports");
  const [equipment, setEquipment] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadEquipment = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await apiFetch("/api/sports/items");
        setEquipment(Array.isArray(data) ? data : data.items || []);
      } catch (err) {
        setError(err.message || "No se pudo cargar el inventario");
      } finally {
        setLoading(false);
      }
    };

    loadEquipment();
  }, []);

  const sports = useMemo(() => {
    const uniqueSports = equipment
      .map((item) =>
        (item.deporte || item.deporteNombre || item.sport || "").trim()
      )
      .filter(Boolean);

    return [...new Set(uniqueSports)].sort((a, b) =>
      a.localeCompare(b, "es", { sensitivity: "base" })
    );
  }, [equipment]);

  const filteredEquipment = equipment.filter((item) => {
    const name = (item.nombre || item.name || "").toLowerCase();
    const sportName = (
      item.deporte ||
      item.deporteNombre ||
      item.sport ||
      ""
    ).trim();

    const matchesSearch = name.includes(search.trim().toLowerCase());
    const matchesSport =
      sport === "All Sports" || sportName === sport;

    return matchesSearch && matchesSport;
  });

  const handleSelect = (item) => {
    if (isAdmin) return;

    const available =
      item.cantidadDisponible ??
      item.disponibles ??
      item.available ??
      0;

    if (available <= 0) return;

    navigate("/solicitar-prestamo", {
      state: {
        equipment: item.nombre || item.name,
        itemId: item.id,
        available,
      },
    });
  };

  return (
    <div className="dashboard">
      <AppHeader active="inventory" />

      <main className="inventory-content">
        <div className="page-heading">
          <h1>Inventory</h1>
          {!isAdmin && (
            <button
              className="primary-button"
              onClick={() => document.getElementById("inventory-list")?.scrollIntoView({ behavior: "smooth" })}
            >
              Request Loan
            </button>
          )}
        </div>

        <div className="inventory-filters">
          <input
            type="text"
            placeholder="Search equipment"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={sport}
            onChange={(e) => setSport(e.target.value)}
          >
            <option value="All Sports">All Sports</option>

            {sports.map((sportName) => (
              <option key={sportName} value={sportName}>
                {sportName}
              </option>
            ))}
          </select>
        </div>

        {loading && <p>Loading inventory...</p>}

        {error && <p className="unavailable">{error}</p>}

        {!loading && !error && (
          <>
            <div id="inventory-list" className="inventory-table-container">
              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Equipment</th>
                    <th>Sport</th>
                    <th>Available</th>
                    {!isAdmin && <th>Action</th>}
                  </tr>
                </thead>

                <tbody>
                  {filteredEquipment.length > 0 ? (
                    filteredEquipment.map((item) => {
                      const available =
                        item.cantidadDisponible ??
                        item.disponibles ??
                        item.available ??
                        0;

                      return (
                        <tr key={item.id}>
                          <td>{item.nombre || item.name}</td>
                          <td>
                            {item.deporte ||
                              item.deporteNombre ||
                              item.sport}
                          </td>
                          <td>{available}</td>
                          {!isAdmin && (
                            <td>
                              {available > 0 ? (
                                <button
                                  className="select-button"
                                  onClick={() => handleSelect(item)}
                                >
                                  Select
                                </button>
                              ) : (
                                <span className="unavailable">
                                  Unavailable
                                </span>
                              )}
                            </td>
                          )}
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        colSpan={isAdmin ? 3 : 4}
                        className="empty-inventory"
                      >
                        No equipment found for this sport.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <p className="item-count">
              {filteredEquipment.length} items
            </p>
          </>
        )}
      </main>

      <footer className="dashboard-footer">
        <span>Universidad Tecnológica El Retoño</span>
        <span>Prestamo de equipo deportivo</span>
      </footer>
    </div>
  );
}

export default Inventory;



