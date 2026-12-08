
import { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

const STATUSES = [
  { value: "active", label: "Actif" },
  { value: "maintenance", label: "En maintenance" },
  { value: "out_of_service", label: "Hors service" },
];

const EMPTY_FORM = {
  registration_number: "",
  bus_name: "",
  capacity: "40",
  status: "active",
  equipments: [],
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function statusLabel(status) {
  return (
    STATUSES.find((item) => item.value === status)?.label ||
    status ||
    "Inconnu"
  );
}

function statusStyle(status) {
  switch (status) {
    case "active":
      return "bg-emerald-50 text-emerald-700";
    case "maintenance":
      return "bg-amber-50 text-amber-700";
    case "out_of_service":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function extractBusList(response) {
  // Laravel paginate(10):
  // { data: [...], current_page, last_page, total }
  if (Array.isArray(response?.data)) {
    return {
      buses: response.data,
      currentPage: Number(response.current_page) || 1,
      lastPage: Number(response.last_page) || 1,
      total: Number(response.total) || 0,
    };
  }

  // Compatible aussi avec { data: { data: [...] } }
  if (Array.isArray(response?.data?.data)) {
    return {
      buses: response.data.data,
      currentPage: Number(response.data.current_page) || 1,
      lastPage: Number(response.data.last_page) || 1,
      total: Number(response.data.total) || 0,
    };
  }

  throw new Error(
    "Format de réponse invalide pour les bus."
  );
}

// ====================================
// MODAL AJOUT / MODIFICATION
// ====================================

function BusFormModal({
  mode,
  form,
  setForm,
  availableEquipments,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  useEffect(() => {
    function handleEscape(event) {
      if (event.key === "Escape" && !saving) {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [onClose, saving]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function toggleEquipment(id) {
    setForm((previous) => {
      const selected = previous.equipments.includes(id);

      return {
        ...previous,
        equipments: selected
          ? previous.equipments.filter((value) => value !== id)
          : [...previous.equipments, id],
      };
    });
  }

  const isCreate = mode === "create";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="bus-modal-title"
        className="relative my-auto max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          aria-label="Fermer"
          onClick={onClose}
          disabled={saving}
          className="absolute right-5 top-5 rounded-full bg-slate-100 px-3 py-1 text-2xl text-slate-500 hover:bg-slate-200 disabled:opacity-50"
        >
          ×
        </button>

        <div className="mb-7">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
            🚌
          </div>

          <h2
            id="bus-modal-title"
            className="pr-8 text-2xl font-extrabold text-slate-900"
          >
            {isCreate
              ? "Ajouter un bus"
              : "Modifier le bus"}
          </h2>

          <p className="mt-2 text-sm text-slate-500">
            {isCreate
              ? "Renseignez les informations du nouveau véhicule."
              : "Modifiez les informations du véhicule."}
          </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-5">
          {/* IMMATRICULATION */}
          <div>
            <label
              htmlFor="bus-registration"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Immatriculation *
            </label>

            <input
              id="bus-registration"
              name="registration_number"
              type="text"
              required
              maxLength={50}
              value={form.registration_number}
              onChange={updateField}
              placeholder="Ex : 12345-A-6"
              className={inputClass}
            />
          </div>

          {/* NOM */}
          <div>
            <label
              htmlFor="bus-name"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Nom du bus
            </label>

            <input
              id="bus-name"
              name="bus_name"
              type="text"
              maxLength={100}
              value={form.bus_name}
              onChange={updateField}
              placeholder="Ex : Autocar Confort 01"
              className={inputClass}
            />
          </div>

          {/* CAPACITE */}
          <div>
            <label
              htmlFor="bus-capacity"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Capacité (nombre de sièges) *
            </label>

            <input
              id="bus-capacity"
              name="capacity"
              type="number"
              min={1}
              max={100}
              required={isCreate}
              disabled={!isCreate}
              value={form.capacity}
              onChange={updateField}
              className={`${inputClass} ${
                !isCreate
                  ? "cursor-not-allowed bg-slate-100 text-slate-500"
                  : ""
              }`}
            />

            <p className="mt-2 text-xs leading-5 text-slate-500">
              {isCreate
                ? "Laravel créera automatiquement les sièges du bus."
                : "La capacité ne peut pas être modifiée après création pour préserver les sièges et réservations."}
            </p>
          </div>

          {/* STATUT */}
          <div>
            <label
              htmlFor="bus-status"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Statut *
            </label>

            <select
              id="bus-status"
              name="status"
              value={form.status}
              onChange={updateField}
              required
              className={inputClass}
            >
              {STATUSES.map((status) => (
                <option
                  key={status.value}
                  value={status.value}
                >
                  {status.label}
                </option>
              ))}
            </select>
          </div>

          {/* EQUIPEMENTS */}
          <div>
            <p className="mb-3 text-sm font-bold text-slate-700">
              Équipements
            </p>

            {availableEquipments.length > 0 ? (
              <div className="grid gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                {availableEquipments.map((equipment) => (
                  <label
                    key={equipment.id}
                    className="flex cursor-pointer items-center gap-3 text-sm text-slate-700"
                  >
                    <input
                      type="checkbox"
                      checked={form.equipments.includes(
                        equipment.id
                      )}
                      onChange={() =>
                        toggleEquipment(equipment.id)
                      }
                      className="h-4 w-4 accent-blue-600"
                    />

                    {equipment.name}
                  </label>
                ))}
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                Aucun équipement disponible dans
                les bus actuellement chargés.
              </div>
            )}

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Cette liste contient uniquement les équipements
              connus des bus affichés, pas nécessairement
              tout le catalogue de la base de données.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              Annuler
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {saving
                ? "Enregistrement..."
                : isCreate
                  ? "Ajouter le bus"
                  : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ====================================
// PAGE GESTION DES BUS
// ====================================

export default function AdminBusesPage() {
  const [buses, setBuses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");

  // Recherche et filtres
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);

  // Rechargement volontaire
  const [reloadKey, setReloadKey] = useState(0);

  // Formulaire
  const [modalMode, setModalMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Équipements connus depuis les bus chargés
  const [editingEquipments, setEditingEquipments] = useState([]);

  const availableEquipments = useMemo(() => {
    const equipmentMap = new Map();

    for (const bus of buses) {
      if (!Array.isArray(bus.equipments)) continue;

      for (const equipment of bus.equipments) {
        if (equipment?.id && equipment?.name) {
          equipmentMap.set(equipment.id, {
            id: Number(equipment.id),
            name: equipment.name,
          });
        }
      }
    }

    for (const equipment of editingEquipments) {
      if (equipment?.id && equipment?.name) {
        equipmentMap.set(equipment.id, {
          id: Number(equipment.id),
          name: equipment.name,
        });
      }
    }

    return [...equipmentMap.values()].sort((a, b) =>
      a.name.localeCompare(b.name)
    );
  }, [buses, editingEquipments]);

  // ====================================
  // CHARGER BUS DEPUIS LARAVEL
  // ====================================

  useEffect(() => {
    let active = true;

    async function loadBuses() {
      setLoading(true);
      setError("");

      try {
        const query = new URLSearchParams({
          page: String(page),
        });

        if (search) {
          query.set("search", search);
        }

        if (status) {
          query.set("status", status);
        }

        const response = await api(
          `/api/admin/buses?${query.toString()}`
        );

        const result = extractBusList(response);

        if (active) {
          setBuses(result.buses);
          setLastPage(result.lastPage);
          setTotal(result.total);

          if (
            page > result.lastPage &&
            result.lastPage >= 1
          ) {
            setPage(result.lastPage);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err.message || "Impossible de charger les bus."
          );
          setBuses([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBuses();

    return () => {
      active = false;
    };
  }, [page, search, status, reloadKey]);

  // ====================================
  // RECHERCHE
  // ====================================

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(1);
  }

  // ====================================
  // OUVRIR MODAL AJOUT
  // ====================================

  function openCreate() {
    setModalMode("create");
    setEditingId(null);
    setEditingEquipments([]);
    setForm({ ...EMPTY_FORM, equipments: [] });
    setFormError("");
  }

  // ====================================
  // OUVRIR MODAL MODIFICATION
  // ====================================

  function openEdit(bus) {
    const equipmentList = Array.isArray(bus.equipments)
      ? bus.equipments
      : [];

    setModalMode("edit");
    setEditingId(bus.id);
    setEditingEquipments(equipmentList);

    setForm({
      registration_number: bus.registration_number || "",
      bus_name: bus.bus_name || "",
      capacity: String(bus.capacity ?? ""),
      status: bus.status || "active",
      equipments: equipmentList
        .map((equipment) => Number(equipment.id))
        .filter(Number.isInteger),
    });

    setFormError("");
  }

  function closeModal() {
    if (saving) return;

    setModalMode(null);
    setEditingId(null);
    setEditingEquipments([]);
    setFormError("");
  }

  // ====================================
  // ENREGISTRER AJOUT / MODIFICATION
  // ====================================

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setFormError("");
    setError("");
    setSuccess("");

    const payload = {
      registration_number:
        form.registration_number.trim(),
      bus_name: form.bus_name.trim() || null,
      status: form.status,
      equipments: form.equipments,
    };

    if (modalMode === "create") {
      payload.capacity = Number(form.capacity);
    }

    try {
      if (modalMode === "create") {
        await api(
          "/api/admin/buses",
          "POST",
          payload
        );

        setSuccess("Bus ajouté avec succès.");

        // Afficher tous les bus après création
        resetFilters();
      } else {
        await api(
          `/api/admin/buses/${editingId}`,
          "PATCH",
          payload
        );

        setSuccess("Bus modifié avec succès.");
      }

      setModalMode(null);
      setEditingId(null);
      setEditingEquipments([]);
      setFormError("");

      setReloadKey((previous) => previous + 1);
    } catch (err) {
      setFormError(
        err.message || "Enregistrement impossible."
      );
    } finally {
      setSaving(false);
    }
  }

  // ====================================
  // SUPPRIMER BUS
  // ====================================

  async function handleDelete(bus) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Voulez-vous vraiment supprimer le bus "${bus.registration_number}" ?\n\nCette opération est définitive.`
    );

    if (!confirmed) return;

    setDeletingId(bus.id);
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/buses/${bus.id}`,
        "DELETE"
      );

      setSuccess("Bus supprimé avec succès.");

      if (buses.length === 1 && page > 1) {
        setPage((previous) => previous - 1);
      } else {
        setReloadKey((previous) => previous + 1);
      }
    } catch (err) {
      setError(
        err.message ||
          "Impossible de supprimer ce bus."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // ====================================
  // AFFICHAGE
  // ====================================

  return (
    <div className="mx-auto max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Gestion du parc
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Gestion des bus
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Gérez les véhicules, leurs capacités,
            statuts et équipements.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          + Ajouter un bus
        </button>
      </div>

      {/* MESSAGES */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {/* RECHERCHE ET FILTRE */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <form
          onSubmit={handleSearch}
          className="flex flex-col gap-4 lg:flex-row lg:items-end"
        >
          <div className="flex-1">
            <label
              htmlFor="bus-search"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Rechercher
            </label>

            <input
              id="bus-search"
              type="search"
              value={searchInput}
              onChange={(event) =>
                setSearchInput(event.target.value)
              }
              maxLength={100}
              placeholder="Immatriculation ou nom du bus"
              className={inputClass}
            />
          </div>

          <div className="lg:w-56">
            <label
              htmlFor="bus-filter-status"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Statut
            </label>

            <select
              id="bus-filter-status"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Tous les statuts</option>

              {STATUSES.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
            >
              Rechercher
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Réinitialiser
            </button>
          </div>
        </form>
      </div>

      {/* TABLEAU */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold text-slate-900">
            Liste des bus
          </h3>

          <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            {total} bus
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-slate-500">
            Chargement des bus...
          </div>
        ) : buses.length === 0 ? (
          <div className="p-14 text-center">
            <div className="text-5xl">🚌</div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              Aucun bus trouvé
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Ajoutez un bus ou modifiez les filtres.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">
                    Bus
                  </th>
                  <th className="px-6 py-4">
                    Immatriculation
                  </th>
                  <th className="px-6 py-4">
                    Capacité
                  </th>
                  <th className="px-6 py-4">
                    Équipements
                  </th>
                  <th className="px-6 py-4">
                    Statut
                  </th>
                  <th className="px-6 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {buses.map((bus) => {
                  const equipments = Array.isArray(
                    bus.equipments
                  )
                    ? bus.equipments
                    : [];

                  return (
                    <tr
                      key={bus.id}
                      className="transition hover:bg-slate-50"
                    >
                      {/* NOM */}
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-xl">
                            🚌
                          </span>

                          <div>
                            <p className="font-bold text-slate-900">
                              {bus.bus_name || "Bus sans nom"}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              ID #{bus.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* IMMATRICULATION */}
                      <td className="px-6 py-5 font-semibold text-slate-700">
                        {bus.registration_number}
                      </td>

                      {/* SIEGES */}
                      <td className="px-6 py-5">
                        <p className="font-bold text-slate-900">
                          {bus.capacity} places
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {bus.seats_count ?? "—"} sièges créés
                        </p>
                      </td>

                      {/* EQUIPEMENTS */}
                      <td className="px-6 py-5">
                        {equipments.length > 0 ? (
                          <div className="flex max-w-60 flex-wrap gap-1.5">
                            {equipments.map((equipment) => (
                              <span
                                key={equipment.id}
                                className="rounded-lg bg-slate-100 px-2 py-1 text-xs text-slate-700"
                              >
                                {equipment.name}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400">
                            Aucun
                          </span>
                        )}
                      </td>

                      {/* STATUT */}
                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-2 text-xs font-bold ${statusStyle(bus.status)}`}
                        >
                          {statusLabel(bus.status)}
                        </span>
                      </td>

                      {/* ACTIONS */}
                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(bus)}
                            className="rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                          >
                            Modifier
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleDelete(bus)
                            }
                            disabled={deletingId !== null}
                            className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            {deletingId === bus.id
                              ? "Suppression..."
                              : "Supprimer"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && lastPage > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 px-6 py-5">
            <p className="text-sm text-slate-500">
              Page {page} sur {lastPage}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((previous) =>
                    Math.max(1, previous - 1)
                  )
                }
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                ← Précédent
              </button>

              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() =>
                  setPage((previous) =>
                    Math.min(lastPage, previous + 1)
                  )
                }
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MODAL CREATION / MODIFICATION */}
      {modalMode && (
        <BusFormModal
          mode={modalMode}
          form={form}
          setForm={setForm}
          availableEquipments={availableEquipments}
          saving={saving}
          error={formError}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}
