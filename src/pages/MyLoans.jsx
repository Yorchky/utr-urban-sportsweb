import AppHeader from "../components/AppHeader";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../services/api";

function MyLoans() {
  const [loans, setLoans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadLoans = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await apiFetch("/api/sports/loans");
        setLoans(Array.isArray(data) ? data : data?.loans || []);
      } catch (err) {
        setError(err.message || "No se pudieron cargar los préstamos.");
      } finally {
        setLoading(false);
      }
    };

    loadLoans();
  }, []);

  const activeLoans = loans.filter(
    (loan) =>
      String(loan.estatus || loan.estado || "").toUpperCase() === "ACTIVO"
  );

  const finishedLoans = loans.filter(
    (loan) =>
      String(loan.estatus || loan.estado || "").toUpperCase() === "FINALIZADO"
  );

  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return value;

    return date.toLocaleString("es-MX");
  };

  const getItemName = (loan) => {
    if (typeof loan.item === "string" && loan.item.trim()) {
      return loan.item;
    }

    return (
      loan.item?.nombre ||
      loan.item?.name ||
      loan.itemNombre ||
      loan.nombreItem ||
      "Material deportivo"
    );
  };

  const getUserName = (loan) => {
    if (typeof loan.usuario === "string" && loan.usuario.trim()) {
      return loan.usuario;
    }

    return (
      loan.usuario?.nombre ||
      loan.usuario?.name ||
      loan.usuarioNombre ||
      "—"
    );
  };

  return (
    <div className="dashboard">
      <AppHeader active="loans" />

      <main className="loans-content">
        <div className="page-heading">
          <div>
            <h1>My Loans</h1>
            <p>Consulta tus préstamos y su estado actual.</p>
          </div>

          <Link to="/inventario" className="new-loan-button">
            New Loan
          </Link>
        </div>

        <section className="loans-summary">
          <div className="summary-card">
            <span>Total Loans</span>
            <h2>{loans.length}</h2>
          </div>

          <div className="summary-card">
            <span>Active Loans</span>
            <h2>{activeLoans.length}</h2>
          </div>

          <div className="summary-card">
            <span>Finished Loans</span>
            <h2>{finishedLoans.length}</h2>
          </div>
        </section>

        <section className="loans-table-container">
          <h2>Loan History</h2>

          {loading && <p>Cargando préstamos...</p>}

          {error && <p className="unavailable">{error}</p>}

          {!loading && !error && (
            <table className="loans-table">
              <thead>
                <tr>
                  <th>Equipment</th>
                  <th>Quantity</th>
                  <th>User</th>
                  <th>Pickup Date</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {loans.length === 0 ? (
                  <tr>
                    <td colSpan="5">
                      Todavía no tienes préstamos registrados.
                    </td>
                  </tr>
                ) : (
                  loans.map((loan, index) => {
                    const status = String(
                      loan.estatus || loan.estado || "SIN ESTADO"
                    ).toUpperCase();

                    return (
                      <tr key={loan.loanId || loan.id || index}>
                        <td>{getItemName(loan)}</td>
                        <td>{loan.cantidad ?? "—"}</td>
                        <td>{getUserName(loan)}</td>
                        <td>{formatDate(loan.horaSalida)}</td>
                        <td>
                          <span
                            className={
                              status === "ACTIVO"
                                ? "loan-status active"
                                : "loan-status finished"
                            }
                          >
                            {status}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </section>
      </main>

      <footer className="dashboard-footer">
        UTR SPORTS © 2026
      </footer>
    </div>
  );
}

export default MyLoans;
