
import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../../api";

// ======================================
// OUTILS
// ======================================

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const EMPTY_FORM = {
  route_name: "",
  is_active: true,
};

function active(value) {
  return value === true || value === 1 || value === "1";
}

function getError(error) {
  const errors = error?.response?.data?.errors;

  if (errors) {
    return Object.values(errors).flat().join(" ");
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Une erreur est survenue."
  );
}

function getPage(response) {
  const result = Array.isArray(response?.data?.data)
    ? response.data
    : response;

  if (!Array.isArray(result?.data)) {
    throw new Error("Format de pagination Laravel invalide.");
  }

  return {
    items: result.data,
    lastPage: Math.max(1, Number(result.last_page) || 1),
    total: Number(result.total ?? result.data.length),
  };
}

function getDetail(response) {
  return response?.data?.data ?? response?.data ?? response;
}

function getRouteStops(route) {
  return [...(route?.route_stops || [])].sort(
    (a, b) =>
      Number(a.stop_order) - Number(b.stop_order)
  );
}

function getStopTitle(stop) {
  if (!stop) return "Arrêt inconnu";

  return `${stop.city || ""} — ${stop.name || ""}`;
}

function money(value) {
  return `${Number(value).toFixed(2)} MAD`;
}

// ======================================
// PAGE GESTION DES LIGNES
// ======================================

