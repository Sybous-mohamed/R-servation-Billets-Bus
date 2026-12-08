
import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../../api";

// =======================================
// CONFIGURATION
// =======================================

const STATUS_OPTIONS = [
  { value: "new", label: "Nouvelle" },
  { value: "reviewing", label: "En cours d'étude" },
  { value: "accepted", label: "Acceptée" },
  { value: "rejected", label: "Refusée" },
  { value: "notified", label: "Notifiée" },
];

const TYPE_OPTIONS = [
  { value: "new_route", label: "Nouvelle ligne" },
  { value: "no_departure", label: "Aucun départ disponible" },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function statusLabel(value) {
  return (
    STATUS_OPTIONS.find((item) => item.value === value)?.label ||
    value ||
    "Inconnu"
  );
}

function typeLabel(value) {
  return (
    TYPE_OPTIONS.find((item) => item.value === value)?.label ||
    value ||
    "Non renseigné"
  );
}

function statusClass(value) {
  switch (value) {
    case "new":
      return "bg-blue-50 text-blue-700";
    case "reviewing":
      return "bg-amber-50 text-amber-700";
    case "accepted":
      return "bg-emerald-50 text-emerald-700";
    case "rejected":
      return "bg-red-50 text-red-700";
    case "notified":
      return "bg-purple-50 text-purple-700";
    default:
      return "bg-slate-100 text-slate-600";
  }
}

function datePart(value) {
  const match = String(value ?? "").match(
    /^(\d{4})-(\d{2})-(\d{2})/
  );

  if (!match) return "Non précisée";

  return `${match[3]}/${match[2]}/${match[1]}`;
}

function timePart(value) {
  return (
    String(value ?? "").match(/\d{2}:\d{2}/)?.[0] ||
    "Non précisée"
  );
}

function dateTime(value) {
  if (!value) return "—";

  const date = datePart(value);
  const time = timePart(value);

  return time === "Non précisée"
    ? date
    : `${date} à ${time}`;
}

function getError(error) {
  const errors =
    error?.errors ||
    error?.response?.data?.errors;

  if (errors && typeof errors === "object") {
    const messages = Object.values(errors).flat();

    if (messages.length > 0) {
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
      "Format de pagination Laravel non reconnu."
    );
  }

  return {
    items: result.data,
    total: Number(result.total ?? result.data.length),
    lastPage: Math.max(
      1,
      Number(result.last_page) || 1
    ),
  };
}

function extractDetail(response) {
  return (
    response?.data?.data ??
    response?.data ??
    response
  );
}

function isActive(value) {
  return value === true || value === 1 || value === "1";
}

function normalizeCity(value) {
  return String(value ?? "")
    .trim()
    .toLocaleLowerCase();
}

// Même logique que RouteRequestManagementController :
// la ville de départ doit apparaître avant la destination.
function servesRequest(route, request) {
  const origin = normalizeCity(request.origin_city);
  const destination = normalizeCity(
    request.destination_city
  );

  if (!origin || !destination || origin === destination) {
    return false;
  }

  const stops = [...(route.route_stops || [])]
    .sort(
      (a, b) =>
        Number(a.stop_order) - Number(b.stop_order)
    );

  let originFound = false;

  for (const routeStop of stops) {
    const stop = routeStop.stop;

    if (!isActive(stop?.is_active)) continue;

    const city = normalizeCity(stop?.city);

    if (city === origin) {
      originFound = true;
    }

    if (originFound && city === destination) {
      return true;
    }
  }

  return false;
}

async function loadActiveRoutes() {
  const allRoutes = [];
  let page = 1;
  let lastPage = 1;

  do {
    const response = await api(
      `/api/admin/routes?is_active=1&page=${page}`
    );

    const result = parsePage(response);

    allRoutes.push(...result.items);
    lastPage = result.lastPage;
    page++;

    if (lastPage > 100) {
      throw new Error(
        "Trop de lignes à charger. Vérifiez la pagination."
      );
    }
  } while (page <= lastPage);

  return allRoutes.filter((route) =>
    isActive(route.is_active)
  );
}

// =======================================
// PAGE ADMIN : DEMANDES DE TRAJETS
// =======================================

export default function AdminRouteRequestsPage() {
  const [requests, setRequests] = useState([]);
  const [routes, setRoutes] = useState([]);

  const [summary, setSummary] = useState(null);

  const [loading, setLoading] = useState(true);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [routesLoading, setRoutesLoading] = useState(true);

  const [busy, setBusy] = useState(false);
  const [detailsLoadingId, setDetailsLoadingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalError, setModalError] = useState("");
  const [routesError, setRoutesError] = useState("");

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Filtres Laravel
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [originInput, setOriginInput] = useState("");
  const [destinationInput, setDestinationInput] = useState("");

  const [originFilter, setOriginFilter] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");

  // Popup détails + traitement
  const [selected, setSelected] = useState(null);
  const [fulfilledRouteId, setFulfilledRouteId] = useState("");

  // =======================================
  // CHARGER LES LIGNES ACTIVES
  // =======================================

  useEffect(() => {
    let active = true;

    async function loadRoutes() {
      setRoutesLoading(true);
      setRoutesError("");

      try {
        const all = await loadActiveRoutes();

        if (active) {
          setRoutes(all);
        }
      } catch (err) {
        if (active) {
          setRoutes([]);
          setRoutesError(getError(err));
        }
      } finally {
        if (active) {
          setRoutesLoading(false);
        }
      }
    }

    loadRoutes();

    return () => {
      active = false;
    };
  }, []);

  // =======================================
  // CHARGER LES DEMANDES
  // =======================================

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
        });

        if (statusFilter) {
          params.set("status", statusFilter);
        }

        if (typeFilter) {
          params.set("request_type", typeFilter);
        }

        if (originFilter) {
          params.set("origin_city", originFilter);
        }

        if (destinationFilter) {
          params.set(
            "destination_city",
            destinationFilter
          );
        }

        const result = parsePage(
          await api(
            `/api/admin/route-requests?${params.toString()}`
          )
        );

        if (!active) return;

        setRequests(result.items);
        setTotal(result.total);
        setLastPage(result.lastPage);

        if (page > result.lastPage) {
          setPage(result.lastPage);
        }
      } catch (err) {
        if (active) {
          setError(getError(err));
          setRequests([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadRequests();

    return () => {
      active = false;
    };
  }, [
    page,
    statusFilter,
    typeFilter,
    originFilter,
    destinationFilter,
    reloadKey,
  ]);

  // =======================================
  // CHARGER LES STATISTIQUES
  // =======================================

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);

    try {
      const response = await api(
        "/api/admin/route-requests/summary"
      );

      const result = extractDetail(response);

      if (
        result &&
        Number.isFinite(
          Number(result.total_open_requests)
        ) &&
        Array.isArray(result.groups)
      ) {
        setSummary(result);
      } else {
        throw new Error(
          "Format du résumé des demandes invalide."
        );
      }
    } catch {
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSummary();
  }, [loadSummary, reloadKey]);

  function refresh() {
    setReloadKey((value) => value + 1);
  }

  // =======================================
  // FILTRES
  // =======================================

  function searchCities(event) {
    event.preventDefault();

    setOriginFilter(originInput.trim());
    setDestinationFilter(destinationInput.trim());

    setPage(1);
    refresh();
  }

  function clearFilters() {
    setStatusFilter("");
    setTypeFilter("");

    setOriginInput("");
    setDestinationInput("");

    setOriginFilter("");
    setDestinationFilter("");

    setPage(1);
    refresh();
  }

  // =======================================
  // DETAIL D'UNE DEMANDE
  // =======================================

  async function openDetails(request) {
    setDetailsLoadingId(request.id);
    setModalError("");
    setError("");

    try {
      const response = await api(
        `/api/admin/route-requests/${request.id}`
      );

      const record = extractDetail(response);

      if (!record?.id) {
        throw new Error(
          "Détails de la demande indisponibles."
        );
      }

      setSelected(record);

      setFulfilledRouteId(
        record.fulfilled_route_id
          ? String(record.fulfilled_route_id)
          : ""
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      setDetailsLoadingId(null);
    }
  }

  function closeDetails() {
    if (busy) return;

    setSelected(null);
    setFulfilledRouteId("");
    setModalError("");
  }

  // =======================================
  // TRAITEMENT SELON TRANSITIONS LARAVEL
  // =======================================

  async function reviewRequest(targetStatus) {
    if (!selected || busy) return;

    const transitions = {
      new: ["reviewing"],
      reviewing: ["accepted", "rejected"],
      accepted: [],
      rejected: [],
      notified: [],
    };

    const allowed =
      transitions[selected.status] || [];

    if (!allowed.includes(targetStatus)) {
      setModalError(
        "Transition de statut non autorisée."
      );
      return;
    }

    if (
      targetStatus === "accepted" &&
      fulfilledRouteId &&
      !matchingRoutes.some(
        (route) =>
          String(route.id) === fulfilledRouteId
      )
    ) {
      setModalError(
        "La ligne choisie ne dessert pas les villes dans le bon ordre."
      );
      return;
    }

    if (
      ["accepted", "rejected"].includes(targetStatus)
    ) {
      const confirmed = window.confirm(
        `Confirmer la décision "${statusLabel(
          targetStatus
        )}" pour la demande #${selected.id} ?\n\nCette décision est définitive.`
      );

      if (!confirmed) return;
    }

    const payload = {
      status: targetStatus,
    };

    // Facultatif pour accepted.
    // Ne jamais envoyer sur reviewing ou rejected.
    if (
      targetStatus === "accepted" &&
      fulfilledRouteId
    ) {
      payload.fulfilled_route_id =
        Number(fulfilledRouteId);
    }

    setBusy(true);
    setModalError("");
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/route-requests/${selected.id}/review`,
        "PATCH",
        payload
      );

      setSuccess(
        `Demande #${selected.id} : ${statusLabel(
          targetStatus
        ).toLowerCase()}.`
      );

      setSelected(null);
      setFulfilledRouteId("");

      refresh();
    } catch (err) {
      setModalError(getError(err));
    } finally {
      setBusy(false);
    }
  }

  // =======================================
  // LIGNES COMPATIBLES AVEC UNE DEMANDE
  // =======================================

  const matchingRoutes = useMemo(() => {
    if (!selected) return [];

    return routes.filter((route) =>
      servesRequest(route, selected)
    );
  }, [routes, selected]);

  // =======================================
  // INTERFACE
  // =======================================

  return (
    <div className="mx-auto max-w-7xl">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Relation client
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Demandes de trajets
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Analysez les demandes des voyageurs et
            prenez les décisions adaptées.
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50"
        >
          ↻ Actualiser
        </button>
      </div>

      {/* NOTIFICATIONS */}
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

      {/* STATISTIQUES */}
      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">
            Total des demandes
          </p>

          <p className="mt-3 text-4xl font-extrabold text-slate-900">
            {loading ? "..." : total}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Total correspondant aux filtres actuels.
          </p>
        </div>

        <div className="rounded-2xl border border-blue-100 bg-blue-50 p-6">
          <p className="text-sm font-semibold text-blue-800">
            Demandes ouvertes
          </p>

          <p className="mt-3 text-4xl font-extrabold text-blue-900">
            {summaryLoading
              ? "..."
              : summary?.total_open_requests ?? "—"}
          </p>

          <p className="mt-2 text-xs text-blue-700">
            Nouvelles + en cours d'étude, toutes villes.
          </p>
        </div>
      </div>

      {/* DEMANDES REGROUPEES */}
      {summary?.groups?.length > 0 && (
        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-extrabold text-slate-900">
            Trajets les plus demandés
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Regroupement des demandes encore ouvertes.
          </p>

          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            {summary.groups.slice(0, 6).map((group, index) => (
              <div
                key={`${group.origin_city}-${group.destination_city}-${group.request_type}-${group.requested_for_date}-${group.requested_for_time}-${index}`}
                className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-4"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {group.origin_city} →{" "}
                    {group.destination_city}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {typeLabel(group.request_type)}
                    {" · "}
                    {datePart(group.requested_for_date)}
                    {" · "}
                    {timePart(group.requested_for_time)}
                  </p>
                </div>

                <span className="shrink-0 rounded-lg bg-blue-100 px-3 py-2 text-xs font-bold text-blue-700">
                  {group.demand_count} demande(s)
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FILTRES */}
      <form
        onSubmit={searchCities}
        className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label
              htmlFor="request-status"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Statut
            </label>

            <select
              id="request-status"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Tous les statuts</option>

              {STATUS_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="request-type"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Type de demande
            </label>

            <select
              id="request-type"
              value={typeFilter}
              onChange={(event) => {
                setTypeFilter(event.target.value);
                setPage(1);
              }}
              className={inputClass}
            >
              <option value="">Tous les types</option>

              {TYPE_OPTIONS.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                >
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="request-origin"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Ville de départ
            </label>

            <input
              id="request-origin"
              type="search"
              maxLength={120}
              value={originInput}
              onChange={(event) =>
                setOriginInput(event.target.value)
              }
              placeholder="Ex : Marrakech"
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="request-destination"
              className="mb-2 block text-sm font-bold text-slate-700"
            >
              Ville d'arrivée
            </label>

            <input
              id="request-destination"
              type="search"
              maxLength={120}
              value={destinationInput}
              onChange={(event) =>
                setDestinationInput(event.target.value)
              }
              placeholder="Ex : Rabat"
              className={inputClass}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          <button
            type="submit"
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
          >
            Rechercher
          </button>

          <button
            type="button"
            onClick={clearFilters}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            Réinitialiser
          </button>
        </div>
      </form>

      {/* TABLEAU */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold text-slate-900">
            Liste des demandes
          </h3>
        </div>

        {loading ? (
          <div className="p-14 text-center text-slate-500">
            Chargement des demandes...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-14 text-center">
            <div className="text-5xl">📋</div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              Aucune demande trouvée
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              Les demandes des voyageurs apparaîtront ici.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">Demande</th>
                  <th className="px-5 py-4">Trajet</th>
                  <th className="px-5 py-4">Date souhaitée</th>
                  <th className="px-5 py-4">Client</th>
                  <th className="px-5 py-4">Statut</th>
                  <th className="px-5 py-4 text-right">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {requests.map((request) => (
                  <tr
                    key={request.id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-5">
                      <p className="font-extrabold text-slate-900">
                        #{request.id}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {typeLabel(request.request_type)}
                      </p>
                    </td>

                    <td className="px-5 py-5">
                      <p className="font-bold text-slate-900">
                        {request.origin_city || "—"}
                        {" → "}
                        {request.destination_city || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-5 text-slate-700">
                      <p className="font-semibold">
                        {datePart(request.requested_for_date)}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {timePart(request.requested_for_time)}
                      </p>
                    </td>

                    <td className="px-5 py-5">
                      <p className="font-semibold text-slate-800">
                        {request.user?.name || "—"}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {request.user?.email || "—"}
                      </p>
                    </td>

                    <td className="px-5 py-5">
                      <span
                        className={`rounded-full px-3 py-2 text-xs font-bold ${statusClass(
                          request.status
                        )}`}
                      >
                        {statusLabel(request.status)}
                      </span>
                    </td>

                    <td className="px-5 py-5 text-right">
                      <button
                        type="button"
                        disabled={detailsLoadingId !== null}
                        onClick={() => openDetails(request)}
                        className="rounded-lg bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                      >
                        {detailsLoadingId === request.id
                          ? "Chargement..."
                          : request.status === "new" ||
                              request.status === "reviewing"
                            ? "Examiner"
                            : "Détails"}
                      </button>
                    </td>
                  </tr>
                ))}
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

      {/* POPUP DETAILS / TRAITEMENT */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="route-request-dialog-title"
            className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                  Demande de trajet
                </p>

                <h3
                  id="route-request-dialog-title"
                  className="mt-2 text-2xl font-extrabold text-slate-900"
                >
                  Demande #{selected.id}
                </h3>
              </div>

              <button
                type="button"
                aria-label="Fermer"
                onClick={closeDetails}
                disabled={busy}
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl disabled:opacity-50"
              >
                ×
              </button>
            </div>

            {/* DETAILS */}
            <div className="mt-7 grid gap-5 rounded-2xl bg-blue-50 p-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">
                  Trajet demandé
                </p>

                <p className="mt-2 text-xl font-extrabold text-slate-900">
                  {selected.origin_city}
                  {" → "}
                  {selected.destination_city}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Type
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {typeLabel(selected.request_type)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Statut
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {statusLabel(selected.status)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Date souhaitée
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {datePart(selected.requested_for_date)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Heure souhaitée
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {timePart(selected.requested_for_time)}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Client
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {selected.user?.name || "—"}
                </p>

                <p className="mt-1 text-xs text-slate-500">
                  {selected.user?.email || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">
                  Date de création
                </p>

                <p className="mt-1 font-bold text-slate-900">
                  {dateTime(selected.created_at)}
                </p>
              </div>

              {selected.fulfilled_route && (
                <div className="sm:col-span-2">
                  <p className="text-xs text-slate-500">
                    Ligne associée
                  </p>

                  <p className="mt-1 font-bold text-blue-800">
                    {selected.fulfilled_route.route_name}
                  </p>
                </div>
              )}
            </div>

            {/* NEW → REVIEWING */}
            {selected.status === "new" && (
              <section className="mt-7 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                <h4 className="font-extrabold text-slate-900">
                  Prendre en charge la demande
                </h4>

                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Avant d'accepter ou de refuser,
                  vous devez passer cette demande
                  au statut « En cours d'étude ».
                </p>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => reviewRequest("reviewing")}
                  className="mt-4 rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {busy
                    ? "Traitement..."
                    : "Commencer l'étude"}
                </button>
              </section>
            )}

            {/* REVIEWING → ACCEPTED OU REJECTED */}
            {selected.status === "reviewing" && (
              <section className="mt-7">
                <h4 className="text-lg font-extrabold text-slate-900">
                  Décision administrative
                </h4>

                <p className="mt-2 text-sm leading-6 text-slate-500">
                  Choisissez éventuellement une ligne
                  existante qui dessert les deux villes
                  dans le bon ordre.
                </p>

                <div className="mt-5">
                  <label
                    htmlFor="fulfilled-route"
                    className="mb-2 block text-sm font-bold text-slate-700"
                  >
                    Ligne associée (facultative)
                  </label>

                  <select
                    id="fulfilled-route"
                    value={fulfilledRouteId}
                    onChange={(event) =>
                      setFulfilledRouteId(event.target.value)
                    }
                    disabled={busy || routesLoading}
                    className={inputClass}
                  >
                    <option value="">
                      Aucune ligne associée
                    </option>

                    {matchingRoutes.map((route) => (
                      <option
                        key={route.id}
                        value={route.id}
                      >
                        {route.route_name}
                      </option>
                    ))}
                  </select>

                  {routesLoading && (
                    <p className="mt-2 text-xs text-slate-500">
                      Chargement des lignes...
                    </p>
                  )}

                  {routesError && (
                    <p className="mt-2 text-xs text-amber-700">
                      Impossible de charger les lignes.
                      Vous pouvez accepter sans association.
                    </p>
                  )}

                  {!routesLoading &&
                    !routesError &&
                    matchingRoutes.length === 0 && (
                      <p className="mt-2 text-xs text-amber-700">
                        Aucune ligne active compatible.
                        Vous pouvez accepter la demande
                        sans lier de ligne.
                      </p>
                    )}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      reviewRequest("accepted")
                    }
                    className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {busy ? "Traitement..." : "Accepter"}
                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      reviewRequest("rejected")
                    }
                    className="rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    {busy ? "Traitement..." : "Refuser"}
                  </button>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  L'acceptation ou le refus est définitif.
                  Accepter une demande ne crée pas
                  automatiquement un voyage.
                </p>
              </section>
            )}

            {/* DECISION FINALE */}
            {["accepted", "rejected", "notified"].includes(
              selected.status
            ) && (
              <div className="mt-7 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
                Cette demande a déjà été traitée.
                Aucune nouvelle transition n'est
                autorisée par Laravel.
              </div>
            )}

            {modalError && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
              >
                {modalError}
              </div>
            )}

            <div className="mt-7 flex justify-end border-t border-slate-100 pt-5">
              <button
                type="button"
                disabled={busy}
                onClick={closeDetails}
                className="rounded-xl border border-slate-200 px-6 py-3 text-sm font-bold text-slate-700 disabled:opacity-50"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
