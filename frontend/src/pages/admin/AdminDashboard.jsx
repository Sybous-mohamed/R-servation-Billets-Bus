
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../../api";

// =======================================
// MODULES ADMIN CONNECTES AU BACKEND
// =======================================

const resources = [
  {
    key: "buses",
    title: "Bus",
    icon: "🚌",
    endpoint: "/api/admin/buses",
    link: "/admin/buses",
    description: "Véhicules enregistrés",
  },
  {
    key: "stops",
    title: "Arrêts",
    icon: "📍",
    endpoint: "/api/admin/stops",
    link: "/admin/arrets",
    description: "Gares et stations",
  },
  {
    key: "routes",
    title: "Lignes",
    icon: "🛣️",
    endpoint: "/api/admin/routes",
    link: "/admin/lignes",
    description: "Itinéraires enregistrés",
  },
  {
    key: "trips",
    title: "Voyages",
    icon: "📅",
    endpoint: "/api/admin/trips",
    link: "/admin/voyages",
    description: "Voyages dans le système",
  },
  {
    key: "schedules",
    title: "Horaires récurrents",
    icon: "🕒",
    endpoint: "/api/admin/recurring-schedules",
    link: "/admin/horaires",
    description: "Programmes récurrents",
  },
  {
    key: "routeRequests",
    title: "Demandes de trajets",
    icon: "📋",
    endpoint: "/api/admin/route-requests",
    link: "/admin/demandes-trajets",
    description: "Demandes des clients",
  },
  {
    key: "cancellations",
    title: "Demandes d'annulation",
    icon: "❌",
    endpoint: "/api/admin/cancellation-requests",
    link: "/admin/annulations",
    description: "Demandes à consulter",
  },
];

// =======================================
// LECTURE DES REPONSES LARAVEL
// =======================================

function getCountInfo(response) {
  const containers = [
    response,
    response?.data,
    response?.result,
  ].filter(
    (value) => value !== null && value !== undefined
  );

  // Pagination Laravel : total représente
  // le nombre total enregistré.
  for (const item of containers) {
    if (
      item &&
      typeof item === "object" &&
      !Array.isArray(item)
    ) {
      const total = item.total ?? item.meta?.total;

      if (
        total !== undefined &&
        total !== null &&
        Number.isFinite(Number(total))
      ) {
        return {
          value: Number(total),
          scope: "total",
        };
      }
    }
  }

  // API qui renvoie directement une liste.
  for (const item of containers) {
    if (Array.isArray(item)) {
      return {
        value: item.length,
        scope: "liste",
      };
    }
  }

  // Autres formats habituels des controllers.
  const listKeys = [
    "data",
    "items",
    "results",
    "buses",
    "stops",
    "routes",
    "trips",
    "schedules",
    "recurring_schedules",
    "route_requests",
    "cancellation_requests",
    "requests",
  ];

  for (const container of containers) {
    if (!container || typeof container !== "object") {
      continue;
    }

    for (const key of listKeys) {
      if (Array.isArray(container[key])) {
        return {
          value: container[key].length,
          scope: "liste",
        };
      }
    }
  }

  return null;
}

// =======================================
// COMPOSANT STATISTIQUE
// =======================================

function StatCard({
  resource,
  result,
  loading,
}) {
  return (
    <Link
      to={resource.link}
      className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-lg"
    >
      <div className="flex items-start justify-between gap-4">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-2xl">
          {resource.icon}
        </span>

        <span className="text-xl text-slate-300 transition group-hover:text-blue-600">
          ↗
        </span>
      </div>

      <p className="mt-6 text-sm font-semibold text-slate-500">
        {resource.title}
      </p>

      <p className="mt-2 text-4xl font-extrabold text-slate-900">
        {loading
          ? "..."
          : result?.value ?? "—"}
      </p>

      <p className="mt-3 text-xs text-slate-400">
        {loading
          ? "Chargement..."
          : !result
            ? "Donnée indisponible"
            : result.scope === "total"
              ? "Total enregistré"
              : "Éléments renvoyés par l'API"}
      </p>
    </Link>
  );
}

// =======================================
// DASHBOARD ADMIN
// =======================================

export default function AdminDashboard() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");

    // Chaque requête est indépendante :
    // une erreur ne bloque pas les autres modules.
    const responses = await Promise.allSettled(
      resources.map((resource) =>
        api(resource.endpoint)
      )
    );

    const nextData = {};
    let failedCount = 0;

    responses.forEach((result, index) => {
      const resource = resources[index];

      if (result.status === "fulfilled") {
        const countInfo = getCountInfo(result.value);

        nextData[resource.key] = countInfo;

        if (!countInfo) {
          failedCount += 1;
        }
      } else {
        nextData[resource.key] = null;
        failedCount += 1;
      }
    });

    setData(nextData);

    if (failedCount > 0) {
      setError(
        `${failedCount} module(s) n'ont pas retourné de statistiques exploitables.`
      );
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  return (
    <div className="mx-auto max-w-7xl">

      {/* BIENVENUE */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-blue-950 to-blue-800 p-8 text-white sm:p-10">
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-300">
            BUSRESERVE ADMINISTRATION
          </p>

          <h2 className="mt-4 text-3xl font-extrabold sm:text-4xl">
            Tableau de bord
          </h2>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-blue-100">
            Gérez les véhicules, les lignes,
            les voyages et les demandes de vos clients
            depuis un espace centralisé.
          </p>

          <Link
            to="/admin/voyages"
            className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-blue-900 transition hover:bg-blue-50"
          >
            Gestion des voyages
            <span>→</span>
          </Link>
        </div>
      </section>

      {/* EN-TETE STATISTIQUES */}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-2xl font-extrabold text-slate-900">
            Vue d'ensemble
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Informations récupérées depuis Laravel.
          </p>
        </div>

        <button
          type="button"
          onClick={loadDashboard}
          disabled={loading}
          className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-50"
        >
          {loading
            ? "Actualisation..."
            : "↻ Actualiser"}
        </button>
      </div>

      {/* ERREURS PARTIELLES */}
      {error && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-800"
        >
          {error}
        </div>
      )}

      {/* CARTES STATISTIQUES */}
      <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {resources.map((resource) => (
          <StatCard
            key={resource.key}
            resource={resource}
            result={data[resource.key]}
            loading={loading}
          />
        ))}
      </div>

      {/* MODULES */}
      <section className="mt-12">
        <div>
          <h3 className="text-2xl font-extrabold text-slate-900">
            Modules de gestion
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Accédez aux différentes sections
            administratives.
          </p>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-2">
          {resources.map((resource) => (
            <Link
              key={resource.key}
              to={resource.link}
              className="flex items-center gap-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                {resource.icon}
              </span>

              <div className="min-w-0 flex-1">
                <h4 className="font-extrabold text-slate-900">
                  {resource.title}
                </h4>

                <p className="mt-1 text-sm text-slate-500">
                  {resource.description}
                </p>
              </div>

              <span className="text-xl font-bold text-blue-600">
                →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* INFORMATION SECURITE */}
      <section className="mt-10 rounded-2xl border border-blue-100 bg-blue-50 p-6">
        <div className="flex items-start gap-4">
          <span className="text-2xl">🔒</span>

          <div>
            <h4 className="font-bold text-blue-950">
              Administration sécurisée
            </h4>

            <p className="mt-2 text-sm leading-7 text-blue-900/80">
              Cet espace est réservé aux administrateurs.
              Les opérations sensibles restent contrôlées
              par les middlewares et les permissions
              du Backend Laravel.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
