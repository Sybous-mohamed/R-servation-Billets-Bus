
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { api } from "../api";
import SiteIcon from "../components/SiteIcon";

const API_URL = "http://localhost:8000";

// ======================================
// UTILITAIRES
// ======================================

function formatPrice(value, currency = "MAD") {
  const amount = Number(value);

  if (
    value === null ||
    value === undefined ||
    !Number.isFinite(amount)
  ) {
    return "Prix indisponible";
  }

  return `${amount.toFixed(2)} ${currency || "MAD"}`;
}

function formatDate(value) {
  if (!value) return "Non précisée";

  const date = new Date(
    String(value).replace(" ", "T")
  );

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

function formatTime(value) {
  if (!value) return "--:--";

  const match = String(value).match(
    /[T ](\d{2}:\d{2})/
  );

  return match ? match[1] : "--:--";
}

function isFutureDate(value) {
  if (!value) return false;

  const date = new Date(
    String(value).replace(" ", "T")
  );

  return (
    !Number.isNaN(date.getTime()) &&
    date.getTime() > Date.now()
  );
}

const STATUS_CONFIG = {
  confirmed: {
    label: "Confirmée",
    classes:
      "bg-[#EAF4ED] text-[#367454] border-[#D3E6DA]",
    icon: "check-circle",
  },
  cancellation_requested: {
    label: "Annulation demandée",
    classes:
      "bg-[#FFF7E9] text-[#946B32] border-[#F0E0BF]",
    icon: "clock",
  },
  cancelled: {
    label: "Annulée",
    classes:
      "bg-[#F5ECEB] text-[#A34C40] border-[#EAD5D1]",
    icon: "x",
  },
  expired: {
    label: "Expirée",
    classes:
      "bg-[#F1F0ED] text-[#777B75] border-[#E3E1DC]",
    icon: "clock",
  },
  pending: {
    label: "En attente",
    classes:
      "bg-[#FFF7E9] text-[#946B32] border-[#F0E0BF]",
    icon: "clock",
  },
  held: {
    label: "Réservation temporaire",
    classes:
      "bg-[#FFF7E9] text-[#946B32] border-[#F0E0BF]",
    icon: "clock",
  },
};

function ReservationStatus({ status }) {
  const config = STATUS_CONFIG[status] || {
    label: status || "Statut inconnu",
    classes:
      "bg-[#F1F0ED] text-[#777B75] border-[#E3E1DC]",
    icon: "ticket",
  };

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold ${config.classes}`}
    >
      <SiteIcon
        name={config.icon}
        size={16}
      />

      {config.label}
    </span>
  );
}

function canRequestCancellation(reservation) {
  return (
    reservation.status === "confirmed" &&
    ["scheduled", "boarding"].includes(
      reservation.trip_status
    ) &&
    reservation.ticket_status === "valid" &&
    isFutureDate(reservation.departure_at)
  );
}

function canDownloadTicket(reservation) {
  return (
    ["confirmed", "cancellation_requested"].includes(
      reservation.status
    ) &&
    reservation.ticket_status === "valid"
  );
}

// ======================================
// CONDITIONS D'ANNULATION
// ======================================

function CancellationPolicy() {
  return (
    <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 sm:p-8">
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
            Informations importantes avant
            de demander une annulation.
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {[
          "La demande doit être effectuée avant le départ du passager.",
          "La réservation doit être confirmée et le billet valide, non utilisé.",
          "La demande est examinée par l'administration. Elle n'est pas automatiquement acceptée.",
          "Si elle est acceptée, la réservation est annulée et le billet invalidé.",
          "Le remboursement est simulé dans cette version de démonstration, sans opération bancaire réelle.",
        ].map((rule, index) => (
          <div
            key={rule}
            className="flex items-start gap-3"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F5F2EB] text-xs font-semibold text-[#A45C3F]">
              {index + 1}
            </span>

            <p className="text-[13px] leading-6 text-[#686E67]">
              {rule}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-6 border-t border-[#EEEAE4] pt-5 text-xs leading-6 text-[#959A93]">
        L'éligibilité définitive est vérifiée
        par le serveur lors de la demande
        et de son traitement.
      </p>
    </section>
  );
}

// ======================================
// MODAL DEMANDE D'ANNULATION
// ======================================

function CancellationModal({
  reservation,
  busy,
  error,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState("");

  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    function handleEscape(event) {
      if (event.key === "Escape" && !busy) {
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
  }, [onClose, busy]);

  function submit(event) {
    event.preventDefault();
    onConfirm(reason);
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-[#101512]/75 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !busy
        ) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancellation-title"
        className="relative my-auto max-h-[92dvh] w-full max-w-[530px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-9"
      >
        <button
          type="button"
          disabled={busy}
          onClick={onClose}
          aria-label="Fermer"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#202522] hover:bg-[#EAE5DC] disabled:opacity-50"
        >
          <SiteIcon name="x" size={20} />
        </button>

        <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
          <SiteIcon
            name="alert-circle"
            size={25}
          />
        </span>

        <h2
          id="cancellation-title"
          className="mt-5 pr-8 text-2xl font-semibold tracking-tight text-[#202522]"
        >
          Demander une annulation
        </h2>

        <p className="mt-3 text-sm leading-7 text-[#777B75]">
          Vous souhaitez annuler la réservation{" "}
          <strong className="text-[#202522]">
            {reservation.reference}
          </strong>
          . Votre demande sera transmise
          à l'administration pour examen.
        </p>

        <div className="mt-6 rounded-lg border border-[#EAE4DA] bg-[#F8F6F2] p-4">
          <p className="text-sm font-semibold text-[#202522]">
            {reservation.from_city} —{" "}
            {reservation.to_city}
          </p>

          <p className="mt-2 text-xs text-[#777B75]">
            Départ prévu le{" "}
            {formatDate(reservation.departure_at)}
            {" à "}
            {formatTime(reservation.departure_at)}
          </p>
        </div>

        <form
          onSubmit={submit}
          className="mt-6"
        >
          <label
            htmlFor="cancellation-reason"
            className="text-sm font-semibold text-[#303832]"
          >
            Motif d'annulation (facultatif)
          </label>

          <textarea
            id="cancellation-reason"
            value={reason}
            onChange={(event) =>
              setReason(event.target.value)
            }
            rows={4}
            placeholder="Expliquez brièvement pourquoi vous souhaitez annuler..."
            className="mt-2 w-full resize-y rounded-lg border border-[#E4E0D8] bg-white p-4 text-sm text-[#202522] outline-none focus:border-[#B96A4B] focus:ring-2 focus:ring-[#B96A4B]/10"
          />

          <div className="mt-4 rounded-lg border border-[#E8DDBE] bg-[#FFF9EE] p-4">
            <p className="text-[13px] leading-6 text-[#85652E]">
              Cette action envoie une demande.
              Elle n'annule pas immédiatement
              votre réservation et ne garantit
              pas son approbation.
            </p>
          </div>

          {error && (
            <p
              role="alert"
              className="mt-4 text-sm text-[#A34C40]"
            >
              {error}
            </p>
          )}

          <div className="mt-7 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              disabled={busy}
              onClick={onClose}
              className="h-11 rounded-lg border border-[#E4E0D8] px-5 text-sm font-semibold text-[#202522] hover:bg-[#F5F2EB] disabled:opacity-50"
            >
              Retour
            </button>

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#202522] px-6 text-sm font-semibold text-white hover:bg-[#373E37] disabled:opacity-50"
            >
              {busy
                ? "Envoi en cours..."
                : "Envoyer la demande"}

              {!busy && (
                <SiteIcon
                  name="arrow-right"
                  size={17}
                />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ======================================
// CARTE RESERVATION
// ======================================

function ReservationCard({
  reservation,
  onDownload,
  onCancel,
  downloading,
}) {
  const cancellable =
    canRequestCancellation(reservation);

  const downloadable =
    canDownloadTicket(reservation);

  return (
    <article className="overflow-hidden rounded-xl border border-[#E7E2DA] bg-white transition hover:border-[#D3C8BA]">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EEEAE4] px-6 py-5 sm:px-7">
        <div>
          <p className="text-xs text-[#92968F]">
            Référence de réservation
          </p>

          <h3 className="mt-1 break-all text-sm font-semibold text-[#202522] sm:text-base">
            {reservation.reference}
          </h3>
        </div>

        <ReservationStatus
          status={reservation.status}
        />
      </div>

      {/* TRAJET */}
      <div className="px-6 py-7 sm:px-7">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#777B75]">
          <SiteIcon
            name="calendar"
            size={17}
            className="text-[#A45C3F]"
          />

          {formatDate(reservation.departure_at)}

          <span className="text-[#D5D0C8]">
            |
          </span>

          <SiteIcon
            name="bus"
            size={17}
            className="text-[#A45C3F]"
          />

          Voyage n°{reservation.trip_id}
        </div>

        {/* DEPART / ARRIVEE */}
        <div className="mt-7 grid grid-cols-[minmax(0,1fr)_60px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_120px_minmax(0,1fr)] sm:gap-6">

          <div className="min-w-0">
            <p className="text-2xl font-semibold tracking-tight text-[#202522] sm:text-3xl">
              {formatTime(
                reservation.departure_at
              )}
            </p>

            <h4 className="mt-2 break-words text-sm font-semibold text-[#202522] sm:text-base">
              {reservation.from_city || "Départ"}
            </h4>

            <p className="mt-1 text-xs leading-5 text-[#92968F]">
              {reservation.from_station || "Station non précisée"}
            </p>
          </div>

          <div className="flex items-center">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full border-2 border-[#B96A4B] bg-white" />

            <span className="h-px flex-1 bg-[#DDD6CC]" />

            <SiteIcon
              name="bus"
              size={17}
              className="shrink-0 text-[#A45C3F]"
            />

            <span className="h-px flex-1 bg-[#DDD6CC]" />

            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#202522]" />
          </div>

          <div className="min-w-0 text-right">
            <p className="text-2xl font-semibold tracking-tight text-[#202522] sm:text-3xl">
              {formatTime(
                reservation.arrival_at
              )}
            </p>

            <h4 className="mt-2 break-words text-sm font-semibold text-[#202522] sm:text-base">
              {reservation.to_city || "Destination"}
            </h4>

            <p className="mt-1 text-xs leading-5 text-[#92968F]">
              {reservation.to_station || "Station non précisée"}
            </p>
          </div>
        </div>

        {/* INFORMATIONS */}
        <div className="mt-7 grid gap-4 border-t border-[#EEEAE4] pt-6 sm:grid-cols-3">

          <div className="flex items-start gap-3">
            <SiteIcon
              name="user"
              size={19}
              className="mt-0.5 shrink-0 text-[#A45C3F]"
            />

            <div className="min-w-0">
              <p className="text-xs text-[#92968F]">
                Passager
              </p>

              <p className="mt-1 break-words text-sm font-semibold">
                {reservation.passenger_name || "Non précisé"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <SiteIcon
              name="armchair"
              size={19}
              className="mt-0.5 shrink-0 text-[#A45C3F]"
            />

            <div>
              <p className="text-xs text-[#92968F]">
                Siège
              </p>

              <p className="mt-1 text-sm font-semibold">
                {reservation.seat_number || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <SiteIcon
              name="credit-card"
              size={19}
              className="mt-0.5 shrink-0 text-[#A45C3F]"
            />

            <div>
              <p className="text-xs text-[#92968F]">
                Montant
              </p>

              <p className="mt-1 text-sm font-semibold">
                {formatPrice(
                  reservation.amount,
                  reservation.currency
                )}
              </p>
            </div>
          </div>
        </div>

        {reservation.ticket_number && (
          <p className="mt-5 text-xs text-[#92968F]">
            Billet n°{" "}
            <span className="font-medium text-[#626862]">
              {reservation.ticket_number}
            </span>
          </p>
        )}
      </div>

      {/* ACTIONS */}
      <div className="flex flex-col gap-3 border-t border-[#EEEAE4] bg-[#FCFBF9] px-6 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">

        <p className="text-xs text-[#92968F]">
          Réservé le{" "}
          {formatDate(reservation.created_at)}
        </p>

        <div className="flex flex-wrap gap-3">
          {downloadable && (
            <button
              type="button"
              disabled={downloading}
              onClick={() =>
                onDownload(reservation)
              }
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:opacity-50"
            >
              <SiteIcon
                name="ticket"
                size={18}
              />

              {downloading
                ? "Téléchargement..."
                : "Télécharger le billet"}
            </button>
          )}

          {cancellable && (
            <button
              type="button"
              onClick={() =>
                onCancel(reservation)
              }
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#DACEC4] bg-white px-5 text-sm font-semibold text-[#9B5743] transition hover:bg-[#F8F2EF]"
            >
              <SiteIcon
                name="alert-circle"
                size={18}
              />

              Demander l'annulation
            </button>
          )}
        </div>

        {reservation.status ===
          "cancellation_requested" && (
          <p className="text-xs font-medium text-[#946B32]">
            Demande en cours d'examen
          </p>
        )}
      </div>
    </article>
  );
}

// ======================================
// PAGE MES RESERVATIONS
// ======================================

export default function MyReservationsPage({
  user,
}) {
  const [reservations, setReservations] =
    useState([]);

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] =
    useState(1);

  const [total, setTotal] = useState(0);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  const [cancellationTarget, setCancellationTarget] =
    useState(null);

  const [cancellationBusy, setCancellationBusy] =
    useState(false);

  const [cancellationError, setCancellationError] =
    useState("");

  const [downloadingId, setDownloadingId] =
    useState(null);

  // ======================================
  // CHARGER LES RESERVATIONS
  // ======================================

  useEffect(() => {
    let active = true;

    if (!user?.id) {
      setReservations([]);
      setLoading(false);
      return;
    }

    async function loadReservations() {
      setLoading(true);
      setError("");

      try {
        const response = await api(
          `/api/my-reservations?page=${page}`
        );

        const payload =
          response.data ?? response;

        const items = Array.isArray(payload)
          ? payload
          : payload.data ?? [];

        if (!active) return;

        setReservations(
          Array.isArray(items) ? items : []
        );

        setLastPage(
          Math.max(
            1,
            Number(
              payload.last_page ??
              response.meta?.last_page ??
              1
            )
          )
        );

        setTotal(
          Number(
            payload.total ??
            response.meta?.total ??
            items.length
          )
        );
      } catch (err) {
        if (active) {
          setError(
            err.message ||
              "Impossible de charger vos réservations."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadReservations();

    return () => {
      active = false;
    };
  }, [user?.id, page, refreshKey]);

  // ======================================
  // TELECHARGER PDF
  // ======================================

  async function downloadTicket(reservation) {
    if (downloadingId !== null) return;

    setDownloadingId(reservation.id);
    setError("");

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

      const url =
        URL.createObjectURL(blob);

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
      setError(
        err.message ||
          "Impossible de télécharger le billet."
      );
    } finally {
      setDownloadingId(null);
    }
  }

  // ======================================
  // DEMANDE D'ANNULATION
  // ======================================

  function openCancellation(reservation) {
    setCancellationError("");
    setCancellationTarget(reservation);
  }

  function closeCancellation() {
    if (cancellationBusy) return;

    setCancellationTarget(null);
    setCancellationError("");
  }

  async function submitCancellation(reason) {
    if (
      !cancellationTarget ||
      cancellationBusy
    ) {
      return;
    }

    setCancellationBusy(true);
    setCancellationError("");

    try {
      await api(
        `/api/reservations/${cancellationTarget.id}/request-cancellation`,
        "POST",
        {
          reason: reason.trim() || null,
        }
      );

      setCancellationTarget(null);

      setSuccess(
        "Votre demande d'annulation a été envoyée. Elle sera examinée par l'administration."
      );

      setRefreshKey((value) => value + 1);
    } catch (err) {
      setCancellationError(
        err.message ||
          "Impossible d'envoyer la demande."
      );
    } finally {
      setCancellationBusy(false);
    }
  }

  // ======================================
  // UTILISATEUR NON CONNECTE
  // ======================================

  if (!user) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#F5F2EB] px-5 py-16">
        <div className="w-full max-w-md rounded-xl border border-[#E7E2DA] bg-white p-9 text-center">
          <SiteIcon
            name="user"
            size={32}
            className="mx-auto text-[#A45C3F]"
          />

          <h1 className="mt-5 text-2xl font-semibold text-[#202522]">
            Connexion nécessaire
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#777B75]">
            Connectez-vous pour consulter
            vos réservations.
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

  // ======================================
  // AFFICHAGE
  // ======================================

  return (
    <main className="min-h-screen bg-[#F5F2EB] text-[#202522]">

      {/* HEADER PAGE */}
      <section className="border-b border-[#E7E2DA] bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">

          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-[#A45C3F] transition hover:text-[#202522]"
          >
            <SiteIcon
              name="bus"
              size={17}
            />

            BUSRESERVE / Espace voyageur
          </Link>

          <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A45C3F]">
                Espace voyageur
              </p>

              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Mes réservations
              </h1>

              <p className="mt-3 text-sm leading-7 text-[#777B75]">
                Consultez vos voyages, récupérez
                vos billets et suivez vos demandes
                d'annulation.
              </p>
            </div>

            <Link
              to="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37]"
            >
              <SiteIcon
                name="search"
                size={18}
              />

              Nouveau voyage
            </Link>
          </div>
        </div>
      </section>

      {/* CONTENU */}
      <div className="mx-auto grid max-w-[1200px] items-start gap-8 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_320px]">

        {/* LISTE RESERVATIONS */}
        <div className="min-w-0">

          {/* ALERT SUCCESS */}
          {success && (
            <div
              role="status"
              className="mb-6 flex items-start justify-between gap-4 rounded-lg border border-[#CFE5D5] bg-[#EDF5F0] p-4 text-sm text-[#39725B]"
            >
              <span className="flex items-start gap-2">
                <SiteIcon
                  name="check-circle"
                  size={19}
                  className="mt-0.5 shrink-0"
                />

                {success}
              </span>

              <button
                type="button"
                aria-label="Fermer"
                onClick={() => setSuccess("")}
              >
                <SiteIcon name="x" size={18} />
              </button>
            </div>
          )}

          {/* ALERT ERROR */}
          {error && (
            <div
              role="alert"
              className="mb-6 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
            >
              <SiteIcon
                name="alert-circle"
                size={19}
                className="mt-0.5 shrink-0"
              />

              {error}
            </div>
          )}

          {/* COMPTEUR */}
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#A45C3F]">
                Historique des voyages
              </p>

              <h2 className="mt-2 text-xl font-semibold text-[#202522]">
                {loading
                  ? "Chargement..."
                  : `${total} réservation${total !== 1 ? "s" : ""}`}
              </h2>
            </div>

            <button
              type="button"
              onClick={() =>
                setRefreshKey((value) => value + 1)
              }
              className="rounded-lg border border-[#E7E2DA] bg-white px-4 py-2.5 text-xs font-semibold text-[#575F57] transition hover:bg-[#F8F6F2]"
            >
              Actualiser
            </button>
          </div>

          {/* LOADING */}
          {loading ? (
            <div className="rounded-xl border border-[#E7E2DA] bg-white p-12 text-center">
              <span className="mx-auto flex h-14 w-14 animate-pulse items-center justify-center rounded-xl bg-[#F5F2EB] text-[#202522]">
                <SiteIcon
                  name="ticket"
                  size={28}
                />
              </span>

              <p className="mt-5 text-sm text-[#777B75]">
                Chargement de vos réservations...
              </p>
            </div>

          ) : reservations.length === 0 ? (
            /* AUCUNE RESERVATION */
            <div className="rounded-xl border border-[#E7E2DA] bg-white px-7 py-16 text-center">
              <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-xl bg-[#F5F2EB] text-[#A45C3F]">
                <SiteIcon
                  name="ticket"
                  size={32}
                />
              </span>

              <h2 className="mt-6 text-2xl font-semibold">
                Aucune réservation
              </h2>

              <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-[#777B75]">
                Vous n'avez pas encore de réservation
                à afficher sur cette page.
                Commencez par rechercher un voyage.
              </p>

              <Link
                to="/"
                className="mt-7 inline-flex h-11 items-center gap-2 rounded-lg bg-[#202522] px-6 text-sm font-semibold text-white hover:bg-[#373E37]"
              >
                <SiteIcon
                  name="search"
                  size={18}
                />

                Rechercher un voyage
              </Link>
            </div>

          ) : (
            /* RESERVATIONS */
            <div className="space-y-5">
              {reservations.map((reservation) => (
                <ReservationCard
                  key={reservation.id}
                  reservation={reservation}
                  onDownload={downloadTicket}
                  onCancel={openCancellation}
                  downloading={
                    downloadingId === reservation.id
                  }
                />
              ))}
            </div>
          )}

          {/* PAGINATION */}
          {!loading && lastPage > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-[#777B75]">
                Page {page} sur {lastPage}
              </p>

              <div className="flex gap-3">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() =>
                    setPage((value) =>
                      Math.max(1, value - 1)
                    )
                  }
                  className="rounded-lg border border-[#E7E2DA] bg-white px-5 py-3 text-sm font-semibold text-[#202522] transition hover:bg-[#F8F6F2] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Précédent
                </button>

                <button
                  type="button"
                  disabled={page >= lastPage}
                  onClick={() =>
                    setPage((value) =>
                      Math.min(lastPage, value + 1)
                    )
                  }
                  className="rounded-lg bg-[#202522] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Suivant
                </button>
              </div>
            </div>
          )}
        </div>

        {/* SIDEBAR CONDITIONS */}
        <aside className="lg:sticky lg:top-24">
          <CancellationPolicy />
        </aside>
      </div>

      {/* POPUP ANNULATION */}
      {cancellationTarget && (
        <CancellationModal
          reservation={cancellationTarget}
          busy={cancellationBusy}
          error={cancellationError}
          onClose={closeCancellation}
          onConfirm={submitCancellation}
        />
      )}
    </main>
  );
}
