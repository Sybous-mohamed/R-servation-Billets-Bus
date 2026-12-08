
import { useEffect, useState } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { api, getUserFromResponse } from "./api";
import SiteIcon from "./components/SiteIcon";

import HomePage from "./pages/HomePage";
import SearchResultsPage from "./pages/SearchResultsPage";
import BookingPage from "./pages/BookingPage";
import MyReservationsPage from "./pages/MyReservationsPage";
import SettingsPage from "./pages/SettingsPage";
import AuthModal from "./components/AuthModal";

import AdminLayout from "./pages/admin/AdminLayout";
import AdminBusesPage from "./pages/admin/AdminBusesPage";
import AdminStopsPage from "./pages/admin/AdminStopsPage";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminTripsPage from "./pages/admin/AdminTripsPage";
import AdminRecurringSchedulesPage from "./pages/admin/AdminRecurringSchedulesPage";
import AdminRoutesPage from "./pages/admin/AdminRoutesPage";
import AdminRouteRequestsPage from "./pages/admin/AdminRouteRequestsPage";
import AdminCancellationRequestsPage from "./pages/admin/AdminCancellationRequestsPage";

function UserAvatar({ user }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/30 bg-[#F5F2EB] text-[#202522]">
      {user.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={`Photo de ${user.name}`}
          className="h-full w-full object-cover"
        />
      ) : (
        <SiteIcon name="user" size={19} />
      )}
    </span>
  );
}

