
import { useEffect, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
} from "react-router-dom";

// ====================================
// MENU ADMIN
// ====================================

const menuItems = [
  {
    label: "Tableau de bord",
    icon: "📊",
    path: "/admin",
    end: true,
  },
  {
    label: "Gestion des bus",
    icon: "🚌",
    path: "/admin/buses",
  },
  {
    label: "Gestion des arrêts",
    icon: "📍",
    path: "/admin/arrets",
  },
  {
    label: "Gestion des lignes",
    icon: "🛣️",
    path: "/admin/lignes",
  },
  {
    label: "Gestion des voyages",
    icon: "📅",
    path: "/admin/voyages",
  },
  {
    label: "Horaires récurrents",
    icon: "🕒",
    path: "/admin/horaires",
  },
  {
    label: "Demandes de trajets",
    icon: "📋",
    path: "/admin/demandes-trajets",
  },
  {
    label: "Demandes d'annulation",
    icon: "❌",
    path: "/admin/annulations",
  },
];

function getPageTitle(pathname) {
  const item = menuItems.find(
    (menu) => menu.path === pathname
  );

  return item?.label || "Administration";
}

// ====================================
// PAGE POUR MODULES A CONSTRUIRE
// ====================================

export function AdminModulePage({
  title,
  description,
}) {
  return (
    <div className="mx-auto max-w-5xl">
      <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-12">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 text-3xl">
          🛠️
        </div>

        <h2 className="mt-6 text-2xl font-extrabold text-slate-900">
          {title}
        </h2>

        <p className="mt-4 max-w-2xl leading-7 text-slate-500">
          {description}
        </p>

        <p className="mt-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-800">
          L'interface de gestion de ce module sera
          connectée à l'API Laravel existante dans
          la prochaine étape.
        </p>

        <Link
          to="/admin"
          className="mt-7 inline-flex rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
        >
          ← Retour au Dashboard
        </Link>
      </div>
    </div>
  );
}

// ====================================
// LAYOUT PRINCIPAL ADMIN
// ====================================

export default function AdminLayout({
  user,
  onLogout,
}) {
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  // Utilisateur non connecté
  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-sm">
          <div className="text-5xl">🔐</div>

          <h1 className="mt-6 text-2xl font-bold text-slate-900">
            Connexion nécessaire
          </h1>

          <p className="mt-3 text-sm text-slate-500">
            Connectez-vous avec un compte administrateur.
          </p>

          <Link
            to="/"
            className="mt-7 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    );
  }

  // Protection rôle admin
  if (user.role !== "admin") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5">
        <div className="w-full max-w-md rounded-3xl bg-white p-10 text-center shadow-sm">
          <div className="text-5xl">⛔</div>

          <h1 className="mt-6 text-2xl font-bold text-slate-900">
            Accès interdit
          </h1>

          <p className="mt-3 text-sm leading-7 text-slate-500">
            Cette section est réservée aux
            administrateurs de BUSRESERVE.
          </p>

          <Link
            to="/"
            className="mt-7 inline-flex rounded-xl bg-blue-600 px-6 py-3 font-bold text-white"
          >
            Retour à l'accueil
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* OVERLAY MOBILE */}
      {menuOpen && (
        <button
          type="button"
          aria-label="Fermer le menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/60 lg:hidden"
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-slate-950 text-white shadow-xl transition-transform duration-200 lg:translate-x-0 ${
          menuOpen
            ? "translate-x-0"
            : "-translate-x-full"
        }`}
      >
        {/* LOGO */}
        <div className="flex min-h-20 items-center justify-between border-b border-white/10 px-6">
          <Link
            to="/admin"
            className="flex items-center gap-3 text-xl font-black"
          >
            <span className="text-3xl">🚌</span>

            <span>
              BUS
              <span className="text-sky-400">
                RESERVE
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer"
            className="text-2xl text-slate-300 lg:hidden"
          >
            ×
          </button>
        </div>

        {/* NOM SECTION */}
        <div className="px-6 pb-3 pt-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
            Administration
          </p>
        </div>

        {/* NAVIGATION */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 pb-6">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-lg shadow-blue-950/20"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`
              }
            >
              <span className="text-lg">
                {item.icon}
              </span>

              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* BAS SIDEBAR */}
        <div className="border-t border-white/10 p-4">
          <Link
            to="/"
            className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <span>🏠</span>
            Voir le site client
          </Link>

          <button
            type="button"
            onClick={onLogout}
            className="mt-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-red-300 transition hover:bg-red-500/10"
          >
            <span>🚪</span>
            Déconnexion
          </button>
        </div>
      </aside>

      {/* CONTENU PRINCIPAL */}
      <div className="min-h-screen lg:pl-72">
        {/* TOPBAR */}
        <header className="sticky top-0 z-30 flex min-h-20 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-5 backdrop-blur-md sm:px-8">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Ouvrir le menu"
              className="rounded-xl border border-slate-200 px-3 py-2 text-xl lg:hidden"
            >
              ☰
            </button>

            <div>
              <p className="text-xs font-semibold text-slate-400">
                Espace administrateur
              </p>

              <h1 className="truncate text-lg font-extrabold text-slate-900 sm:text-xl">
                {getPageTitle(location.pathname)}
              </h1>
            </div>
          </div>

          {/* UTILISATEUR */}
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="max-w-44 truncate text-sm font-bold text-slate-900">
                {user.name}
              </p>

              <p className="text-xs text-slate-500">
                Administrateur
              </p>
            </div>

            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-lg font-black text-blue-700">
              {(user.name || "A").charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* PAGE ACTIVE */}
        <main className="px-5 py-8 sm:px-8 lg:p-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
