
import { useEffect, useRef, useState } from "react";

import {
  api,
  getUserFromResponse,
} from "../api";

import SiteIcon from "./SiteIcon";

const API_URL = "http://localhost:8000";
const MAX_SIZE = 2 * 1024 * 1024;

// ======================================
// UTILITAIRES
// ======================================

function photoUrl(url) {
  if (!url) return null;

  try {
    return new URL(url, API_URL).href;
  } catch {
    return null;
  }
}

function initials(name) {
  const words = String(name || "U")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return (
    words
      .slice(0, 2)
      .map((word) => word[0].toUpperCase())
      .join("") || "U"
  );
}

// ======================================
// COMPOSANT PHOTO DE PROFIL
// ======================================

export default function ProfileAvatarEditor({
  user: initialUser,
  onUserUpdated,
}) {
  const fileInput = useRef(null);

  const [user, setUser] = useState(
    initialUser || null
  );

  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] =
    useState(null);

  const [imageFailed, setImageFailed] =
    useState(false);

  const [loading, setLoading] = useState(
    !initialUser
  );

  const [saving, setSaving] =
    useState(false);

  const [confirmDelete, setConfirmDelete] =
    useState(false);

  const [error, setError] =
    useState("");

  const [success, setSuccess] =
    useState("");

  // ======================================
  // CHARGER LE PROFIL
  // ======================================

  useEffect(() => {
    if (initialUser) {
      setUser(initialUser);
      setLoading(false);
      return;
    }

    let active = true;

    async function loadProfile() {
      setLoading(true);

      try {
        const response = await api("/api/me");

        const account =
          getUserFromResponse(response);

        if (active) {
          setUser(account);
        }
      } catch (err) {
        if (active) {
          setError(
            err.message ||
              "Impossible de charger le profil."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadProfile();

    return () => {
      active = false;
    };
  }, [initialUser]);

  // ======================================
  // APERCU DE LA PHOTO
  // ======================================

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }

    const url = URL.createObjectURL(file);

    setPreviewUrl(url);
    setImageFailed(false);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [file]);

  // ======================================
  // SELECTION PHOTO
  // ======================================

  function selectFile(event) {
    const selected =
      event.target.files?.[0];

    setError("");
    setSuccess("");
    setConfirmDelete(false);

    if (!selected) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(selected.type)) {
      setError(
        "Format non autorisé. Choisissez une image JPG, PNG ou WebP."
      );

      event.target.value = "";
      return;
    }

    if (selected.size > MAX_SIZE) {
      setError(
        "La photo ne doit pas dépasser 2 Mo."
      );

      event.target.value = "";
      return;
    }

    if (selected.size === 0) {
      setError(
        "Le fichier sélectionné est vide."
      );

      event.target.value = "";
      return;
    }

    setImageFailed(false);
    setFile(selected);
  }

  // ======================================
  // ANNULER SELECTION
  // ======================================

  function clearSelectedFile() {
    setFile(null);
    setError("");
    setSuccess("");
    setImageFailed(false);

    if (fileInput.current) {
      fileInput.current.value = "";
    }
  }

  // ======================================
  // ENREGISTRER PHOTO
  // ======================================

  async function uploadAvatar() {
    if (!file || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const formData = new FormData();

      formData.append("avatar", file);

      await api(
        "/api/me/avatar",
        "POST",
        formData
      );

      // Récupérer les nouvelles informations
      const response = await api("/api/me");

      const updatedUser =
        getUserFromResponse(response);

      if (!updatedUser?.id) {
        throw new Error(
          "Impossible de récupérer la photo actualisée."
        );
      }

      setUser(updatedUser);

      // Mettre à jour le Header également
      onUserUpdated?.(updatedUser);

      setFile(null);
      setImageFailed(false);

      if (fileInput.current) {
        fileInput.current.value = "";
      }

      setSuccess(
        "Votre photo de profil a été enregistrée."
      );
    } catch (err) {
      setError(
        err.message ||
          "Impossible d'enregistrer la photo."
      );
    } finally {
      setSaving(false);
    }
  }

  // ======================================
  // SUPPRIMER PHOTO
  // ======================================

  async function deleteAvatar() {
    if (saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      await api(
        "/api/me/avatar",
        "DELETE"
      );

      const updatedUser = {
        ...user,
        avatar_url: null,
      };

      setUser(updatedUser);

      onUserUpdated?.(updatedUser);

      setFile(null);
      setImageFailed(false);
      setConfirmDelete(false);

      if (fileInput.current) {
        fileInput.current.value = "";
      }

      setSuccess(
        "Votre photo de profil a été supprimée."
      );
    } catch (err) {
      setError(
        err.message ||
          "Impossible de supprimer la photo."
      );
    } finally {
      setSaving(false);
    }
  }

  // ======================================
  // AFFICHAGE PHOTO
  // ======================================

  const savedPhoto = photoUrl(
    user?.avatar_url
  );

  const displayedPhoto =
    previewUrl || savedPhoto;

  const hasSavedPhoto =
    Boolean(savedPhoto);

  // ======================================
  // INTERFACE
  // ======================================

  return (
    <div className="w-full text-[#202522]">

      {/* ==================================
          APERCU ET PROFIL
      ================================== */}

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">

        {/* AVATAR */}
        <div className="relative shrink-0">
          <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-[#F5F2EB] ring-1 ring-[#E7E2DA]">

            {displayedPhoto && !imageFailed ? (
              <img
                key={displayedPhoto}
                src={displayedPhoto}
                alt="Photo de profil"
                className="h-full w-full object-cover"
                onError={() =>
                  setImageFailed(true)
                }
              />
            ) : (
              <span className="text-3xl font-semibold tracking-tight text-[#202522]">
                {initials(user?.name)}
              </span>
            )}
          </div>

          {/* INDICATEUR APERCU */}
          {file && (
            <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md bg-[#B96A4B] px-2.5 py-1 text-[10px] font-semibold text-white">
              Aperçu
            </span>
          )}
        </div>

        {/* INFORMATIONS */}
        <div className="min-w-0 flex-1 text-center sm:pt-2 sm:text-left">
          <h3 className="text-base font-semibold text-[#202522]">
            {loading
              ? "Chargement..."
              : user?.name || "Votre profil"}
          </h3>

          <p className="mt-1 break-all text-xs text-[#777B75]">
            {user?.email || ""}
          </p>

          <p className="mt-3 text-[13px] leading-6 text-[#777B75]">
            {file
              ? "Vérifiez votre nouvelle photo avant de l'enregistrer."
              : hasSavedPhoto
                ? "Votre photo est actuellement utilisée sur votre profil."
                : "Ajoutez une photo pour personnaliser votre profil."}
          </p>

          <span className="mt-3 inline-flex items-center gap-2 rounded-md bg-[#F5F2EB] px-3 py-1.5 text-[11px] font-medium text-[#626862]">
            <SiteIcon
              name="shield-check"
              size={15}
            />

            Photo facultative
          </span>
        </div>
      </div>

      {/* ==================================
          CHOISIR UNE PHOTO
      ================================== */}

      <div className="mt-7 border-t border-[#EEEAE4] pt-6">

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={selectFile}
          disabled={saving || loading}
          className="hidden"
          aria-label="Sélectionner une photo de profil"
        />

        <div className="flex flex-col gap-3">

          <button
            type="button"
            disabled={saving || loading}
            onClick={() =>
              fileInput.current?.click()
            }
            className="inline-flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <SiteIcon
              name="user"
              size={19}
            />

            {hasSavedPhoto
              ? "Changer la photo"
              : "Choisir une photo"}
          </button>

          {hasSavedPhoto && !file && (
            <button
              type="button"
              disabled={saving || loading}
              onClick={() => {
                setConfirmDelete(true);
                setError("");
                setSuccess("");
              }}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-[#E8D4CF] bg-white px-5 text-sm font-semibold text-[#A34C40] transition hover:bg-[#FFF4F1] disabled:opacity-50"
            >
              <SiteIcon
                name="x"
                size={18}
              />

              Supprimer la photo
            </button>
          )}
        </div>

        {/* FORMATS */}
        <div className="mt-5 flex items-start gap-2 text-xs leading-6 text-[#92968F]">
          <SiteIcon
            name="alert-circle"
            size={16}
            className="mt-1 shrink-0"
          />

          <span>
            Formats acceptés : JPG, PNG ou WebP.
            Taille maximale : 2 Mo.
          </span>
        </div>
      </div>

      {/* ==================================
          FICHIER SELECTIONNE
      ================================== */}

      {file && (
        <div className="mt-6 rounded-lg border border-[#E6DFD5] bg-[#F8F6F2] p-4">

          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white text-[#A45C3F]">
              <SiteIcon
                name="check-circle"
                size={20}
              />
            </span>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#202522]">
                Nouvelle photo sélectionnée
              </p>

              <p className="mt-1 break-all text-xs leading-5 text-[#777B75]">
                {file.name}
              </p>

              <p className="mt-1 text-xs text-[#92968F]">
                {(file.size / 1024 / 1024).toFixed(2)} Mo
              </p>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="mt-5 flex flex-col gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={uploadAvatar}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#202522] px-5 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SiteIcon
                name="check"
                size={18}
              />

              {saving
                ? "Enregistrement..."
                : "Enregistrer la photo"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={clearSelectedFile}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#E4DED5] bg-white px-5 text-sm font-semibold text-[#626862] transition hover:bg-[#F5F2EB] disabled:opacity-50"
            >
              Annuler la sélection
            </button>
          </div>
        </div>
      )}

      {/* ==================================
          CONFIRMATION SUPPRESSION
      ================================== */}

      {confirmDelete && (
        <div className="mt-6 rounded-lg border border-[#E8D4CF] bg-[#FFF8F5] p-4">

          <div className="flex items-start gap-3">
            <SiteIcon
              name="alert-circle"
              size={21}
              className="mt-0.5 shrink-0 text-[#A34C40]"
            />

            <div>
              <h4 className="text-sm font-semibold text-[#202522]">
                Supprimer votre photo ?
              </h4>

              <p className="mt-2 text-[13px] leading-6 text-[#777B75]">
                Votre photo sera retirée de votre
                profil BUSRESERVE.
                Vos autres informations
                resteront inchangées.
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={saving}
              onClick={deleteAvatar}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-[#A34C40] px-4 text-sm font-semibold text-white transition hover:bg-[#893C32] disabled:opacity-50"
            >
              {saving
                ? "Suppression..."
                : "Confirmer la suppression"}
            </button>

            <button
              type="button"
              disabled={saving}
              onClick={() =>
                setConfirmDelete(false)
              }
              className="inline-flex min-h-11 flex-1 items-center justify-center rounded-lg border border-[#E4DED5] bg-white px-4 text-sm font-semibold text-[#202522] transition hover:bg-[#F5F2EB] disabled:opacity-50"
            >
              Garder la photo
            </button>
          </div>
        </div>
      )}

      {/* ==================================
          LOADING
      ================================== */}

      {loading && (
        <div className="mt-5 flex items-center gap-2 text-sm text-[#777B75]">
          <SiteIcon
            name="clock"
            size={18}
            className="animate-pulse"
          />

          Chargement du profil...
        </div>
      )}

      {/* ==================================
          ERREUR
      ================================== */}

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <SiteIcon
            name="alert-circle"
            size={19}
            className="mt-0.5 shrink-0"
          />

          <span>{error}</span>
        </div>
      )}

      {/* ==================================
          SUCCES
      ================================== */}

      {success && (
        <div
          role="status"
          className="mt-5 flex items-start gap-3 rounded-lg border border-[#CFE5D5] bg-[#EDF5F0] p-4 text-sm text-[#39725B]"
        >
          <SiteIcon
            name="check-circle"
            size={19}
            className="mt-0.5 shrink-0"
          />

          <span>{success}</span>
        </div>
      )}
    </div>
  );
}
