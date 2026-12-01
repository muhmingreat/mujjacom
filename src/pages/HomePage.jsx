
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  ShieldCheck,
  MapPin,
  Sparkles,
  House,
  Trees,
  Building2,
  Search,
  Infinity,
  CheckCircle2,
} from "lucide-react";

const GREEN = "#159447";
const BLUE = "#1769AA";

const categories = [
  {
    icon: Trees,
    title: "Buy land",
    text: "Discover verified land opportunities and estate developments.",
    image:
      "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=85",
  },
  {
    icon: House,
    title: "Buy a home",
    text: "Find residential properties that match your lifestyle.",
    image:
      "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=85",
  },
  {
    icon: Building2,
    title: "Rent or lease",
    text: "Explore flexible residential and commercial spaces.",
    image:
      "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=85",
  },
];

function InfinityBrand({ light = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="relative flex h-12 w-12 items-center justify-center">
        <motion.svg
          viewBox="0 0 100 60"
          className="h-10 w-12 overflow-visible"
          fill="none"
          initial={{ opacity: 0.5 }}
          animate={{ opacity: 1 }}
        >
          <motion.path
            d="M50 30 C35 7 8 8 8 30 C8 52 35 53 50 30 C65 7 92 8 92 30 C92 52 65 53 50 30"
            stroke={light ? "#ffffff" : GREEN}
            strokeWidth="7"
            strokeLinecap="round"
            animate={{
              pathLength: [0.7, 1, 0.7],
              opacity: [0.75, 1, 0.75],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          <motion.circle
            cx="50"
            cy="30"
            r="4"
            fill="#D9AD55"
            animate={{ scale: [0.8, 1.3, 0.8] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
        </motion.svg>
      </div>

      <div>
        <p
          className={`text-lg font-extrabold tracking-[0.12em] ${
            light ? "text-white" : "text-gray-900"
          }`}
        >
          AMANAH
        </p>
        <p
          className={`-mt-1 text-[10px] font-semibold tracking-[0.34em] ${
            light ? "text-green-100" : "text-gray-500"
          }`}
        >
          ESTATES
        </p>
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <main className="overflow-hidden bg-[#f5f8f6]">
      {/* HERO */}
      <section className="relative isolate min-h-[690px] overflow-hidden bg-[#10251d]">
        <div className="absolute inset-0 -z-20">
          <img
            src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=2200&q=90"
            alt="Beautiful contemporary residential house"
            className="h-full w-full object-cover"
          />
        </div>

        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#071b13]/95 via-[#0b2119]/80 to-[#0b2119]/20" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#071b13]/60 via-transparent to-black/10" />

        <div className="mx-auto flex min-h-[690px] max-w-7xl flex-col justify-center px-5 py-20 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-3xl"
          >
            <div className="mb-8 flex items-center gap-3">
              <InfinityBrand light />
              <span className="h-8 w-px bg-white/30" />
              <span className="text-xs font-semibold tracking-[0.2em] text-green-100">
                PROPERTY WITH CONFIDENCE
              </span>
            </div>

            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-semibold tracking-wider text-green-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#D9AD55]" />
              YOUR PROPERTY JOURNEY STARTS HERE
            </span>

            <h1 className="mt-7 text-4xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl lg:text-7xl">
              Find a place
              <br />
              to grow.
              <span className="block text-[#D9AD55]">
                Build with purpose.
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-gray-200 sm:text-lg">
              Discover land, homes, estate developments and property
              opportunities through a real estate experience built around
              transparency, confidence and trust.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/properties"
                className="inline-flex items-center justify-center gap-3 rounded-xl bg-[#159447] px-7 py-4 text-sm font-bold text-white shadow-xl shadow-green-950/20 transition hover:-translate-y-1 hover:bg-[#117c3b]"
              >
                Explore properties
                <ArrowUpRight size={19} />
              </Link>

              <Link
                to="/register"
                className="inline-flex items-center justify-center gap-3 rounded-xl border border-white/40 bg-white/10 px-7 py-4 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white hover:text-gray-900"
              >
                Get started
                <ArrowUpRight size={18} />
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap gap-x-7 gap-y-4 text-sm text-gray-200">
              <span className="flex items-center gap-2">
                <ShieldCheck size={19} className="text-[#D9AD55]" />
                Property information review
              </span>
              <span className="flex items-center gap-2">
                <CheckCircle2 size={19} className="text-[#D9AD55]" />
                Professional support
              </span>
            </div>
          </motion.div>
        </div>

        {/* Floating land image */}
        <motion.div
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.5, duration: 0.8 }}
          className="absolute bottom-12 right-8 hidden w-64 overflow-hidden rounded-2xl border border-white/30 shadow-2xl xl:block"
        >
          <img
            src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=700&q=85"
            alt="Open green land"
            className="h-40 w-full object-cover"
          />
          <div className="bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-widest text-[#159447]">
              Land opportunities
            </p>
            <p className="mt-1 text-sm font-semibold text-gray-800">
              Find space for your future.
            </p>
          </div>
        </motion.div>

        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[#159447] via-[#D9AD55] to-[#1769AA]" />
      </section>

      {/* INTRODUCTION */}
      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-12 lg:py-28">
        <motion.div
          initial={{ opacity: 0, x: -25 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className="text-xs font-bold tracking-[0.25em] text-[#159447]">
            THE AMANAH EXPERIENCE
          </span>

          <h2 className="mt-5 text-3xl font-extrabold leading-tight text-gray-900 sm:text-5xl">
            More than property.
            <span className="block text-[#159447]">
              A foundation for your future.
            </span>
          </h2>

          <p className="mt-6 max-w-xl leading-8 text-gray-600">
            Whether you are searching for land, buying a home, renting a
            property or exploring an estate development, AMANAH ESTATES
            helps you navigate your next decision with greater clarity.
          </p>

          <Link
            to="/about"
            className="mt-8 inline-flex items-center gap-2 font-bold text-[#1769AA] transition hover:text-[#159447]"
          >
            Discover AMANAH ESTATES
            <ArrowUpRight size={18} />
          </Link>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="relative"
        >
          <div className="overflow-hidden rounded-[2rem] shadow-2xl">
            <img
              src="https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1100&q=85"
              alt="Modern luxury residential architecture"
              className="h-[420px] w-full object-cover"
            />
          </div>

          <div className="absolute -bottom-6 -left-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-xl sm:-left-8">
            <InfinityBrand />
            <p className="mt-2 text-xs text-gray-500">
              Built around trust and purpose.
            </p>
          </div>
        </motion.div>
      </section>

      {/* PROPERTY CATEGORIES */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold tracking-[0.25em] text-[#159447]">
                DISCOVER YOUR OPTIONS
              </span>
              <h2 className="mt-4 text-3xl font-extrabold text-gray-900 sm:text-5xl">
                Find what moves
                <span className="block text-[#1769AA]">you forward.</span>
              </h2>
            </div>

            <Link
              to="/properties"
              className="inline-flex items-center gap-2 font-bold text-[#159447]"
            >
              Explore marketplace
              <ArrowUpRight size={18} />
            </Link>
          </div>

          <div className="mt-12 grid gap-7 md:grid-cols-3">
            {categories.map(({ icon: Icon, title, text, image }, index) => (
              <motion.article
                key={title}
                initial={{ opacity: 0, y: 25 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.12 }}
                className="group overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl"
              >
                <div className="relative h-60 overflow-hidden">
                  <img
                    src={image}
                    alt={title}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                  <div className="absolute bottom-5 left-5 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#159447] shadow-lg">
                    <Icon size={23} />
                  </div>
                </div>

                <div className="p-7">
                  <h3 className="text-xl font-bold text-gray-900">
                    {title}
                  </h3>
                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {text}
                  </p>

                  <Link
                    to="/properties"
                    className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#1769AA] transition group-hover:text-[#159447]"
                  >
                    Explore options
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* TRUST SECTION */}
      <section className="relative overflow-hidden bg-[#102c20] py-20 text-white lg:py-24">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />

        <div className="relative mx-auto grid max-w-7xl gap-14 px-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-12">
          <div>
            <span className="text-xs font-bold tracking-[0.25em] text-[#D9AD55]">
              THE AMANAH APPROACH
            </span>

            <h2 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
              Trust is built into
              <span className="block text-[#D9AD55]">
                every step.
              </span>
            </h2>

            <p className="mt-6 max-w-lg leading-8 text-green-50/80">
              Property decisions deserve proper information, clear
              communication and responsible professional support.
            </p>

            <Link
              to="/about"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-[#102c20] transition hover:bg-[#D9AD55]"
            >
              Learn about our approach
              <ArrowUpRight size={18} />
            </Link>
          </div>

          <div className="space-y-7">
            {[
              {
                icon: ShieldCheck,
                title: "Responsible property review",
                text: "Property information is subject to review and verification processes.",
              },
              {
                icon: Sparkles,
                title: "Helpful digital experience",
                text: "Tools designed to make property discovery and communication easier.",
              },
              {
                icon: MapPin,
                title: "Clear property information",
                text: "Understand property locations, development details and available information.",
              },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="flex gap-5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#D9AD55]">
                  <Icon size={23} />
                </div>
                <div>
                  <h3 className="font-bold text-white">{title}</h3>
                  <p className="mt-2 text-sm leading-7 text-green-50/70">
                    {text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
        <div className="mx-auto max-w-5xl rounded-[2rem] bg-gradient-to-br from-[#159447] to-[#1769AA] px-6 py-16 text-center text-white shadow-2xl sm:px-12">
          <motion.div
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
            className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15"
          >
            <Infinity size={39} />
          </motion.div>

          <span className="text-xs font-bold tracking-[0.25em] text-white/80">
            READY WHEN YOU ARE
          </span>

          <h2 className="mt-5 text-3xl font-extrabold leading-tight sm:text-5xl">
            Your next property decision
            <span className="block text-[#FFE4A8]">
              starts here.
            </span>
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-8 text-white/85">
            Explore opportunities, create your account and take the next
            step in your property journey with AMANAH ESTATES.
          </p>

          <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-7 py-4 text-sm font-bold text-[#159447] transition hover:-translate-y-1 hover:bg-[#FFE4A8]"
            >
              Create your account
              <ArrowUpRight size={18} />
            </Link>

            <Link
              to="/properties"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/60 px-7 py-4 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Browse properties
              <Search size={18} />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
