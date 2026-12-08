
import { useEffect, useState } from "react";
import { api } from "../api";
import SiteIcon from "../components/SiteIcon";

// Photo originale : autocar bleu sur une route le matin
const heroImage = "/images/hero-bus-matin.webp";

const destinations = [
  {
    name: "Marrakech",
    subtitle: "La ville rouge",
    description:
      "Découvrez les jardins, les souks et l'architecture de Marrakech.",
    image:
      "https://images.unsplash.com/photo-1738968411400-a51815141a6e?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Fès",
    subtitle: "Culture et patrimoine",
    description:
      "Explorez les ruelles historiques et les traditions de la médina de Fès.",
    image:
      "https://images.unsplash.com/photo-1758185282460-4eeef1439227?auto=format&fit=crop&w=900&q=80",
  },
  {
    name: "Essaouira",
    subtitle: "L'évasion atlantique",
    description:
      "Profitez de l'océan, des remparts et de l'ambiance d'Essaouira.",
    image:
      "https://images.unsplash.com/photo-1786973485487-22ada0db70b6?auto=format&fit=crop&w=900&q=80",
  },
];

const advantages = [
  {
    icon: "search",
    title: "Recherche simplifiée",
    description:
      "Comparez les trajets disponibles en quelques clics.",
  },
  {
    icon: "armchair",
    title: "Choix du siège",
    description:
      "Sélectionnez votre place pendant la réservation.",
  },
  {
    icon: "ticket",
    title: "Billet numérique",
    description:
      "Retrouvez votre billet PDF après confirmation.",
  },
];

const services = [
  {
    icon: "armchair",
    title: "Confort",
    description:
      "Des places conçues pour rendre vos voyages plus agréables.",
  },
  {
    icon: "wifi",
    title: "Connexion Wi-Fi",
    description:
      "Restez connecté lorsque votre bus dispose du Wi-Fi.",
  },
  {
    icon: "plug",
    title: "Prises USB",
    description:
      "Rechargez vos appareils à bord des véhicules équipés.",
  },
  {
    icon: "headphones",
    title: "Divertissement",
    description:
      "Profitez des équipements proposés selon votre trajet.",
  },
];

function todayLocal() {
  const date = new Date();

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

const inputClass =
  "mt-2 block h-12 w-full rounded-lg border border-[#E1DDD6] bg-white px-3.5 text-sm font-medium text-[#202522] outline-none transition focus:border-[#B96A4B] focus:ring-2 focus:ring-[#B96A4B]/10 disabled:cursor-not-allowed disabled:bg-[#F5F2EB]";

function SectionHeading({
  eyebrow,
  title,
  description,
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A45C3F]">
        {eyebrow}
      </p>

      <h2 className="mt-3 text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#202522] sm:text-4xl">
        {title}
      </h2>

      {description && (
        <p className="mt-4 text-[15px] leading-7 text-[#747870]">
          {description}
        </p>
      )}
    </div>
  );
}

