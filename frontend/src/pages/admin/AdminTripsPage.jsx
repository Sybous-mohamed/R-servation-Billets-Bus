
import { useEffect, useState } from "react";
import { api } from "../../api";

// =====================================
// CONFIGURATION
// =====================================

const STATUS_OPTIONS = [
  { value: "scheduled", label: "Programmé" },
  { value: "boarding", label: "Embarquement" },
  { value: "in_progress", label: "En cours" },
  { value: "completed", label: "Terminé" },
  { value: "cancelled", label: "Annulé" },
];

const STATUS_ACTIONS = {
  scheduled: ["boarding", "cancelled"],
  boarding: ["in_progress", "cancelled"],
  in_progress: ["completed"],
  completed: [],
  cancelled: [],
};

const ACTION_LABELS = {
  boarding: "Ouvrir embarquement",
  in_progress: "Démarrer",
  completed: "Terminer",
  cancelled: "Annuler voyage",
};

const EMPTY_FORM = {
  route_id: "",
  bus_id: "",
  departure_at: "",
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function statusLabel(status) {
  return (
    STATUS_OPTIONS.find(
      (item) => item.value === status
    )?.label || status || "Inconnu"
  );
}

function statusClass(status) {
  switch (status) {
    case "scheduled":
      return "bg-blue-50 text-blue-700";
    case "boarding":
      return "bg-amber-50 text-amber-700";
    case "in_progress":
      return "bg-purple-50 text-purple-700";
    case "completed":
      return "bg-emerald-50 text-emerald-700";
    case "cancelled":
      return "bg-red-50 text-red-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function formatDateTime(value) {
  if (!value) return "—";

  const match = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/
  );

  if (!match) return String(value);

  const [, year, month, day, hour, minute] = match;

  return `${day}/${month}/${year} à ${hour}:${minute}`;
}

function getErrorMessage(error) {
  const validationErrors =
    error?.response?.data?.errors ||
    error?.errors;

  if (validationErrors) {
    const messages = Object.values(validationErrors)
      .flat()
      .map(String);

    if (messages.length) {
      return messages.join(" ");
    }
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Une erreur est survenue."
  );
}

function parsePage(response) {
  const result = Array.isArray(response?.data?.data)
    ? response.data
    : response;

  if (!Array.isArray(result?.data)) {
    throw new Error(
      "Format de pagination Laravel invalide."
    );
  }

  return {
    items: result.data,
    page: Number(result.current_page) || 1,
    lastPage: Math.max(
      1,
      Number(result.last_page) || 1
    ),
    total: Number(
      result.total ?? result.data.length
    ),
  };
}

function getDetail(response) {
  return (
    response?.data?.data ??
    response?.data ??
    response
  );
}

// Charger toutes les pages pour les menus de sélection.
// L'API Laravel retourne 10 éléments par page.
async function loadAllPages(endpoint) {
  const items = [];
  let page = 1;
  let lastPage = 1;

  do {
    const separator = endpoint.includes("?") ? "&" : "?";

    const response = await api(
      `${endpoint}${separator}page=${page}`
    );

    const result = parsePage(response);

    items.push(...result.items);
    lastPage = result.lastPage;
    page++;

    if (lastPage > 100) {
      throw new Error(
        "Trop de pages à charger. Vérifiez les données."
      );
    }
  } while (page <= lastPage);

  return items;
}

function routeLabel(route) {
  return route?.route_name || `Ligne #${route?.id}`;
}

function busLabel(bus) {
  const name = bus?.bus_name
    ? `${bus.bus_name} — `
    : "";

  return `${name}${
    bus?.registration_number || `Bus #${bus?.id}`
  }`;
}

// =====================================
// PAGE ADMIN VOYAGES
// =====================================

export default function AdminTripsPage() {
  const [trips, setTrips] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [detailLoadingId, setDetailLoadingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [optionsError, setOptionsError] = useState("");
  const [formError, setFormError] = useState("");
  const [success, setSuccess] = useState("");

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Filtres Laravel
  const [filterRoute, setFilterRoute] = useState("");
  const [filterBus, setFilterBus] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterDate, setFilterDate] = useState("");

  // Modals
  const [createOpen, setCreateOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [detail, setDetail] = useState(null);

  const activeRoutes = routes.filter((route) =>
    route.is_active === true ||
    route.is_active === 1 ||
    route.is_active === "1"
  );

  const activeBuses = buses.filter(
    (bus) => bus.status === "active"
  );

  // =====================================
  // CHARGER LES LIGNES ET LES BUS
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadOptions() {
      setOptionsLoading(true);
      setOptionsError("");

      try {
        const [allRoutes, allBuses] = await Promise.all([
          loadAllPages("/api/admin/routes"),
          loadAllPages("/api/admin/buses"),
        ]);

        if (!cancelled) {
          setRoutes(allRoutes);
          setBuses(allBuses);
        }
      } catch (err) {
        if (!cancelled) {
          setOptionsError(getErrorMessage(err));
          setRoutes([]);
          setBuses([]);
        }
      } finally {
        if (!cancelled) {
          setOptionsLoading(false);
        }
      }
    }

    loadOptions();

    return () => {
      cancelled = true;
    };
  }, []);

  // =====================================
  // CHARGER LES VOYAGES
  // =====================================

  useEffect(() => {
    let cancelled = false;

    async function loadTrips() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
        });

        if (filterRoute) {
          params.set("route_id", filterRoute);
        }

        if (filterBus) {
          params.set("bus_id", filterBus);
        }

        if (filterStatus) {
          params.set("status", filterStatus);
        }

        if (filterDate) {
          params.set("date", filterDate);
        }

        const response = await api(
          `/api/admin/trips?${params.toString()}`
        );

        const result = parsePage(response);

        if (cancelled) return;

        setTrips(result.items);
        setTotal(result.total);
        setLastPage(result.lastPage);

        if (page > result.lastPage) {
          setPage(result.lastPage);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorMessage(err));
          setTrips([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTrips();

    return () => {
      cancelled = true;
    };
  }, [
    page,
    filterRoute,
    filterBus,
    filterStatus,
    filterDate,
    reloadKey,
  ]);

  function refreshTrips() {
    setReloadKey((value) => value + 1);
  }

  function resetFilters() {
    setFilterRoute("");
    setFilterBus("");
    setFilterStatus("");
    setFilterDate("");
    setPage(1);
    refreshTrips();
  }

  // =====================================
  // CREATION D'UN VOYAGE
  // =====================================

  function openCreate() {
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setCreateOpen(true);
  }

  function closeCreate() {
    if (saving) return;

    setCreateOpen(false);
    setFormError("");
  }

  async function createTrip(event) {
    event.preventDefault();

    if (saving) return;

    setFormError("");
    setSuccess("");

    if (
      !form.route_id ||
      !form.bus_id ||
      !form.departure_at
    ) {
      setFormError(
        "La ligne, le bus et la date de départ sont obligatoires."
      );
      return;
    }

    const departure = new Date(form.departure_at);

    if (
      Number.isNaN(departure.getTime()) ||
      departure.getTime() <= Date.now()
    ) {
      setFormError(
        "La date de départ doit être dans le futur."
      );
      return;
    }

    // Format EXACT attendu par StoreTripRequest :
    // "Y-m-d H:i"
    const departureAt = form.departure_at.replace(
      "T",
      " "
    );

    const payload = {
      route_id: Number(form.route_id),
      bus_id: Number(form.bus_id),
      departure_at: departureAt,
    };

    setSaving(true);

    try {
      await api(
        "/api/admin/trips",
        "POST",
        payload
      );

      setSuccess("Voyage créé avec succès.");
      setCreateOpen(false);
      setForm({ ...EMPTY_FORM });

      // Montrer la liste complète après création.
      setFilterRoute("");
      setFilterBus("");
      setFilterStatus("");
      setFilterDate("");
      setPage(1);
      refreshTrips();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // DETAILS DU VOYAGE
  // =====================================

  async function showDetails(trip) {
    setDetailLoadingId(trip.id);
    setError("");

    try {
      const response = await api(
        `/api/admin/trips/${trip.id}`
      );

      const record = getDetail(response);

      if (!record?.id) {
        throw new Error(
          "Informations du voyage indisponibles."
        );
      }

      setDetail(record);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDetailLoadingId(null);
    }
  }

  // =====================================
  // MODIFIER LE STATUT
  // =====================================

  async function changeStatus(trip, newStatus) {
    if (updatingId !== null) return;

    const allowed = STATUS_ACTIONS[trip.status] || [];

    if (!allowed.includes(newStatus)) {
      setError("Transition de statut non autorisée.");
      return;
    }

    const confirmed = window.confirm(
      `Voyage #${trip.id}\n\nPasser de "${statusLabel(
        trip.status
      )}" à "${statusLabel(
        newStatus
      )}" ?\n\nCette opération peut être irréversible.`
    );

    if (!confirmed) return;

    setUpdatingId(trip.id);
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/trips/${trip.id}/status`,
        "PATCH",
        { status: newStatus }
      );

      setSuccess(
        `Statut du voyage #${trip.id} modifié avec succès.`
      );

      if (detail?.id === trip.id) {
        // Recharger les détails après modification.
        const response = await api(
          `/api/admin/trips/${trip.id}`
        );

        setDetail(getDetail(response));
      }

      refreshTrips();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setUpdatingId(null);
    }
  }

  // =====================================
  // AFFICHAGE
  // =====================================

  return (
    <div className="mx-auto max-w-7xl">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Exploitation du réseau
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Gestion des voyages
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Planifiez les départs, consultez les horaires
            et gérez les statuts des voyages.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={
            optionsLoading ||
            Boolean(optionsError) ||
            !activeRoutes.length ||
            !activeBuses.length
          }
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          + Ajouter un voyage
        </button>
      </div>

      {/* NOTIFICATIONS */}
      {(error || optionsError) && (
        <div
          role="alert"
          className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error || optionsError}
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

      {!optionsLoading &&
        !optionsError &&
        (!activeRoutes.length || !activeBuses.length) && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            Pour créer un voyage, il faut au moins
            une ligne active et un bus actif.
          </div>
        )}

      {/* FILTRES */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">

          <div>
            <label
              htmlFor="trip-filter-route"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Ligne
            </label>

            <select
              id="trip-filter-route"
              value={filterRoute}
              onChange={(event) => {
                setFilterRoute(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Toutes les lignes</option>

              {routes.map((route) => (
                <option
                  key={route.id}
                  value={route.id}
                >
                  {routeLabel(route)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="trip-filter-bus"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Bus
            </label>

            <select
              id="trip-filter-bus"
              value={filterBus}
              onChange={(event) => {
                setFilterBus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Tous les bus</option>

              {buses.map((bus) => (
                <option
                  key={bus.id}
                  value={bus.id}
                >
                  {busLabel(bus)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="trip-filter-status"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Statut
            </label>

            <select
              id="trip-filter-status"
              value={filterStatus}
              onChange={(event) => {
                setFilterStatus(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Tous les statuts</option>

              {STATUS_OPTIONS.map((status) => (
                <option
                  key={status.value}
                  value={status.value}
                >
                  {status.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="trip-filter-date"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Date
            </label>

            <input
              id="trip-filter-date"
              type="date"
              value={filterDate}
              onChange={(event) => {
                setFilterDate(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={refreshTrips}
              className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white"
            >
              Actualiser
            </button>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700"
            >
              Effacer
            </button>
          </div>
        </div>
      </div>

      {/* TABLEAU */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold text-slate-900">
            Liste des voyages
          </h3>

          <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            {total} voyage(s)
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-slate-500">
            Chargement des voyages...
          </div>
        ) : trips.length === 0 ? (
          <div className="p-14 text-center">
            <div className="text-5xl">🚌</div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              Aucun voyage trouvé
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Ajoutez un voyage ou modifiez les filtres.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Voyage</th>
                  <th className="px-5 py-4">Ligne</th>
                  <th className="px-5 py-4">Bus</th>
                  <th className="px-5 py-4">Départ</th>
                  <th className="px-5 py-4">Statut</th>
                  <th className="px-5 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {trips.map((trip) => {
                  const actions =
                    STATUS_ACTIONS[trip.status] || [];

                  return (
                    <tr
                      key={trip.id}
                      className="hover:bg-slate-50"
                    >
                      <td className="px-5 py-5">
                        <p className="font-extrabold text-slate-900">
                          #{trip.id}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {trip.trip_stops_count ?? "—"} arrêts
                        </p>

                        {trip.recurring_schedule_id && (
                          <p className="mt-1 text-xs text-blue-600">
                            Récurrent
                          </p>
                        )}
                      </td>

                      <td className="px-5 py-5 font-semibold text-slate-800">
                        {trip.route?.route_name ||
                          `Ligne #${trip.route_id}`}
                      </td>

                      <td className="px-5 py-5">
                        <p className="font-semibold text-slate-800">
                          {trip.bus?.bus_name || "Bus"}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {trip.bus?.registration_number ||
                            `#${trip.bus_id}`}
                        </p>
                      </td>

                      <td className="px-5 py-5 font-semibold text-slate-700">
                        {formatDateTime(trip.departure_at)}
                      </td>

                      <td className="px-5 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-2 text-xs font-bold ${statusClass(
                            trip.status
                          )}`}
                        >
                          {statusLabel(trip.status)}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <div className="flex flex-wrap justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => showDetails(trip)}
                            disabled={detailLoadingId !== null}
                            className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 disabled:opacity-50"
                          >
                            {detailLoadingId === trip.id
                              ? "Chargement..."
                              : "Détails"}
                          </button>

                          {actions.map((nextStatus) => (
                            <button
                              key={nextStatus}
                              type="button"
                              disabled={updatingId !== null}
                              onClick={() =>
                                changeStatus(
                                  trip,
                                  nextStatus
                                )
                              }
                              className={`rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50 ${
                                nextStatus === "cancelled"
                                  ? "bg-red-50 text-red-700 hover:bg-red-100"
                                  : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                              }`}
                            >
                              {updatingId === trip.id
                                ? "En cours..."
                                : ACTION_LABELS[nextStatus]}
                            </button>
                          ))}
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
                  setPage((value) =>
                    Math.max(1, value - 1)
                  )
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

      {/* INFORMATIONS */}
      <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm leading-7 text-blue-900">
        <strong>Règles de gestion :</strong> l'embarquement
        peut commencer uniquement dans les 60 minutes
        avant le départ. Un voyage avec réservations ne
        peut pas être annulé directement. Laravel vérifie
        ces règles avant chaque modification.
      </div>

      {/* POPUP CREATION */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-trip-title"
            className="my-auto w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-4xl">🚌</div>

                <h2
                  id="create-trip-title"
                  className="mt-4 text-2xl font-extrabold text-slate-900"
                >
                  Ajouter un voyage
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                  Sélectionnez une ligne active, un bus
                  actif et un départ futur.
                </p>
              </div>

              <button
                type="button"
                onClick={closeCreate}
                disabled={saving}
                aria-label="Fermer"
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={createTrip}
              className="mt-7 space-y-5"
            >
              {/* LIGNE */}
              <div>
                <label
                  htmlFor="new-trip-route"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Ligne *
                </label>

                <select
                  id="new-trip-route"
                  required
                  value={form.route_id}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      route_id: event.target.value,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="">
                    Sélectionner une ligne
                  </option>

                  {activeRoutes.map((route) => (
                    <option
                      key={route.id}
                      value={route.id}
                    >
                      {routeLabel(route)}
                    </option>
                  ))}
                </select>
              </div>

              {/* BUS */}
              <div>
                <label
                  htmlFor="new-trip-bus"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Bus *
                </label>

                <select
                  id="new-trip-bus"
                  required
                  value={form.bus_id}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      bus_id: event.target.value,
                    }))
                  }
                  className={inputClass}
                >
                  <option value="">
                    Sélectionner un bus
                  </option>

                  {activeBuses.map((bus) => (
                    <option
                      key={bus.id}
                      value={bus.id}
                    >
                      {busLabel(bus)}
                      {bus.capacity
                        ? ` — ${bus.capacity} places`
                        : ""}
                    </option>
                  ))}
                </select>
              </div>

              {/* DEPART */}
              <div>
                <label
                  htmlFor="new-trip-departure"
                  className="mb-2 block text-sm font-bold text-slate-700"
                >
                  Date et heure de départ *
                </label>

                <input
                  id="new-trip-departure"
                  type="datetime-local"
                  required
                  value={form.departure_at}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      departure_at: event.target.value,
                    }))
                  }
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-slate-500">
                  La date et l'heure doivent être
                  futures. Les horaires des arrêts
                  seront calculés par Laravel.
                </p>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {formError}
                </div>
              )}

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeCreate}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 disabled:opacity-50"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Création..."
                    : "Créer le voyage"}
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
            aria-labelledby="trip-detail-title"
            className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Détails du voyage
                </p>

                <h2
                  id="trip-detail-title"
                  className="mt-2 text-2xl font-extrabold text-slate-900"
                >
                  Voyage #{detail.id}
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

            {/* INFORMATIONS */}
            <div className="mt-7 grid gap-4 rounded-2xl bg-blue-50 p-5 sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">
                  Ligne
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {detail.route?.route_name || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Bus
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {busLabel(detail.bus)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Départ prévu
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {formatDateTime(detail.departure_at)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Statut
                </p>

                <span
                  className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusClass(
                    detail.status
                  )}`}
                >
                  {statusLabel(detail.status)}
                </span>
              </div>
            </div>

            {/* ARRETS DU VOYAGE */}
            <h3 className="mt-8 text-lg font-extrabold text-slate-900">
              Horaires des arrêts
            </h3>

            <div className="mt-5 space-y-3">
              {[...(detail.trip_stops || [])]
                .sort(
                  (a, b) =>
                    Number(a.stop_order) -
                    Number(b.stop_order)
                )
                .map((tripStop) => {
                  const stop =
                    tripStop.route_stop?.stop;

                  return (
                    <div
                      key={tripStop.id}
                      className="rounded-xl border border-slate-200 p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div>
                          <p className="text-xs font-bold text-blue-600">
                            Arrêt {tripStop.stop_order}
                          </p>

                          <h4 className="mt-1 font-bold text-slate-900">
                            {stop?.city || "Ville"}
                          </h4>

                          <p className="mt-1 text-sm text-slate-500">
                            {stop?.name || "Gare"}
                          </p>
                        </div>

                        <div className="text-right text-xs text-slate-600">
                          <p>
                            Arrivée :{" "}
                            {formatDateTime(
                              tripStop.scheduled_arrival_at
                            )}
                          </p>

                          <p className="mt-2">
                            Départ :{" "}
                            {formatDateTime(
                              tripStop.scheduled_departure_at
                            )}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}

              {(!detail.trip_stops ||
                detail.trip_stops.length === 0) && (
                <p className="rounded-xl bg-slate-50 p-5 text-sm text-slate-500">
                  Aucun arrêt trouvé pour ce voyage.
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
