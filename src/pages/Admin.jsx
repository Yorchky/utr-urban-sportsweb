import AppHeader from "../components/AppHeader";
import { useEffect, useState } from "react";
import { apiFetch } from "../services/api";
import { useAuth } from "../context/AuthContext";

function getNextMaterialCode(items) {
  const usedNumbers = new Set(
    items
      .map((item) => {
        const match = String(item.codigo || "").match(/^DEP-(\d+)$/i);
        return match ? Number(match[1]) : null;
      })
      .filter((number) => number !== null),
  );

  let nextNumber = Math.max(0, ...usedNumbers) + 1;

  while (usedNumbers.has(nextNumber)) {
    nextNumber++;
  }

  return `DEP-${String(nextNumber).padStart(3, "0")}`;
}

function Admin() {
  const { user } = useAuth();

  const [items, setItems] = useState([]);
  const [loans, setLoans] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [errors, setErrors] = useState([]);

  const [form, setForm] = useState({
    codigo: "",
    nombre: "",
    deporte: "",
    estadoFisico: "BUENO",
    cantidadTotal: 1,
  });

  const [editingItemId, setEditingItemId] = useState(null);
  const [itemEdits, setItemEdits] = useState({});

  const [returningLoanId, setReturningLoanId] = useState(null);
  const [returnForm, setReturnForm] = useState({
    estadoDevolucion: "BUENO",
    notas: "",
  });

  const loadData = async () => {
    setLoading(true);
    setErrors([]);

    const results = await Promise.allSettled([
      apiFetch("/api/sports/items"),
      apiFetch("/api/sports/loans"),
      apiFetch("/api/users"),
    ]);

    const nextErrors = [];

    if (results[0].status === "fulfilled") {
      const data = results[0].value;
      setItems(Array.isArray(data) ? data : data?.items || []);
    } else {
      nextErrors.push(
        "Inventario: " + (results[0].reason?.message || "Error al cargar"),
      );
    }

    if (results[1].status === "fulfilled") {
      const data = results[1].value;
      setLoans(Array.isArray(data) ? data : data?.loans || []);
    } else {
      nextErrors.push(
        "Préstamos: " + (results[1].reason?.message || "Error al cargar"),
      );
    }

    if (results[2].status === "fulfilled") {
      const data = results[2].value;
      setUsers(Array.isArray(data) ? data : data?.users || []);
    } else {
      nextErrors.push(
        "Usuarios: " + (results[2].reason?.message || "Error al cargar"),
      );
    }

    setErrors(nextErrors);
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateItem = async (e) => {
    e.preventDefault();
    setMessage("");

    if (
      !form.nombre.trim() ||
      !form.deporte.trim() ||
      !Number.isInteger(Number(form.cantidadTotal)) ||
      Number(form.cantidadTotal) < 1
    ) {
      setMessage("Completa los campos correctamente.");
      return;
    }

    try {
      await apiFetch("/api/sports/items", {
        method: "POST",
        body: JSON.stringify({
          codigo: nextGeneratedCode,
          nombre: form.nombre.trim(),
          deporte: form.deporte.trim(),
          estadoFisico: form.estadoFisico,
          cantidadTotal: Number(form.cantidadTotal),
        }),
      });

      setMessage("Material registrado correctamente.");
      setForm({
        codigo: "",
        nombre: "",
        deporte: "",
        estadoFisico: "BUENO",
        cantidadTotal: 1,
      });

      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const startEditingItem = (item) => {
    setEditingItemId(item.id);
    setItemEdits({
      ...itemEdits,
      [item.id]: {
        estadoFisico: item.estadoFisico || "BUENO",
        cantidadTotal: item.cantidadTotal ?? 1,
      },
    });
  };

  const handleSaveItem = async (item) => {
    const edit = itemEdits[item.id];

    if (
      !edit ||
      !Number.isInteger(Number(edit.cantidadTotal)) ||
      Number(edit.cantidadTotal) < 1
    ) {
      setMessage("La cantidad debe ser un número entero mayor que cero.");
      return;
    }

    try {
      await apiFetch(`/api/sports/items/${item.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          estadoFisico: edit.estadoFisico,
          cantidadTotal: Number(edit.cantidadTotal),
        }),
      });

      setMessage("Material actualizado correctamente.");
      setEditingItemId(null);
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleReturn = async (loan) => {
    try {
      await apiFetch(`/api/sports/loans/${loan.loanId}/return`, {
        method: "PATCH",
        body: JSON.stringify({
          estadoDevolucion: returnForm.estadoDevolucion,
          notas: returnForm.notas.trim(),
        }),
      });

      setMessage("Devolución registrada correctamente.");
      setReturningLoanId(null);
      setReturnForm({
        estadoDevolucion: "BUENO",
        notas: "",
      });

      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleRoleChange = async (targetUser, rol) => {
    if (String(targetUser.id) === String(user?.id)) {
      setMessage("No puedes cambiar tu propio rol.");
      return;
    }

    try {
      await apiFetch(`/api/users/${targetUser.id}/role`, {
        method: "PATCH",
        body: JSON.stringify({ rol }),
      });

      setMessage(`Rol de ${targetUser.nombre} actualizado.`);
      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const handleToggleStatus = async (targetUser) => {
    if (String(targetUser.id) === String(user?.id)) {
      setMessage("No puedes desactivar tu propia cuenta.");
      return;
    }

    try {
      await apiFetch(`/api/users/${targetUser.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          activo: !targetUser.activo,
        }),
      });

      setMessage(
        targetUser.activo
          ? "Usuario desactivado correctamente."
          : "Usuario activado correctamente.",
      );

      await loadData();
    } catch (error) {
      setMessage(error.message);
    }
  };

  const activeLoans = loans.filter(
    (loan) => String(loan.estatus || "").toUpperCase() === "ACTIVO",
  );

  const nameOptions = [
    ...new Set(items.map((item) => item.nombre).filter(Boolean)),
  ];

  const sportOptions = [
    ...new Set([
      ...items.map((item) => item.deporte).filter(Boolean),
      "Fútbol",
      "Básquetbol",
      "Voleibol",
      "Béisbol",
      "Tenis",
      "Atletismo",
      "Otro",
    ]),
  ];
  const nextGeneratedCode = getNextMaterialCode(items);

  return (
    <div className="dashboard">
      <AppHeader active="admin" />

      <main className="inventory-content">
        <div className="page-heading">
          <div>
            <h1>Panel de administración</h1>
            <p>Gestión de material, préstamos y usuarios.</p>
          </div>

          <button className="primary-button" onClick={loadData}>
            Actualizar datos
          </button>
        </div>

        {message && <p role="status">{message}</p>}

        {errors.map((error, index) => (
          <p className="unavailable" key={index}>
            {error}
          </p>
        ))}

        {loading ? (
          <p>Cargando información...</p>
        ) : (
          <>
            <section className="loans-summary">
              <div className="summary-card">
                <span>Materiales</span>
                <h2>{items.length}</h2>
              </div>

              <div className="summary-card">
                <span>Préstamos activos</span>
                <h2>{activeLoans.length}</h2>
              </div>

              <div className="summary-card">
                <span>Usuarios</span>
                <h2>{users.length}</h2>
              </div>
            </section>

            <section className="loans-table-container">
              <h2>Registrar material deportivo</h2>

              <form onSubmit={handleCreateItem} className="admin-form">
                <label>Código automático</label>
                <input
                  value={nextGeneratedCode}
                  readOnly
                  title="El código se genera automáticamente"
                />

                <label>Nombre</label>

                <input
                  list="materiales-disponibles"
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej. Balón de fútbol"
                  required
                />

                <datalist id="materiales-disponibles">
                  {nameOptions.map((name) => (
                    <option key={name} value={name} />
                  ))}
                </datalist>

                <label>Deporte</label>

                <input
                  list="deportes-disponibles"
                  value={form.deporte}
                  onChange={(e) =>
                    setForm({ ...form, deporte: e.target.value })
                  }
                  placeholder="Selecciona o escribe un deporte"
                  required
                />

                <datalist id="deportes-disponibles">
                  {sportOptions.map((sport) => (
                    <option key={sport} value={sport} />
                  ))}
                </datalist>

                <label>Estado físico</label>
                <select
                  value={form.estadoFisico}
                  onChange={(e) =>
                    setForm({ ...form, estadoFisico: e.target.value })
                  }
                >
                  <option value="NUEVO">NUEVO</option>
                  <option value="BUENO">BUENO</option>
                  <option value="DESGASTADO">DESGASTADO</option>
                </select>

                <label>Cantidad total</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.cantidadTotal}
                  onChange={(e) =>
                    setForm({ ...form, cantidadTotal: e.target.value })
                  }
                  required
                />

                <button className="primary-button" type="submit">
                  Registrar material
                </button>
              </form>
            </section>

            <section className="loans-table-container">
              <h2>Inventario deportivo</h2>

              <table className="inventory-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Material</th>
                    <th>Deporte</th>
                    <th>Estado</th>
                    <th>Total</th>
                    <th>Disponibles</th>
                    <th>Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item) => {
                    const editing = editingItemId === item.id;
                    const edit = itemEdits[item.id] || {};

                    return (
                      <tr key={item.id}>
                        <td>{item.codigo}</td>
                        <td>{item.nombre}</td>
                        <td>{item.deporte}</td>

                        <td>
                          {editing ? (
                            <select
                              value={edit.estadoFisico}
                              onChange={(e) =>
                                setItemEdits({
                                  ...itemEdits,
                                  [item.id]: {
                                    ...edit,
                                    estadoFisico: e.target.value,
                                  },
                                })
                              }
                            >
                              <option value="NUEVO">NUEVO</option>
                              <option value="BUENO">BUENO</option>
                              <option value="DESGASTADO">DESGASTADO</option>
                            </select>
                          ) : (
                            item.estadoFisico
                          )}
                        </td>

                        <td>
                          {editing ? (
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={edit.cantidadTotal}
                              onChange={(e) =>
                                setItemEdits({
                                  ...itemEdits,
                                  [item.id]: {
                                    ...edit,
                                    cantidadTotal: e.target.value,
                                  },
                                })
                              }
                            />
                          ) : (
                            item.cantidadTotal
                          )}
                        </td>

                        <td>
                          {item.disponibles ?? item.cantidadDisponible ?? "—"}
                        </td>

                        <td>
                          {editing ? (
                            <>
                              <button
                                className="primary-button"
                                onClick={() => handleSaveItem(item)}
                              >
                                Guardar
                              </button>

                              <button
                                className="select-button"
                                onClick={() => setEditingItemId(null)}
                              >
                                Cancelar
                              </button>
                            </>
                          ) : (
                            <button
                              className="select-button"
                              onClick={() => startEditingItem(item)}
                            >
                              Editar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <section className="loans-table-container">
              <h2>Préstamos y devoluciones</h2>

              <table className="loans-table">
                <thead>
                  <tr>
                    <th>Material</th>
                    <th>Usuario</th>
                    <th>Cantidad</th>
                    <th>Salida</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>

                <tbody>
                  {loans.map((loan) => (
                    <tr key={loan.loanId}>
                      <td>{loan.item || "—"}</td>
                      <td>{loan.usuario || "—"}</td>
                      <td>{loan.cantidad}</td>
                      <td>
                        {loan.horaSalida
                          ? new Date(loan.horaSalida).toLocaleString("es-MX")
                          : "—"}
                      </td>
                      <td>{loan.estatus}</td>

                      <td>
                        {String(loan.estatus).toUpperCase() === "ACTIVO" ? (
                          returningLoanId === loan.loanId ? (
                            <div>
                              <select
                                value={returnForm.estadoDevolucion}
                                onChange={(e) =>
                                  setReturnForm({
                                    ...returnForm,
                                    estadoDevolucion: e.target.value,
                                  })
                                }
                              >
                                <option value="BUENO">BUENO</option>
                                <option value="DANADO">DAÑADO</option>
                              </select>

                              <input
                                type="text"
                                placeholder="Notas (opcional)"
                                value={returnForm.notas}
                                onChange={(e) =>
                                  setReturnForm({
                                    ...returnForm,
                                    notas: e.target.value,
                                  })
                                }
                              />

                              <button
                                className="primary-button"
                                onClick={() => handleReturn(loan)}
                              >
                                Confirmar devolución
                              </button>

                              <button
                                className="select-button"
                                onClick={() => setReturningLoanId(null)}
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              className="select-button"
                              onClick={() => {
                                setReturningLoanId(loan.loanId);
                                setReturnForm({
                                  estadoDevolucion: "BUENO",
                                  notas: "",
                                });
                              }}
                            >
                              Recibir devolución
                            </button>
                          )
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="loans-table-container">
              <h2>Administrar usuarios</h2>

              <table className="loans-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Matrícula</th>
                    <th>Correo</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Actualizar rol</th>
                    <th>Cuenta</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((targetUser) => {
                    const isCurrentUser =
                      String(targetUser.id) === String(user?.id);

                    return (
                      <tr key={targetUser.id}>
                        <td>{targetUser.nombre}</td>
                        <td>{targetUser.matricula}</td>
                        <td>{targetUser.email}</td>
                        <td>{targetUser.rol}</td>
                        <td>{targetUser.activo ? "Activo" : "Inactivo"}</td>

                        <td>
                          <select
                            value={targetUser.rol}
                            disabled={isCurrentUser}
                            onChange={(e) =>
                              handleRoleChange(targetUser, e.target.value)
                            }
                          >
                            <option value="USER">USER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        </td>

                        <td>
                          <button
                            className="select-button"
                            disabled={isCurrentUser}
                            onClick={() => handleToggleStatus(targetUser)}
                          >
                            {targetUser.activo ? "Desactivar" : "Activar"}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

export default Admin;

