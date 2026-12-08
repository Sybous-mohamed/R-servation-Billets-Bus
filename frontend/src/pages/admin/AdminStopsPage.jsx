
import { useEffect, useState } from "react";
import { api } from "../../api";

// ======================================
// CONFIGURATION
// ======================================

const EMPTY_FORM = {
  name: "",
  city: "",
  is_active: true,
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function isActive(value) {
  return value === true || value === 1 || value === "1";
}

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (data?.errors) {
    const messages = Object.values(data.errors).flat();
    if (messages.length > 0) return messages.join(" ");
  }

  return (
    data?.message ||
    error?.message ||
    "Une erreur est survenue."
  );
}

function parseStopsResponse(response) {
  // Laravel paginate(10) :
  // { data: [...], current_page, last_page, total }
  const result =
    response?.data &&
    !Array.isArray(response.data) &&
    Array.isArray(response.data.data)
      ? response.data
      : response;

  if (Array.isArray(result?.data)) {
    return {
      items: result.data,
      total: Number(result.total ?? result.data.length),
      lastPage: Math.max(1, Number(result.last_page) || 1),
    };
  }

  if (Array.isArray(result)) {
    return {
      items: result,
      total: result.length,
      lastPage: 1,
    };
  }

  throw new Error("Format des arrêts non reconnu.");
}

// ======================================
// POPUP AJOUT / MODIFICATION
// ======================================

function StopModal({
  mode,
  form,
  setForm,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const creating = mode === "create";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stop-dialog-title"
        className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-4 text-4xl">📍</div>

            <h2
              id="stop-dialog-title"
              className="text-2xl font-extrabold text-slate-900"
            >
              {creating
                ? "Ajouter un arrêt"
                : "Modifier l'arrêt"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Renseignez les informations de la gare.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Fermer"
            className="rounded-full bg-slate-100 px-3 py-1 text-2xl text-slate-600 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        <form onSubmit={onSubmit} className="mt-7 space-y-5">
          {/* NOM */}
          <div>
            <label
              htmlFor="stop-name"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Nom de l'arrêt *
            </label>

            <input
              id="stop-name"
              type="text"
              required
              maxLength={150}
              value={form.name}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  name: event.target.value,
                }))
              }
              placeholder="Ex : Gare routière de Casablanca"
              className={inputClass}
            />
          </div>

          {/* VILLE */}
          <div>
            <label
              htmlFor="stop-city"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Ville *
            </label>

            <input
              id="stop-city"
              type="text"
              required
              maxLength={100}
              value={form.city}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  city: event.target.value,
                }))
              }
              placeholder="Ex : Casablanca"
              className={inputClass}
            />
          </div>

          {/* ACTIF / INACTIF */}
          <label className="flex cursor-pointer items-start gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(event) =>
                setForm((previous) => ({
                  ...previous,
                  is_active: event.target.checked,
                }))
              }
              className="mt-1 h-5 w-5 accent-blue-600"
            />

            <span>
              <span className="block text-sm font-bold text-slate-900">
                Arrêt actif
              </span>

              <span className="mt-1 block text-xs leading-5 text-slate-500">
                Décochez pour désactiver cet arrêt.
              </span>
            </span>
          </label>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {/* BOUTONS */}
          <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 disabled:opacity-50"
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
                : creating
                  ? "Ajouter l'arrêt"
                  : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ======================================
// PAGE ADMIN : GESTION DES ARRETS
// ======================================