export default function HomePage({ onSearch }) {
  const [cities, setCities] = useState([]);
  const [loadingCities, setLoadingCities] =
    useState(true);

  const [error, setError] = useState("");

  const [form, setForm] = useState({
    from: "",
    to: "",
    date: todayLocal(),
    passengers: 1,
  });

  // Charger les villes depuis Laravel
  useEffect(() => {
    let active = true;

    api("/api/public/cities")
      .then((result) => {
        if (active) {
          setCities(result.data || []);
        }
      })
      .catch(() => {
        if (active) {
          setError(
            "Impossible de charger les villes."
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

  function updateField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function swapCities() {
    setForm((previous) => ({
      ...previous,
      from: previous.to,
      to: previous.from,
    }));
  }

  function handleSearch(event) {
    event.preventDefault();
    setError("");

    if (form.from === form.to) {
      setError(
        "La ville de départ et la destination doivent être différentes."
      );
      return;
    }

    onSearch(form);
  }

  return (
    <main className="min-h-screen bg-[#F5F2EB] text-[#202522]">

      {/* ====================================
          HERO : PHOTO AUTOCAR BLEU
      ==================================== */}

      <section
        id="recherche"
        className="relative isolate min-h-[580px] overflow-hidden bg-[#17324A] text-white sm:min-h-[630px]"
      >
        {/* Photo de fond */}
        <img
          src={heroImage}
          alt="Autocar bleu sur une route de montagne au Maroc, le matin"
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-[63%_center] lg:object-center"
        />

        {/* Léger filtre uni, sans gradient */}
        <div className="absolute inset-0 -z-10 bg-[#0B1823]/25" />

        <div className="mx-auto flex min-h-[580px] max-w-[1200px] items-center px-5 pb-16 pt-36 sm:min-h-[630px] sm:px-8 sm:pb-20 sm:pt-40">
          <div className="max-w-[550px]">

            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/30 bg-[#111C22]/30 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-white backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#E5BA9C]" />

              Voyagez à travers le Maroc
            </div>

            <h1 className="mt-7 text-[43px] font-semibold leading-[1.08] tracking-[-0.05em] text-white sm:text-[58px] lg:text-[65px]">
              Le Maroc, à votre portée.
            </h1>

            <p className="mt-6 max-w-[460px] text-base leading-8 text-white sm:text-[17px]">
              Découvrez de nouvelles destinations,
              trouvez votre trajet et réservez
              votre place en toute simplicité.
            </p>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-4">
              {[
                "Réservation rapide",
                "Choix du siège",
                "Billet numérique",
              ].map((item) => (
                <span
                  key={item}
                  className="inline-flex items-center gap-2 text-sm font-medium text-white"
                >
                  <SiteIcon
                    name="check-circle"
                    size={18}
                    className="text-[#F0C8AA]"
                  />

                  {item}
                </span>
              ))}
            </div>

            <a
              href="#formulaire-recherche"
              className="mt-9 inline-flex h-12 items-center gap-3 rounded-lg bg-white px-6 text-sm font-semibold text-[#202522] transition hover:bg-[#F5F2EB]"
            >
              Rechercher un trajet

              <SiteIcon
                name="arrow-right"
                size={18}
              />
            </a>
          </div>
        </div>
      </section>

      {/* ====================================
          FORMULAIRE DE RESERVATION
      ==================================== */}

      <section
        id="formulaire-recherche"
        className="scroll-mt-24 border-b border-[#E8E3DB] bg-[#F5F2EB] py-10 sm:py-14"
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">

          <div className="mb-7">
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-[#A45C3F]">
              Réservation en ligne
            </p>

            <h2 className="mt-2 text-2xl font-semibold tracking-[-0.035em] text-[#202522] sm:text-3xl">
              Où souhaitez-vous aller ?
            </h2>

            <p className="mt-2 text-sm text-[#747870]">
              Choisissez votre départ, votre destination
              et la date de votre voyage.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="rounded-xl border border-[#E5E0D8] bg-white p-5 shadow-[0_5px_24px_rgba(32,37,34,0.035)] sm:p-7"
          >
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-[1fr_1fr_0.9fr_0.7fr] xl:items-end">

              {/* DEPART */}
              <div>
                <label
                  htmlFor="from"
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
                  id="from"
                  name="from"
                  value={form.from}
                  onChange={updateField}
                  required
                  disabled={loadingCities}
                  className={inputClass}
                >
                  <option value="">
                    {loadingCities
                      ? "Chargement..."
                      : "Sélectionner une ville"}
                  </option>

                  {cities.map((city) => (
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
                  htmlFor="to"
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
                  aria-label="Inverser les villes"
                  title="Inverser le départ et la destination"
                  className="absolute right-0 top-[-7px] flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E0D8] bg-white text-[#505850] transition hover:border-[#B96A4B]"
                >
                  <SiteIcon
                    name="arrow-left-right"
                    size={16}
                  />
                </button>

                <select
                  id="to"
                  name="to"
                  value={form.to}
                  onChange={updateField}
                  required
                  disabled={loadingCities}
                  className={inputClass}
                >
                  <option value="">
                    Sélectionner une ville
                  </option>

                  {cities.map((city) => (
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
                  htmlFor="date"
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
                  id="date"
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
                  htmlFor="passengers"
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
                  id="passengers"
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

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-center gap-2 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700"
              >
                <SiteIcon
                  name="alert-circle"
                  size={18}
                />

                {error}
              </div>
            )}

            <div className="mt-6 flex flex-col justify-between gap-4 border-t border-[#EEEAE5] pt-5 sm:flex-row sm:items-center">

              <p className="flex items-center gap-2 text-xs text-[#858981]">
                <SiteIcon
                  name="check-circle"
                  size={17}
                  className="text-[#A45C3F]"
                />

                Consultez les trajets disponibles en ligne.
              </p>

              <button
                type="submit"
                disabled={
                  loadingCities ||
                  cities.length === 0
                }
                className="inline-flex h-12 items-center justify-center gap-3 rounded-lg bg-[#202522] px-8 text-sm font-semibold text-white transition hover:bg-[#373E37] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <SiteIcon
                  name="search"
                  size={19}
                />

                Rechercher un voyage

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
          AVANTAGES
      ==================================== */}

      <section className="border-b border-[#EBE7E0] bg-white">
        <div className="mx-auto grid max-w-[1200px] px-5 sm:px-8 md:grid-cols-3">
          {advantages.map((item, index) => (
            <div
              key={item.title}
              className={`flex items-start gap-4 py-8 ${
                index > 0
                  ? "border-t border-[#EEEAE5] md:border-l md:border-t-0 md:pl-8"
                  : ""
              } ${
                index < 2 ? "md:pr-8" : ""
              }`}
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
                <SiteIcon
                  name={item.icon}
                  size={23}
                />
              </span>

              <div>
                <h3 className="text-sm font-semibold text-[#202522]">
                  {item.title}
                </h3>

                <p className="mt-1 text-[13px] leading-6 text-[#777B75]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ====================================
          NOTRE PLATEFORME
      ==================================== */}

      <section
        id="about"
        className="scroll-mt-24 bg-white py-20 sm:py-24"
      >
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-20">

          <div>
            <SectionHeading
              eyebrow="À propos de BUSRESERVE"
              title="Votre voyage commence par une réservation simple."
              description="BUSRESERVE facilite vos déplacements en bus. Recherchez les trajets disponibles, sélectionnez votre siège et retrouvez votre billet numérique dans un seul espace."
            />

            <a
              href="#formulaire-recherche"
              className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-[#A45C3F] transition hover:text-[#202522]"
            >
              Découvrir les trajets

              <SiteIcon
                name="arrow-right"
                size={18}
              />
            </a>
          </div>

          <div className="rounded-xl border border-[#E9E4DC] bg-[#F5F2EB] p-6 sm:p-9">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#A45C3F]">
              Comment ça marche ?
            </p>

            <div className="mt-6 space-y-0">
              {[
                {
                  number: "01",
                  title: "Recherchez",
                  text: "Choisissez vos villes et votre date de voyage.",
                },
                {
                  number: "02",
                  title: "Réservez",
                  text: "Consultez les départs et sélectionnez votre siège.",
                },
                {
                  number: "03",
                  title: "Voyagez",
                  text: "Retrouvez votre billet après confirmation.",
                },
              ].map((step, index) => (
                <div
                  key={step.number}
                  className={`flex gap-5 py-5 ${
                    index > 0
                      ? "border-t border-[#DFD9D0]"
                      : ""
                  }`}
                >
                  <span className="text-sm font-bold text-[#B96A4B]">
                    {step.number}
                  </span>

                  <div>
                    <h3 className="text-base font-semibold text-[#202522]">
                      {step.title}
                    </h3>

                    <p className="mt-2 text-sm leading-6 text-[#737870]">
                      {step.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ====================================
          SERVICES A BORD
      ==================================== */}

      <section
        id="services"
        className="scroll-mt-24 bg-[#F5F2EB] py-20 sm:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">
          <SectionHeading
            eyebrow="Services à bord"
            title="Voyagez dans les meilleures conditions."
            description="Les équipements et services disponibles peuvent varier selon le véhicule affecté à votre trajet."
          />

          <div className="mt-11 grid gap-px overflow-hidden rounded-xl border border-[#E7E1D9] bg-[#E7E1D9] sm:grid-cols-2 lg:grid-cols-4">
            {services.map((service) => (
              <div
                key={service.title}
                className="bg-white p-7"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#F5F2EB] text-[#A45C3F]">
                  <SiteIcon
                    name={service.icon}
                    size={25}
                  />
                </span>

                <h3 className="mt-6 text-base font-semibold text-[#202522]">
                  {service.title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-[#777B75]">
                  {service.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================
          DESTINATIONS
      ==================================== */}

      <section className="bg-white py-20 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-5 sm:px-8">

          <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              eyebrow="Inspiration voyage"
              title="Explorez le Maroc à votre rythme."
              description="Découvrez des destinations qui donnent envie de prendre la route."
            />

            <a
              href="#formulaire-recherche"
              className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#A45C3F] hover:text-[#202522]"
            >
              Rechercher un trajet

              <SiteIcon
                name="arrow-up-right"
                size={18}
              />
            </a>
          </div>

          <div className="mt-11 grid gap-7 md:grid-cols-3">
            {destinations.map((destination) => (
              <article
                key={destination.name}
                className="group overflow-hidden rounded-xl border border-[#EBE8E2] bg-white transition hover:border-[#D2C8BB]"
              >
                <div className="overflow-hidden bg-[#F5F2EB]">
                  <img
                    src={destination.image}
                    alt={`Découvrir ${destination.name}`}
                    loading="lazy"
                    className="h-56 w-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                  />
                </div>

                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.13em] text-[#A45C3F]">
                    {destination.subtitle}
                  </p>

                  <h3 className="mt-3 text-2xl font-semibold tracking-tight text-[#202522]">
                    {destination.name}
                  </h3>

                  <p className="mt-3 min-h-[75px] text-sm leading-7 text-[#777B75]">
                    {destination.description}
                  </p>

                  <a
                    href="#formulaire-recherche"
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#202522] transition hover:text-[#A45C3F]"
                  >
                    Trouver un voyage

                    <SiteIcon
                      name="arrow-right"
                      size={17}
                    />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ====================================
          FOOTER
      ==================================== */}

      <footer className="bg-[#202522] text-[#F5F2EB]">
        <div className="mx-auto grid max-w-[1200px] gap-10 px-5 pb-12 pt-16 sm:px-8 md:grid-cols-[1.3fr_1fr_1fr]">

          {/* LOGO */}
          <div>
            <a
              href="/"
              className="inline-flex items-center gap-3"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/25">
                <SiteIcon
                  name="bus"
                  size={24}
                />
              </span>

              <span className="text-lg font-bold tracking-tight">
                BUSRESERVE
              </span>
            </a>

            <p className="mt-5 max-w-xs text-sm leading-7 text-[#B6BBB5]">
              Votre plateforme de réservation de voyages
              en bus au Maroc. Trouvez un trajet,
              choisissez votre place et obtenez
              votre billet numérique.
            </p>
          </div>

          {/* NAVIGATION */}
          <div>
            <h4 className="text-sm font-semibold text-white">
              Navigation
            </h4>

            <div className="mt-5 flex flex-col gap-3 text-sm text-[#B6BBB5]">
              <a
                href="/"
                className="hover:text-white"
              >
                Accueil
              </a>

              <a
                href="/#formulaire-recherche"
                className="hover:text-white"
              >
                Rechercher un trajet
              </a>

              <a
                href="/#about"
                className="hover:text-white"
              >
                Notre plateforme
              </a>

              <a
                href="/#services"
                className="hover:text-white"
              >
                Services à bord
              </a>
            </div>
          </div>

          {/* RESERVATION */}
          <div>
            <h4 className="text-sm font-semibold text-white">
              Votre réservation
            </h4>

            <p className="mt-5 text-sm leading-7 text-[#B6BBB5]">
              Consultez les voyages disponibles,
              sélectionnez votre siège et retrouvez
              votre billet PDF avec QR Code après confirmation.
            </p>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-2 px-5 py-6 text-xs text-[#A5ACA5] sm:flex-row sm:px-8">
            <span>
              © {new Date().getFullYear()} BUSRESERVE
            </span>

            <span>
              Plateforme de réservation de bus
            </span>
          </div>
        </div>
      </footer>
    </main>
  );
}