function Header({ user, onLogin, onLogout }) {
  const location = useLocation();
  const isHome = location.pathname === "/";

  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };

    onScroll();

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const overPhoto = isHome && !scrolled;

  const textColor = overPhoto
    ? "text-white"
    : "text-[#202522]";

  const navClass = `text-[13px] font-medium transition ${
    overPhoto
      ? "text-white/90 hover:text-white"
      : "text-[#626862] hover:text-[#202522]"
  }`;

  const mobileClass =
    "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-[#303832] hover:bg-[#F5F2EB]";

  return (
    <header
      className={`${
        isHome ? "fixed" : "sticky"
      } left-0 right-0 top-0 z-40 border-b transition-colors duration-300 backdrop-blur-xl ${
        overPhoto
          ? "border-white/20 bg-[#202522]/25"
          : "border-[#EAE7E1]/70 bg-white/85"
      }`}
    >
      <div className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between gap-5 px-5 sm:px-8">

        {/* LOGO */}
        <Link
          to="/"
          className={`inline-flex shrink-0 items-center gap-3 ${textColor}`}
          aria-label="BUSRESERVE, accueil"
        >
          <span
            className={`flex h-10 w-10 items-center justify-center rounded-lg border ${
              overPhoto
                ? "border-white/30 bg-white/15"
                : "border-[#202522] bg-[#202522] text-white"
            }`}
          >
            <SiteIcon name="bus" size={23} />
          </span>

          <span className="text-[18px] font-bold tracking-[-0.04em] sm:text-[20px]">
            BUSRESERVE
          </span>
        </Link>

        {/* NAVIGATION DESKTOP */}
        <nav
          aria-label="Navigation principale"
          className="hidden items-center gap-7 lg:flex"
        >
          <Link to="/" className={navClass}>
            Accueil
          </Link>

          <a href="/#recherche" className={navClass}>
            Rechercher un trajet
          </a>

          <a href="/#about" className={navClass}>
            Notre compagnie
          </a>

          <a href="/#services" className={navClass}>
            Services à bord
          </a>
        </nav>

        {/* COMPTE DESKTOP */}
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <>
              {user.role === "client" && (
                <Link
                  to="/profil/reservations"
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold ${navClass}`}
                >
                  <SiteIcon name="ticket" size={18} />
                  Mes réservations
                </Link>
              )}

              {user.role === "admin" && (
                <Link
                  to="/admin"
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold ${navClass}`}
                >
                  <SiteIcon
                    name="layout-dashboard"
                    size={18}
                  />
                  Administration
                </Link>
              )}

              <Link
                to={
                  user.role === "admin"
                    ? "/admin"
                    : "/profil/parametres"
                }
                className="flex items-center gap-2 rounded-lg px-1 py-1 transition hover:bg-white/10"
                title="Mon profil"
              >
                <UserAvatar user={user} />

                <span
                  className={`max-w-[105px] truncate text-[13px] font-semibold ${textColor}`}
                >
                  {user.name}
                </span>
              </Link>

              <button
                type="button"
                onClick={onLogout}
                title="Déconnexion"
                className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                  overPhoto
                    ? "border-white/35 text-white hover:bg-white/15"
                    : "border-[#E8E4DC] text-[#202522] hover:bg-[#F5F2EB]"
                }`}
              >
                <SiteIcon
                  name="log-out"
                  size={18}
                />
                <span className="sr-only">
                  Déconnexion
                </span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onLogin}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-5 text-[13px] font-semibold transition ${
                overPhoto
                  ? "bg-white text-[#202522] hover:bg-[#F5F2EB]"
                  : "bg-[#202522] text-white hover:bg-[#373E37]"
              }`}
            >
              <SiteIcon name="user" size={17} />
              Connexion
            </button>
          )}
        </div>

        {/* MENU MOBILE */}
        <button
          type="button"
          aria-label={
            menuOpen
              ? "Fermer le menu"
              : "Ouvrir le menu"
          }
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() =>
            setMenuOpen((previous) => !previous)
          }
          className={`flex h-10 w-10 items-center justify-center rounded-lg border lg:hidden ${
            overPhoto
              ? "border-white/30 text-white"
              : "border-[#EAE7E1] text-[#202522]"
          }`}
        >
          <SiteIcon
            name={menuOpen ? "x" : "menu"}
            size={23}
          />
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Navigation mobile"
          className="border-t border-[#EAE7E1]/70 bg-white/95 px-5 py-3 backdrop-blur-xl sm:px-8 lg:hidden"
        >
          <div className="mx-auto flex max-w-[1200px] flex-col gap-0.5">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className={mobileClass}
            >
              <SiteIcon name="bus" size={19} />
              Accueil
            </Link>

            <a
              href="/#recherche"
              onClick={() => setMenuOpen(false)}
              className={mobileClass}
            >
              <SiteIcon name="search" size={19} />
              Rechercher un trajet
            </a>

            <a
              href="/#about"
              onClick={() => setMenuOpen(false)}
              className={mobileClass}
            >
              <SiteIcon name="route" size={19} />
              Notre compagnie
            </a>

            <a
              href="/#services"
              onClick={() => setMenuOpen(false)}
              className={mobileClass}
            >
              <SiteIcon name="armchair" size={19} />
              Services à bord
            </a>

            <div className="my-2 border-t border-[#EAE7E1]" />

            {user ? (
              <>
                <div className="flex items-center gap-3 px-3 py-2">
                  <UserAvatar user={user} />

                  <span className="truncate text-sm font-semibold text-[#202522]">
                    {user.name}
                  </span>
                </div>

                {user.role === "client" && (
                  <>
                    <Link
                      to="/profil/reservations"
                      onClick={() => setMenuOpen(false)}
                      className={mobileClass}
                    >
                      <SiteIcon name="ticket" size={19} />
                      Mes réservations
                    </Link>

                    <Link
                      to="/profil/parametres"
                      onClick={() => setMenuOpen(false)}
                      className={mobileClass}
                    >
                      <SiteIcon
                        name="settings"
                        size={19}
                      />
                      Paramètres
                    </Link>
                  </>
                )}

                {user.role === "admin" && (
                  <Link
                    to="/admin"
                    onClick={() => setMenuOpen(false)}
                    className={mobileClass}
                  >
                    <SiteIcon
                      name="layout-dashboard"
                      size={19}
                    />
                    Administration
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className={`${mobileClass} w-full text-left`}
                >
                  <SiteIcon
                    name="log-out"
                    size={19}
                  />
                  Déconnexion
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onLogin();
                }}
                className="mt-1 flex items-center justify-center gap-2 rounded-lg bg-[#202522] px-5 py-3 text-sm font-semibold text-white"
              >
                <SiteIcon name="user" size={18} />
                Connexion
              </button>
            )}
          </div>
        </nav>
      )}
    </header>
  );
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();

  const [user, setUser] = useState(undefined);
  const [authOpen, setAuthOpen] = useState(false);
  const [pendingSearch, setPendingSearch] = useState("");
  const [message, setMessage] = useState("");

  const isAdminPath =
    location.pathname === "/admin" ||
    location.pathname.startsWith("/admin/");

  // CHARGER SESSION
  useEffect(() => {
    let active = true;

    async function loadSession() {
      try {
        const response = await api("/api/me");
        const account = getUserFromResponse(response);

        if (active) {
          setUser(account?.id ? account : null);
        }
      } catch (error) {
        if (active) {
          setUser(null);

          if (error.status !== 401) {
            setMessage(
              error.message ||
                "Impossible de vérifier la session."
            );
          }
        }
      }
    }

    loadSession();

    return () => {
      active = false;
    };
  }, []);

  // RECHERCHE CLIENT
  function handleSearch(form) {
    setMessage("");

    const query = new URLSearchParams({
      from: form.from,
      to: form.to,
      date: form.date,
      passengers: String(form.passengers),
    }).toString();

    if (!user) {
      setPendingSearch(query);
      setAuthOpen(true);
      return;
    }

    navigate(`/recherche?${query}`);
  }

  // CONNEXION / INSCRIPTION
  async function handleAuthSuccess() {
    const response = await api("/api/me");
    const account = getUserFromResponse(response);

    if (!account?.id) {
      throw new Error(
        "Impossible de récupérer votre compte."
      );
    }

    setUser(account);
    setAuthOpen(false);
    setMessage("");

    if (pendingSearch) {
      const query = pendingSearch;
      setPendingSearch("");

      navigate(`/recherche?${query}`, {
        replace: true,
      });

      return;
    }

    navigate(
      account.role === "admin"
        ? "/admin"
        : "/profil/reservations",
      { replace: true }
    );
  }

  // DECONNEXION
  async function handleLogout() {
    setMessage("");

    try {
      await api("/api/logout", "POST");

      setUser(null);
      setAuthOpen(false);
      setPendingSearch("");

      navigate("/");
    } catch (error) {
      setMessage(
        error.message || "Déconnexion impossible."
      );
    }
  }

  function handleUserUpdated(updatedUser) {
    if (updatedUser?.id) {
      setUser(updatedUser);
    }
  }

  // ECRAN CHARGEMENT
  if (user === undefined) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#F5F2EB]">
        <span className="flex h-14 w-14 animate-pulse items-center justify-center rounded-xl bg-[#202522] text-white">
          <SiteIcon name="bus" size={30} />
        </span>

        <p className="text-sm font-medium text-[#656B65]">
          Chargement de BUSRESERVE...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F2EB]">
      {!isAdminPath && (
        <Header
          user={user}
          onLogin={() => setAuthOpen(true)}
          onLogout={handleLogout}
        />
      )}

      {message && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 border-b border-red-100 bg-red-50 px-5 py-3 text-sm text-red-700"
        >
          <span className="flex items-center gap-2">
            <SiteIcon
              name="alert-circle"
              size={18}
            />
            {message}
          </span>

          <button
            type="button"
            aria-label="Fermer"
            onClick={() => setMessage("")}
            className="flex h-8 w-8 items-center justify-center rounded-lg hover:bg-red-100"
          >
            <SiteIcon name="x" size={18} />
          </button>
        </div>
      )}

      <Routes>
        {/* CLIENT */}
        <Route
          path="/"
          element={<HomePage onSearch={handleSearch} />}
        />

        <Route
          path="/recherche"
          element={
            <SearchResultsPage
              user={user}
              onLogin={() => setAuthOpen(true)}
            />
          }
        />

        <Route
          path="/reservation/:tripId"
          element={<BookingPage user={user} />}
        />

        <Route
          path="/profil/reservations"
          element={
            <MyReservationsPage user={user} />
          }
        />

        <Route
          path="/profil/parametres"
          element={
            <SettingsPage
              user={user}
              onUserUpdated={handleUserUpdated}
            />
          }
        />

        {/* ADMIN */}
        <Route
          path="/admin"
          element={
            <AdminLayout
              user={user}
              onLogout={handleLogout}
            />
          }
        >
          <Route
            index
            element={<AdminDashboard />}
          />

          <Route
            path="buses"
            element={<AdminBusesPage />}
          />

          <Route
            path="arrets"
            element={<AdminStopsPage />}
          />

          <Route
            path="lignes"
            element={<AdminRoutesPage />}
          />

          <Route
            path="voyages"
            element={<AdminTripsPage />}
          />

          <Route
            path="horaires"
            element={<AdminRecurringSchedulesPage />}
          />

          <Route
            path="demandes-trajets"
            element={<AdminRouteRequestsPage />}
          />

          <Route
            path="annulations"
            element={<AdminCancellationRequestsPage />}
          />
        </Route>

        {/* 404 */}
        <Route
          path="*"
          element={
            <div className="mx-auto max-w-2xl px-5 py-28 text-center">
              <h1 className="text-4xl font-semibold text-[#202522]">
                Page introuvable
              </h1>

              <p className="mt-4 text-[#777B75]">
                Cette page n'existe pas.
              </p>

              <Link
                to="/"
                className="mt-7 inline-flex items-center gap-2 rounded-lg bg-[#202522] px-6 py-3 text-sm font-semibold text-white"
              >
                <SiteIcon
                  name="arrow-right"
                  size={17}
                />
                Retour à l'accueil
              </Link>
            </div>
          }
        />
      </Routes>

      {/* MODAL AUTH */}
      {authOpen && (
        <AuthModal
          onClose={() => {
            setAuthOpen(false);
            setPendingSearch("");
          }}
          onSuccess={handleAuthSuccess}
        />
      )}
    </div>
  );
}
