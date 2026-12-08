
import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";

import { api } from "../api";
import SiteIcon from "../components/SiteIcon";

const API_URL = "http://localhost:8000";

// ========================================
// UTILITAIRES
// ========================================

function price(value, currency = "MAD") {
  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(Number(value))
  ) {
    return "Prix indisponible";
  }

  return `${Number(value).toFixed(2)} ${currency}`;
}

function remainingTime(seconds) {
  const safe = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;

  return `${String(minutes).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

function formatTime(value) {
  if (!value) return "--:--";

  const match = String(value).match(
    /[T ](\d{2}:\d{2})/
  );

  return match ? match[1] : "--:--";
}

const inputClass =
  "mt-2 h-12 w-full rounded-lg border border-[#E4E0D8] bg-white px-4 text-sm text-[#202522] outline-none transition focus:border-[#B96A4B] focus:ring-2 focus:ring-[#B96A4B]/10";

// ========================================
// CONDITIONS D'ANNULATION
// ========================================

function CancellationConditions() {
  const rules = [
    {
      title: "Avant le départ",
      text:
        "Une demande d'annulation peut être soumise uniquement pour une réservation confirmée, avant l'heure de départ prévue du passager.",
    },
    {
      title: "Billet non utilisé",
      text:
        "Le billet doit être valide et ne doit pas avoir été scanné ou utilisé.",
    },
    {
      title: "Validation de la demande",
      text:
        "L'annulation n'est pas immédiate. Votre demande est examinée par l'administration, qui peut l'accepter ou la refuser.",
    },
    {
      title: "Si la demande est acceptée",
      text:
        "La réservation est annulée et le billet devient invalide. Dans cette version de démonstration, le paiement simulé passe au statut remboursé, sans transaction bancaire réelle.",
    },
    {
      title: "Si la demande est refusée",
      text:
        "Votre réservation reste confirmée et votre billet conserve sa validité.",
    },
  ];

  return (
    <section
      id="conditions-annulation"
      className="rounded-xl border border-[#E7E1D8] bg-white p-6 sm:p-7"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
          <SiteIcon
            name="alert-circle"
            size={22}
          />
        </span>

        <div>
          <h2 className="text-lg font-semibold text-[#202522]">
            Conditions d'annulation
          </h2>

          <p className="mt-2 text-sm leading-6 text-[#777B75]">
            Prenez connaissance des règles
            applicables à votre réservation.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-5">
        {rules.map((rule, index) => (
          <div
            key={rule.title}
            className="flex items-start gap-3"
          >
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5F2EB] text-xs font-semibold text-[#A45C3F]">
              {index + 1}
            </span>

            <div>
              <h3 className="text-sm font-semibold text-[#202522]">
                {rule.title}
              </h3>

              <p className="mt-1 text-[13px] leading-6 text-[#777B75]">
                {rule.text}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-lg border border-[#EAE4DA] bg-[#F8F6F2] p-4">
        <p className="text-[13px] leading-6 text-[#5E625C]">
          Pour demander une annulation après
          confirmation, rendez-vous dans{" "}
          <Link
            to="/profil/reservations"
            className="font-semibold text-[#A45C3F] underline underline-offset-2"
          >
            Mes réservations
          </Link>
          . Une demande en attente ne signifie
          pas que votre voyage est déjà annulé.
        </p>
      </div>
    </section>
  );
}

// ========================================
// PAGE RESERVATION
// ========================================

export default function BookingPage({ user }) {
  const { tripId } = useParams();
  const location = useLocation();
  const [params] = useSearchParams();

  const trip = location.state?.trip || null;

  const fromStopId = Number(
    params.get("fromStop")
  );

  const toStopId = Number(
    params.get("toStop")
  );

  // SIEGES
  const [availability, setAvailability] =
    useState(null);

  const [selectedSeat, setSelectedSeat] =
    useState(null);

  // PASSAGER
  const [passengerName, setPassengerName] =
    useState(user?.name || "");

  const [passengerPhone, setPassengerPhone] =
    useState(user?.phone || "");

  // CONFIRMATION CONDITIONS
  const [
    acceptedConditions,
    setAcceptedConditions,
  ] = useState(false);

  // RESERVATION ET PAIEMENT
  const [reservation, setReservation] =
    useState(null);

  const [paymentResult, setPaymentResult] =
    useState(null);

  // ETATS
  const [secondsLeft, setSecondsLeft] =
    useState(0);

  const [loading, setLoading] =
    useState(true);

  const [busy, setBusy] =
    useState(false);

  const [error, setError] =
    useState("");

  const [downloadError, setDownloadError] =
    useState("");

  // ========================================
  // CHARGER LES SIEGES
  // ========================================

  useEffect(() => {
    let active = true;

    async function loadAvailability() {
      setLoading(true);
      setError("");

      if (!fromStopId || !toStopId) {
        setError(
          "Les arrêts de départ et d'arrivée sont manquants."
        );

        setLoading(false);
        return;
      }

      try {
        const query = new URLSearchParams({
          from_trip_stop_id: String(fromStopId),
          to_trip_stop_id: String(toStopId),
        });

        const response = await api(
          `/api/trips/${tripId}/seat-availability?${query.toString()}`
        );

        if (active) {
          setAvailability(
            response.data ?? response
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err.message ||
              "Impossible de charger les sièges."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadAvailability();

    return () => {
      active = false;
    };
  }, [
    tripId,
    fromStopId,
    toStopId,
  ]);

  // ========================================
  // COMPTE A REBOURS
  // ========================================

  useEffect(() => {
    if (!reservation?.hold_expires_at) {
      return;
    }

    function updateTimer() {
      const expiration = new Date(
        reservation.hold_expires_at
      ).getTime();

      if (Number.isNaN(expiration)) {
        setSecondsLeft(0);
        return;
      }

      const remaining = Math.max(
        0,
        Math.ceil(
          (expiration - Date.now()) / 1000
        )
      );

      setSecondsLeft(remaining);
    }

    updateTimer();

    const interval = setInterval(
      updateTimer,
      1000
    );

    return () => {
      clearInterval(interval);
    };
  }, [
    reservation?.hold_expires_at,
  ]);

  // ========================================
  // CREER RESERVATION TEMPORAIRE
  // ========================================

  async function handleReserve(event) {
    event.preventDefault();

    if (busy || reservation) return;

    setError("");

    if (!selectedSeat) {
      setError(
        "Veuillez sélectionner un siège."
      );
      return;
    }

    if (!passengerName.trim()) {
      setError(
        "Veuillez saisir le nom du passager."
      );
      return;
    }

    if (!acceptedConditions) {
      setError(
        "Veuillez lire et accepter les conditions d'annulation."
      );
      return;
    }

    setBusy(true);

    try {
      const response = await api(
        "/api/reservations",
        "POST",
        {
          trip_id: Number(tripId),

          bus_seat_id:
            selectedSeat.id,

          from_trip_stop_id:
            fromStopId,

          to_trip_stop_id:
            toStopId,

          passenger_name:
            passengerName.trim(),

          passenger_phone:
            passengerPhone.trim() || null,
        }
      );

      setReservation(
        response.data ?? response
      );
    } catch (err) {
      setError(
        err.message ||
          "Impossible de réserver ce siège."
      );
    } finally {
      setBusy(false);
    }
  }

  // ========================================
  // PAIEMENT SIMULE
  // ========================================

  async function handlePayment() {
    if (
      !reservation ||
      paymentResult ||
      secondsLeft <= 0 ||
      busy
    ) {
      return;
    }

    setError("");
    setBusy(true);

    try {
      const response = await api(
        `/api/reservations/${reservation.id}/simulate-payment`,
        "POST"
      );

      setPaymentResult(
        response.data ?? response
      );
    } catch (err) {
      setError(
        err.message ||
          "Impossible de confirmer le paiement."
      );
    } finally {
      setBusy(false);
    }
  }

  // ========================================
  // TELECHARGER BILLET PDF
  // ========================================

  async function downloadTicket() {
    if (!reservation) return;

    setDownloadError("");

    try {
      const response = await fetch(
        `${API_URL}/api/reservations/${reservation.id}/ticket`,
        {
          credentials: "include",

          headers: {
            Accept: "application/pdf",
          },
        }
      );

      if (!response.ok) {
        throw new Error(
          `Téléchargement impossible (HTTP ${response.status}).`
        );
      }

      const blob = await response.blob();

      if (!blob.type.includes("pdf")) {
        throw new Error(
          "Le serveur n'a pas retourné un PDF."
        );
      }

      const url = URL.createObjectURL(blob);
      const link =
        document.createElement("a");

      link.href = url;

      link.download =
        `billet-${reservation.reference}.pdf`;

      document.body.appendChild(link);

      link.click();
      link.remove();

      setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 60000);
    } catch (err) {
      setDownloadError(
        err.message ||
          "Téléchargement impossible."
      );
    }
  }

  // ========================================
  // CONNEXION OBLIGATOIRE
  // ========================================

  if (!user) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#F5F2EB] px-5 py-16">
        <div className="w-full max-w-md rounded-xl border border-[#E7E2DA] bg-white p-9 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#F5F2EB] text-[#202522]">
            <SiteIcon
              name="user"
              size={27}
            />
          </span>

          <h1 className="mt-5 text-2xl font-semibold text-[#202522]">
            Connexion nécessaire
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#777B75]">
            Connectez-vous pour réserver
            votre siège.
          </p>

          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#202522] px-6 py-3 text-sm font-semibold text-white"
          >
            Retour à l'accueil

            <SiteIcon
              name="arrow-right"
              size={18}
            />
          </Link>
        </div>
      </main>
    );
  }

  // ========================================
  // DONNEES AFFICHAGE
  // ========================================

  const seats = Array.isArray(
    availability?.seats
  )
    ? availability.seats
    : [];

  const amount =
    reservation?.amount ??
    availability?.fare?.amount ??
    trip?.price;

  const currency =
    reservation?.currency ??
    availability?.fare?.currency ??
    trip?.currency ??
    "MAD";

  const availableCount =
    availability?.available_count ??
    seats.filter(
      (seat) => seat.is_available
    ).length;

  const isExpired =
    Boolean(reservation) &&
    !paymentResult &&
    secondsLeft <= 0;

  // ========================================
  // INTERFACE
  // ========================================

  return (
    <main className="min-h-screen bg-[#F5F2EB] text-[#202522]">

      {/* ==================================
          EN-TETE PAGE
      ================================== */}

      <section className="border-b border-[#E6E0D7] bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#A45C3F] transition hover:text-[#202522]"
          >
            <SiteIcon
              name="bus"
              size={17}
            />

            BUSRESERVE / Réservation
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#A45C3F]">
                Votre réservation
              </p>

              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Choisissez votre siège.
              </h1>

              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm text-[#777B75]">
                <SiteIcon
                  name="route"
                  size={18}
                  className="text-[#A45C3F]"
                />

                {trip
                  ? `${trip.from} — ${trip.to}`
                  : `Voyage n°${tripId}`}
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-lg border border-[#E7E2DA] bg-[#F8F6F2] px-4 py-3 text-xs font-medium text-[#555D56]">
              <SiteIcon
                name="ticket"
                size={18}
              />

              Voyage n°{tripId}
            </span>
          </div>

          {/* ETAPES */}
          <div className="mt-9 flex flex-wrap items-center gap-3 border-t border-[#EEEAE4] pt-6 text-xs font-medium sm:gap-5">
            <span className="flex items-center gap-2 text-[#39725B]">
              <SiteIcon
                name="check-circle"
                size={18}
              />

              Recherche
            </span>

            <SiteIcon
              name="chevron-right"
              size={15}
              className="text-[#B5B7B1]"
            />

            <span className="flex items-center gap-2 font-semibold text-[#202522]">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#202522] text-xs text-white">
                2
              </span>

              Choix du siège
            </span>

            <SiteIcon
              name="chevron-right"
              size={15}
              className="text-[#B5B7B1]"
            />

            <span className="flex items-center gap-2 text-[#777B75]">
              <SiteIcon
                name="credit-card"
                size={18}
              />

              Confirmation
            </span>
          </div>
        </div>
      </section>

      {/* ==================================
          CONTENU
      ================================== */}

      <div className="mx-auto max-w-[1200px] px-5 py-10 sm:px-8 sm:py-14">

        {/* ERREUR */}
        {error && (
          <div
            role="alert"
            className="mb-7 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            <SiteIcon
              name="alert-circle"
              size={20}
              className="mt-0.5 shrink-0"
            />

            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-[#E7E2DA] bg-white px-8 py-16 text-center">
            <span className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-xl bg-[#F5F2EB] text-[#202522]">
              <SiteIcon
                name="bus"
                size={29}
              />
            </span>

            <h2 className="mt-5 text-lg font-semibold">
              Chargement des sièges...
            </h2>

            <p className="mt-2 text-sm text-[#777B75]">
              Nous vérifions les places disponibles.
            </p>
          </div>
        ) : (
          <div className="grid items-start gap-7 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">

            {/* ==================================
                GAUCHE : PLAN DES SIEGES
            ================================== */}

            <section className="rounded-xl border border-[#E7E2DA] bg-white p-5 sm:p-8">

              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="flex items-center gap-3 text-xl font-semibold text-[#202522]">
                    <SiteIcon
                      name="armchair"
                      size={23}
                      className="text-[#A45C3F]"
                    />

                    Sélection des sièges
                  </h2>

                  <p className="mt-2 text-sm text-[#777B75]">
                    Choisissez une place disponible
                    dans le bus.
                  </p>
                </div>

                <span className="rounded-lg bg-[#EDF5F0] px-3 py-2 text-xs font-semibold text-[#39725B]">
                  {availableCount} places libres
                </span>
              </div>

              {/* LEGENDE */}
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-y border-[#EEEAE5] py-5">

                <span className="flex items-center gap-2 text-xs text-[#686E67]">
                  <span className="h-4 w-4 rounded border border-[#C5D7C9] bg-[#EDF5F0]" />
                  Libre
                </span>

                <span className="flex items-center gap-2 text-xs text-[#686E67]">
                  <span className="h-4 w-4 rounded border border-[#DADDD8] bg-[#E9EBE8]" />
                  Occupé
                </span>

                <span className="flex items-center gap-2 text-xs text-[#686E67]">
                  <span className="h-4 w-4 rounded border border-[#202522] bg-[#202522]" />
                  Sélectionné
                </span>
              </div>

              {/* PLAN DU BUS */}
              <div className="mx-auto mt-9 max-w-[350px] rounded-[30px] border-[3px] border-[#DDD9D2] bg-[#F8F7F4] p-5 sm:p-7">

                {/* AVANT DU BUS */}
                <div className="mb-7 flex items-center justify-between border-b border-[#E3DED7] pb-5">
                  <span className="text-xs font-medium text-[#777B75]">
                    Avant du bus
                  </span>

                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DDD8D0] bg-white text-[#202522]">
                    <SiteIcon
                      name="bus"
                      size={22}
                    />
                  </div>
                </div>

                {/* SIEGES */}
                {seats.length > 0 ? (
                  <div className="grid grid-cols-4 gap-3">
                    {seats.map((seat) => {
                      const isSelected =
                        selectedSeat?.id ===
                        seat.id;

                      const isOccupied =
                        !seat.is_available;

                      const isDisabled =
                        isOccupied ||
                        Boolean(reservation);

                      return (
                        <button
                          key={seat.id}
                          type="button"
                          disabled={isDisabled}
                          onClick={() =>
                            setSelectedSeat(seat)
                          }
                          aria-label={`Siège ${seat.seat_number}, ${
                            isSelected
                              ? "sélectionné"
                              : isOccupied
                                ? "occupé"
                                : "disponible"
                          }`}
                          aria-pressed={isSelected}
                          className={`flex h-13 min-w-0 flex-col items-center justify-center gap-1 rounded-lg border text-xs font-semibold transition ${
                            isSelected
                              ? "border-[#202522] bg-[#202522] text-white"
                              : isOccupied
                                ? "cursor-not-allowed border-[#DADDD8] bg-[#E9EBE8] text-[#A1A59F]"
                                : "border-[#C5D7C9] bg-[#EDF5F0] text-[#39725B] hover:border-[#39725B] hover:bg-[#DFEEE4]"
                          }`}
                        >
                          <SiteIcon
                            name="armchair"
                            size={17}
                          />

                          <span>
                            {seat.seat_number}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="py-12 text-center">
                    <SiteIcon
                      name="alert-circle"
                      size={27}
                      className="mx-auto text-[#A45C3F]"
                    />

                    <p className="mt-3 text-sm text-[#777B75]">
                      Aucun siège disponible.
                    </p>
                  </div>
                )}

                {/* ARRIERE DU BUS */}
                <div className="mt-7 border-t border-[#E3DED7] pt-4 text-center text-xs text-[#9B9E98]">
                  Arrière du bus
                </div>
              </div>

              <p className="mt-6 text-center text-xs leading-6 text-[#939791]">
                Schéma indicatif des sièges.
                La disposition réelle peut varier
                selon le véhicule.
              </p>

              {/* SIEGE SELECTIONNE */}
              {selectedSeat && (
                <div className="mt-7 flex items-center gap-3 rounded-lg border border-[#E4DED5] bg-[#F8F6F2] p-4">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#202522] text-white">
                    <SiteIcon
                      name="armchair"
                      size={22}
                    />
                  </span>

                  <div>
                    <p className="text-xs text-[#777B75]">
                      Votre sélection
                    </p>

                    <p className="mt-1 text-sm font-semibold">
                      Siège {selectedSeat.seat_number}
                    </p>
                  </div>

                  <SiteIcon
                    name="check-circle"
                    size={21}
                    className="ml-auto text-[#39725B]"
                  />
                </div>
              )}
            </section>

            {/* ==================================
                DROITE : RECAPITULATIF
            ================================== */}

            <div className="space-y-6">

              <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 sm:p-7">

                <h2 className="text-xl font-semibold text-[#202522]">
                  Récapitulatif
                </h2>

                <p className="mt-2 text-sm text-[#777B75]">
                  Vérifiez les informations
                  avant de continuer.
                </p>

                {/* INFORMATIONS */}
                <div className="mt-6 divide-y divide-[#EFECE7] border-y border-[#EFECE7]">
                  <div className="flex justify-between gap-4 py-4 text-sm">
                    <span className="text-[#777B75]">
                      Voyage
                    </span>

                    <strong className="text-right font-semibold text-[#202522]">
                      #{tripId}
                    </strong>
                  </div>

                  {trip?.from && trip?.to && (
                    <div className="flex justify-between gap-4 py-4 text-sm">
                      <span className="text-[#777B75]">
                        Trajet
                      </span>

                      <strong className="text-right font-semibold text-[#202522]">
                        {trip.from} — {trip.to}
                      </strong>
                    </div>
                  )}

                  {trip?.departure_at && (
                    <div className="flex justify-between gap-4 py-4 text-sm">
                      <span className="text-[#777B75]">
                        Départ
                      </span>

                      <strong className="text-right font-semibold text-[#202522]">
                        {formatTime(
                          trip.departure_at
                        )}
                      </strong>
                    </div>
                  )}

                  <div className="flex justify-between gap-4 py-4 text-sm">
                    <span className="text-[#777B75]">
                      Siège
                    </span>

                    <strong className="text-right font-semibold text-[#202522]">
                      {selectedSeat?.seat_number ||
                        "Non choisi"}
                    </strong>
                  </div>

                  <div className="flex justify-between gap-4 py-4 text-sm">
                    <span className="text-[#777B75]">
                      Passagers
                    </span>

                    <strong className="text-right font-semibold text-[#202522]">
                      1 personne
                    </strong>
                  </div>
                </div>

                {/* TOTAL */}
                <div className="mt-6 flex items-end justify-between gap-4">
                  <div>
                    <p className="text-sm text-[#777B75]">
                      Montant total
                    </p>

                    <p className="mt-1 text-xs text-[#9B9E98]">
                      Pour 1 passager
                    </p>
                  </div>

                  <p className="text-2xl font-semibold tracking-tight text-[#202522]">
                    {price(amount, currency)}
                  </p>
                </div>

                {/* ==================================
                    FORMULAIRE PASSAGER
                ================================== */}

                {!reservation ? (
                  <form
                    onSubmit={handleReserve}
                    className="mt-7 space-y-5 border-t border-[#EFECE7] pt-6"
                  >
                    <h3 className="text-base font-semibold text-[#202522]">
                      Informations du passager
                    </h3>

                    {/* NOM */}
                    <div>
                      <label
                        htmlFor="passenger-name"
                        className="text-sm font-medium text-[#303832]"
                      >
                        Nom complet
                      </label>

                      <input
                        id="passenger-name"
                        type="text"
                        autoComplete="name"
                        value={passengerName}
                        onChange={(event) =>
                          setPassengerName(
                            event.target.value
                          )
                        }
                        required
                        maxLength={150}
                        placeholder="Nom du passager"
                        className={inputClass}
                      />
                    </div>

                    {/* TELEPHONE */}
                    <div>
                      <label
                        htmlFor="passenger-phone"
                        className="text-sm font-medium text-[#303832]"
                      >
                        Téléphone (facultatif)
                      </label>

                      <input
                        id="passenger-phone"
                        type="tel"
                        autoComplete="tel"
                        value={passengerPhone}
                        onChange={(event) =>
                          setPassengerPhone(
                            event.target.value
                          )
                        }
                        maxLength={30}
                        placeholder="06XXXXXXXX"
                        className={inputClass}
                      />
                    </div>

                    {/* CONDITIONS */}
                    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-[#E8E2D9] bg-[#F8F6F2] p-4">
                      <input
                        type="checkbox"
                        checked={acceptedConditions}
                        onChange={(event) =>
                          setAcceptedConditions(
                            event.target.checked
                          )
                        }
                        className="mt-1 h-4 w-4 shrink-0 accent-[#202522]"
                      />

                      <span className="text-[13px] leading-6 text-[#5E625C]">
                        J'ai lu et compris les{" "}
                        <a
                          href="#conditions-annulation"
                          className="font-semibold text-[#A45C3F] underline underline-offset-2"
                          onClick={(event) =>
                            event.stopPropagation()
                          }
                        >
                          conditions d'annulation
                        </a>
                        , notamment le fait qu'une demande
                        doit être validée par
                        l'administration.
                      </span>
                    </label>

                    {/* BOUTON RESERVER */}
                    <button
                      type="submit"
                      disabled={
                        busy ||
                        !selectedSeat ||
                        !acceptedConditions
                      }
                      className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busy
                        ? "Réservation en cours..."
                        : "Réserver ce siège"}

                      {!busy && (
                        <SiteIcon
                          name="arrow-right"
                          size={18}
                        />
                      )}
                    </button>

                    <p className="text-center text-xs leading-6 text-[#9B9E98]">
                      Votre siège sera temporairement
                      réservé pendant le délai de paiement.
                    </p>
                  </form>
                ) : (
                  /* ==================================
                      RESERVATION TEMPORAIRE
                  ================================== */

                  <div className="mt-7 border-t border-[#EFECE7] pt-6">
                    <div className="rounded-lg border border-[#D9E8DE] bg-[#EDF5F0] p-5">
                      <div className="flex items-center gap-2 text-sm font-semibold text-[#39725B]">
                        <SiteIcon
                          name="check-circle"
                          size={19}
                        />

                        {paymentResult
                          ? "Réservation confirmée"
                          : "Siège temporairement réservé"}
                      </div>

                      <p className="mt-3 break-all text-xs text-[#59685E]">
                        Référence :{" "}
                        <strong>
                          {reservation.reference}
                        </strong>
                      </p>

                      {!paymentResult && (
                        <div className="mt-5 border-t border-[#CFE0D4] pt-4">
                          <p className="flex items-center gap-2 text-xs text-[#59685E]">
                            <SiteIcon
                              name="clock"
                              size={17}
                            />

                            Temps restant pour confirmer
                          </p>

                          <p
                            className={`mt-2 text-3xl font-semibold tabular-nums ${
                              isExpired
                                ? "text-[#A34C40]"
                                : "text-[#202522]"
                            }`}
                          >
                            {remainingTime(
                              secondsLeft
                            )}
                          </p>
                        </div>
                      )}
                    </div>

                    {!paymentResult && (
                      <>
                        <div className="mt-5 rounded-lg border border-[#EAE4DA] bg-[#F8F6F2] p-4">
                          <p className="flex items-center gap-2 text-sm font-semibold text-[#202522]">
                            <SiteIcon
                              name="credit-card"
                              size={19}
                            />

                            Paiement de démonstration
                          </p>

                          <p className="mt-2 text-[13px] leading-6 text-[#777B75]">
                            Aucun montant bancaire
                            réel ne sera prélevé.
                            Cette action simule la
                            confirmation du paiement.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={handlePayment}
                          disabled={
                            busy ||
                            isExpired
                          }
                          className="mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <SiteIcon
                            name="credit-card"
                            size={19}
                          />

                          {busy
                            ? "Traitement..."
                            : isExpired
                              ? "Délai de paiement expiré"
                              : "Confirmer le paiement simulé"}
                        </button>
                      </>
                    )}

                    {isExpired && (
                      <p className="mt-4 text-sm leading-6 text-[#A34C40]">
                        Le délai de paiement est terminé.
                        Le siège ne peut plus être
                        confirmé avec cette réservation.
                      </p>
                    )}
                  </div>
                )}
              </section>

              {/* CONDITIONS D'ANNULATION */}
              <CancellationConditions />
            </div>
          </div>
        )}
      </div>

      {/* ==================================
          POPUP CONFIRMATION
      ================================== */}

      {paymentResult && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#101512]/75 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirmation-title"
            className="my-auto w-full max-w-[460px] rounded-2xl bg-white p-7 text-center shadow-2xl sm:p-10"
          >
            {/* ICON CONFIRMATION */}
            <span className="mx-auto flex h-17 w-17 items-center justify-center rounded-full bg-[#EDF5F0] text-[#39725B]">
              <SiteIcon
                name="check-circle"
                size={38}
              />
            </span>

            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-[#A45C3F]">
              Réservation validée
            </p>

            <h2
              id="confirmation-title"
              className="mt-3 text-2xl font-semibold tracking-tight text-[#202522]"
            >
              Votre voyage est confirmé.
            </h2>

            <p className="mt-4 text-sm leading-7 text-[#777B75]">
              Votre paiement de démonstration
              est validé. Votre billet PDF avec
              QR Code est disponible.
            </p>

            {/* REFERENCE */}
            <div className="mt-7 rounded-lg border border-[#EAE4DA] bg-[#F8F6F2] p-5">
              <p className="text-xs text-[#777B75]">
                Référence de réservation
              </p>

              <p className="mt-2 break-all text-base font-semibold text-[#202522]">
                {reservation?.reference}
              </p>
            </div>

            {/* TELECHARGER BILLET */}
            <button
              type="button"
              onClick={downloadTicket}
              className="mt-7 flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37]"
            >
              <SiteIcon
                name="ticket"
                size={20}
              />

              Télécharger mon billet PDF
            </button>

            {downloadError && (
              <p
                role="alert"
                className="mt-4 text-sm text-[#A34C40]"
              >
                {downloadError}
              </p>
            )}

            {/* ANNULATION */}
            <p className="mt-5 text-xs leading-6 text-[#777B75]">
              En cas de changement de programme,
              vous pouvez demander une annulation
              depuis Mes réservations,
              sous réserve des conditions applicables.
            </p>

            <Link
              to="/profil/reservations"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#A45C3F] transition hover:text-[#202522]"
            >
              Voir mes réservations

              <SiteIcon
                name="arrow-right"
                size={17}
              />
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
