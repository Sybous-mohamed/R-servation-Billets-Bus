
import { useEffect, useState } from "react";
import { api } from "../api";
import SiteIcon from "./SiteIcon";

// Même photo que le Hero de la page d'accueil
const PHOTO = "/images/hero-bus-matin.webp";

const inputClass =
  "mt-2 h-12 w-full rounded-lg border border-[#E4E0D9] bg-white px-4 text-sm text-[#202522] outline-none transition placeholder:text-[#A0A39F] focus:border-[#B96A4B] focus:ring-2 focus:ring-[#B96A4B]/10 disabled:opacity-60";

// Icône SVG pour afficher / masquer le mot de passe
function PasswordEye({ visible }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {visible ? (
        <>
          <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </>
      ) : (
        <>
          <path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a15.5 15.5 0 0 1-4 4.7" />
          <path d="M6.2 6.2A15.3 15.3 0 0 0 2 12s3.6 7 10 7c1.7 0 3.3-.5 4.6-1.2" />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
          <path d="M3 3 21 21" />
        </>
      )}
    </svg>
  );
}

export default function AuthModal({
  onClose,
  onSuccess,
}) {
  const [mode, setMode] = useState("login");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] =
    useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    password_confirmation: "",
  });

  // Bloquer scroll page, mais garder scroll modal
  useEffect(() => {
    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow =
        previousOverflow;
    };
  }, []);

  // Fermer avec Escape
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [onClose]);

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function switchMode(nextMode) {
    if (loading) return;

    setMode(nextMode);
    setError("");
    setShowPassword(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      if (mode === "register") {
        if (
          form.password !==
          form.password_confirmation
        ) {
          throw new Error(
            "Les mots de passe ne correspondent pas."
          );
        }

        // INSCRIPTION
        await api("/api/register", "POST", {
          name: form.name,
          email: form.email,
          phone: form.phone || null,
          password: form.password,
          password_confirmation:
            form.password_confirmation,
        });

        // Vérifier si inscription a créé la session
        try {
          await api("/api/me");
        } catch (sessionError) {
          if (sessionError.status !== 401) {
            throw sessionError;
          }

          // Si pas de session, connecter le client
          await api("/api/login", "POST", {
            email: form.email,
            password: form.password,
          });
        }
      } else {
        // CONNEXION
        await api("/api/login", "POST", {
          email: form.email,
          password: form.password,
        });
      }

      await onSuccess();
    } catch (err) {
      setError(
        err.message ||
          "Une erreur est survenue."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-[#101512]/75 p-3 backdrop-blur-sm sm:p-5"
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget
        ) {
          onClose();
        }
      }}
    >
      {/* 
        HAUTEUR ADAPTEE + SCROLL INTERNE.
        Le formulaire reste scrollable même sur
        ordinateur avec petite hauteur d'écran.
      */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
        className="relative grid h-[min(92dvh,780px)] w-full max-w-[980px] grid-cols-1 overflow-hidden rounded-2xl bg-white shadow-2xl lg:grid-cols-[0.85fr_1fr]"
      >
        {/* ==================================
            PARTIE GAUCHE : PHOTO
        ================================== */}

        <div className="relative hidden min-h-0 overflow-hidden bg-[#202522] lg:block">
          {/* PHOTO DU BUS BLEU */}
          <div
            className="absolute inset-0 bg-cover bg-no-repeat"
            style={{
              backgroundImage: `url("${PHOTO}")`,
              backgroundPosition: "75% center",
            }}
          />

          {/* FILTRE SOMBRE SANS GRADIENT */}
          <div className="absolute inset-0 bg-[#101715]/55" />

          {/* CONTENU PHOTO */}
          <div className="relative flex h-full flex-col justify-between p-10 text-white">
            {/* LOGO */}
            <div className="flex items-center gap-3">
              <SiteIcon
                name="bus"
                size={28}
              />

              <span className="text-xl font-bold tracking-tight">
                BUSRESERVE
              </span>
            </div>

            {/* TEXTE */}
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.19em] text-[#F1CDBA]">
                Votre voyage commence ici
              </p>

              <h3 className="mt-6 max-w-[340px] text-[39px] font-semibold leading-[1.14] tracking-[-0.045em]">
                Explorez plus.
                <span className="block">
                  Voyagez simplement.
                </span>
              </h3>

              <p className="mt-5 max-w-[330px] text-sm leading-7 text-white/85">
                Recherchez un trajet,
                choisissez votre siège et
                retrouvez votre billet numérique
                dans un seul espace.
              </p>

              <div className="mt-7 flex flex-col gap-3">
                <span className="flex items-center gap-2.5 text-sm text-white/90">
                  <SiteIcon
                    name="check-circle"
                    size={18}
                    className="text-[#F0C8AA]"
                  />

                  Réservation en ligne
                </span>

                <span className="flex items-center gap-2.5 text-sm text-white/90">
                  <SiteIcon
                    name="check-circle"
                    size={18}
                    className="text-[#F0C8AA]"
                  />

                  Choix du siège
                </span>
              </div>
            </div>

            <p className="text-xs text-white/70">
              BUSRESERVE — Voyager autrement.
            </p>
          </div>
        </div>

        {/* ==================================
            PARTIE DROITE : FORMULAIRE
        ================================== */}

        <div className="relative min-h-0 overflow-y-auto overscroll-contain bg-white">
          {/* BOUTON FERMER */}
          <div className="sticky top-0 z-20 flex justify-end bg-white/90 px-5 pb-1 pt-4 backdrop-blur-md sm:px-8">
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5F2EB] text-[#202522] transition hover:bg-[#E9E4DB]"
            >
              <SiteIcon
                name="x"
                size={20}
              />
            </button>
          </div>

          <div className="px-6 pb-10 pt-3 sm:px-10 sm:pb-12">
            {/* PETIT LOGO MOBILE */}
            <div className="mb-7 flex items-center gap-2 lg:hidden">
              <SiteIcon
                name="bus"
                size={23}
                className="text-[#202522]"
              />

              <span className="text-base font-bold tracking-tight text-[#202522]">
                BUSRESERVE
              </span>
            </div>

            {/* TITRE */}
            <div>
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#A45C3F]">
                <SiteIcon
                  name="ticket"
                  size={18}
                />

                Espace voyageur
              </p>

              <h2
                id="auth-title"
                className="mt-5 text-[29px] font-semibold leading-tight tracking-[-0.04em] text-[#202522] sm:text-[33px]"
              >
                {mode === "login"
                  ? "Heureux de vous revoir"
                  : "Créer votre compte"}
              </h2>

              <p className="mt-3 text-sm leading-7 text-[#777B75]">
                {mode === "login"
                  ? "Connectez-vous pour continuer votre réservation."
                  : "Inscrivez-vous pour réserver votre prochain trajet."}
              </p>
            </div>

            {/* TABS CONNEXION / INSCRIPTION */}
            <div className="mt-7 grid grid-cols-2 rounded-lg bg-[#F5F2EB] p-1">
              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  switchMode("login")
                }
                aria-pressed={mode === "login"}
                className={`rounded-md px-4 py-3 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-[#202522] shadow-sm"
                    : "text-[#777B75] hover:text-[#202522]"
                }`}
              >
                Connexion
              </button>

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  switchMode("register")
                }
                aria-pressed={mode === "register"}
                className={`rounded-md px-4 py-3 text-sm font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-[#202522] shadow-sm"
                    : "text-[#777B75] hover:text-[#202522]"
                }`}
              >
                Inscription
              </button>
            </div>

            {/* FORMULAIRE */}
            <form
              onSubmit={handleSubmit}
              className="mt-7 space-y-5"
            >
              {mode === "register" && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {/* NOM */}
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="text-sm font-semibold text-[#303832]"
                    >
                      Nom complet
                    </label>

                    <input
                      id="auth-name"
                      type="text"
                      name="name"
                      autoComplete="name"
                      value={form.name}
                      onChange={updateField}
                      required
                      maxLength={150}
                      placeholder="Votre nom"
                      className={inputClass}
                    />
                  </div>

                  {/* TELEPHONE */}
                  <div>
                    <label
                      htmlFor="auth-phone"
                      className="text-sm font-semibold text-[#303832]"
                    >
                      Téléphone (facultatif)
                    </label>

                    <input
                      id="auth-phone"
                      type="tel"
                      name="phone"
                      autoComplete="tel"
                      value={form.phone}
                      onChange={updateField}
                      placeholder="06XXXXXXXX"
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* EMAIL */}
              <div>
                <label
                  htmlFor="auth-email"
                  className="text-sm font-semibold text-[#303832]"
                >
                  Adresse e-mail
                </label>

                <input
                  id="auth-email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={updateField}
                  required
                  placeholder="exemple@email.com"
                  className={inputClass}
                />
              </div>

              {/* MOT DE PASSE */}
              <div>
                <label
                  htmlFor="auth-password"
                  className="text-sm font-semibold text-[#303832]"
                >
                  Mot de passe
                </label>

                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={
                      showPassword
                        ? "text"
                        : "password"
                    }
                    autoComplete={
                      mode === "login"
                        ? "current-password"
                        : "new-password"
                    }
                    value={form.password}
                    onChange={updateField}
                    required
                    minLength={
                      mode === "register"
                        ? 8
                        : undefined
                    }
                    placeholder="Votre mot de passe"
                    className={`${inputClass} pr-14`}
                  />

                  {/* ICON EYE SVG */}
                  <button
                    type="button"
                    onClick={() =>
                      setShowPassword(
                        (previous) => !previous
                      )
                    }
                    aria-label={
                      showPassword
                        ? "Masquer le mot de passe"
                        : "Afficher le mot de passe"
                    }
                    aria-pressed={showPassword}
                    title={
                      showPassword
                        ? "Masquer"
                        : "Afficher"
                    }
                    className="absolute right-3 top-2 flex h-12 w-10 items-center justify-center rounded-md text-[#777B75] transition hover:text-[#A45C3F]"
                  >
                    <PasswordEye
                      visible={showPassword}
                    />
                  </button>
                </div>
              </div>

              {/* CONFIRMATION */}
              {mode === "register" && (
                <div>
                  <label
                    htmlFor="auth-confirm"
                    className="text-sm font-semibold text-[#303832]"
                  >
                    Confirmer le mot de passe
                  </label>

                  <div className="relative">
                    <input
                      id="auth-confirm"
                      type={
                        showPassword
                          ? "text"
                          : "password"
                      }
                      name="password_confirmation"
                      autoComplete="new-password"
                      value={
                        form.password_confirmation
                      }
                      onChange={updateField}
                      required
                      minLength={8}
                      placeholder="Confirmer votre mot de passe"
                      className={`${inputClass} pr-14`}
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(
                          (previous) => !previous
                        )
                      }
                      aria-label={
                        showPassword
                          ? "Masquer les mots de passe"
                          : "Afficher les mots de passe"
                      }
                      aria-pressed={showPassword}
                      className="absolute right-3 top-2 flex h-12 w-10 items-center justify-center rounded-md text-[#777B75] transition hover:text-[#A45C3F]"
                    >
                      <PasswordEye
                        visible={showPassword}
                      />
                    </button>
                  </div>
                </div>
              )}

              {/* ERREUR */}
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <SiteIcon
                    name="alert-circle"
                    size={19}
                    className="mt-0.5 shrink-0"
                  />

                  <span>{error}</span>
                </div>
              )}

              {/* SUBMIT */}
              <button
                type="submit"
                disabled={loading}
                className="flex h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Veuillez patienter..."
                  : mode === "login"
                    ? "Se connecter"
                    : "Créer mon compte"}

                {!loading && (
                  <SiteIcon
                    name="arrow-right"
                    size={19}
                  />
                )}
              </button>
            </form>

            {/* SWITCH MODE */}
            <p className="mt-7 text-center text-sm leading-7 text-[#777B75]">
              {mode === "login"
                ? "Vous n'avez pas de compte ?"
                : "Vous avez déjà un compte ?"}{" "}

              <button
                type="button"
                disabled={loading}
                onClick={() =>
                  switchMode(
                    mode === "login"
                      ? "register"
                      : "login"
                  )
                }
                className="font-semibold text-[#A45C3F] transition hover:text-[#202522] hover:underline"
              >
                {mode === "login"
                  ? "S'inscrire"
                  : "Se connecter"}
              </button>
            </p>

            <div className="mt-7 border-t border-[#EAE6DF] pt-5">
              <p className="flex items-center justify-center gap-2 text-center text-xs text-[#959A93]">
                <SiteIcon
                  name="ticket"
                  size={16}
                />

                Votre espace de réservation BUSRESERVE
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