export default function AdminStopsPage() {
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingLoadingId, setEditingLoadingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");

  // Recherche
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Formulaire
  const [modalMode, setModalMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });

  // ======================================
  // CHARGER LES ARRETS
  // ======================================

  useEffect(() => {
    let active = true;

    async function loadStops() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
        });

        if (search) {
          params.set("search", search);
        }

        if (activeFilter !== "") {
          params.set("is_active", activeFilter);
        }

        const response = await api(
          `/api/admin/stops?${params.toString()}`
        );

        const result = parseStopsResponse(response);

        if (!active) return;

        setStops(result.items);
        setTotal(result.total);
        setLastPage(result.lastPage);

        if (page > result.lastPage) {
          setPage(result.lastPage);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err));
          setStops([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadStops();

    return () => {
      active = false;
    };
  }, [page, search, activeFilter, reloadKey]);

  // ======================================
  // RECHERCHER
  // ======================================

  function handleSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
    setReloadKey((value) => value + 1);
  }

  function resetFilters() {
    setSearchInput("");
    setSearch("");
    setActiveFilter("");
    setPage(1);
    setReloadKey((value) => value + 1);
  }

  // ======================================
  // AJOUTER
  // ======================================

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setModalMode("create");
  }

  // ======================================
  // MODIFIER
  // ======================================

  async function openEdit(stop) {
    setEditingLoadingId(stop.id);
    setError("");
    setFormError("");

    try {
      // Route SHOW existante :
      // GET /api/admin/stops/{stop}
      const response = await api(
        `/api/admin/stops/${stop.id}`
      );

      const currentStop =
        response?.data?.data ??
        response?.data ??
        response;

      if (!currentStop?.id) {
        throw new Error(
          "Informations de l'arrêt indisponibles."
        );
      }

      setEditingId(currentStop.id);
      setForm({
        name: currentStop.name || "",
        city: currentStop.city || "",
        is_active: isActive(currentStop.is_active),
      });

      setModalMode("edit");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setEditingLoadingId(null);
    }
  }

  function closeModal() {
    if (saving) return;

    setModalMode(null);
    setEditingId(null);
    setFormError("");
  }

  // ======================================
  // ENREGISTRER
  // ======================================

  async function handleSave(event) {
    event.preventDefault();

    if (saving) return;

    const payload = {
      name: form.name.trim(),
      city: form.city.trim(),
      is_active: form.is_active,
    };

    if (!payload.name || !payload.city) {
      setFormError(
        "Le nom de l'arrêt et la ville sont obligatoires."
      );
      return;
    }

    setSaving(true);
    setFormError("");
    setSuccess("");

    try {
      if (modalMode === "create") {
        await api(
          "/api/admin/stops",
          "POST",
          payload
        );

        setSuccess("Arrêt ajouté avec succès.");
      } else {
        await api(
          `/api/admin/stops/${editingId}`,
          "PATCH",
          payload
        );

        setSuccess("Arrêt modifié avec succès.");
      }

      setModalMode(null);
      setEditingId(null);
      setReloadKey((value) => value + 1);
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // ======================================
  // SUPPRIMER
  // ======================================

  async function handleDelete(stop) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Voulez-vous supprimer l'arrêt "${stop.name}" (${stop.city}) ?\n\nSi cet arrêt appartient déjà à une ligne, la suppression sera refusée.`
    );

    if (!confirmed) return;

    setDeletingId(stop.id);
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/stops/${stop.id}`,
        "DELETE"
      );

      setSuccess("Arrêt supprimé avec succès.");

      if (stops.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        setReloadKey((value) => value + 1);
      }
    } catch (err) {
      if (err?.status === 409 || err?.response?.status === 409) {
        setError(
          "Cet arrêt est déjà utilisé dans une ligne. Modifiez-le et désactivez-le au lieu de le supprimer."
        );
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setDeletingId(null);
    }
  }

  // ======================================
  // INTERFACE
  // ======================================

  return (
    <div className="mx-auto max-w-7xl">
      {/* EN-TETE */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Réseau de transport
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Gestion des arrêts
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Gérez les gares, les villes et la disponibilité
            des arrêts.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700"
        >
          + Ajouter un arrêt
        </button>
      </div>

      {/* MESSAGES */}
      {error && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {/* RECHERCHE ET FILTRES */}
      <form
        onSubmit={handleSearch}
        className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="stop-search"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Rechercher un arrêt
          </label>

          <input
            id="stop-search"
            type="search"
            maxLength={100}
            value={searchInput}
            onChange={(event) =>
              setSearchInput(event.target.value)
            }
            placeholder="Nom de la gare ou ville..."
            className={inputClass}
          />
        </div>

        <div className="lg:w-52">
          <label
            htmlFor="stop-status-filter"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Statut
          </label>

          <select
            id="stop-status-filter"
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">Tous</option>
            <option value="1">Actifs</option>
            <option value="0">Inactifs</option>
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

      {/* TABLEAU */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold text-slate-900">
            Liste des arrêts
          </h3>

          <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            {total} arrêt(s)
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-slate-500">
            Chargement des arrêts...
          </div>
        ) : stops.length === 0 ? (
          <div className="p-14 text-center">
            <div className="text-5xl">📍</div>
            <h3 className="mt-5 text-lg font-bold text-slate-900">
              Aucun arrêt trouvé
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Ajoutez une gare ou modifiez les filtres.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Arrêt</th>
                  <th className="px-6 py-4">Ville</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {stops.map((stop) => {
                  const active = isActive(stop.is_active);

                  return (
                    <tr
                      key={stop.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-xl">
                            📍
                          </span>

                          <div>
                            <p className="font-bold text-slate-900">
                              {stop.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              ID #{stop.id}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-5 font-semibold text-slate-700">
                        {stop.city}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-2 text-xs font-bold ${
                            active
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {active ? "Actif" : "Inactif"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={editingLoadingId !== null}
                            onClick={() => openEdit(stop)}
                            className="rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                          >
                            {editingLoadingId === stop.id
                              ? "Chargement..."
                              : "Modifier"}
                          </button>

                          <button
                            type="button"
                            disabled={deletingId !== null}
                            onClick={() => handleDelete(stop)}
                            className="rounded-lg bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            {deletingId === stop.id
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
                  setPage((value) => Math.max(1, value - 1))
                }
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold disabled:opacity-40"
              >
                ← Précédent
              </button>

              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() =>
                  setPage((value) =>
                    Math.min(lastPage, value + 1)
                  )
                }
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold disabled:opacity-40"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* POPUP */}
      {modalMode && (
        <StopModal
          mode={modalMode}
          form={form}
          setForm={setForm}
          saving={saving}
          error={formError}
          onClose={closeModal}
          onSubmit={handleSave}
        />
      )}
    </div>
  );
}
