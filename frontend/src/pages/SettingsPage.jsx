
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  api,
  getUserFromResponse,
} from "../api";

import SiteIcon from "../components/SiteIcon";
import ProfileAvatarEditor from "../components/ProfileAvatarEditor";

// ======================================
// STYLES
// ======================================

const inputClass =
  "mt-2 block h-12 w-full rounded-lg border border-[#E4E0D8] bg-white px-4 text-sm text-[#202522] outline-none transition placeholder:text-[#A0A39F] focus:border-[#B96A4B] focus:ring-2 focus:ring-[#B96A4B]/10 disabled:cursor-not-allowed disabled:opacity-60";

const labelClass =
  "flex items-center gap-2 text-sm font-semibold text-[#303832]";

// ======================================
// AVATAR
// ======================================

function AccountAvatar({ user }) {
  const initial = (
    user?.name || "U"
  )
    .charAt(0)
    .toUpperCase();

  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[#E6E0D7] bg-[#F5F2EB]">
      {user?.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={`Photo de profil de ${user.name}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-2xl font-semibold text-[#202522]">
          {initial}
        </span>
      )}
    </div>
  );
}

// ======================================
// PAGE PARAMETRES
// ======================================

export default function SettingsPage({
  user,
  onUserUpdated,
}) {
  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Synchroniser les informations du compte
  useEffect(() => {
    setForm({
      name: user?.name || "",
      phone: user?.phone || "",
    });
  }, [user?.name, user?.phone]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  // ======================================
  // ENREGISTRER LES MODIFICATIONS
  // ======================================

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (!form.name.trim()) {
      setError(
        "Veuillez saisir votre nom complet."
      );
      return;
    }

    setLoading(true);

    try {
      await api("/api/me", "PATCH", {
        name: form.name.trim(),
        phone: form.phone.trim() || null,
      });

      const response = await api("/api/me");

      const updatedUser =
        getUserFromResponse(response);

      if (!updatedUser?.id) {
        throw new Error(
          "Impossible de récupérer le profil actualisé."
        );
      }

      onUserUpdated(updatedUser);

      setSuccess(
        "Vos informations ont été enregistrées avec succès."
      );
    } catch (err) {
      setError(
        err.message ||
          "Impossible d'enregistrer les modifications."
      );
    } finally {
      setLoading(false);
    }
  }

  // ======================================
  // CONNEXION NECESSAIRE
  // ======================================

  if (!user) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-[#F5F2EB] px-5 py-16">
        <div className="w-full max-w-md rounded-xl border border-[#E7E2DA] bg-white p-9 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#F5F2EB] text-[#202522]">
            <SiteIcon
              name="user"
              size={28}
            />
          </span>

          <h1 className="mt-5 text-2xl font-semibold text-[#202522]">
            Connexion nécessaire
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#777B75]">
            Connectez-vous pour accéder
            aux paramètres de votre compte.
          </p>

          <Link
            to="/"
            className="mt-7 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[#202522] px-6 text-sm font-semibold text-white transition hover:bg-[#373E37]"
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
  // INTERFACE PRINCIPALE
  // ======================================

  return (
    <main className="min-h-screen bg-[#F5F2EB] text-[#202522]">

      {/* ==================================
          EN-TETE
      ================================== */}

      <section className="border-b border-[#E7E2DA] bg-white">
        <div className="mx-auto max-w-[1200px] px-5 py-12 sm:px-8 sm:py-16">

          {/* BREADCRUMB */}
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

          {/* TITRE */}
          <div className="mt-6 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A45C3F]">
                Espace voyageur
              </p>

              <h1 className="mt-3 text-3xl font-semibold tracking-[-0.04em] sm:text-4xl">
                Paramètres du compte
              </h1>

              <p className="mt-3 text-sm leading-7 text-[#777B75]">
                Gérez vos informations personnelles
                et votre photo de profil.
              </p>
            </div>

            <span className="inline-flex items-center gap-2 rounded-lg border border-[#E7E2DA] bg-[#F8F6F2] px-4 py-3 text-xs font-medium text-[#555D56]">
              <SiteIcon
                name="shield-check"
                size={18}
                className="text-[#A45C3F]"
              />

              Mon espace personnel
            </span>
          </div>

          {/* NAVIGATION */}
          <nav
            aria-label="Navigation de l'espace voyageur"
            className="mt-9 flex flex-wrap gap-3 border-t border-[#EEEAE4] pt-6"
          >
            <Link
              to="/profil/reservations"
              className="inline-flex items-center gap-2 rounded-lg border border-[#E7E2DA] bg-white px-5 py-3 text-sm font-semibold text-[#555D56] transition hover:bg-[#F5F2EB] hover:text-[#202522]"
            >
              <SiteIcon
                name="ticket"
                size={18}
              />

              Mes réservations
            </Link>

            <Link
              to="/profil/parametres"
              aria-current="page"
              className="inline-flex items-center gap-2 rounded-lg bg-[#202522] px-5 py-3 text-sm font-semibold text-white"
            >
              <SiteIcon
                name="settings"
                size={18}
              />

              Paramètres
            </Link>
          </nav>
        </div>
      </section>

      {/* ==================================
          CONTENU
      ================================== */}

      <div className="mx-auto grid max-w-[1200px] items-start gap-7 px-5 py-10 sm:px-8 sm:py-14 lg:grid-cols-[minmax(0,1fr)_350px]">

        {/* ==================================
            COLONNE GAUCHE
        ================================== */}

        <div className="min-w-0 space-y-7">

          {/* INFORMATIONS PERSONNELLES */}
          <section className="overflow-hidden rounded-xl border border-[#E7E2DA] bg-white">

            {/* HEADER CARTE */}
            <div className="border-b border-[#EEEAE4] p-6 sm:p-8">
              <div className="flex items-center gap-4">
                <AccountAvatar user={user} />

                <div className="min-w-0">
                  <h2 className="truncate text-lg font-semibold text-[#202522] sm:text-xl">
                    {user.name}
                  </h2>

                  <p className="mt-1 break-all text-sm text-[#777B75]">
                    {user.email}
                  </p>

                  <span className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#39725B]">
                    <SiteIcon
                      name="check-circle"
                      size={15}
                    />

                    Compte connecté
                  </span>
                </div>
              </div>
            </div>

            {/* FORMULAIRE */}
            <div className="p-6 sm:p-8">
              <div className="mb-7">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
                    <SiteIcon
                      name="user"
                      size={21}
                    />
                  </span>

                  <div>
                    <h3 className="text-lg font-semibold text-[#202522]">
                      Informations personnelles
                    </h3>

                    <p className="mt-1 text-xs text-[#777B75]">
                      Mettez à jour les coordonnées
                      de votre compte.
                    </p>
                  </div>
                </div>
              </div>

              <form
                onSubmit={handleSubmit}
                className="space-y-6"
              >
                {/* NOM */}
                <div>
                  <label
                    htmlFor="profile-name"
                    className={labelClass}
                  >
                    <SiteIcon
                      name="user"
                      size={17}
                      className="text-[#A45C3F]"
                    />

                    Nom complet
                  </label>

                  <input
                    id="profile-name"
                    type="text"
                    name="name"
                    autoComplete="name"
                    required
                    maxLength={150}
                    disabled={loading}
                    value={form.name}
                    onChange={updateField}
                    placeholder="Votre nom complet"
                    className={inputClass}
                  />
                </div>

                {/* TELEPHONE */}
                <div>
                  <label
                    htmlFor="profile-phone"
                    className={labelClass}
                  >
                    <SiteIcon
                      name="user"
                      size={17}
                      className="text-[#A45C3F]"
                    />

                    Numéro de téléphone
                  </label>

                  <input
                    id="profile-phone"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    maxLength={30}
                    disabled={loading}
                    value={form.phone}
                    onChange={updateField}
                    placeholder="06XXXXXXXX"
                    className={inputClass}
                  />

                  <p className="mt-2 text-xs leading-5 text-[#959A93]">
                    Facultatif. Ce numéro peut être
                    utilisé dans vos informations
                    de réservation.
                  </p>
                </div>

                {/* EMAIL */}
                <div>
                  <label
                    htmlFor="profile-email"
                    className={labelClass}
                  >
                    <SiteIcon
                      name="shield-check"
                      size={17}
                      className="text-[#A45C3F]"
                    />

                    Adresse e-mail
                  </label>

                  <input
                    id="profile-email"
                    type="email"
                    value={user.email || ""}
                    readOnly
                    aria-readonly="true"
                    className="mt-2 h-12 w-full cursor-not-allowed rounded-lg border border-[#E7E3DC] bg-[#F8F6F2] px-4 text-sm text-[#777B75] outline-none"
                  />

                  <p className="mt-2 flex items-start gap-2 text-xs leading-5 text-[#959A93]">
                    <SiteIcon
                      name="alert-circle"
                      size={15}
                      className="mt-0.5 shrink-0"
                    />

                    La modification de l'adresse
                    e-mail n'est pas encore disponible.
                  </p>
                </div>

                {/* ERREUR */}
                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                  >
                    <SiteIcon
                      name="alert-circle"
                      size={19}
                      className="mt-0.5 shrink-0"
                    />

                    <span>{error}</span>
                  </div>
                )}

                {/* SUCCESS */}
                {success && (
                  <div
                    role="status"
                    className="flex items-start gap-3 rounded-lg border border-[#CFE5D5] bg-[#EDF5F0] p-4 text-sm text-[#39725B]"
                  >
                    <SiteIcon
                      name="check-circle"
                      size={19}
                      className="mt-0.5 shrink-0"
                    />

                    <span>{success}</span>
                  </div>
                )}

                {/* ACTION */}
                <div className="flex flex-col gap-4 border-t border-[#EEEAE4] pt-6 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-[#959A93]">
                    Vérifiez vos informations
                    avant d'enregistrer.
                  </p>

                  <button
                    type="submit"
                    disabled={
                      loading ||
                      !form.name.trim()
                    }
                    className="inline-flex h-12 items-center justify-center gap-3 rounded-lg bg-[#202522] px-6 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading
                      ? "Enregistrement..."
                      : "Enregistrer les modifications"}

                    {!loading && (
                      <SiteIcon
                        name="check"
                        size={19}
                      />
                    )}
                  </button>
                </div>
              </form>
            </div>
          </section>
        </div>

        {/* ==================================
            COLONNE DROITE
        ================================== */}

        <aside className="min-w-0 space-y-6">

          {/* PHOTO DE PROFIL */}
          <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
                <SiteIcon
                  name="user"
                  size={23}
                />
              </span>

              <div>
                <h2 className="text-lg font-semibold text-[#202522]">
                  Photo de profil
                </h2>

                <p className="mt-2 text-sm leading-6 text-[#777B75]">
                  Personnalisez votre compte
                  avec une photo.
                </p>
              </div>
            </div>

            <div className="mt-6 border-t border-[#EEEAE4] pt-6">
              {/* Composant existant conservé */}
              <ProfileAvatarEditor
                user={user}
                onUserUpdated={onUserUpdated}
              />
            </div>
          </section>

          {/* INFORMATION COMPTE */}
          <section className="rounded-xl border border-[#E7E2DA] bg-white p-6 sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
                <SiteIcon
                  name="shield-check"
                  size={22}
                />
              </span>

              <div>
                <h2 className="text-base font-semibold text-[#202522]">
                  Votre compte
                </h2>

                <p className="mt-2 text-[13px] leading-6 text-[#777B75]">
                  Vos informations personnelles
                  sont associées à votre compte
                  BUSRESERVE.
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 border-t border-[#EEEAE4] pt-5">

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-[#777B75]">
                  Type de compte
                </span>

                <span className="font-semibold text-[#202522]">
                  {user.role === "admin"
                    ? "Administrateur"
                    : "Voyageur"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-[#777B75]">
                  Statut
                </span>

                <span className="inline-flex items-center gap-1.5 font-medium text-[#39725B]">
                  <SiteIcon
                    name="check-circle"
                    size={16}
                  />

                  Connecté
                </span>
              </div>
            </div>
          </section>

          {/* NAVIGATION RAPIDE */}
          <section className="rounded-xl bg-[#202522] p-6 text-white sm:p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-white/20">
              <SiteIcon
                name="ticket"
                size={23}
              />
            </span>

            <h2 className="mt-5 text-lg font-semibold">
              Vos prochains voyages
            </h2>

            <p className="mt-3 text-sm leading-7 text-white/70">
              Retrouvez vos réservations,
              téléchargez vos billets et suivez
              vos demandes d'annulation.
            </p>

            <Link
              to="/profil/reservations"
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-[#202522] transition hover:bg-[#F5F2EB]"
            >
              Mes réservations

              <SiteIcon
                name="arrow-right"
                size={17}
              />
            </Link>
          </section>
        </aside>
      </div>
    </main>
  );
}
