
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Building2,
  ClipboardCheck,
  Users,
  FileText,
  ArrowUpRight,
  ShieldCheck,
  Clock3,
  RefreshCw,
  CreditCard,
  AlertCircle
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { api } from "../../services/api.js";

const managementCards = [
  {
    title: "Property management",
    description: "View and manage property listings across the platform.",
    path: "/admin/properties",
    icon: Building2,
    color: "green"
  },
  {
    title: "Property reviews",
    description: "Inspect submitted properties and manage approval decisions.",
    path: "/admin/property-reviews",
    icon: ClipboardCheck,
    color: "blue"
  },
  {
    title: "Applications",
    description: "Review property purchase, rental and lease applications.",
    path: "/admin/applications",
    icon: FileText,
    color: "yellow"
  },
  {
    title: "Members",
    description: "View and manage registered platform members.",
    path: "/admin/members",
    icon: Users,
    color: "red"
  }
];

const iconStyles = {
  green: "bg-green-50 text-[#159447]",
  blue: "bg-blue-50 text-[#1769AA]",
  yellow: "bg-yellow-50 text-[#a77b00]",
  red: "bg-red-50 text-[#D93636]",
  purple: "bg-purple-50 text-purple-700"
};

const statCards = [
  {
    key: "totalMembers",
    title: "Total members",
    description: "Registered platform members",
    icon: Users,
    color: "green",
    path: "/admin/members"
  },
  {
    key: "totalEstates",
    title: "Total estates",
    description: "Estates in the system",
    icon: Building2,
    color: "blue",
    path: "/admin/estates"
  },
  {
    key: "totalProperties",
    title: "Total properties",
    description: "Property records",
    icon: Building2,
    color: "purple",
    path: "/admin/properties"
  },
  {
    key: "totalApplications",
    title: "Applications",
    description: "All submitted applications",
    icon: FileText,
    color: "yellow",
    path: "/admin/applications"
  },
  {
    key: "totalTransactions",
    title: "Transactions",
    description: "Recorded transactions",
    icon: CreditCard,
    color: "red",
    path: "/admin/transactions"
  }
];

const initialStats = {
  totalMembers: 0,
  totalEstates: 0,
  totalProperties: 0,
  pendingPropertyReviews: 0,
  pendingApplications: 0,
  totalApplications: 0,
  totalTransactions: 0
};

function formatNumber(value) {
  return Number(value || 0).toLocaleString();
}

