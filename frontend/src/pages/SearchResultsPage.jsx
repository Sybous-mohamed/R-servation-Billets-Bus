
import { useEffect, useState } from "react";
import {
  Link,
  useSearchParams,
} from "react-router-dom";

import { api } from "../api";
import SiteIcon from "../components/SiteIcon";

// ======================================
// FONCTIONS UTILITAIRES
// ======================================

function todayLocal() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function getTime(value) {
  if (!value) return "--:--";

  const match = String(value).match(
    /[T ](\d{2}:\d{2})/
  );

  return match ? match[1] : "--:--";
}

function formatDuration(value) {
  if (value === null || value === undefined) {
    return "Non précisée";
  }

  const minutes = Number(value);

  if (!Number.isFinite(minutes) || minutes < 0) {
    return "Non précisée";
  }

  const hours = Math.floor(minutes / 60);
  const rest = Math.floor(minutes % 60);

  if (hours === 0) {
    return `${rest} min`;
  }

  return `${hours} h ${String(rest).padStart(2, "0")}`;
}

function formatPrice(amount, currency = "MAD") {
  if (amount === null || amount === undefined) {
    return "Prix indisponible";
  }

  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "Prix indisponible";
  }

  return `${value.toFixed(2)} ${currency}`;
}

function formatDate(value) {
  if (!value) return "Date non précisée";

  const date = new Date(`${value}T12:00:00`);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

const inputClass =
  "mt-2 h-12 w-full rounded-lg border border-[#E2DED6] bg-white px-3.5 text-sm font-medium text-[#202522] outline-none transition focus:border-[#B96A4B] focus:ring-2 focus:ring-[#B96A4B]/10";

// ======================================
// MODAL DETAILS DU VOYAGE
// ======================================

function TripDetailsModal({
  trip,
  passengers,
  onClose,
}) {
  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener(
      "keydown",
      handleEscape
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [onClose]);

  const stops = Array.isArray(trip.stops)
    ? trip.stops
    : [];

  const equipments = Array.isArray(trip.equipments)
    ? trip.equipments
    : [];

  const availableSeats =
    Number(trip.seats_available) || 0;

  const canBook =
    Number(passengers) === 1 &&
    availableSeats > 0 &&
    Number(trip.from_trip_stop_id) > 0 &&
    Number(trip.to_trip_stop_id) > 0;

  const bookingQuery = new URLSearchParams({
    fromStop: String(trip.from_trip_stop_id),
    toStop: String(trip.to_trip_stop_id),
  });

  const bookingUrl =
    `/reservation/${trip.trip_id}?${bookingQuery.toString()}`;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-[#141815]/75 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="trip-details-title"
        className="relative my-auto max-h-[92dvh] w-full max-w-[760px] overflow-y-auto rounded-2xl bg-white shadow-2xl"
      >
        {/* EN-TETE */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#EAE6DE] bg-white px-6 py-5 sm:px-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#A45C3F]">
              Informations du voyage
            </p>

            <h2
              id="trip-details-title"
              className="mt-2 text-2xl font-semibold tracking-tight text-[#202522]"
            >
              {trip.from} — {trip.to}
            </h2>

            <p className="mt-1 text-sm text-[#777B75]">
              {trip.route_name || "Voyage en bus"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#202522] transition hover:bg-[#EAE5DC]"
          >
            <SiteIcon name="x" size={20} />
          </button>
        </div>

        <div className="space-y-8 p-6 sm:p-8">
          {/* HORAIRES */}
          <section className="grid grid-cols-3 gap-3 rounded-xl bg-[#F5F2EB] p-5 text-center">
            <div>
              <p className="text-xs text-[#777B75]">
                Départ
              </p>

              <p className="mt-2 text-xl font-semibold text-[#202522]">
                {getTime(trip.departure_at)}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#777B75]">
                Durée estimée
              </p>

              <p className="mt-2 text-base font-semibold text-[#202522]">
                {formatDuration(
                  trip.duration_minutes
                )}
              </p>
            </div>

            <div>
              <p className="text-xs text-[#777B75]">
                Arrivée
              </p>

              <p className="mt-2 text-xl font-semibold text-[#202522]">
                {getTime(trip.arrival_at)}
              </p>
            </div>
          </section>

          {/* INFORMATIONS BUS */}
          <section>
            <h3 className="flex items-center gap-3 text-lg font-semibold text-[#202522]">
              <SiteIcon
                name="bus"
                size={22}
                className="text-[#A45C3F]"
              />
              Informations du bus
            </h3>

            <div className="mt-4 divide-y divide-[#ECE8E1] rounded-xl border border-[#EAE6DF] px-5">
              <div className="flex justify-between gap-4 py-4 text-sm">
                <span className="text-[#777B75]">
                  Nom du bus
                </span>

                <span className="text-right font-semibold text-[#202522]">
                  {trip.bus_name || "Bus standard"}
                </span>
              </div>

              <div className="flex justify-between gap-4 py-4 text-sm">
                <span className="text-[#777B75]">
                  Immatriculation
                </span>

                <span className="text-right font-semibold text-[#202522]">
                  {trip.registration_number ||
                    "Non renseignée"}
                </span>
              </div>

              <div className="flex justify-between gap-4 py-4 text-sm">
                <span className="text-[#777B75]">
                  Places disponibles
                </span>

                <span className="font-semibold text-[#39725B]">
                  {trip.seats_available ?? 0}
                  {" / "}
                  {trip.seats_total ?? "—"}
                </span>
              </div>
            </div>
          </section>

          {/* ITINERAIRE */}
          <section>
            <h3 className="flex items-center gap-3 text-lg font-semibold text-[#202522]">
              <SiteIcon
                name="route"
                size={22}
                className="text-[#A45C3F]"
              />
              Itinéraire et arrêts
            </h3>

            {stops.length > 0 ? (
              <div className="ml-2 mt-6 border-l-2 border-[#E5DDD1] pl-6">
                {stops.map((stop, index) => {
                  const isFirst = index === 0;
                  const isLast =
                    index === stops.length - 1;

                  return (
                    <div
                      key={`${stop.stop_order}-${index}`}
                      className="relative pb-7 last:pb-0"
                    >
                      <span
                        className={`absolute -left-[32px] top-1 h-3.5 w-3.5 rounded-full border-[3px] border-white ${
                          isFirst || isLast
                            ? "bg-[#202522]"
                            : "bg-[#B96A4B]"
                        }`}
                      />

                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-semibold text-[#202522]">
                          {stop.city}
                        </h4>

                        {(isFirst || isLast) && (
                          <span className="rounded-md bg-[#F5F2EB] px-2 py-1 text-[11px] font-medium text-[#806854]">
                            {isFirst
                              ? "Départ du voyage"
                              : "Terminus"}
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-sm text-[#777B75]">
                        {stop.name}
                      </p>

                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-[#A45C3F]">
                        {stop.scheduled_arrival_at && (
                          <span>
                            Arrivée :{" "}
                            {getTime(
                              stop.scheduled_arrival_at
                            )}
                          </span>
                        )}

                        {stop.scheduled_departure_at && (
                          <span>
                            Départ :{" "}
                            {getTime(
                              stop.scheduled_departure_at
                            )}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="mt-4 rounded-lg bg-[#F5F2EB] p-4 text-sm text-[#777B75]">
                Aucun arrêt renseigné pour ce voyage.
              </p>
            )}
          </section>

          {/* EQUIPEMENTS */}
          <section>
            <h3 className="flex items-center gap-3 text-lg font-semibold text-[#202522]">
              <SiteIcon
                name="armchair"
                size={22}
                className="text-[#A45C3F]"
              />
              Équipements à bord
            </h3>

            {equipments.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {equipments.map((equipment, index) => (
                  <span
                    key={index}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#EAE6DF] bg-[#F8F6F2] px-3 py-2 text-xs font-medium text-[#3F4640]"
                  >
                    <SiteIcon
                      name="check"
                      size={15}
                      className="text-[#39725B]"
                    />
                    {typeof equipment === "string"
                      ? equipment
                      : equipment.name || "Équipement"}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-[#777B75]">
                Aucun équipement renseigné pour ce bus.
              </p>
            )}
          </section>

          {/* PRIX + RESERVATION */}
          <section className="flex flex-col gap-5 border-t border-[#EAE6DF] pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs text-[#777B75]">
                Prix par passager
              </p>

              <p className="mt-2 text-3xl font-semibold tracking-tight text-[#202522]">
                {formatPrice(
                  trip.price,
                  trip.currency
                )}
              </p>
            </div>

            {Number(passengers) !== 1 ? (
              <p className="max-w-xs rounded-lg border border-[#E9D8B6] bg-[#FFF8EB] p-3 text-sm text-[#85652E]">
                La réservation de plusieurs passagers
                n'est pas encore disponible.
                Choisissez 1 passager pour continuer.
              </p>
            ) : canBook ? (
              <Link
                to={bookingUrl}
                state={{ trip }}
                onClick={onClose}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#202522] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#373E37]"
              >
                Choisir mon siège

                <SiteIcon
                  name="arrow-right"
                  size={18}
                />
              </Link>
            ) : (
              <p className="text-sm font-semibold text-[#A34C40]">
                Réservation indisponible.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ======================================
// PAGE RESULTATS
// ======================================

export default function SearchResultsPage({
  user,
  onLogin,
}) {
  const [searchParams, setSearchParams] =
    useSearchParams();

  const queryString = searchParams.toString();

  const from = searchParams.get("from") || "";
  const to = searchParams.get("to") || "";
  const date = searchParams.get("date") || "";
  const passengers =
    searchParams.get("passengers") || "1";

  // FORMULAIRE DE RECHERCHE
  const [form, setForm] = useState({
    from,
    to,
    date: date || todayLocal(),
    passengers,
  });

  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] =
    useState(true);

  const [citiesError, setCitiesError] =
    useState("");

  const [formError, setFormError] =
    useState("");

  // RESULTATS
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedTrip, setSelectedTrip] =
    useState(null);

  const [refreshKey, setRefreshKey] =
    useState(0);

  // Synchroniser formulaire avec URL
  useEffect(() => {
    setForm({
      from,
      to,
      date: date || todayLocal(),
      passengers,
    });

    setFormError("");
  }, [queryString]);

  // Charger les villes une fois
  useEffect(() => {
    let active = true;

    api("/api/public/cities")
      .then((response) => {
        if (!active) return;

        setCities(
          Array.isArray(response.data)
            ? response.data
            : []
        );
      })
      .catch(() => {
        if (active) {
          setCitiesError(
            "Impossible de charger la liste des villes."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoadingCities(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // Charger les résultats à chaque recherche
  useEffect(() => {
    let active = true;

    setSelectedTrip(null);

    if (!user) {
      setTrips([]);
      setLoading(false);
      setError("");

      return;
    }

    if (!from || !to || !date) {
      setTrips([]);
      setLoading(false);
      setError(
        "Complétez les informations de recherche."
      );

      return;
    }

    setLoading(true);
    setError("");
    setTrips([]);

    api(`/api/trip-search?${queryString}`)
      .then((response) => {
        if (!active) return;

        setTrips(
          Array.isArray(response.data)
            ? response.data
            : []
        );
      })
      .catch((err) => {
        if (active) {
          setError(
            err.message ||
              "Impossible de charger les voyages."
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [
    user?.id,
    queryString,
    from,
    to,
    date,
    refreshKey,
  ]);

  // Conserver les villes sélectionnées,
  // même pendant le chargement.
  const cityOptions = [
    ...new Set(
      [
        ...cities,
        form.from,
        form.to,
      ].filter(Boolean)
    ),
  ].sort((a, b) =>
    a.localeCompare(b, "fr")
  );

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setFormError("");
  }

  function swapCities() {
    setForm((previous) => ({
      ...previous,
      from: previous.to,
      to: previous.from,
    }));

    setFormError("");
  }

  function handleSearch(event) {
    event.preventDefault();
    setFormError("");

    if (
      !form.from ||
      !form.to ||
      !form.date
    ) {
      setFormError(
        "Veuillez remplir tous les champs."
      );

      return;
    }

    if (form.from === form.to) {
      setFormError(
        "Le départ et la destination doivent être différents."
      );

      return;
    }

    if (form.date < todayLocal()) {
      setFormError(
        "Veuillez choisir une date valide."
      );

      return;
    }

    const nextParams = new URLSearchParams({
      from: form.from,
      to: form.to,
      date: form.date,
      passengers: String(form.passengers),
    });

    setSelectedTrip(null);

    // Même recherche : actualiser les résultats.
    if (nextParams.toString() === queryString) {
      setRefreshKey((value) => value + 1);
    } else {
      // Nouvelle recherche, sans retourner à Home.
      setSearchParams(nextParams);
    }
  }

  const completedSearch =
    Boolean(from && to && date);

  return (
    <main className="min-h-screen bg-[#F5F2EB] text-[#202522]">

      {/* ====================================
          BANNIERE + RECHERCHE
      ==================================== */}

      <section className="border-b border-[#E7E1D8] bg-[#F5F2EB]">
        <div className="mx-auto max-w-[1200px] px-5 pb-12 pt-12 sm:px-8 sm:pt-16">

          {/* TITRE */}
          <div className="mb-9 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Link
                to="/"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#A45C3F] transition hover:text-[#202522]"
              >
                <SiteIcon
                  name="bus"
                  size={16}
                />

                BUSRESERVE / Recherche
              </Link>

              <h1 className="mt-4 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Trouvez votre prochain voyage.
              </h1>

              <p className="mt-3 text-sm leading-7 text-[#747870]">
                Choisissez votre trajet, votre date
                et consultez les départs disponibles.
              </p>
            </div>

            <span className="inline-flex items-center gap-2 text-sm text-[#777B75]">
              <SiteIcon
                name="ticket"
                size={18}
                className="text-[#A45C3F]"
              />

              Réservation en ligne
            </span>
          </div>

          {/* FORMULAIRE COMPLET */}
          <form
            onSubmit={handleSearch}
            className="rounded-xl border border-[#E7E2DA] bg-white p-5 shadow-[0_5px_25px_rgba(32,37,34,0.035)] sm:p-7"
          >
            <div className="mb-5 flex items-center gap-3 border-b border-[#EFECE7] pb-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
                <SiteIcon
                  name="search"
                  size={21}
                />
              </span>

              <div>
                <h2 className="text-base font-semibold text-[#202522]">
                  Modifier votre recherche
                </h2>

                <p className="mt-1 text-xs text-[#777B75]">
                  Modifiez les champs et lancez
                  une nouvelle recherche.
                </p>
              </div>
            </div>

            {/* CHAMPS */}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_0.85fr_0.65fr] xl:items-end">

              {/* DEPART */}
              <div>
                <label
                  htmlFor="search-from"
                  className="flex items-center gap-2 text-sm font-semibold text-[#303832]"
                >
                  <SiteIcon
                    name="map-pin"
                    size={18}
                    className="text-[#A45C3F]"
                  />

                  Ville de départ
                </label>

                <select
                  id="search-from"
                  name="from"
                  value={form.from}
                  onChange={updateField}
                  required
                  className={inputClass}
                >
                  <option value="">
                    {loadingCities
                      ? "Chargement..."
                      : "Sélectionner une ville"}
                  </option>

                  {cityOptions.map((city) => (
                    <option
                      key={city}
                      value={city}
                    >
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {/* DESTINATION */}
              <div className="relative">
                <label
                  htmlFor="search-to"
                  className="flex items-center gap-2 text-sm font-semibold text-[#303832]"
                >
                  <SiteIcon
                    name="navigation"
                    size={18}
                    className="text-[#A45C3F]"
                  />

                  Destination
                </label>

                <button
                  type="button"
                  onClick={swapCities}
                  title="Inverser les villes"
                  aria-label="Inverser les villes"
                  className="absolute -top-1 right-0 flex h-8 w-8 items-center justify-center rounded-lg border border-[#E7E2DA] bg-white text-[#505850] transition hover:border-[#B96A4B]"
                >
                  <SiteIcon
                    name="arrow-left-right"
                    size={17}
                  />
                </button>

                <select
                  id="search-to"
                  name="to"
                  value={form.to}
                  onChange={updateField}
                  required
                  className={inputClass}
                >
                  <option value="">
                    Sélectionner une ville
                  </option>

                  {cityOptions.map((city) => (
                    <option
                      key={city}
                      value={city}
                    >
                      {city}
                    </option>
                  ))}
                </select>
              </div>

              {/* DATE */}
              <div>
                <label
                  htmlFor="search-date"
                  className="flex items-center gap-2 text-sm font-semibold text-[#303832]"
                >
                  <SiteIcon
                    name="calendar"
                    size={18}
                    className="text-[#A45C3F]"
                  />

                  Date du voyage
                </label>

                <input
                  id="search-date"
                  type="date"
                  name="date"
                  min={todayLocal()}
                  value={form.date}
                  onChange={updateField}
                  required
                  className={inputClass}
                />
              </div>

              {/* PASSAGERS */}
              <div>
                <label
                  htmlFor="search-passengers"
                  className="flex items-center gap-2 text-sm font-semibold text-[#303832]"
                >
                  <SiteIcon
                    name="users"
                    size={18}
                    className="text-[#A45C3F]"
                  />

                  Passagers
                </label>

                <select
                  id="search-passengers"
                  name="passengers"
                  value={form.passengers}
                  onChange={updateField}
                  className={inputClass}
                >
                  {[1, 2, 3, 4].map((number) => (
                    <option
                      key={number}
                      value={number}
                    >
                      {number} passager
                      {number > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* ERREURS FORMULAIRE */}
            {(formError || citiesError) && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2 rounded-lg border border-[#EEDFC7] bg-[#FFFAF1] p-3 text-sm text-[#85652E]"
              >
                <SiteIcon
                  name="alert-circle"
                  size={18}
                  className="mt-0.5 shrink-0"
                />

                <span>
                  {formError || citiesError}
                </span>
              </div>
            )}

            {/* BOUTON RECHERCHE */}
            <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#EFECE7] pt-5 sm:flex-row sm:items-center">
              <p className="text-xs text-[#858981]">
                Sélectionnez les informations
                de votre prochain trajet.
              </p>

              <button
                type="submit"
                disabled={
                  loadingCities &&
                  cityOptions.length === 0
                }
                className="inline-flex h-12 items-center justify-center gap-3 rounded-lg bg-[#202522] px-8 text-sm font-semibold text-white transition hover:bg-[#363D37] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <SiteIcon
                  name="search"
                  size={19}
                />

                Rechercher des voyages

                <SiteIcon
                  name="arrow-right"
                  size={18}
                />
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* ====================================
          RESULTATS
      ==================================== */}

      <section className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">

        {/* RESUME DE LA RECHERCHE */}
        {completedSearch && (
          <div className="mb-9 flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-[#E4DED5] pb-7">
            <div className="flex items-center gap-2 text-sm font-medium text-[#303832]">
              <SiteIcon
                name="route"
                size={18}
                className="text-[#A45C3F]"
              />

              {from} — {to}
            </div>

            <div className="flex items-center gap-2 text-sm text-[#696F68]">
              <SiteIcon
                name="calendar"
                size={17}
              />

              {formatDate(date)}
            </div>

            <div className="flex items-center gap-2 text-sm text-[#696F68]">
              <SiteIcon
                name="users"
                size={17}
              />

              {passengers} passager
              {Number(passengers) > 1 ? "s" : ""}
            </div>
          </div>
        )}

        {/* NON CONNECTE */}
        {!user ? (
          <div className="mx-auto max-w-xl rounded-xl border border-[#E7E2DA] bg-white px-7 py-14 text-center sm:px-12">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-[#F5F2EB] text-[#202522]">
              <SiteIcon
                name="user"
                size={30}
              />
            </span>

            <h2 className="mt-6 text-2xl font-semibold text-[#202522]">
              Connectez-vous pour continuer
            </h2>

            <p className="mt-3 text-sm leading-7 text-[#777B75]">
              Connectez-vous à votre compte BUSRESERVE
              pour consulter les voyages disponibles
              et réserver votre siège.
            </p>

            <button
              type="button"
              onClick={onLogin}
              className="mt-7 inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-[#202522] px-7 text-sm font-semibold text-white transition hover:bg-[#373E37]"
            >
              Connexion / Inscription

              <SiteIcon
                name="arrow-right"
                size={18}
              />
            </button>
          </div>

        ) : loading ? (
          /* CHARGEMENT */
          <div className="rounded-xl border border-[#E7E2DA] bg-white px-8 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-xl bg-[#F5F2EB] text-[#202522]">
              <SiteIcon
                name="bus"
                size={29}
              />
            </span>

            <h2 className="mt-5 text-xl font-semibold text-[#202522]">
              Recherche en cours...
            </h2>

            <p className="mt-2 text-sm text-[#777B75]">
              Nous consultons les voyages disponibles.
            </p>
          </div>

        ) : error ? (
          /* ERREUR API */
          <div
            role="alert"
            className="rounded-xl border border-[#E7E2DA] bg-white px-8 py-12 text-center"
          >
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#FFF1EC] text-[#A34C40]">
              <SiteIcon
                name="alert-circle"
                size={29}
              />
            </span>

            <h2 className="mt-5 text-xl font-semibold text-[#202522]">
              Impossible de charger les voyages
            </h2>

            <p className="mt-3 text-sm text-[#A34C40]">
              {error}
            </p>

            <button
              type="button"
              onClick={() =>
                setRefreshKey((value) => value + 1)
              }
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#202522] px-6 py-3 text-sm font-semibold text-white"
            >
              Réessayer

              <SiteIcon
                name="arrow-right"
                size={17}
              />
            </button>
          </div>

        ) : trips.length === 0 ? (
          /* AUCUN RESULTAT */
          <div className="rounded-xl border border-[#E7E2DA] bg-white px-8 py-14 text-center">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-[#F5F2EB] text-[#A45C3F]">
              <SiteIcon
                name="bus"
                size={32}
              />
            </span>

            <h2 className="mt-6 text-2xl font-semibold text-[#202522]">
              Aucun voyage disponible
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-[#777B75]">
              Aucun voyage ne correspond à votre recherche.
              Modifiez la date, le départ ou la destination
              dans le formulaire ci-dessus.
            </p>

            <a
              href="#search-from"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#A45C3F] hover:text-[#202522]"
            >
              Modifier ma recherche

              <SiteIcon
                name="arrow-right"
                size={17}
              />
            </a>
          </div>

        ) : (
          /* RESULTATS DISPONIBLES */
          <>
            <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A45C3F]">
                  Résultats de recherche
                </p>

                <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#202522]">
                  {trips.length} voyage
                  {trips.length > 1 ? "s" : ""} trouvé
                  {trips.length > 1 ? "s" : ""}
                </h2>
              </div>

              <p className="flex items-center gap-2 text-xs text-[#777B75]">
                <SiteIcon
                  name="clock"
                  size={17}
                />

                Trajets disponibles
              </p>
            </div>

            {/* LISTE DES VOYAGES */}
            <div className="space-y-5">
              {trips.map((trip) => {
                const availableSeats =
                  Number(trip.seats_available) || 0;

                return (
                  <article
                    key={`${trip.trip_id}-${trip.from_trip_stop_id}-${trip.to_trip_stop_id}`}
                    className="overflow-hidden rounded-xl border border-[#E7E2DA] bg-white transition hover:border-[#CFC4B5] hover:shadow-[0_8px_28px_rgba(32,37,34,0.035)]"
                  >

                    {/* INFOS BUS */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0EDE7] px-6 py-5 sm:px-8">
                      <div className="flex items-center gap-4">
                        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#202522]">
                          <SiteIcon
                            name="bus"
                            size={25}
                          />
                        </span>

                        <div>
                          <h3 className="text-base font-semibold text-[#202522]">
                            {trip.bus_name || "BUSRESERVE"}
                          </h3>

                          <p className="mt-1 text-xs text-[#777B75]">
                            {trip.route_name ||
                              "Voyage en bus"}
                          </p>
                        </div>
                      </div>

                      <span
                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${
                          availableSeats > 0
                            ? "bg-[#EDF5F0] text-[#39725B]"
                            : "bg-[#FFF1EC] text-[#A34C40]"
                        }`}
                      >
                        <SiteIcon
                          name={
                            availableSeats > 0
                              ? "check-circle"
                              : "alert-circle"
                          }
                          size={16}
                        />

                        {availableSeats > 0
                          ? `${availableSeats} places libres`
                          : "Complet"}
                      </span>
                    </div>

                    {/* HORAIRES ET TARIF */}
                    <div className="grid gap-7 p-6 sm:p-8 lg:grid-cols-[minmax(0,1fr)_225px] lg:items-center">

                      {/* TRAJET */}
                      <div className="min-w-0">
                        <div className="grid grid-cols-[minmax(0,1fr)_minmax(80px,0.8fr)_minmax(0,1fr)] items-center gap-3 sm:gap-5">

                          {/* DEPART */}
                          <div className="min-w-0">
                            <p className="text-2xl font-semibold tracking-tight text-[#202522] sm:text-3xl">
                              {getTime(
                                trip.departure_at
                              )}
                            </p>

                            <p className="mt-2 break-words text-sm font-medium text-[#686E67]">
                              {trip.from}
                            </p>

                            <p className="mt-1 text-xs text-[#9A9D98]">
                              Départ
                            </p>
                          </div>

                          {/* DUREE */}
                          <div className="min-w-0 text-center">
                            <p className="text-xs font-medium text-[#777B75]">
                              {formatDuration(
                                trip.duration_minutes
                              )}
                            </p>

                            <div className="my-3 flex items-center">
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#B96A4B] bg-white" />
                              <span className="h-px flex-1 bg-[#D8D2C9]" />
                              <SiteIcon
                                name="bus"
                                size={17}
                                className="shrink-0 text-[#A45C3F]"
                              />
                              <span className="h-px flex-1 bg-[#D8D2C9]" />
                              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#202522]" />
                            </div>

                            <p className="text-[11px] text-[#9A9D98]">
                              En autocar
                            </p>
                          </div>

                          {/* ARRIVEE */}
                          <div className="min-w-0 text-right">
                            <p className="text-2xl font-semibold tracking-tight text-[#202522] sm:text-3xl">
                              {getTime(
                                trip.arrival_at
                              )}
                            </p>

                            <p className="mt-2 break-words text-sm font-medium text-[#686E67]">
                              {trip.to}
                            </p>

                            <p className="mt-1 text-xs text-[#9A9D98]">
                              Arrivée
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* PRIX + ACTION */}
                      <div className="border-t border-[#EEEAE5] pt-6 lg:border-l lg:border-t-0 lg:py-0 lg:pl-7">
                        <p className="text-xs text-[#777B75]">
                          Prix par passager
                        </p>

                        <p className="mt-2 text-2xl font-semibold tracking-tight text-[#202522]">
                          {formatPrice(
                            trip.price,
                            trip.currency
                          )}
                        </p>

                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTrip(trip)
                          }
                          className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37]"
                        >
                          Voir les détails

                          <SiteIcon
                            name="arrow-right"
                            size={17}
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* NOTE PASSAGERS */}
            {Number(passengers) !== 1 && (
              <div className="mt-6 flex items-start gap-3 rounded-lg border border-[#E9D8B6] bg-[#FFF8EB] p-4 text-sm text-[#85652E]">
                <SiteIcon
                  name="alert-circle"
                  size={19}
                  className="mt-0.5 shrink-0"
                />

                La réservation de plusieurs passagers
                n'est pas encore disponible.
                Sélectionnez 1 passager pour réserver.
              </div>
            )}
          </>
        )}
      </section>

      {/* POPUP DETAILS */}
      {selectedTrip && (
        <TripDetailsModal
          trip={selectedTrip}
          passengers={passengers}
          onClose={() => setSelectedTrip(null)}
        />
      )}
    </main>
  );
}
