
import { useEffect, useState } from "react";
import { api } from "../../api";

// =====================================
// CONFIGURATION
// =====================================

const WEEKDAYS = [
  { id: 1, label: "Lundi", short: "Lun" },
  { id: 2, label: "Mardi", short: "Mar" },
  { id: 3, label: "Mercredi", short: "Mer" },
  { id: 4, label: "Jeudi", short: "Jeu" },
  { id: 5, label: "Vendredi", short: "Ven" },
  { id: 6, label: "Samedi", short: "Sam" },
  { id: 7, label: "Dimanche", short: "Dim" },
];

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const isActive = (value) =>
  value === true || value === 1 || value === "1";

const datePart = (value) =>
  String(value || "").match(/^\d{4}-\d{2}-\d{2}/)?.[0] || "";

const timePart = (value) =>
  String(value || "").match(/^\d{2}:\d{2}/)?.[0] || "";

function todayLocal() {
  const d = new Date();

  return `${d.getFullYear()}-${String(
    d.getMonth() + 1
  ).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(dateString, count) {
  const d = new Date(`${dateString}T12:00:00`);
  d.setDate(d.getDate() + count);

  return `${d.getFullYear()}-${String(
    d.getMonth() + 1
  ).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysBetween(start, end) {
  return Math.round(
    (
      Date.parse(`${end}T12:00:00Z`) -
      Date.parse(`${start}T12:00:00Z`)
    ) / 86400000
  );
}

function getError(error) {
  const messages =
    error?.response?.data?.errors || error?.errors;

  if (messages && typeof messages === "object") {
    const combined = Object.values(messages)
      .flat()
      .join(" ");

    if (combined) return combined;
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    "Une erreur est survenue."
  );
}

function getPage(response) {
  const item = Array.isArray(response?.data?.data)
    ? response.data
    : response;

  if (!Array.isArray(item?.data)) {
    throw new Error(
      "Format de pagination Laravel non reconnu."
    );
  }

  return {
    items: item.data,
    lastPage: Math.max(
      1,
      Number(item.last_page) || 1
    ),
    total: Number(
      item.total ?? item.data.length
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

async function loadAllPages(endpoint) {
  const all = [];
  let page = 1;
  let last = 1;

  do {
    const result = getPage(
      await api(`${endpoint}?page=${page}`)
    );

    all.push(...result.items);

    last = result.lastPage;

    if (last > 100) {
      throw new Error(
        "Liste trop longue à charger."
      );
    }

    page++;
  } while (page <= last);

  return all;
}

// =====================================
// PREPARER FORMULAIRE
// =====================================

function formFromSchedule(schedule) {
  return {
    route_id: String(schedule.route_id ?? ""),
    default_bus_id: String(
      schedule.default_bus_id ?? ""
    ),
    departure_time: timePart(
      schedule.departure_time
    ),
    starts_on: datePart(schedule.starts_on),
    ends_on: datePart(schedule.ends_on),
    is_active: isActive(schedule.is_active),

    weekdays: (schedule.days || [])
      .map((day) => Number(day.weekday))
      .filter((day) => day >= 1 && day <= 7)
      .sort((a, b) => a - b),
  };
}

function emptyForm() {
  return {
    route_id: "",
    default_bus_id: "",
    departure_time: "09:00",
    starts_on: todayLocal(),
    ends_on: "",
    is_active: true,
    weekdays: [1, 2, 3, 4, 5],
  };
}

function busName(bus) {
  if (!bus) return "Bus inconnu";

  return (
    [bus.bus_name, bus.registration_number]
      .filter(Boolean)
      .join(" — ") || `Bus #${bus.id}`
  );
}

function weekdaysLabel(schedule) {
  const days = (schedule.days || [])
    .map((day) => Number(day.weekday));

  return (
    WEEKDAYS.filter((day) =>
      days.includes(day.id)
    )
      .map((day) => day.short)
      .join(", ") || "—"
  );
}

// =====================================
// PAGE ADMIN HORAIRES RECURRENTS
// =====================================

export default function AdminRecurringSchedulesPage() {
  const [schedules, setSchedules] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);

  const [loading, setLoading] = useState(true);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processingId, setProcessingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [formError, setFormError] = useState("");
  const [optionsError, setOptionsError] = useState("");

  // Pagination
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Filtres
  const [filterRoute, setFilterRoute] = useState("");
  const [filterBus, setFilterBus] = useState("");
  const [filterActive, setFilterActive] = useState("");

  // Popups
  const [modal, setModal] = useState(null);
  const [selected, setSelected] = useState(null);
  const [original, setOriginal] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [generation, setGeneration] = useState({
    from_date: "",
    to_date: "",
  });

  // =====================================
  // CHARGER LIGNES ET BUS
  // =====================================

  useEffect(() => {
    let mounted = true;

    async function loadOptions() {
      setOptionsLoading(true);
      setOptionsError("");

      try {
        const [allRoutes, allBuses] = await Promise.all([
          loadAllPages("/api/admin/routes"),
          loadAllPages("/api/admin/buses"),
        ]);

        if (mounted) {
          setRoutes(allRoutes);
          setBuses(allBuses);
        }
      } catch (err) {
        if (mounted) {
          setOptionsError(getError(err));
        }
      } finally {
        if (mounted) {
          setOptionsLoading(false);
        }
      }
    }

    loadOptions();

    return () => {
      mounted = false;
    };
  }, []);

  // =====================================
  // CHARGER PROGRAMMES
  // =====================================

  useEffect(() => {
    let mounted = true;

    async function loadSchedules() {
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
          params.set("default_bus_id", filterBus);
        }

        if (filterActive !== "") {
          params.set("is_active", filterActive);
        }

        const data = getPage(
          await api(
            `/api/admin/recurring-schedules?${params}`
          )
        );

        if (mounted) {
          setSchedules(data.items);
          setTotal(data.total);
          setLastPage(data.lastPage);

          if (page > data.lastPage) {
            setPage(data.lastPage);
          }
        }
      } catch (err) {
        if (mounted) {
          setError(getError(err));
          setSchedules([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadSchedules();

    return () => {
      mounted = false;
    };
  }, [
    page,
    filterRoute,
    filterBus,
    filterActive,
    reloadKey,
  ]);

  function refresh() {
    setReloadKey((x) => x + 1);
  }

  // =====================================
  // GESTION DES POPUPS
  // =====================================

  function closeModal() {
    if (saving) return;

    setModal(null);
    setSelected(null);
    setOriginal(null);
    setFormError("");
  }

  function closeAfterAction() {
    setModal(null);
    setSelected(null);
    setOriginal(null);
    setFormError("");
  }

  function openCreate() {
    setForm(emptyForm());
    setOriginal(null);
    setSelected(null);
    setFormError("");
    setModal("create");
  }

  async function openExisting(schedule, mode) {
    setProcessingId(schedule.id);
    setError("");

    try {
      const full = getDetail(
        await api(
          `/api/admin/recurring-schedules/${schedule.id}`
        )
      );

      if (!full?.id) {
        throw new Error("Programme introuvable.");
      }

      if (
        mode === "generate" &&
        !isActive(full.is_active)
      ) {
        throw new Error(
          "Activez le programme avant de générer des voyages."
        );
      }

      setSelected(full);
      setFormError("");

      if (mode === "edit") {
        const current = formFromSchedule(full);

        setForm(current);
        setOriginal(current);
      }

      if (mode === "generate") {
        const from = [
          todayLocal(),
          datePart(full.starts_on),
        ].sort().at(-1);

        const end = datePart(full.ends_on);

        if (end && from > end) {
          throw new Error(
            "La période de ce programme est déjà terminée."
          );
        }

        let to = addDays(from, 6);

        if (end && to > end) {
          to = end;
        }

        setGeneration({
          from_date: from,
          to_date: to,
        });
      }

      setModal(mode);
    } catch (err) {
      setError(getError(err));
    } finally {
      setProcessingId(null);
    }
  }

  // =====================================
  // CHOIX DES JOURS
  // =====================================

  function toggleWeekday(id) {
    setForm((previous) => ({
      ...previous,
      weekdays: previous.weekdays.includes(id)
        ? previous.weekdays.filter(
            (day) => day !== id
          )
        : [...previous.weekdays, id].sort(
            (a, b) => a - b
          ),
    }));
  }

  // =====================================
  // PREPARER DONNEES LARAVEL
  // =====================================

  function makePayload() {
    if (
      !form.route_id ||
      !form.default_bus_id ||
      !form.departure_time ||
      !form.starts_on
    ) {
      throw new Error(
        "Ligne, bus, heure et date de début obligatoires."
      );
    }

    if (!form.weekdays.length) {
      throw new Error(
        "Choisissez au moins un jour de la semaine."
      );
    }

    if (
      form.ends_on &&
      form.ends_on < form.starts_on
    ) {
      throw new Error(
        "La date de fin doit être après le début."
      );
    }

    const values = {
      route_id: Number(form.route_id),
      default_bus_id: Number(form.default_bus_id),
      departure_time: form.departure_time,
      starts_on: form.starts_on,
      ends_on: form.ends_on || null,
      is_active: form.is_active,
      weekdays: [...form.weekdays].sort(
        (a, b) => a - b
      ),
    };

    if (modal === "create") {
      if (values.starts_on < todayLocal()) {
        throw new Error(
          "La date de début doit être aujourd'hui ou dans le futur."
        );
      }

      return values;
    }

    // PATCH : envoyer uniquement les champs modifiés.
    // Si des voyages sont liés au programme,
    // Laravel interdit les modifications structurelles.

    const changes = {};

    for (const key of Object.keys(values)) {
      const before =
        key === "weekdays"
          ? original.weekdays.join(",")
          : original[key];

      const after =
        key === "weekdays"
          ? values.weekdays.join(",")
          : values[key];

      if (before !== after) {
        changes[key] = values[key];
      }
    }

    if (
      changes.starts_on &&
      changes.starts_on < todayLocal()
    ) {
      throw new Error(
        "La nouvelle date de début ne peut pas être passée."
      );
    }

    if (!Object.keys(changes).length) {
      throw new Error(
        "Aucune modification à enregistrer."
      );
    }

    return changes;
  }

  // =====================================
  // CREER OU MODIFIER PROGRAMME
  // =====================================

  async function saveSchedule(event) {
    event.preventDefault();

    if (saving) return;

    setFormError("");

    let payload;

    try {
      payload = makePayload();
    } catch (err) {
      setFormError(err.message);
      return;
    }

    setSaving(true);
    setSuccess("");

    try {
      if (modal === "create") {
        await api(
          "/api/admin/recurring-schedules",
          "POST",
          payload
        );

        setSuccess(
          "Programme récurrent créé. Utilisez « Générer les voyages » pour créer les départs."
        );
      } else {
        await api(
          `/api/admin/recurring-schedules/${selected.id}`,
          "PATCH",
          payload
        );

        setSuccess(
          "Programme modifié avec succès."
        );
      }

      closeAfterAction();
      refresh();
    } catch (err) {
      setFormError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // ACTIVER / DESACTIVER
  // =====================================

  async function toggleStatus(schedule) {
    if (processingId !== null) return;

    const next = !isActive(schedule.is_active);

    if (
      !window.confirm(
        `${
          next ? "Activer" : "Désactiver"
        } le programme #${schedule.id} ?`
      )
    ) {
      return;
    }

    setProcessingId(schedule.id);
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/recurring-schedules/${schedule.id}`,
        "PATCH",
        {
          is_active: next,
        }
      );

      setSuccess(
        next
          ? "Programme activé."
          : "Programme désactivé."
      );

      refresh();
    } catch (err) {
      setError(getError(err));
    } finally {
      setProcessingId(null);
    }
  }

  // =====================================
  // SUPPRIMER PROGRAMME
  // =====================================

  async function removeSchedule(schedule) {
    if (processingId !== null) return;

    const confirmed = window.confirm(
      `Supprimer définitivement le programme #${schedule.id} ?\n\nUn programme lié à des voyages ne peut pas être supprimé.`
    );

    if (!confirmed) return;

    setProcessingId(schedule.id);
    setError("");
    setSuccess("");

    try {
      await api(
        `/api/admin/recurring-schedules/${schedule.id}`,
        "DELETE"
      );

      setSuccess("Programme supprimé.");

      if (
        schedules.length === 1 &&
        page > 1
      ) {
        setPage(page - 1);
      } else {
        refresh();
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setProcessingId(null);
    }
  }

  // =====================================
  // GENERER LES VOYAGES
  // =====================================

  async function generateTrips(event) {
    event.preventDefault();

    if (saving || !selected) return;

    setFormError("");

    const from = generation.from_date;
    const to = generation.to_date;

    const start = datePart(selected.starts_on);
    const end = datePart(selected.ends_on);

    if (
      !from ||
      !to ||
      from < todayLocal() ||
      from < start ||
      to < from ||
      (end && to > end)
    ) {
      setFormError(
        "Dates invalides : vérifiez la période autorisée du programme."
      );
      return;
    }

    if (daysBetween(from, to) > 30) {
      setFormError(
        "Maximum 31 jours inclus par génération."
      );
      return;
    }

    setSaving(true);
    setSuccess("");

    try {
      const response = await api(
        `/api/admin/recurring-schedules/${selected.id}/generate-trips`,
        "POST",
        {
          from_date: from,
          to_date: to,
        }
      );

      const result = getDetail(response);

      setSuccess(
        `Génération terminée : ${
          result.created ?? "—"
        } voyage(s) créé(s), ${
          result.skipped ?? "—"
        } déjà existant(s) ignoré(s).`
      );

      closeAfterAction();
      refresh();
    } catch (err) {
      setFormError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  // =====================================
  // INTERFACE
  // =====================================

  return (
    <div className="mx-auto max-w-7xl">

      {/* HEADER */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Planification
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Horaires récurrents
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Programmez vos lignes, choisissez les
            jours de circulation et générez les voyages.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={
            optionsLoading || Boolean(optionsError)
          }
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
        >
          + Ajouter un programme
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

      {/* FILTRES */}
      <div className="mt-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label
            htmlFor="filter-route"
            className="mb-2 block text-sm font-bold"
          >
            Ligne
          </label>

          <select
            id="filter-route"
            value={filterRoute}
            onChange={(e) => {
              setFilterRoute(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">
              Toutes les lignes
            </option>

            {routes.map((route) => (
              <option
                key={route.id}
                value={route.id}
              >
                {route.route_name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-bus"
            className="mb-2 block text-sm font-bold"
          >
            Bus
          </label>

          <select
            id="filter-bus"
            value={filterBus}
            onChange={(e) => {
              setFilterBus(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">
              Tous les bus
            </option>

            {buses.map((bus) => (
              <option
                key={bus.id}
                value={bus.id}
              >
                {busName(bus)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="filter-active"
            className="mb-2 block text-sm font-bold"
          >
            Statut
          </label>

          <select
            id="filter-active"
            value={filterActive}
            onChange={(e) => {
              setFilterActive(e.target.value);
              setPage(1);
            }}
            className={inputClass}
          >
            <option value="">Tous</option>
            <option value="1">Actifs</option>
            <option value="0">Inactifs</option>
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={refresh}
            className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white"
          >
            Actualiser
          </button>

          <button
            type="button"
            onClick={() => {
              setFilterRoute("");
              setFilterBus("");
              setFilterActive("");
              setPage(1);
              refresh();
            }}
            className="rounded-xl border border-slate-200 px-4 py-3 text-sm font-bold text-slate-700"
          >
            Effacer
          </button>
        </div>
      </div>

      {/* TABLEAU */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold">
            Liste des programmes
          </h3>

          <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-blue-700">
            {total} programme(s)
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500">
            Chargement des programmes...
          </div>
        ) : schedules.length === 0 ? (
          <div className="p-12 text-center text-slate-500">
            Aucun programme trouvé.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1150px] text-left text-sm">

              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">
                    Programme
                  </th>
                  <th className="px-5 py-4">
                    Ligne / Bus
                  </th>
                  <th className="px-5 py-4">
                    Départ
                  </th>
                  <th className="px-5 py-4">
                    Jours
                  </th>
                  <th className="px-5 py-4">
                    Période
                  </th>
                  <th className="px-5 py-4">
                    Statut
                  </th>
                  <th className="px-5 py-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {schedules.map((schedule) => (
                  <tr
                    key={schedule.id}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-5 py-5 font-extrabold text-slate-900">
                      #{schedule.id}
                    </td>

                    <td className="px-5 py-5">
                      <p className="font-bold text-slate-900">
                        {schedule.route?.route_name ||
                          `Ligne #${schedule.route_id}`}
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {busName(schedule.bus)}
                      </p>
                    </td>

                    <td className="px-5 py-5 font-bold text-blue-700">
                      {timePart(schedule.departure_time)}
                    </td>

                    <td className="px-5 py-5 text-slate-700">
                      {weekdaysLabel(schedule)}
                    </td>

                    <td className="px-5 py-5 text-xs text-slate-600">
                      <p>
                        Du {datePart(schedule.starts_on)}
                      </p>

                      <p className="mt-1">
                        Au{" "}
                        {datePart(schedule.ends_on) ||
                          "sans fin"}
                      </p>
                    </td>

                    <td className="px-5 py-5">
                      <span
                        className={`rounded-full px-3 py-2 text-xs font-bold ${
                          isActive(schedule.is_active)
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {isActive(schedule.is_active)
                          ? "Actif"
                          : "Inactif"}
                      </span>
                    </td>

                    <td className="px-5 py-5">
                      <div className="flex flex-wrap justify-end gap-2">

                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            openExisting(schedule, "details")
                          }
                          className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold disabled:opacity-50"
                        >
                          Détails
                        </button>

                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            openExisting(schedule, "edit")
                          }
                          className="rounded-lg bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 disabled:opacity-50"
                        >
                          Modifier
                        </button>

                        {isActive(schedule.is_active) && (
                          <button
                            type="button"
                            disabled={processingId !== null}
                            onClick={() =>
                              openExisting(
                                schedule,
                                "generate"
                              )
                            }
                            className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 disabled:opacity-50"
                          >
                            Générer
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            toggleStatus(schedule)
                          }
                          className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 disabled:opacity-50"
                        >
                          {isActive(schedule.is_active)
                            ? "Désactiver"
                            : "Activer"}
                        </button>

                        <button
                          type="button"
                          disabled={processingId !== null}
                          onClick={() =>
                            removeSchedule(schedule)
                          }
                          className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
                        >
                          Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* PAGINATION */}
        {!loading && lastPage > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-5 text-sm">
            <span>
              Page {page} / {lastPage}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() =>
                  setPage((x) => x - 1)
                }
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                Précédent
              </button>

              <button
                type="button"
                disabled={page >= lastPage}
                onClick={() =>
                  setPage((x) => x + 1)
                }
                className="rounded-lg border px-4 py-2 disabled:opacity-40"
              >
                Suivant
              </button>
            </div>
          </div>
        )}
      </div>

      {/* EXPLICATION */}
      <p className="mt-6 rounded-xl border border-blue-100 bg-blue-50 p-5 text-sm leading-6 text-blue-900">
        Créer un programme ne crée pas encore de voyages.
        Cliquez sur <strong>Générer</strong> pour produire
        les départs de la période choisie
        (31 jours maximum).
        Les conflits de bus sont vérifiés par Laravel.
      </p>

      {/* POPUP CREATION / MODIFICATION */}
      {(modal === "create" || modal === "edit") && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="schedule-form-title"
            className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="schedule-form-title"
                  className="text-2xl font-extrabold"
                >
                  {modal === "create"
                    ? "Ajouter un programme"
                    : `Modifier le programme #${selected?.id}`}
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Choisissez la ligne, le bus,
                  les dates et les jours de départ.
                </p>
              </div>

              <button
                type="button"
                aria-label="Fermer"
                onClick={closeModal}
                disabled={saving}
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={saveSchedule}
              className="mt-7 space-y-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">

                {/* LIGNE */}
                <div>
                  <label
                    htmlFor="schedule-route"
                    className="mb-2 block text-sm font-bold"
                  >
                    Ligne *
                  </label>

                  <select
                    id="schedule-route"
                    required
                    value={form.route_id}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        route_id: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">
                      Choisir une ligne
                    </option>

                    {routes
                      .filter(
                        (r) =>
                          isActive(r.is_active) ||
                          (modal === "edit" &&
                            String(r.id) ===
                              form.route_id)
                      )
                      .map((route) => (
                        <option
                          key={route.id}
                          value={route.id}
                        >
                          {route.route_name}
                        </option>
                      ))}
                  </select>
                </div>

                {/* BUS */}
                <div>
                  <label
                    htmlFor="schedule-bus"
                    className="mb-2 block text-sm font-bold"
                  >
                    Bus *
                  </label>

                  <select
                    id="schedule-bus"
                    required
                    value={form.default_bus_id}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        default_bus_id: e.target.value,
                      }))
                    }
                    className={inputClass}
                  >
                    <option value="">
                      Choisir un bus
                    </option>

                    {buses
                      .filter(
                        (b) =>
                          b.status === "active" ||
                          (modal === "edit" &&
                            String(b.id) ===
                              form.default_bus_id)
                      )
                      .map((bus) => (
                        <option
                          key={bus.id}
                          value={bus.id}
                        >
                          {busName(bus)}
                        </option>
                      ))}
                  </select>
                </div>

                {/* HEURE */}
                <div>
                  <label
                    htmlFor="schedule-time"
                    className="mb-2 block text-sm font-bold"
                  >
                    Heure de départ *
                  </label>

                  <input
                    id="schedule-time"
                    required
                    type="time"
                    value={form.departure_time}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        departure_time: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                {/* DATE DE DEBUT */}
                <div>
                  <label
                    htmlFor="schedule-start"
                    className="mb-2 block text-sm font-bold"
                  >
                    Date de début *
                  </label>

                  <input
                    id="schedule-start"
                    required
                    type="date"
                    min={
                      modal === "create"
                        ? todayLocal()
                        : undefined
                    }
                    value={form.starts_on}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        starts_on: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                {/* DATE DE FIN */}
                <div>
                  <label
                    htmlFor="schedule-end"
                    className="mb-2 block text-sm font-bold"
                  >
                    Date de fin (facultative)
                  </label>

                  <input
                    id="schedule-end"
                    type="date"
                    value={form.ends_on}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        ends_on: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                {/* STATUT */}
                <label className="flex cursor-pointer items-center gap-3 self-end rounded-xl border border-slate-200 p-4 text-sm font-bold">
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        is_active: e.target.checked,
                      }))
                    }
                    className="h-5 w-5 accent-blue-600"
                  />

                  Programme actif
                </label>
              </div>

              {/* JOURS DE CIRCULATION */}
              <fieldset className="border-t border-slate-100 pt-5">
                <legend className="mb-3 text-sm font-extrabold text-slate-900">
                  Jours de circulation *
                </legend>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {WEEKDAYS.map((day) => (
                    <label
                      key={day.id}
                      className={`flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm ${
                        form.weekdays.includes(day.id)
                          ? "border-blue-300 bg-blue-50 text-blue-800"
                          : "border-slate-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.weekdays.includes(
                          day.id
                        )}
                        onChange={() =>
                          toggleWeekday(day.id)
                        }
                        className="accent-blue-600"
                      />

                      {day.label}
                    </label>
                  ))}
                </div>
              </fieldset>

              {modal === "edit" && (
                <p className="rounded-xl bg-amber-50 p-4 text-xs leading-6 text-amber-800">
                  Si des voyages ont déjà été générés,
                  Laravel interdit de modifier la ligne,
                  le bus, l'heure, les dates ou les jours.
                  Vous pouvez toujours changer uniquement
                  le statut actif/inactif.
                </p>
              )}

              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                >
                  {formError}
                </div>
              )}

              {/* ACTIONS */}
              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold disabled:opacity-50"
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
                    : modal === "create"
                      ? "Créer le programme"
                      : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP GENERATION */}
      {modal === "generate" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="generate-title"
            className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3
                  id="generate-title"
                  className="text-2xl font-extrabold"
                >
                  Générer les voyages
                </h3>

                <p className="mt-2 text-sm text-slate-500">
                  Programme #{selected.id} —
                  maximum 31 jours inclus.
                </p>
              </div>

              <button
                type="button"
                aria-label="Fermer"
                onClick={closeModal}
                disabled={saving}
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl disabled:opacity-50"
              >
                ×
              </button>
            </div>

            <form
              onSubmit={generateTrips}
              className="mt-7 space-y-5"
            >
              {/* DATE DEBUT GENERATION */}
              <div>
                <label
                  htmlFor="generate-from"
                  className="mb-2 block text-sm font-bold"
                >
                  Du *
                </label>

                <input
                  id="generate-from"
                  required
                  type="date"
                  min={[
                    todayLocal(),
                    datePart(selected.starts_on),
                  ].sort().at(-1)}
                  max={
                    datePart(selected.ends_on) ||
                    undefined
                  }
                  value={generation.from_date}
                  onChange={(e) =>
                    setGeneration((g) => ({
                      ...g,
                      from_date: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>

              {/* DATE FIN GENERATION */}
              <div>
                <label
                  htmlFor="generate-to"
                  className="mb-2 block text-sm font-bold"
                >
                  Au *
                </label>

                <input
                  id="generate-to"
                  required
                  type="date"
                  min={generation.from_date}
                  max={
                    datePart(selected.ends_on) ||
                    undefined
                  }
                  value={generation.to_date}
                  onChange={(e) =>
                    setGeneration((g) => ({
                      ...g,
                      to_date: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>

              <p className="rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-800">
                Seuls les jours sélectionnés dans ce
                programme seront générés. Les voyages
                déjà existants pour ce même programme
                seront ignorés.
              </p>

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
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold disabled:opacity-50"
                >
                  Annuler
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
                >
                  {saving
                    ? "Génération..."
                    : "Confirmer la génération"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP DETAILS */}
      {modal === "details" && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="details-title"
            className="my-auto max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
          >
            <div className="flex items-start justify-between gap-4">
              <h3
                id="details-title"
                className="text-2xl font-extrabold"
              >
                Programme #{selected.id}
              </h3>

              <button
                type="button"
                aria-label="Fermer"
                onClick={closeModal}
                className="rounded-full bg-slate-100 px-3 py-1 text-2xl"
              >
                ×
              </button>
            </div>

            <div className="mt-6 grid gap-4 rounded-xl bg-blue-50 p-5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-slate-500">Ligne</p>
                <p className="mt-1 font-bold">
                  {selected.route?.route_name ||
                    `#${selected.route_id}`}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Bus</p>
                <p className="mt-1 font-bold">
                  {busName(selected.bus)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">Heure</p>
                <p className="mt-1 font-bold">
                  {timePart(selected.departure_time)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Statut
                </p>
                <p className="mt-1 font-bold">
                  {isActive(selected.is_active)
                    ? "Actif"
                    : "Inactif"}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Début
                </p>
                <p className="mt-1 font-bold">
                  {datePart(selected.starts_on)}
                </p>
              </div>

              <div>
                <p className="text-slate-500">
                  Fin
                </p>
                <p className="mt-1 font-bold">
                  {datePart(selected.ends_on) ||
                    "Sans fin"}
                </p>
              </div>

              <div className="sm:col-span-2">
                <p className="text-slate-500">
                  Jours de circulation
                </p>
                <p className="mt-1 font-bold">
                  {weekdaysLabel(selected)}
                </p>
              </div>
            </div>

            <h4 className="mt-7 font-extrabold">
              Itinéraire
            </h4>

            <div className="mt-4 space-y-2">
              {[
                ...(selected.route?.route_stops || []),
              ]
                .sort(
                  (a, b) =>
                    a.stop_order - b.stop_order
                )
                .map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-3 rounded-xl border border-slate-200 p-3 text-sm"
                  >
                    <span>
                      {item.stop_order}.{" "}
                      {item.stop?.city || "—"} —{" "}
                      {item.stop?.name || "—"}
                    </span>

                    <strong>
                      +{item.estimated_offset_minutes} min
                    </strong>
                  </div>
                ))}
            </div>

            <button
              type="button"
              onClick={closeModal}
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