export default function AdminOverview() {
  const { token, user, loading: authLoading } = useAuth();

  const [stats, setStats] = useState(initialStats);
  const [statsLoading, setStatsLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboardStats = useCallback(async () => {
    if (!token) {
      setStatsLoading(false);
      return;
    }

    try {
      setError("");
      setStatsLoading(true);

      const response = await api.getAdminDashboardStats(token);

      setStats({
        ...initialStats,
        ...(response.stats || {})
      });
    } catch (err) {
      console.error("Admin dashboard statistics error:", err);
      setError(err.message || "Unable to load dashboard statistics.");
    } finally {
      setStatsLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (!authLoading) {
      loadDashboardStats();
    }
  }, [authLoading, loadDashboardStats]);

  if (authLoading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-48 rounded-2xl bg-gray-100" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statCards.map((card) => (
            <div
              key={card.key}
              className="h-32 rounded-2xl bg-gray-100"
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">

      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#159447] to-[#1769AA] p-6 text-white shadow-sm sm:p-9">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold">
            <ShieldCheck size={15} />
            Administrative workspace
          </div>

          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Welcome to AMANAH ESTATES
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-7 text-white/90 sm:text-base">
            {user?.name
              ? `Welcome back, ${user.name}. Manage property submissions, review applications and oversee platform activities.`
              : "Manage property submissions, review applications and oversee platform activities from your administration workspace."}
          </p>

          <Link
            to="/admin/property-reviews"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#159447] transition hover:bg-gray-100"
          >
            Review properties
            <ArrowUpRight size={17} />
          </Link>
        </div>

        <Building2
          size={180}
          className="absolute -bottom-12 -right-8 text-white/10"
          strokeWidth={1}
        />
      </section>

      {/* Dashboard statistics */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Platform overview
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              A live summary of your platform activities.
            </p>
          </div>

          <button
            type="button"
            onClick={loadDashboardStats}
            disabled={statsLoading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-green-300 hover:text-[#159447] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={15}
              className={statsLoading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {error && (
          <div className="mb-5 flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0 text-red-600"
              />
              <div>
                <p className="text-sm font-semibold text-red-800">
                  Dashboard statistics could not be loaded.
                </p>
                <p className="mt-1 text-sm text-red-700">
                  {error}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={loadDashboardStats}
              className="shrink-0 text-sm font-bold text-red-700 hover:underline"
            >
              Try again
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statCards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                key={card.key}
                to={card.path}
                className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-green-200 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconStyles[card.color]}`}>
                    <Icon size={21} />
                  </div>

                  <ArrowUpRight
                    size={18}
                    className="text-gray-300 transition group-hover:text-[#159447]"
                  />
                </div>

                <p className="mt-4 text-sm font-medium text-gray-500">
                  {card.title}
                </p>

                <div className="mt-1 text-2xl font-bold tracking-tight text-gray-900">
                  {statsLoading
                    ? <span className="inline-block h-7 w-16 animate-pulse rounded bg-gray-100" />
                    : formatNumber(stats[card.key])}
                </div>

                <p className="mt-1 text-xs text-gray-400">
                  {card.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Pending work */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-900">
            Requires attention
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Items awaiting administrative review.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Link
            to="/admin/property-reviews"
            className="group flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/60 p-5 transition hover:border-blue-200 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#1769AA]">
                <ClipboardCheck size={23} />
              </div>

              <div>
                <h3 className="font-bold text-gray-900">
                  Pending property reviews
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Properties awaiting review.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-[#1769AA]">
                {statsLoading ? "—" : formatNumber(stats.pendingPropertyReviews)}
              </span>
              <ArrowUpRight
                size={18}
                className="text-gray-400 transition group-hover:text-[#1769AA]"
              />
            </div>
          </Link>

          <Link
            to="/admin/applications"
            className="group flex items-center justify-between rounded-2xl border border-yellow-100 bg-yellow-50/60 p-5 transition hover:border-yellow-200 hover:shadow-md"
          >
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#a77b00]">
                <Clock3 size={23} />
              </div>

              <div>
                <h3 className="font-bold text-gray-900">
                  Pending applications
                </h3>
                <p className="mt-1 text-sm text-gray-500">
                  Applications awaiting decisions.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold text-[#a77b00]">
                {statsLoading ? "—" : formatNumber(stats.pendingApplications)}
              </span>
              <ArrowUpRight
                size={18}
                className="text-gray-400 transition group-hover:text-[#a77b00]"
              />
            </div>
          </Link>
        </div>
      </section>

      {/* Management cards */}
      <section>
        <div className="mb-5">
          <h2 className="text-lg font-bold text-gray-900">
            Platform management
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            Choose an area to manage.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {managementCards.map((card) => {
            const Icon = card.icon;

            return (
              <Link
                key={card.path}
                to={card.path}
                className="group rounded-2xl border border-gray-100 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:border-green-200 hover:shadow-lg"
              >
                <div className="flex items-center justify-between">
                  <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${iconStyles[card.color]}`}>
                    <Icon size={23} />
                  </div>

                  <ArrowUpRight
                    size={19}
                    className="text-gray-300 transition group-hover:text-[#159447]"
                  />
                </div>

                <h3 className="mt-5 font-bold text-gray-900">
                  {card.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {card.description}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Review reminder */}
      <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-[#1769AA]">
            <Clock3 size={23} />
          </div>

          <div>
            <h3 className="font-bold text-gray-900">
              Property review centre
            </h3>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
              Review submitted properties carefully before approving
              publication. Check the property information and uploaded
              media before making a decision.
            </p>

            <Link
              to="/admin/property-reviews"
              className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#1769AA] hover:underline"
            >
              Open review centre
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