export default function AdminRoutesPage() {
  const [routes, setRoutes] = useState([]);
  const [activeStops, setActiveStops] = useState([]);

  const [loading, setLoading] = useState(true);
  const [stopsLoading, setStopsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [detailLoadingId, setDetailLoadingId] = useState(null);

  const [error, setError] = useState("");
  const [stopsError, setStopsError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  // Recherche et filtre
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Modal création / modification
  const [formMode, setFormMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  // Arrêts ordonnés pour nouvelle ligne
  const nextRowKey = useRef(3);

  const [stopRows, setStopRows] = useState([
    { key: 1, stop_id: "", offset: "0" },
    { key: 2, stop_id: "", offset: "" },
  ]);

  // Tarifs : clé "idDépart-idArrivée"
  const [fareAmounts, setFareAmounts] = useState({});

  // Modal détails
  const [detail, setDetail] = useState(null);

  // ======================================
  // CHARGER TOUTES LES GARES ACTIVES
  // ======================================

  useEffect(() => {
    let cancelled = false;

    async function loadStops() {
      setStopsLoading(true);
      setStopsError("");

      try {
        const allStops = [];
        let current = 1;
        let last = 1;

        do {
          const response = await api(
            `/api/admin/stops?is_active=1&page=${current}`
          );

          const result = getPage(response);

          allStops.push(...result.items);
          last = result.lastPage;
          current++;

          // Empêche une boucle sans limite.
          if (last > 100) {
            throw new Error(
              "Trop de pages d'arrêts. Chargement interrompu."
            );
          }
        } while (current <= last);

        if (!cancelled) {
          setActiveStops(
            allStops.filter((stop) => active(stop.is_active))
          );
        }
      } catch (err) {
        if (!cancelled) {
          setStopsError(getError(err));
          setActiveStops([]);
        }
      } finally {
        if (!cancelled) setStopsLoading(false);
      }
    }

    loadStops();

    return () => {
      cancelled = true;
    };
  }, []);

  // ======================================
  // CHARGER LES LIGNES
  // ======================================

  useEffect(() => {
    let cancelled = false;

    async function loadRoutes() {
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
          `/api/admin/routes?${params.toString()}`
        );

        const result = getPage(response);

        if (cancelled) return;

        setRoutes(result.items);
        setTotal(result.total);
        setLastPage(result.lastPage);

        if (page > result.lastPage) {
          setPage(result.lastPage);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getError(err));
          setRoutes([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadRoutes();

    return () => {
      cancelled = true;
    };
  }, [page, search, activeFilter, reloadKey]);

  // ======================================
  // FORMULAIRE : ARRÊTS + TARIFS
  // ======================================

  const stopMap = useMemo(
    () => new Map(activeStops.map((stop) => [Number(stop.id), stop])),
    [activeStops]
  );

  const farePairs = useMemo(() => {
    const pairs = [];

    for (let i = 0; i < stopRows.length; i++) {
      const from = Number(stopRows[i].stop_id);

      if (!from) continue;

      for (let j = i + 1; j < stopRows.length; j++) {
        const to = Number(stopRows[j].stop_id);

        if (!to || from === to) continue;

        pairs.push({
          key: `${from}-${to}`,
          from,
          to,
        });
      }
    }

    return pairs;
  }, [stopRows]);

  function resetNewRoute() {
    setStopRows([
      { key: nextRowKey.current++, stop_id: "", offset: "0" },
      { key: nextRowKey.current++, stop_id: "", offset: "" },
    ]);

    setFareAmounts({});
  }

  function openCreate() {
    setError("");
    setFormError("");

    if (stopsLoading || stopsError || activeStops.length < 2) {
      setError(
        stopsError ||
          "Il faut au moins deux arrêts actifs pour créer une ligne."
      );
      return;
    }

    setForm({ ...EMPTY_FORM });
    setEditingId(null);
    resetNewRoute();
    setFormMode("create");
  }

  function openEdit(route) {
    setForm({
      route_name: route.route_name || "",
      is_active: active(route.is_active),
    });

    setEditingId(route.id);
    setFormError("");
    setFormMode("edit");
  }

  function closeForm() {
    if (saving) return;

    setFormMode(null);
    setEditingId(null);
    setFormError("");
  }

  function changeStop(key, field, value) {
    setStopRows((previous) =>
      previous.map((row, index) => {
        if (row.key !== key) return row;

        return {
          ...row,
          [field]: field === "offset" && index === 0
            ? "0"
            : value,
        };
      })
    );
  }

  function addStop() {
    setStopRows((previous) => [
      ...previous,
      {
        key: nextRowKey.current++,
        stop_id: "",
        offset: "",
      },
    ]);
  }

  function removeStop(key) {
    setStopRows((previous) => {
      if (previous.length <= 2) return previous;

      return previous
        .filter((row) => row.key !== key)
        .map((row, index) =>
          index === 0
            ? { ...row, offset: "0" }
            : row
        );
    });
  }

  function moveStop(index, direction) {
    setStopRows((previous) => {
      const nextIndex = index + direction;

      if (
        nextIndex < 0 ||
        nextIndex >= previous.length
      ) {
        return previous;
      }

      const updated = [...previous];

      [updated[index], updated[nextIndex]] = [
        updated[nextIndex],
        updated[index],
      ];

      return updated.map((row, i) =>
        i === 0
          ? { ...row, offset: "0" }
          : row
      );
    });
  }

  // ======================================
  // VALIDATION ET ENREGISTREMENT
  // ======================================

  function preparePayload() {
    const routeName = form.route_name.trim();

    if (!routeName) {
      throw new Error("Le nom de la ligne est obligatoire.");
    }

    const payload = {
      route_name: routeName,
      is_active: form.is_active,
    };

    // UpdateRouteRequest interdit stops et fares.
    if (formMode === "edit") {
      return payload;
    }

    if (stopRows.length < 2) {
      throw new Error("Choisissez au moins deux arrêts.");
    }

    const ids = stopRows.map((row) =>
      Number(row.stop_id)
    );

    if (
      ids.some((id) => !id || !stopMap.has(id))
    ) {
      throw new Error(
        "Chaque position doit contenir un arrêt actif."
      );
    }

    if (new Set(ids).size !== ids.length) {
      throw new Error(
        "Un même arrêt ne peut pas apparaître deux fois."
      );
    }

    const offsets = stopRows.map((row) =>
      Number(row.offset)
    );

    if (
      stopRows.some(
        (row, index) =>
          row.offset === "" ||
          !Number.isInteger(offsets[index]) ||
          offsets[index] < 0
      )
    ) {
      throw new Error(
        "Les durées doivent être des minutes entières positives ou nulles."
      );
    }

    if (offsets[0] !== 0) {
      throw new Error(
        "Le premier arrêt doit commencer à 0 minute."
      );
    }

    for (let i = 1; i < offsets.length; i++) {
      if (offsets[i] <= offsets[i - 1]) {
        throw new Error(
          "Les durées doivent être strictement croissantes."
        );
      }
    }

    const expectedFares =
      (stopRows.length * (stopRows.length - 1)) / 2;

    if (farePairs.length !== expectedFares) {
      throw new Error(
        "Il faut un tarif pour chaque paire d'arrêts."
      );
    }

    const fares = farePairs.map((pair) => {
      const amount = String(
        fareAmounts[pair.key] ?? ""
      )
        .trim()
        .replace(",", ".");

      if (
        !/^\d+(\.\d{1,2})?$/.test(amount) ||
        Number(amount) <= 0
      ) {
        throw new Error(
          `Tarif invalide : ${
            getStopTitle(stopMap.get(pair.from))
          } → ${
            getStopTitle(stopMap.get(pair.to))
          }.`
        );
      }

      return {
        from_stop_id: pair.from,
        to_stop_id: pair.to,
        amount,
        currency: "MAD",
      };
    });

    return {
      ...payload,
      stops: stopRows.map((row, index) => ({
        stop_id: ids[index],
        estimated_offset_minutes: offsets[index],
      })),
      fares,
    };
  }

  async function saveRoute(event) {
    event.preventDefault();

    if (saving) return;

    setFormError("");

    let payload;

    try {
      payload = preparePayload();
    } catch (err) {
      setFormError(err.message);
      return;
    }

    setSaving(true);
    setSuccess("");

    try {
      if (formMode === "create") {
        await api(
          "/api/admin/routes",
          "POST",
          payload
        );

        setSuccess("Ligne créée avec succès.");
      } else {
        await api(
          `/api/admin/routes/${editingId}`,
          "PATCH",
          payload
        );

        setSuccess("Ligne modifiée avec succès.");
      }

      closeAfterSave();
      setReloadKey((value) => value + 1);
    } catch (err) {
      setFormError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  function closeAfterSave() {
    setFormMode(null);
    setEditingId(null);
    setFormError("");
  }

  // ======================================
  // CONSULTER LES DETAILS
  // ======================================

  async function viewDetails(route) {
    setDetailLoadingId(route.id);
    setError("");

    try {
      const response = await api(
        `/api/admin/routes/${route.id}`
      );

      const record = getDetail(response);

      if (!record?.id) {
        throw new Error("Détails de la ligne indisponibles.");
      }

      setDetail(record);
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailLoadingId(null);
    }
  }

  // ======================================
  // SUPPRIMER
  // ======================================

  async function deleteRoute(route) {
    if (deletingId !== null) return;

    const confirmed = window.confirm(
      `Supprimer définitivement la ligne "${route.route_name}" ?\n\nUne ligne liée à des voyages ou à des horaires ne peut pas être supprimée.`
    );

    if (!confirmed) return;

    setDeletingId(route.id);
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/routes/${route.id}`,
        "DELETE"
      );

      setSuccess("Ligne supprimée avec succès.");

      if (routes.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        setReloadKey((value) => value + 1);
      }
    } catch (err) {
      const status =
        err?.status ?? err?.response?.status;

      setError(
        status === 409
          ? "Cette ligne possède déjà des voyages ou des horaires. Désactivez-la au lieu de la supprimer."
          : getError(err)
      );
    } finally {
      setDeletingId(null);
    }
  }

  function applySearch(event) {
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
  // INTERFACE
  // ======================================

  return (
    <div className="mx-auto max-w-7xl">
      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Réseau de transport
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Gestion des lignes
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Gérez les itinéraires, les arrêts ordonnés
            et les tarifs en MAD.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={stopsLoading || Boolean(stopsError)}
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          + Ajouter une ligne
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {(error || stopsError) && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error || stopsError}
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

      {/* FILTRES */}
      <form
        onSubmit={applySearch}
        className="mt-8 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-end"
      >
        <div className="flex-1">
          <label
            htmlFor="route-search"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Rechercher une ligne
          </label>

          <input
            id="route-search"
            type="search"
            maxLength={100}
            value={searchInput}
            onChange={(event) =>
              setSearchInput(event.target.value)
            }
            placeholder="Nom de la ligne..."
            className={inputClass}
          />
        </div>

        <div className="lg:w-52">
          <label
            htmlFor="route-filter"
            className="mb-2 block text-sm font-bold text-slate-700"
          >
            Statut
          </label>

          <select
            id="route-filter"
            value={activeFilter}
            onChange={(event) => {
              setActiveFilter(event.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">Toutes</option>
            <option value="1">Actives</option>
            <option value="0">Inactives</option>
          </select>
        </div>

        <button
          type="submit"
          className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white"
        >
          Rechercher
        </button>

        <button
          type="button"
          onClick={resetFilters}
          className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold"
        >
          Réinitialiser
        </button>
      </form>

      {/* TABLEAU DES LIGNES */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold text-slate-900">
            Liste des lignes
          </h3>

          <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            {total} ligne(s)
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-slate-500">
            Chargement des lignes...
          </div>
        ) : routes.length === 0 ? (
          <div className="p-14 text-center">
            <div className="text-5xl">🛣️</div>

            <h3 className="mt-4 text-lg font-bold">
              Aucune ligne trouvée
            </h3>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-4">Ligne</th>
                  <th className="px-6 py-4">Itinéraire</th>
                  <th className="px-6 py-4">Arrêts</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {routes.map((route) => {
                  const ordered = getRouteStops(route);

                  return (
                    <tr
                      key={route.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-6 py-5">
                        <p className="font-bold text-slate-900">
                          {route.route_name}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          ID #{route.id}
                        </p>
                      </td>

                      <td className="px-6 py-5">
                        <div className="max-w-sm text-slate-700">
                          {ordered.length > 0
                            ? ordered
                                .map(
                                  (item) =>
                                    item.stop?.city ||
                                    item.stop?.name ||
                                    "—"
                                )
                                .join(" → ")
                            : "—"}
                        </div>
                      </td>

                      <td className="px-6 py-5 font-bold text-slate-700">
                        {route.route_stops_count ??
                          ordered.length}
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`rounded-full px-3 py-2 text-xs font-bold ${
                            active(route.is_active)
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {active(route.is_active)
                            ? "Active"
                            : "Inactive"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            disabled={detailLoadingId !== null}
                            onClick={() => viewDetails(route)}
                            className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                          >
                            {detailLoadingId === route.id
                              ? "Chargement..."
                              : "Détails"}
                          </button>

                          <button
                            type="button"
                            onClick={() => openEdit(route)}
                            className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                          >
                            Modifier
                          </button>

                          <button
                            type="button"
                            disabled={deletingId !== null}
                            onClick={() => deleteRoute(route)}
                            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50"
                          >
                            {deletingId === route.id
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
            <span className="text-sm text-slate-500">
              Page {page} sur {lastPage}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((value) =>
                    Math.max(1, value - 1)
                  )
                }
                className="rounded-xl border px-4 py-2 text-sm font-bold disabled:opacity-40"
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
                className="rounded-xl border px-4 py-2 text-sm font-bold disabled:opacity-40"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* POPUP AJOUT / MODIFICATION */}
      {formMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="route-dialog-title"
            className="my-auto max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2
                  id="route-dialog-title"
                  className="text-2xl font-extrabold text-slate-900"
                >
                  {formMode === "create"
                    ? "Ajouter une ligne"
                    : "Modifier une ligne"}
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  {formMode === "create"
                    ? "Définissez les arrêts et tous les tarifs."
                    : "Seuls le nom et le statut peuvent être modifiés."}
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                disabled={saving}
                aria-label="Fermer"
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={saveRoute}
              className="mt-7 space-y-6"
            >
              {/* NOM */}
              <div>
                <label
                  htmlFor="route-name"
                  className="mb-2 block text-sm font-bold"
                >
                  Nom de la ligne *
                </label>

                <input
                  id="route-name"
                  type="text"
                  required
                  maxLength={150}
                  value={form.route_name}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      route_name: event.target.value,
                    }))
                  }
                  placeholder="Ex : Marrakech - Rabat"
                  className={inputClass}
                />
              </div>

              {/* STATUT */}
              <label className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      is_active: event.target.checked,
                    }))
                  }
                  className="h-5 w-5 accent-blue-600"
                />

                <span className="text-sm font-bold">
                  Ligne active
                </span>
              </label>

              {/* CREATION : ARRETS */}
              {formMode === "create" && (
                <>
                  <section className="border-t border-slate-100 pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-lg font-extrabold">
                        1. Arrêts dans l'ordre
                      </h3>

                      <button
                        type="button"
                        onClick={addStop}
                        disabled={
                          stopRows.length >= activeStops.length
                        }
                        className="rounded-lg bg-blue-50 px-4 py-2 text-sm font-bold text-blue-700 disabled:opacity-40"
                      >
                        + Ajouter un arrêt
                      </button>
                    </div>

                    <p className="mt-2 text-xs text-slate-500">
                      Le premier arrêt commence à 0 minute.
                      Les durées suivantes doivent augmenter.
                    </p>

                    <div className="mt-5 space-y-4">
                      {stopRows.map((row, index) => {
                        const selectedElsewhere = new Set(
                          stopRows
                            .filter((item) => item.key !== row.key)
                            .map((item) =>
                              Number(item.stop_id)
                            )
                        );

                        return (
                          <div
                            key={row.key}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                          >
                            <div className="mb-3 flex items-center justify-between gap-3">
                              <span className="text-sm font-bold text-slate-700">
                                Arrêt n°{index + 1}
                              </span>

                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={index === 0}
                                  onClick={() =>
                                    moveStop(index, -1)
                                  }
                                  aria-label="Monter cet arrêt"
                                  className="rounded-lg border bg-white px-3 py-1 disabled:opacity-30"
                                >
                                  ↑
                                </button>

                                <button
                                  type="button"
                                  disabled={
                                    index === stopRows.length - 1
                                  }
                                  onClick={() =>
                                    moveStop(index, 1)
                                  }
                                  aria-label="Descendre cet arrêt"
                                  className="rounded-lg border bg-white px-3 py-1 disabled:opacity-30"
                                >
                                  ↓
                                </button>

                                <button
                                  type="button"
                                  disabled={stopRows.length <= 2}
                                  onClick={() =>
                                    removeStop(row.key)
                                  }
                                  className="rounded-lg bg-red-50 px-3 py-1 text-red-700 disabled:opacity-30"
                                >
                                  ×
                                </button>
                              </div>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
                              <select
                                value={row.stop_id}
                                required
                                onChange={(event) =>
                                  changeStop(
                                    row.key,
                                    "stop_id",
                                    event.target.value
                                  )
                                }
                                className={inputClass}
                              >
                                <option value="">
                                  Choisir une gare
                                </option>

                                {activeStops.map((stop) => (
                                  <option
                                    key={stop.id}
                                    value={stop.id}
                                    disabled={selectedElsewhere.has(
                                      Number(stop.id)
                                    )}
                                  >
                                    {getStopTitle(stop)}
                                  </option>
                                ))}
                              </select>

                              <div>
                                <input
                                  type="number"
                                  min={0}
                                  step={1}
                                  required
                                  disabled={index === 0}
                                  value={
                                    index === 0
                                      ? "0"
                                      : row.offset
                                  }
                                  onChange={(event) =>
                                    changeStop(
                                      row.key,
                                      "offset",
                                      event.target.value
                                    )
                                  }
                                  placeholder="Minutes"
                                  aria-label="Durée depuis le départ en minutes"
                                  className={inputClass}
                                />

                                <p className="mt-1 text-xs text-slate-500">
                                  Minutes depuis départ
                                </p>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* TARIFS */}
                  <section className="border-t border-slate-100 pt-6">
                    <h3 className="text-lg font-extrabold">
                      2. Tarifs entre les arrêts
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      {farePairs.length} combinaison(s)
                      à tarifer. Chaque prix doit être
                      supérieur à 0 MAD.
                    </p>

                    <div className="mt-5 space-y-3">
                      {farePairs.map((pair) => (
                        <div
                          key={pair.key}
                          className="grid items-center gap-3 rounded-xl border border-slate-200 p-4 sm:grid-cols-[1fr_170px]"
                        >
                          <p className="text-sm font-semibold text-slate-800">
                            {stopMap.get(pair.from)?.city}
                            {" → "}
                            {stopMap.get(pair.to)?.city}
                          </p>

                          <div>
                            <input
                              type="text"
                              inputMode="decimal"
                              required
                              value={
                                fareAmounts[pair.key] || ""
                              }
                              onChange={(event) =>
                                setFareAmounts((previous) => ({
                                  ...previous,
                                  [pair.key]:
                                    event.target.value,
                                }))
                              }
                              placeholder="Prix en MAD"
                              aria-label={`Prix ${pair.key} en MAD`}
                              className={inputClass}
                            />
                          </div>
                        </div>
                      ))}

                      {farePairs.length === 0 && (
                        <p className="rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
                          Choisissez les arrêts pour
                          afficher les tarifs à renseigner.
                        </p>
                      )}
                    </div>
                  </section>
                </>
              )}

              {/* MESSAGE ERREUR */}
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {formError}
                </div>
              )}

              {/* ACTIONS */}
              <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-6">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeForm}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Enregistrement..."
                    : formMode === "create"
                      ? "Créer la ligne"
                      : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP DETAILS */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="route-detail-title"
            className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase text-blue-600">
                  Détails du trajet
                </p>

                <h2
                  id="route-detail-title"
                  className="mt-2 text-2xl font-extrabold"
                >
                  {detail.route_name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setDetail(null)}
                aria-label="Fermer"
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl"
              >
                ×
              </button>
            </div>

            <h3 className="mb-4 mt-8 font-extrabold">
              Arrêts ordonnés
            </h3>

            <div className="space-y-3">
              {getRouteStops(detail).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
                >
                  <div>
                    <p className="text-sm font-bold">
                      {item.stop_order}.{" "}
                      {getStopTitle(item.stop)}
                    </p>
                  </div>

                  <span className="text-xs font-semibold text-slate-500">
                    +{item.estimated_offset_minutes} min
                  </span>
                </div>
              ))}
            </div>

            <h3 className="mb-4 mt-8 font-extrabold">
              Tarifs
            </h3>

            <div className="space-y-2">
              {(detail.route_fares || []).map((fare) => (
                <div
                  key={fare.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 p-4"
                >
                  <span className="text-sm text-slate-700">
                    {fare.from_route_stop?.stop?.city || "—"}
                    {" → "}
                    {fare.to_route_stop?.stop?.city || "—"}
                  </span>

                  <strong className="text-sm text-blue-700">
                    {money(fare.amount)}
                  </strong>
                </div>
              ))}

              {(!detail.route_fares ||
                detail.route_fares.length === 0) && (
                <p className="text-sm text-slate-500">
                  Aucun tarif trouvé.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setDetail(null)}
              className="mt-7 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
