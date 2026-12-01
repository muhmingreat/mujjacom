
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Building2,
  Users,
  FileText,
  CreditCard,
  RefreshCw,
  CalendarDays,
  TrendingUp,
  Wallet,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  PieChart,
  MessageSquare,
  UserCheck,
  BriefcaseBusiness
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { api } from "../../services/api.js";
import { DashboardSkeleton } from "../../components/ui/LoadingState";

const getInitialDates = () => {
  const today = new Date();
  const start = new Date(today.getFullYear(), today.getMonth() - 11, 1);

  const formatDate = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  return {
    startDate: formatDate(start),
    endDate: formatDate(today)
  };
};

const formatNumber = (value) =>
  new Intl.NumberFormat("en-NG").format(Number(value || 0));

const formatCurrency = (amount, currency) => {
  const value = Number(amount || 0);

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 2
    }).format(value);
  } catch {
    return `${currency || ""} ${formatNumber(value)}`;
  }
};

const formatMonth = (value) => {
  if (!value) return "Unknown";

  const [year, month] = value.split("-");

  return new Date(Number(year), Number(month) - 1, 1)
    .toLocaleDateString("en-NG", {
      month: "short",
      year: "2-digit"
    });
};

const readableLabel = (value) => {
  if (!value) return "Not specified";

  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const StatCard = ({ title, value, description, icon: Icon, color }) => {
  const colors = {
    green: "bg-green-50 text-[#159447]",
    blue: "bg-blue-50 text-[#1769AA]",
    yellow: "bg-yellow-50 text-[#a77b00]",
    red: "bg-red-50 text-[#D93636]",
    purple: "bg-purple-50 text-purple-700"
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
            {formatNumber(value)}
          </p>
          <p className="mt-2 text-xs text-slate-500">{description}</p>
        </div>

        <div className={`rounded-xl p-3 ${colors[color] || colors.green}`}>
          <Icon size={23} />
        </div>
      </div>
    </div>
  );
};

const SectionCard = ({ title, subtitle, icon: Icon, children }) => (
  <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
    <div className="mb-6 flex items-start gap-3">
      <div className="rounded-xl bg-blue-50 p-2.5 text-[#1769AA]">
        <Icon size={20} />
      </div>

      <div>
        <h2 className="font-bold text-slate-900">{title}</h2>
        {subtitle && (
          <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
        )}
      </div>
    </div>

    {children}
  </section>
);

const EmptyState = ({
  message = "No records found for this date range."
}) => (
  <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
    <BarChart3 className="mx-auto mb-3 text-slate-300" size={30} />
    <p className="text-sm text-slate-500">{message}</p>
  </div>
);

const MonthlyChart = ({ data = [], color = "bg-[#1769AA]" }) => {
  const maximum = Math.max(
    ...data.map((item) => Number(item.count || 0)),
    1
  );

  if (!data.length) return <EmptyState />;

  return (
    <div className="space-y-4">
      <div className="flex h-56 items-end gap-2 overflow-x-auto border-b border-slate-100 pb-2 sm:gap-3">
        {data.map((item, index) => {
          const count = Number(item.count || 0);
          const height = Math.max((count / maximum) * 100, 3);

          return (
            <div
              key={`${item._id}-${index}`}
              className="group flex h-full min-w-8 flex-1 flex-col items-center justify-end"
              title={`${formatMonth(item._id)}: ${formatNumber(count)}`}
            >
              <span className="mb-2 text-[10px] font-semibold text-slate-500">
                {formatNumber(count)}
              </span>

              <div
                className={`w-full max-w-12 rounded-t-md transition-all ${color}`}
                style={{ height: `${height}%` }}
              />

              <span className="mt-2 whitespace-nowrap text-[10px] text-slate-500">
                {formatMonth(item._id)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const BreakdownList = ({
  data = [],
  valueLabel = "Records"
}) => {
  const total = data.reduce(
    (sum, item) => sum + Number(item.count || 0),
    0
  );

  if (!data.length) return <EmptyState />;

  return (
    <div className="space-y-4">
      {data.map((item, index) => {
        const count = Number(item.count || 0);
        const percentage = total ? (count / total) * 100 : 0;

        return (
          <div key={`${item._id}-${index}`}>
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-sm font-medium text-slate-700">
                {readableLabel(item._id)}
              </span>

              <span className="whitespace-nowrap text-sm font-bold text-slate-900">
                {formatNumber(count)}
              </span>
            </div>

            <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#159447] transition-all"
                style={{ width: `${percentage}%` }}
              />
            </div>

            <p className="mt-1 text-right text-xs text-slate-400">
              {percentage.toFixed(1)}% · {valueLabel}
            </p>
          </div>
        );
      })}
    </div>
  );
};

const FinancialTable = ({
  data = [],
  type = "transaction"
}) => {
  if (!data.length) return <EmptyState />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th className="pb-3 pr-4 font-semibold">Category</th>
            <th className="pb-3 pr-4 font-semibold">Currency</th>
            <th className="pb-3 pr-4 text-right font-semibold">Count</th>
            <th className="pb-3 text-right font-semibold">Amount</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item, index) => {
            const category =
              type === "transaction"
                ? item._id?.transactionType
                : item._id?.status;

            return (
              <tr
                key={`${category}-${item._id?.currency}-${index}`}
                className="border-b border-slate-100 last:border-0"
              >
                <td className="py-4 pr-4 font-medium text-slate-700">
                  {readableLabel(category)}
                </td>

                <td className="py-4 pr-4 text-slate-600">
                  {item._id?.currency || "Unspecified"}
                </td>

                <td className="py-4 pr-4 text-right font-semibold text-slate-800">
                  {formatNumber(
                    type === "transaction"
                      ? item.transactionCount
                      : item.count
                  )}
                </td>

                <td className="py-4 text-right font-semibold text-slate-900">
                  {formatCurrency(
                    type === "transaction"
                      ? item.agreedValue
                      : item.amount,
                    item._id?.currency
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

const ProfessionalAccountTable = ({ data = [] }) => {
  if (!data.length) return <EmptyState />;

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th className="pb-3 pr-4">Account type</th>
            <th className="pb-3 pr-4">Approval status</th>
            <th className="pb-3 text-right">Accounts</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item, index) => (
            <tr
              key={`${item._id?.role}-${item._id?.professionalStatus}-${index}`}
              className="border-b border-slate-100 last:border-0"
            >
              <td className="py-4 pr-4 font-semibold text-slate-700">
                {readableLabel(item._id?.role)}
              </td>
              <td className="py-4 pr-4 text-slate-600">
                {readableLabel(item._id?.professionalStatus)}
              </td>
              <td className="py-4 text-right font-bold text-slate-900">
                {formatNumber(item.count)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const PerformanceTable = ({
  data = [],
  role = "Agent"
}) => {
  if (!data.length) {
    return (
      <EmptyState
        message={`No ${role.toLowerCase()} assignments found in this period.`}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[650px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th className="pb-3 pr-4">Name</th>
            <th className="pb-3 px-3 text-right">Total</th>
            <th className="pb-3 px-3 text-right">New</th>
            <th className="pb-3 px-3 text-right">Contacted</th>
            <th className="pb-3 px-3 text-right">In progress</th>
            <th className="pb-3 pl-3 text-right">Closed</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item) => (
            <tr
              key={item._id}
              className="border-b border-slate-100 last:border-0"
            >
              <td className="py-4 pr-4 font-semibold text-slate-800">
                {item.name || `Unnamed ${role.toLowerCase()}`}
              </td>
              <td className="px-3 py-4 text-right font-bold text-slate-900">
                {formatNumber(item.totalEnquiries)}
              </td>
              <td className="px-3 py-4 text-right text-slate-600">
                {formatNumber(item.new)}
              </td>
              <td className="px-3 py-4 text-right text-slate-600">
                {formatNumber(item.contacted)}
              </td>
              <td className="px-3 py-4 text-right text-slate-600">
                {formatNumber(item.inProgress)}
              </td>
              <td className="py-4 pl-3 text-right font-semibold text-[#159447]">
                {formatNumber(item.closed)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

const OutstandingBalanceTable = ({ data = [] }) => {
  if (!data.length) {
    return (
      <EmptyState message="No transaction balances found for this period." />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <th className="pb-3 pr-4">Transaction</th>
            <th className="pb-3 pr-4">Status</th>
            <th className="pb-3 pr-4">Currency</th>
            <th className="pb-3 px-3 text-right">Count</th>
            <th className="pb-3 px-3 text-right">Agreed</th>
            <th className="pb-3 px-3 text-right">Paid</th>
            <th className="pb-3 pl-3 text-right">Balance</th>
          </tr>
        </thead>

        <tbody>
          {data.map((item, index) => {
            const currency = item._id?.currency;

            return (
              <tr
                key={`${currency}-${item._id?.transactionType}-${item._id?.status}-${index}`}
                className="border-b border-slate-100 last:border-0"
              >
                <td className="py-4 pr-4 font-semibold text-slate-700">
                  {readableLabel(item._id?.transactionType)}
                </td>
                <td className="py-4 pr-4 text-slate-600">
                  {readableLabel(item._id?.status)}
                </td>
                <td className="py-4 pr-4 text-slate-600">
                  {currency || "Unspecified"}
                </td>
                <td className="px-3 py-4 text-right text-slate-700">
                  {formatNumber(item.transactionCount)}
                </td>
                <td className="px-3 py-4 text-right text-slate-700">
                  {formatCurrency(item.agreedValue, currency)}
                </td>
                <td className="px-3 py-4 text-right text-[#159447]">
                  {formatCurrency(item.verifiedPaid, currency)}
                </td>
                <td className={`py-4 pl-3 text-right font-bold ${
                  Number(item.outstandingBalance) < 0
                    ? "text-red-600"
                    : "text-slate-900"
                }`}>
                  {formatCurrency(item.outstandingBalance, currency)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default function AdminAnalytics() {
  const { token } = useAuth();
  const { error: showError } = useToast();

  const [filters, setFilters] = useState(getInitialDates);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(
    async (selectedFilters, isRefresh = false) => {
      if (!token) return;

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const response = await api.getAdminAnalytics(token, selectedFilters);

        if (!response?.success) {
          throw new Error(
            response?.message || "Unable to load analytics."
          );
        }

        setAnalytics(response);
      } catch (err) {
        showError(err.message || "Failed to load analytics.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [token, showError]
  );

  useEffect(() => {
    loadAnalytics(getInitialDates());
  }, [loadAnalytics]);

  const summary = analytics?.summary || {};
  const trends = analytics?.trends || {};
  const breakdowns = analytics?.breakdowns || {};
  const performance = analytics?.performance || {};
  const financials = analytics?.financials || {};

  const verifiedPaymentTotal = useMemo(
    () => financials.verifiedPaymentTotals || [],
    [financials.verifiedPaymentTotals]
  );

  const updateFilter = (field, value) => {
    setFilters((current) => ({
      ...current,
      [field]: value
    }));
  };

  const applyFilters = () => {
    if (!filters.startDate || !filters.endDate) {
      showError("Please select both dates.");
      return;
    }

    if (filters.startDate > filters.endDate) {
      showError("The start date cannot be after the end date.");
      return;
    }

    loadAnalytics(filters, true);
  };

  const resetFilters = () => {
    const defaults = getInitialDates();
    setFilters(defaults);
    loadAnalytics(defaults, true);
  };

  if (loading && !analytics) {
    return <DashboardSkeleton />;
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-7 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#159447]">
            <BarChart3 size={17} />
            INSIGHTS & REPORTING
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Analytics & Reporting
          </h1>

          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Monitor platform activity, enquiries, professional performance,
            estate operations, transactions and verified payments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadAnalytics(filters, true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            size={17}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh reports
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="text-[#1769AA]" size={19} />
          <h2 className="font-bold text-slate-900">Reporting period</h2>
        </div>

        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <label className="flex-1">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              Start date
            </span>
            <input
              type="date"
              value={filters.startDate}
              max={filters.endDate}
              onChange={(event) =>
                updateFilter("startDate", event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <label className="flex-1">
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
              End date
            </span>
            <input
              type="date"
              value={filters.endDate}
              min={filters.startDate}
              max={getInitialDates().endDate}
              onChange={(event) =>
                updateFilter("endDate", event.target.value)
              }
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={applyFilters}
              disabled={refreshing}
              className="rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
            >
              Apply filters
            </button>

            <button
              type="button"
              onClick={resetFilters}
              disabled={refreshing}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </div>
      </section>

      {refreshing && (
        <div className="flex items-center gap-2 text-sm text-[#1769AA]">
          <RefreshCw size={15} className="animate-spin" />
          Updating analytics...
        </div>
      )}

      {!analytics ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <div className="flex items-center gap-3 text-amber-800">
            <AlertCircle size={20} />
            <p className="text-sm font-medium">
              Analytics data could not be loaded. Refresh the page or try again.
            </p>
          </div>

          <button
            type="button"
            onClick={() => loadAnalytics(filters, true)}
            className="mt-4 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white"
          >
            Try again
          </button>
        </div>
      ) : (
        <>
          {/* Platform overview */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Activity className="text-[#159447]" size={19} />
              <h2 className="font-bold text-slate-900">Platform overview</h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="New members"
                value={summary.totalMembers}
                description="Registered members in this period"
                icon={Users}
                color="green"
              />

              <StatCard
                title="Estates"
                value={summary.totalEstates}
                description="Estate records created"
                icon={Building2}
                color="blue"
              />

              <StatCard
                title="Properties"
                value={summary.totalProperties}
                description="Property records created"
                icon={Building2}
                color="purple"
              />

              <StatCard
                title="Applications"
                value={summary.totalApplications}
                description="Applications received"
                icon={FileText}
                color="yellow"
              />

              <StatCard
                title="Transactions"
                value={summary.totalTransactions}
                description="Transactions initiated"
                icon={CreditCard}
                color="red"
              />

              <StatCard
                title="Enquiries"
                value={summary.totalEnquiries}
                description="Property and estate enquiries"
                icon={MessageSquare}
                color="blue"
              />

              <StatCard
                title="Professional accounts"
                value={summary.totalProfessionalAccounts}
                description="New agent and developer accounts"
                icon={BriefcaseBusiness}
                color="green"
              />
            </div>
          </section>

          {/* Monthly trends */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <TrendingUp className="text-[#1769AA]" size={19} />
              <h2 className="font-bold text-slate-900">Monthly activity</h2>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
              <SectionCard
                title="Member registrations"
                subtitle="New member registrations by month"
                icon={Users}
              >
                <MonthlyChart
                  data={trends.memberRegistrations}
                  color="bg-[#159447]"
                />
              </SectionCard>

              <SectionCard
                title="Application activity"
                subtitle="Applications received by month"
                icon={FileText}
              >
                <MonthlyChart
                  data={trends.applications}
                  color="bg-[#1769AA]"
                />
              </SectionCard>

              <SectionCard
                title="Enquiry activity"
                subtitle="Property and estate enquiries by month"
                icon={MessageSquare}
              >
                <MonthlyChart
                  data={trends.enquiries}
                  color="bg-purple-600"
                />
              </SectionCard>
            </div>
          </section>

          {/* Enquiries */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare className="text-[#159447]" size={19} />
              <h2 className="font-bold text-slate-900">Enquiry reporting</h2>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <SectionCard
                title="Enquiry status"
                subtitle="New, contacted, in-progress and closed enquiries"
                icon={MessageSquare}
              >
                <BreakdownList data={breakdowns.enquiryStatuses} />
              </SectionCard>

              <SectionCard
                title="Enquiry category"
                subtitle="Property enquiries compared with estate enquiries"
                icon={Building2}
              >
                <BreakdownList data={breakdowns.enquiryEntityTypes} />
              </SectionCard>
            </div>
          </section>

          {/* Professional accounts */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <UserCheck className="text-[#1769AA]" size={19} />
              <h2 className="font-bold text-slate-900">
                Professional account reporting
              </h2>
            </div>

            <SectionCard
              title="Agent and developer approvals"
              subtitle="Professional accounts registered during the selected period, grouped by account type and approval status"
              icon={BriefcaseBusiness}
            >
              <ProfessionalAccountTable
                data={breakdowns.professionalAccountStatuses}
              />
            </SectionCard>
          </section>

          {/* Agent and developer performance */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Activity className="text-[#159447]" size={19} />
              <h2 className="font-bold text-slate-900">
                Assignment performance
              </h2>
            </div>

            <div className="space-y-6">
              <SectionCard
                title="Agent performance"
                subtitle="Enquiries assigned to agents during the selected period, grouped by enquiry status"
                icon={UserCheck}
              >
                <PerformanceTable
                  data={performance.agents}
                  role="Agent"
                />

                <p className="mt-4 text-xs text-slate-500">
                  Enquiries without an assigned agent:{" "}
                  <strong className="text-slate-700">
                    {formatNumber(performance.unassignedAgentEnquiries)}
                  </strong>
                </p>
              </SectionCard>

              <SectionCard
                title="Developer performance"
                subtitle="Enquiries assigned to developers during the selected period, grouped by enquiry status"
                icon={Building2}
              >
                <PerformanceTable
                  data={performance.developers}
                  role="Developer"
                />

                <p className="mt-4 text-xs text-slate-500">
                  Enquiries without an assigned developer:{" "}
                  <strong className="text-slate-700">
                    {formatNumber(performance.unassignedDeveloperEnquiries)}
                  </strong>
                </p>
              </SectionCard>
            </div>
          </section>

          {/* Operational breakdowns */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <PieChart className="text-[#1769AA]" size={19} />
              <h2 className="font-bold text-slate-900">
                Operational breakdowns
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
              <SectionCard
                title="Application statuses"
                subtitle="Distribution of application decisions and progress"
                icon={FileText}
              >
                <BreakdownList data={breakdowns.applicationStatuses} />
              </SectionCard>

              <SectionCard
                title="Estate publication"
                subtitle="Draft, published and archived estates created in this period"
                icon={Building2}
              >
                <BreakdownList
                  data={breakdowns.estatePublicationStatuses}
                />
              </SectionCard>

              <SectionCard
                title="Estate development"
                subtitle="Construction and development status"
                icon={Building2}
              >
                <BreakdownList
                  data={breakdowns.estateDevelopmentStatuses}
                />
              </SectionCard>

              <SectionCard
                title="Property listing status"
                subtitle="Listing status of properties created in this period"
                icon={Building2}
              >
                <BreakdownList data={breakdowns.propertyStatuses} />
              </SectionCard>

              <SectionCard
                title="Property verification"
                subtitle="Verification and review progress"
                icon={CheckCircle2}
              >
                <BreakdownList
                  data={breakdowns.propertyVerificationStatuses}
                />
              </SectionCard>

              <SectionCard
                title="Transaction types"
                subtitle="Purchase, rent and lease transactions"
                icon={CreditCard}
              >
                <BreakdownList data={breakdowns.transactionTypes} />
              </SectionCard>

              <SectionCard
                title="Transaction statuses"
                subtitle="Transaction workflow distribution"
                icon={CreditCard}
              >
                <BreakdownList data={breakdowns.transactionStatuses} />
              </SectionCard>
            </div>
          </section>

          {/* Financial reporting */}
          <section>
            <div className="mb-4 flex items-center gap-2">
              <Wallet className="text-[#159447]" size={20} />
              <h2 className="font-bold text-slate-900">
                Financial reporting
              </h2>
            </div>

            <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
              <SectionCard
                title="Agreed transaction values"
                subtitle="Agreed amounts grouped by transaction type and currency"
                icon={CreditCard}
              >
                <FinancialTable
                  data={financials.transactionValues}
                  type="transaction"
                />

                <p className="mt-4 text-xs text-slate-500">
                  These figures represent agreed transaction values, not
                  money received.
                </p>
              </SectionCard>

              <SectionCard
                title="Payment submissions"
                subtitle="Submitted payment amounts grouped by status and currency"
                icon={Wallet}
              >
                <FinancialTable
                  data={financials.paymentStatuses}
                  type="payment"
                />
              </SectionCard>
            </div>

            <div className="mb-6">
              <SectionCard
                title="Outstanding transaction balances"
                subtitle="Agreed transaction amounts less all verified payments recorded against those transactions"
                icon={AlertCircle}
              >
                <OutstandingBalanceTable
                  data={financials.outstandingBalances}
                />

                <p className="mt-4 text-xs text-slate-500">
                  Balances are grouped by transaction status and currency.
                  Negative balances indicate verified payments exceeding the
                  agreed amount. Cancelled and disputed transactions are
                  shown separately rather than silently excluded.
                </p>
              </SectionCard>
            </div>

            <SectionCard
              title="Verified payment totals"
              subtitle="Payments approved by an administrator during the selected reporting period, grouped by currency"
              icon={CheckCircle2}
            >
              {verifiedPaymentTotal.length ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {verifiedPaymentTotal.map((item, index) => (
                    <div
                      key={`${item._id}-${index}`}
                      className="rounded-xl border border-green-100 bg-green-50/70 p-5"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wide text-green-800">
                          {item._id || "Unspecified currency"}
                        </span>
                        <CheckCircle2
                          size={20}
                          className="text-[#159447]"
                        />
                      </div>

                      <p className="text-2xl font-bold text-slate-900">
                        {formatCurrency(item.verifiedAmount, item._id)}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        {formatNumber(item.verifiedPaymentCount)} verified
                        payment(s)
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <EmptyState message="No payments were verified during this reporting period." />
              )}
            </SectionCard>
          </section>

          {/* Report metadata */}
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <span>
              Reporting period:{" "}
              {analytics.range?.startDate
                ? new Date(analytics.range.startDate).toLocaleDateString("en-NG")
                : filters.startDate}
              {" – "}
              {analytics.range?.endDate
                ? new Date(analytics.range.endDate).toLocaleDateString("en-NG")
                : filters.endDate}
            </span>

            <span>AMANAH ESTATES · Administrative analytics</span>
          </div>
        </>
      )}
    </main>
  );
}

// import { useCallback, useEffect, useMemo, useState } from "react";
// import {
//   Activity,
//   Building2,
//   Users,
//   FileText,
//   CreditCard,
//   RefreshCw,
//   CalendarDays,
//   TrendingUp,
//   Wallet,
//   CheckCircle2,
//   AlertCircle,
//   BarChart3,
//   PieChart
// } from "lucide-react";

// import { useAuth } from "../../context/AuthContext";
// import { useToast } from "../../context/ToastContext";
// import { api } from "../../services/api.js";
// import { DashboardSkeleton } from "../../components/ui/LoadingState";

// const getInitialDates = () => {
//   const today = new Date();
//   const start = new Date(today.getFullYear(), today.getMonth() - 11, 1);

//   const formatDate = (date) => {
//     const year = date.getFullYear();
//     const month = String(date.getMonth() + 1).padStart(2, "0");
//     const day = String(date.getDate()).padStart(2, "0");
//     return `${year}-${month}-${day}`;
//   };

//   return {
//     startDate: formatDate(start),
//     endDate: formatDate(today)
//   };
// };

// const formatNumber = (value) =>
//   new Intl.NumberFormat("en-NG").format(Number(value || 0));

// const formatCurrency = (amount, currency) => {
//   const value = Number(amount || 0);

//   try {
//     return new Intl.NumberFormat("en-NG", {
//       style: "currency",
//       currency: currency || "NGN",
//       maximumFractionDigits: 2
//     }).format(value);
//   } catch {
//     return `${currency || ""} ${formatNumber(value)}`;
//   }
// };

// const formatMonth = (value) => {
//   if (!value) return "Unknown";

//   const [year, month] = value.split("-");

//   return new Date(Number(year), Number(month) - 1, 1)
//     .toLocaleDateString("en-NG", {
//       month: "short",
//       year: "2-digit"
//     });
// };

// const readableLabel = (value) => {
//   if (!value) return "Not specified";

//   return String(value)
//     .replaceAll("_", " ")
//     .replace(/\b\w/g, (letter) => letter.toUpperCase());
// };

// const StatCard = ({ title, value, description, icon: Icon, color }) => {
//   const colors = {
//     green: "bg-green-50 text-[#159447]",
//     blue: "bg-blue-50 text-[#1769AA]",
//     yellow: "bg-yellow-50 text-[#a77b00]",
//     red: "bg-red-50 text-[#D93636]",
//     purple: "bg-purple-50 text-purple-700"
//   };

//   return (
//     <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
//       <div className="flex items-start justify-between gap-3">
//         <div>
//           <p className="text-sm font-medium text-slate-500">{title}</p>
//           <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900">
//             {formatNumber(value)}
//           </p>
//           <p className="mt-2 text-xs text-slate-500">{description}</p>
//         </div>

//         <div className={`rounded-xl p-3 ${colors[color] || colors.green}`}>
//           <Icon size={23} />
//         </div>
//       </div>
//     </div>
//   );
// };

// const SectionCard = ({ title, subtitle, icon: Icon, children }) => (
//   <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
//     <div className="mb-6 flex items-start gap-3">
//       <div className="rounded-xl bg-blue-50 p-2.5 text-[#1769AA]">
//         <Icon size={20} />
//       </div>

//       <div>
//         <h2 className="font-bold text-slate-900">{title}</h2>
//         {subtitle && (
//           <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
//         )}
//       </div>
//     </div>

//     {children}
//   </section>
// );

// const EmptyState = ({ message = "No records found for this date range." }) => (
//   <div className="rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
//     <BarChart3 className="mx-auto mb-3 text-slate-300" size={30} />
//     <p className="text-sm text-slate-500">{message}</p>
//   </div>
// );

// const MonthlyChart = ({ data = [], color = "bg-[#1769AA]" }) => {
//   const maximum = Math.max(...data.map((item) => Number(item.count || 0)), 1);

//   if (!data.length) return <EmptyState />;

//   return (
//     <div className="space-y-4">
//       <div className="flex h-56 items-end gap-2 overflow-x-auto border-b border-slate-100 pb-2 sm:gap-3">
//         {data.map((item, index) => {
//           const count = Number(item.count || 0);
//           const height = Math.max((count / maximum) * 100, 3);

//           return (
//             <div
//               key={`${item._id}-${index}`}
//               className="group flex h-full min-w-8 flex-1 flex-col items-center justify-end"
//               title={`${formatMonth(item._id)}: ${formatNumber(count)}`}
//             >
//               <span className="mb-2 text-[10px] font-semibold text-slate-500">
//                 {formatNumber(count)}
//               </span>

//               <div
//                 className={`w-full max-w-12 rounded-t-md transition-all ${color}`}
//                 style={{ height: `${height}%` }}
//               />

//               <span className="mt-2 whitespace-nowrap text-[10px] text-slate-500">
//                 {formatMonth(item._id)}
//               </span>
//             </div>
//           );
//         })}
//       </div>
//     </div>
//   );
// };

// const BreakdownList = ({ data = [], valueLabel = "Records" }) => {
//   const total = data.reduce(
//     (sum, item) => sum + Number(item.count || 0),
//     0
//   );

//   if (!data.length) return <EmptyState />;

//   return (
//     <div className="space-y-4">
//       {data.map((item, index) => {
//         const count = Number(item.count || 0);
//         const percentage = total ? (count / total) * 100 : 0;

//         return (
//           <div key={`${item._id}-${index}`}>
//             <div className="mb-2 flex items-center justify-between gap-3">
//               <span className="text-sm font-medium text-slate-700">
//                 {readableLabel(item._id)}
//               </span>

//               <span className="whitespace-nowrap text-sm font-bold text-slate-900">
//                 {formatNumber(count)}
//               </span>
//             </div>

//             <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
//               <div
//                 className="h-full rounded-full bg-[#159447] transition-all"
//                 style={{ width: `${percentage}%` }}
//               />
//             </div>

//             <p className="mt-1 text-right text-xs text-slate-400">
//               {percentage.toFixed(1)}% · {valueLabel}
//             </p>
//           </div>
//         );
//       })}
//     </div>
//   );
// };

// const FinancialTable = ({ data = [], type = "transaction" }) => {
//   if (!data.length) return <EmptyState />;

//   return (
//     <div className="overflow-x-auto">
//       <table className="w-full min-w-[480px] text-left text-sm">
//         <thead>
//           <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
//             <th className="pb-3 pr-4 font-semibold">Category</th>
//             <th className="pb-3 pr-4 font-semibold">Currency</th>
//             <th className="pb-3 pr-4 text-right font-semibold">Count</th>
//             <th className="pb-3 text-right font-semibold">Amount</th>
//           </tr>
//         </thead>

//         <tbody>
//           {data.map((item, index) => {
//             const category =
//               type === "transaction"
//                 ? item._id?.transactionType
//                 : item._id?.status;

//             return (
//               <tr
//                 key={`${category}-${item._id?.currency}-${index}`}
//                 className="border-b border-slate-100 last:border-0"
//               >
//                 <td className="py-4 pr-4 font-medium text-slate-700">
//                   {readableLabel(category)}
//                 </td>

//                 <td className="py-4 pr-4 text-slate-600">
//                   {item._id?.currency || "Unspecified"}
//                 </td>

//                 <td className="py-4 pr-4 text-right font-semibold text-slate-800">
//                   {formatNumber(
//                     type === "transaction"
//                       ? item.transactionCount
//                       : item.count
//                   )}
//                 </td>

//                 <td className="py-4 text-right font-semibold text-slate-900">
//                   {formatCurrency(
//                     type === "transaction"
//                       ? item.agreedValue
//                       : item.amount,
//                     item._id?.currency
//                   )}
//                 </td>
//               </tr>
//             );
//           })}
//         </tbody>
//       </table>
//     </div>
//   );
// };

// export default function AdminAnalytics() {
//   const { token } = useAuth();
//   const { error: showError } = useToast();

//   const [filters, setFilters] = useState(getInitialDates);
//   const [analytics, setAnalytics] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [refreshing, setRefreshing] = useState(false);

//   const loadAnalytics = useCallback(
//     async (selectedFilters , isRefresh = false) => {
//       if (!token) return;

//       if (isRefresh) {
//         setRefreshing(true);
//       } else {
//         setLoading(true);
//       }

//       try {
//         const response = await api.getAdminAnalytics(token, selectedFilters);

//         if (!response?.success) {
//           throw new Error(response?.message || "Unable to load analytics.");
//         }

//         setAnalytics(response);
//       } catch (err) {
//         showError(err.message || "Failed to load analytics.");
//       } finally {
//         setLoading(false);
//         setRefreshing(false);
//       }
//     },
//     [token, showError]
//   );

//   useEffect(() => {
//   loadAnalytics(getInitialDates());
// }, [loadAnalytics]);

//   const summary = analytics?.summary || {};
//   const trends = analytics?.trends || {};
//   const breakdowns = analytics?.breakdowns || {};
//   const financials = analytics?.financials || {};

//   const verifiedPaymentTotal = useMemo(
//     () => financials.verifiedPaymentTotals || [],
//     [financials.verifiedPaymentTotals]
//   );

//   const updateFilter = (field, value) => {
//     setFilters((current) => ({
//       ...current,
//       [field]: value
//     }));
//   };

//   const applyFilters = () => {
//     if (!filters.startDate || !filters.endDate) {
//       showError("Please select both dates.");
//       return;
//     }

//     if (filters.startDate > filters.endDate) {
//       showError("The start date cannot be after the end date.");
//       return;
//     }

//     loadAnalytics(filters, true);
//   };

//   const resetFilters = () => {
//     const defaults = getInitialDates();
//     setFilters(defaults);
//     loadAnalytics(defaults, true);
//   };

//   if (loading && !analytics) {
//     return <DashboardSkeleton />;
//   }

//   return (
//     <main className="mx-auto w-full max-w-[1500px] space-y-7 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
//       {/* Page heading */}
//       <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
//         <div>
//           <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#159447]">
//             <BarChart3 size={17} />
//             INSIGHTS & REPORTING
//           </div>

//           <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
//             Analytics & Reporting
//           </h1>

//           <p className="mt-2 max-w-2xl text-sm text-slate-500">
//             Monitor platform activity, estate performance, applications,
//             transactions and verified payments.
//           </p>
//         </div>

//         <button
//           type="button"
//           onClick={() => loadAnalytics(filters, true)}
//           disabled={refreshing}
//           className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
//         >
//           <RefreshCw
//             size={17}
//             className={refreshing ? "animate-spin" : ""}
//           />
//           Refresh reports
//         </button>
//       </div>

//       {/* Date filters */}
//       <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
//         <div className="mb-4 flex items-center gap-2">
//           <CalendarDays className="text-[#1769AA]" size={19} />
//           <h2 className="font-bold text-slate-900">Reporting period</h2>
//         </div>

//         <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
//           <label className="flex-1">
//             <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
//               Start date
//             </span>
//             <input
//               type="date"
//               value={filters.startDate}
//               max={filters.endDate}
//               onChange={(event) =>
//                 updateFilter("startDate", event.target.value)
//               }
//               className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
//             />
//           </label>

//           <label className="flex-1">
//             <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
//               End date
//             </span>
//             <input
//               type="date"
//               value={filters.endDate}
//               min={filters.startDate}
//               max={getInitialDates().endDate}
//               onChange={(event) =>
//                 updateFilter("endDate", event.target.value)
//               }
//               className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
//             />
//           </label>

//           <div className="flex flex-wrap gap-2">
//             <button
//               type="button"
//               onClick={applyFilters}
//               disabled={refreshing}
//               className="rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
//             >
//               Apply filters
//             </button>

//             <button
//               type="button"
//               onClick={resetFilters}
//               disabled={refreshing}
//               className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
//             >
//               Reset
//             </button>
//           </div>
//         </div>
//       </section>

//       {refreshing && (
//         <div className="flex items-center gap-2 text-sm text-[#1769AA]">
//           <RefreshCw size={15} className="animate-spin" />
//           Updating analytics...
//         </div>
//       )}

//       {!analytics ? (
//         <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
//           <div className="flex items-center gap-3 text-amber-800">
//             <AlertCircle size={20} />
//             <p className="text-sm font-medium">
//               Analytics data could not be loaded. Refresh the page or try again.
//             </p>
//           </div>
//           <button
//             type="button"
//             onClick={() => loadAnalytics(filters, true)}
//             className="mt-4 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white"
//           >
//             Try again
//           </button>
//         </div>
//       ) : (
//         <>
//           {/* Summary cards */}
//           <section>
//             <div className="mb-4 flex items-center gap-2">
//               <Activity className="text-[#159447]" size={19} />
//               <h2 className="font-bold text-slate-900">Platform overview</h2>
//             </div>

//             <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
//               <StatCard
//                 title="New members"
//                 value={summary.totalMembers}
//                 description="Registered members in this period"
//                 icon={Users}
//                 color="green"
//               />

//               <StatCard
//                 title="Estates"
//                 value={summary.totalEstates}
//                 description="Estate records created"
//                 icon={Building2}
//                 color="blue"
//               />

//               <StatCard
//                 title="Properties"
//                 value={summary.totalProperties}
//                 description="Property records created"
//                 icon={Building2}
//                 color="purple"
//               />

//               <StatCard
//                 title="Applications"
//                 value={summary.totalApplications}
//                 description="Applications received"
//                 icon={FileText}
//                 color="yellow"
//               />

//               <StatCard
//                 title="Transactions"
//                 value={summary.totalTransactions}
//                 description="Transactions initiated"
//                 icon={CreditCard}
//                 color="red"
//               />
//             </div>
//           </section>

//           {/* Monthly trends */}
//           <section className="grid grid-cols-1 gap-6 xl:grid-cols-2">
//             <SectionCard
//               title="Member registrations"
//               subtitle="New member registrations by month"
//               icon={Users}
//             >
//               <MonthlyChart
//                 data={trends.memberRegistrations}
//                 color="bg-[#159447]"
//               />
//             </SectionCard>

//             <SectionCard
//               title="Application activity"
//               subtitle="Applications received by month"
//               icon={TrendingUp}
//             >
//               <MonthlyChart
//                 data={trends.applications}
//                 color="bg-[#1769AA]"
//               />
//             </SectionCard>
//           </section>

//           {/* Operational breakdowns */}
//           <section>
//             <div className="mb-4 flex items-center gap-2">
//               <PieChart className="text-[#1769AA]" size={19} />
//               <h2 className="font-bold text-slate-900">
//                 Operational breakdowns
//               </h2>
//             </div>

//             <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
//               <SectionCard
//                 title="Application statuses"
//                 subtitle="Distribution of application decisions and progress"
//                 icon={FileText}
//               >
//                 <BreakdownList data={breakdowns.applicationStatuses} />
//               </SectionCard>

//               <SectionCard
//                 title="Estate publication"
//                 subtitle="Draft, published and archived estates"
//                 icon={Building2}
//               >
//                 <BreakdownList
//                   data={breakdowns.estatePublicationStatuses}
//                 />
//               </SectionCard>

//               <SectionCard
//                 title="Estate development"
//                 subtitle="Construction and development status"
//                 icon={Building2}
//               >
//                 <BreakdownList
//                   data={breakdowns.estateDevelopmentStatuses}
//                 />
//               </SectionCard>

//               <SectionCard
//                 title="Property listing status"
//                 subtitle="Current listing distribution"
//                 icon={Building2}
//               >
//                 <BreakdownList data={breakdowns.propertyStatuses} />
//               </SectionCard>

//               <SectionCard
//                 title="Property verification"
//                 subtitle="Verification and review progress"
//                 icon={CheckCircle2}
//               >
//                 <BreakdownList
//                   data={breakdowns.propertyVerificationStatuses}
//                 />
//               </SectionCard>

//               <SectionCard
//                 title="Transaction statuses"
//                 subtitle="Transaction workflow distribution"
//                 icon={CreditCard}
//               >
//                 <BreakdownList data={breakdowns.transactionStatuses} />
//               </SectionCard>
//             </div>
//           </section>

//           {/* Financial reporting */}
//           <section>
//             <div className="mb-4 flex items-center gap-2">
//               <Wallet className="text-[#159447]" size={20} />
//               <h2 className="font-bold text-slate-900">
//                 Financial reporting
//               </h2>
//             </div>

//             <div className="mb-6 grid grid-cols-1 gap-6 xl:grid-cols-2">
//               <SectionCard
//                 title="Agreed transaction values"
//                 subtitle="Agreed amounts grouped by transaction type and currency"
//                 icon={CreditCard}
//               >
//                 <FinancialTable
//                   data={financials.transactionValues}
//                   type="transaction"
//                 />
//                 <p className="mt-4 text-xs text-slate-500">
//                   These figures represent agreed transaction values, not
//                   money received.
//                 </p>
//               </SectionCard>

//               <SectionCard
//                 title="Payment submissions"
//                 subtitle="Submitted payment amounts grouped by status and currency"
//                 icon={Wallet}
//               >
//                 <FinancialTable
//                   data={financials.paymentStatuses}
//                   type="payment"
//                 />
//               </SectionCard>
//             </div>

//             <SectionCard
//               title="Verified payment totals"
//               subtitle="Only payments approved by an administrator, grouped by currency"
//               icon={CheckCircle2}
//             >
//               {verifiedPaymentTotal.length ? (
//                 <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
//                   {verifiedPaymentTotal.map((item, index) => (
//                     <div
//                       key={`${item._id}-${index}`}
//                       className="rounded-xl border border-green-100 bg-green-50/70 p-5"
//                     >
//                       <div className="mb-3 flex items-center justify-between gap-2">
//                         <span className="text-xs font-bold uppercase tracking-wide text-green-800">
//                           {item._id || "Unspecified currency"}
//                         </span>
//                         <CheckCircle2
//                           size={20}
//                           className="text-[#159447]"
//                         />
//                       </div>

//                       <p className="text-2xl font-bold text-slate-900">
//                         {formatCurrency(item.verifiedAmount, item._id)}
//                       </p>

//                       <p className="mt-2 text-sm text-slate-600">
//                         {formatNumber(item.verifiedPaymentCount)} verified
//                         payment(s)
//                       </p>
//                     </div>
//                   ))}
//                 </div>
//               ) : (
//                 <EmptyState message="No payments were verified during this reporting period." />
//               )}
//             </SectionCard>
//           </section>

//           {/* Report metadata */}
//           <div className="flex flex-col gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
//             <span>
//               Reporting period: {analytics.range?.startDate
//                 ? new Date(analytics.range.startDate).toLocaleDateString("en-NG")
//                 : filters.startDate}
//               {" – "}
//               {analytics.range?.endDate
//                 ? new Date(analytics.range.endDate).toLocaleDateString("en-NG")
//                 : filters.endDate}
//             </span>

//             <span>AMANAH ESTATES · Administrative analytics</span>
//           </div>
//         </>
//       )}
//     </main>
//   );
// }
