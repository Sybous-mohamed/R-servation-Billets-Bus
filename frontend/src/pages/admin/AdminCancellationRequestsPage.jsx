
import { useEffect, useMemo, useState } from "react";
import { api } from "../../api";

// =======================================
// OUTILS
// =======================================

function getErrorMessage(error) {
  const errors =
    error?.response?.data?.errors || error?.errors;

  if (errors && typeof errors === "object") {
    const messages = Object.values(errors)
      .flat()
      .map(String);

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
  // Laravel paginate(10)
  // { data: [...], current_page, last_page, total }

  const result = Array.isArray(response?.data?.data)
    ? response.data
    : response;

  if (!Array.isArray(result?.data)) {
    throw new Error(
      "Format des demandes d'annulation invalide."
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

function formatDateTime(value) {
  if (!value) return "Non renseignée";

  const match = String(value).match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/
  );

  if (!match) {
    return String(value);
  }

  const [, year, month, day, hour, minute] = match;

  return `${day}/${month}/${year} à ${hour}:${minute}`;
}

function formatAmount(amount, currency = "MAD") {
  if (amount === null || amount === undefined) {
    return "—";
  }

  const value = Number(amount);

  if (!Number.isFinite(value)) {
    return "—";
  }

  return `${value.toFixed(2)} ${currency || "MAD"}`;
}

function getReason(request) {
  return (
    request?.reason ||
    request?.cancellation_reason ||
    request?.details ||
    ""
  );
}

function getReference(request) {
  const reservation = request?.reservation;

  return (
    reservation?.reference ||
    (reservation?.id
      ? `Réservation #${reservation.id}`
      : "Non renseignée")
  );
}

function reservationStatusLabel(status) {
  const labels = {
    pending_payment: "En attente de paiement",
    confirmed: "Confirmée",
    cancellation_requested: "Annulation demandée",
    cancelled: "Annulée",
    expired: "Expirée",
    completed: "Terminée",
  };

  return labels[status] || status || "—";
}

// =======================================
// DETAILS D'UNE DEMANDE
// =======================================

function CancellationDetailsModal({
  request,
  busy,
  error,
  onClose,
  onDecision,
}) {
  const reservation = request.reservation;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancellation-modal-title"
        className="my-auto max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        {/* EN-TETE */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-3xl">
              📋
            </div>

            <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
              Traitement administratif
            </p>

            <h2
              id="cancellation-modal-title"
              className="mt-2 text-2xl font-extrabold text-slate-900"
            >
              Demande d'annulation #{request.id}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Examinez les informations avant de prendre
              une décision.
            </p>
          </div>

          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            disabled={busy}
            className="rounded-full bg-slate-100 px-3 py-1 text-2xl text-slate-600 hover:bg-slate-200 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        {/* INFORMATION RESERVATION */}
        <div className="mt-7 rounded-2xl bg-blue-50 p-5 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-wider text-blue-700">
            Réservation concernée
          </p>

          <h3 className="mt-2 break-all text-lg font-extrabold text-slate-900">
            {getReference(request)}
          </h3>

          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <div>
              <p className="text-xs text-slate-500">
                Passager
              </p>

              <p className="mt-2 font-bold text-slate-900">
                {reservation?.passenger_name || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Voyage
              </p>

              <p className="mt-2 font-bold text-slate-900">
                {reservation?.trip_id
                  ? `Voyage #${reservation.trip_id}`
                  : "—"}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Statut de réservation
              </p>

              <p className="mt-2 font-bold text-slate-900">
                {reservationStatusLabel(
                  reservation?.status
                )}
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-500">
                Montant
              </p>

              <p className="mt-2 font-extrabold text-blue-700">
                {formatAmount(
                  reservation?.amount,
                  reservation?.currency
                )}
              </p>
            </div>
          </div>
        </div>

        {/* DEMANDE */}
        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="text-xs text-slate-500">
              Date de la demande
            </p>

            <p className="mt-2 font-bold text-slate-900">
              {formatDateTime(request.created_at)}
            </p>
          </div>

          <div>
            <p className="text-xs text-slate-500">
              Statut de la demande
            </p>

            <span className="mt-2 inline-flex rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
              {request.status === "pending"
                ? "En attente"
                : request.status || "—"}
            </span>
          </div>
        </div>

        {/* MOTIF */}
        <div className="mt-6">
          <h4 className="font-extrabold text-slate-900">
            Motif de l'annulation
          </h4>

          <div className="mt-3 whitespace-pre-wrap break-words rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-7 text-slate-700">
            {getReason(request) ||
              "Aucun motif renseigné dans cette demande."}
          </div>
        </div>

        {/* INFORMATION */}
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm leading-6 text-amber-900">
          La décision sera enregistrée par Laravel.
          Les vérifications métier et les éventuelles
          conséquences sur la réservation sont gérées
          par le service Backend.
        </div>

        {error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {/* ACTIONS */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-6">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Fermer
          </button>

          {request.status === "pending" && (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecision("rejected")}
                className="rounded-xl border border-red-200 bg-white px-5 py-3 text-sm font-bold text-red-700 hover:bg-red-50 disabled:opacity-50"
              >
                Refuser
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => onDecision("approved")}
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busy
                  ? "Traitement..."
                  : "Approuver l'annulation"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =======================================
// PAGE ADMIN ANNULATIONS
// =======================================

export default function AdminCancellationRequestsPage() {
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [modalError, setModalError] = useState("");

  // Pagination Laravel
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);

  // Recherche locale sur la page affichée
  const [search, setSearch] = useState("");

  // Popup
  const [selected, setSelected] = useState(null);

  // =======================================
  // CHARGER LES DEMANDES PENDING
  // =======================================

  useEffect(() => {
    let active = true;

    async function loadRequests() {
      setLoading(true);
      setError("");

      try {
        const response = await api(
          `/api/admin/cancellation-requests?page=${page}`
        );

        const result = parsePage(response);

        if (!active) return;

        setRequests(result.items);
        setTotal(result.total);
        setLastPage(result.lastPage);

        if (page > result.lastPage) {
          setPage(result.lastPage);
        }
      } catch (err) {
        if (active) {
          setRequests([]);
          setError(getErrorMessage(err));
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
  }, [page, reloadKey]);

  // =======================================
  // RECHERCHE SUR PAGE COURANTE
  // =======================================

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return requests;
    }

    return requests.filter((request) => {
      const reservation = request.reservation;

      const searchableText = [
        request.id,
        reservation?.id,
        reservation?.reference,
        reservation?.passenger_name,
        reservation?.trip_id,
        getReason(request),
      ]
        .filter(
          (value) =>
            value !== null && value !== undefined
        )
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [requests, search]);

  // =======================================
  // ACTUALISER
  // =======================================

  function refreshRequests() {
    setReloadKey((value) => value + 1);
  }

  // =======================================
  // OUVRIR LES DETAILS
  // =======================================

  function openDetails(request) {
    setModalError("");
    setSelected(request);
  }

  function closeDetails() {
    if (busy) return;

    setSelected(null);
    setModalError("");
  }

  // =======================================
  // APPROUVER OU REFUSER
  // =======================================

  async function reviewRequest(decision) {
    if (!selected || busy) return;

    if (
      decision !== "approved" &&
      decision !== "rejected"
    ) {
      setModalError(
        "Décision non autorisée."
      );
      return;
    }

    const label =
      decision === "approved"
        ? "APPROUVER"
        : "REFUSER";

    const confirmed = window.confirm(
      `${label} la demande d'annulation #${selected.id} ?\n\nVérifiez bien votre décision avant de continuer.`
    );

    if (!confirmed) return;

    const requestId = selected.id;

    setBusy(true);
    setError("");
    setSuccess("");
    setModalError("");

    try {
      // Payload EXACT attendu par
      // ReviewCancellationRequest :
      // { decision: "approved" | "rejected" }

      await api(
        `/api/admin/cancellation-requests/${requestId}/review`,
        "PATCH",
        {
          decision,
        }
      );

      setSuccess(
        decision === "approved"
          ? `Demande #${requestId} approuvée avec succès.`
          : `Demande #${requestId} refusée avec succès.`
      );

      setSelected(null);
      setModalError("");

      // La liste Laravel contient seulement "pending".
      // Une demande traitée disparaît normalement
      // de cette liste.
      if (requests.length === 1 && page > 1) {
        setPage((value) => value - 1);
      } else {
        refreshRequests();
      }
    } catch (err) {
      setModalError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  // =======================================
  // INTERFACE
  // =======================================

  return (
    <div className="mx-auto max-w-7xl">

      {/* EN-TETE */}
      <div className="flex flex-wrap items-start justify-between gap-5">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-widest text-blue-600">
            Service client
          </p>

          <h2 className="mt-2 text-3xl font-extrabold text-slate-900">
            Demandes d'annulation
          </h2>

          <p className="mt-3 text-sm text-slate-500">
            Examinez les demandes d'annulation
            et prenez une décision pour chacune.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={refreshRequests}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-blue-700 hover:bg-blue-50 disabled:opacity-50"
        >
          ↻ Actualiser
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

      {/* STATISTIQUE */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold text-slate-500">
            Demandes en attente
          </p>

          <p className="mt-3 text-4xl font-extrabold text-slate-900">
            {loading ? "..." : error ? "—" : total}
          </p>

          <p className="mt-2 text-xs text-slate-400">
            Total provenant de Laravel.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
          <p className="text-sm font-semibold text-amber-800">
            État des demandes
          </p>

          <p className="mt-3 text-lg font-extrabold text-amber-900">
            En attente de décision
          </p>

          <p className="mt-3 text-sm leading-6 text-amber-800">
            Seules les demandes non traitées
            sont affichées dans ce module.
          </p>
        </div>
      </div>

      {/* RECHERCHE LOCALE */}
      <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <label
          htmlFor="cancellation-search"
          className="mb-2 block text-sm font-bold text-slate-700"
        >
          Rechercher sur cette page
        </label>

        <input
          id="cancellation-search"
          type="search"
          value={search}
          onChange={(event) =>
            setSearch(event.target.value)
          }
          placeholder="Référence, passager, voyage, motif..."
          className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500 sm:max-w-lg"
        />

        <p className="mt-2 text-xs text-slate-500">
          La recherche concerne uniquement les
          10 demandes de la page actuelle.
        </p>
      </div>

      {/* TABLEAU */}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-5">
          <h3 className="text-lg font-extrabold text-slate-900">
            Liste des demandes
          </h3>

          <span className="rounded-full bg-amber-50 px-4 py-2 text-xs font-bold text-amber-800">
            {total} en attente
          </span>
        </div>

        {loading ? (
          <div className="p-14 text-center text-slate-500">
            Chargement des demandes...
          </div>
        ) : error ? (
          <div className="p-14 text-center text-red-700">
            Impossible de charger les demandes.
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="p-14 text-center">
            <div className="text-5xl">📋</div>

            <h3 className="mt-5 text-lg font-bold text-slate-900">
              {requests.length === 0
                ? "Aucune demande en attente"
                : "Aucun résultat sur cette page"}
            </h3>

            <p className="mt-2 text-sm text-slate-500">
              {requests.length === 0
                ? "Toutes les demandes reçues ont été traitées, ou aucune demande n'a été envoyée."
                : "Modifiez votre recherche pour afficher les demandes."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-4">
                    Demande
                  </th>
                  <th className="px-5 py-4">
                    Réservation
                  </th>
                  <th className="px-5 py-4">
                    Passager
                  </th>
                  <th className="px-5 py-4">
                    Motif
                  </th>
                  <th className="px-5 py-4">
                    Statut
                  </th>
                  <th className="px-5 py-4 text-right">
                    Action
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((request) => {
                  const reservation = request.reservation;

                  return (
                    <tr
                      key={request.id}
                      className="transition hover:bg-slate-50"
                    >
                      {/* DEMANDE */}
                      <td className="px-5 py-5">
                        <p className="font-extrabold text-slate-900">
                          #{request.id}
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          {formatDateTime(
                            request.created_at
                          )}
                        </p>
                      </td>

                      {/* RESERVATION */}
                      <td className="px-5 py-5">
                        <p className="max-w-52 break-all font-bold text-slate-900">
                          {getReference(request)}
                        </p>

                        <p className="mt-2 text-xs text-slate-500">
                          {reservation?.trip_id
                            ? `Voyage #${reservation.trip_id}`
                            : "Voyage non renseigné"}
                        </p>

                        <p className="mt-1 text-xs font-semibold text-blue-700">
                          {formatAmount(
                            reservation?.amount,
                            reservation?.currency
                          )}
                        </p>
                      </td>

                      {/* PASSAGER */}
                      <td className="px-5 py-5">
                        <p className="font-semibold text-slate-800">
                          {reservation?.passenger_name || "—"}
                        </p>
                      </td>

                      {/* MOTIF */}
                      <td className="px-5 py-5">
                        <p className="max-w-xs truncate text-slate-600">
                          {getReason(request) ||
                            "Non renseigné"}
                        </p>
                      </td>

                      {/* STATUT */}
                      <td className="px-5 py-5">
                        <span className="inline-flex rounded-full bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700">
                          En attente
                        </span>
                      </td>

                      {/* ACTION */}
                      <td className="px-5 py-5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            openDetails(request)
                          }
                          disabled={busy}
                          className="rounded-lg bg-blue-50 px-5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                        >
                          Examiner
                        </button>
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
            <p className="text-sm font-semibold text-slate-500">
              Page {page} sur {lastPage}
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1 || busy}
                onClick={() =>
                  setPage((value) =>
                    Math.max(1, value - 1)
                  )
                }
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                ← Précédent
              </button>

              <button
                type="button"
                disabled={page >= lastPage || busy}
                onClick={() =>
                  setPage((value) =>
                    Math.min(lastPage, value + 1)
                  )
                }
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Suivant →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* INFORMATION */}
      <div className="mt-7 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm leading-7 text-blue-900">
        <strong>Fonctionnement :</strong> après une décision
        enregistrée avec succès, la demande n'apparaît
        plus dans la liste des demandes en attente.
        Les règles de validation restent appliquées
        côté Backend Laravel.
      </div>

      {/* MODAL */}
      {selected && (
        <CancellationDetailsModal
          request={selected}
          busy={busy}
          error={modalError}
          onClose={closeDetails}
          onDecision={reviewRequest}
        />
      )}
    </div>
  );
}
