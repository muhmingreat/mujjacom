

import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Building2,
  SlidersHorizontal,
  Eye,
  Archive,
  RotateCcw,
  EyeOff,
  Globe,
  AlertCircle,
  UserRound,
  UserPlus,
  UserMinus,
} from "lucide-react";

import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { TableSkeleton } from "../../components/ui/LoadingState.jsx";

const initialFilters = {
  search: "",
  propertyType: "",
  transactionType: "",
  status: "",
  verificationStatus: "",
  sort: "newest",
};

const emptyPagination = {
  total: 0,
  page: 1,
  limit: 12,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

function StatusBadge({ value }) {
  const styles = {
    published: "bg-green-100 text-green-700",
    draft: "bg-slate-100 text-slate-700",
    reserved: "bg-blue-100 text-blue-700",
    sold: "bg-purple-100 text-purple-700",
    leased: "bg-indigo-100 text-indigo-700",
    rented: "bg-indigo-100 text-indigo-700",
    archived: "bg-slate-200 text-slate-600",
    verified: "bg-green-100 text-green-700",
    pending_review: "bg-amber-100 text-amber-800",
    under_review: "bg-blue-100 text-blue-700",
    rejected: "bg-red-100 text-red-700",
    not_submitted: "bg-slate-100 text-slate-600",
  };

  const label = (value || "unknown").replaceAll("_", " ");

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[value] || "bg-slate-100 text-slate-600"
      }`}
    >
      {label}
    </span>
  );
}

function formatPrice(price, currency = "NGN") {
  if (price === undefined || price === null || price === "") {
    return "Price unavailable";
  }

  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(price);
  } catch {
    return `${currency} ${Number(price).toLocaleString("en-NG")}`;
  }
}

function formatPriceFrequency(property) {
  if (!["rent", "lease"].includes(property.transactionType)) {
    return "";
  }

  const labels = {
    one_time: "one-time",
    monthly: "per month",
    quarterly: "per quarter",
    biannually: "every six months",
    annually: "per year",
  };

  return labels[property.priceFrequency] || "";
}

function getPersonName(person) {
  if (!person) return "Unknown professional";

  return (
    [person.firstName, person.lastName].filter(Boolean).join(" ") ||
    person.email ||
    "Unnamed professional"
  );
}

function getActionConfirmation(action, title) {
  const messages = {
    archive: `Archive "${title}"? It will no longer appear as an active listing.`,
    restore: `Restore "${title}" to Draft? It will not be published automatically.`,
    unpublish: `Unpublish "${title}"? It will be moved back to Draft.`,
    republish: `Republish "${title}"? It will become publicly available again.`,
  };

  return messages[action];
}

export default function AdminProperties() {
  const { token } = useAuth();
  const { success, error } = useToast();

  const [properties, setProperties] = useState([]);
  const [agents, setAgents] = useState([]);
  const [selectedAgents, setSelectedAgents] = useState({});
  const [assignmentLoading, setAssignmentLoading] = useState({});

  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [pagination, setPagination] = useState(emptyPagination);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [processing, setProcessing] = useState({});

  const fetchProperties = useCallback(
    async (page = 1) => {
      if (!token) {
        setLoading(false);
        setLoadError("Your admin session is unavailable. Please sign in again.");
        return;
      }

      try {
        setLoading(true);
        setLoadError("");

        const response = await api.getAllAdminProperties(
          {
            ...appliedFilters,
            page,
            limit: 12,
          },
          token,
        );

        setProperties(
          Array.isArray(response.data) ? response.data : [],
        );
        setPagination(response.pagination || emptyPagination);
      } catch (err) {
        setLoadError(err.message || "Unable to load properties.");
      } finally {
        setLoading(false);
      }
    },
    [token, appliedFilters],
  );

  useEffect(() => {
    fetchProperties(1);
  }, [fetchProperties]);

  // Only approved and active agents can receive property assignments.
  useEffect(() => {
    let cancelled = false;

    async function fetchAgents() {
      if (!token) return;

      try {
        const response = await api.getAllAdminMembers(
          {
            role: "agent",
            professionalStatus: "approved",
            status: "active",
            limit: 100,
          },
          token,
        );

        if (!cancelled) {
          setAgents(Array.isArray(response.data) ? response.data : []);
        }
      } catch (err) {
        if (!cancelled) {
          error(err.message || "Unable to load approved agents.");
        }
      }
    }

    fetchAgents();

    return () => {
      cancelled = true;
    };
  }, [token]);

  function handleFilterChange(event) {
    const { name, value } = event.target;

    setFilters((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleSearch(event) {
    event.preventDefault();
    setAppliedFilters({ ...filters });
  }

  function clearFilters() {
    setFilters(initialFilters);
    setAppliedFilters(initialFilters);
  }

  async function handlePropertyAction(property, action) {
    const confirmation = getActionConfirmation(action, property.title);

    if (!window.confirm(confirmation)) return;

    const propertyId = property._id;

    setProcessing((current) => ({
      ...current,
      [propertyId]: action,
    }));

    try {
      const actionMethods = {
        archive: api.archiveProperty,
        restore: api.restoreArchivedProperty,
        unpublish: api.unpublishProperty,
        republish: api.republishProperty,
      };

      const response = await actionMethods[action](propertyId, token);

      success(response.message || "Property updated successfully.");

      await fetchProperties(pagination.page || 1);
    } catch (err) {
      error(err.message || "Unable to update this property.");
    } finally {
      setProcessing((current) => {
        const updated = { ...current };
        delete updated[propertyId];
        return updated;
      });
    }
  }

  async function handleAgentAssignment(property) {
    const agentId = selectedAgents[property._id];

    if (!agentId) {
      error("Select an approved agent first.");
      return;
    }

    try {
      setAssignmentLoading((current) => ({
        ...current,
        [property._id]: true,
      }));

      await api.assignPropertyAgent(property._id, agentId, token);

      success(`Agent assigned to "${property.title}" successfully.`);

      setSelectedAgents((current) => {
        const next = { ...current };
        delete next[property._id];
        return next;
      });

      await fetchProperties(pagination.page || 1);
    } catch (err) {
      error(err.message || "Unable to assign this agent.");
    } finally {
      setAssignmentLoading((current) => ({
        ...current,
        [property._id]: false,
      }));
    }
  }

  async function handleAgentRevocation(property) {
    if (
      !window.confirm(
        `Revoke the current agent assignment for "${property.title}"?`,
      )
    ) {
      return;
    }

    try {
      setAssignmentLoading((current) => ({
        ...current,
        [property._id]: true,
      }));

      await api.revokePropertyAgent(property._id, token);

      success("Agent assignment revoked successfully.");

      await fetchProperties(pagination.page || 1);
    } catch (err) {
      error(err.message || "Unable to revoke this agent assignment.");
    } finally {
      setAssignmentLoading((current) => ({
        ...current,
        [property._id]: false,
      }));
    }
  }

  function renderActions(property) {
    const currentAction = processing[property._id];
    const isAssignmentLoading = Boolean(assignmentLoading[property._id]);

    const protectedStatus = [
      "reserved",
      "sold",
      "leased",
      "rented",
    ].includes(property.status);

    const assignedAgent = property.activeAssignment?.agent;

    return (
      <div className="flex min-w-[230px] max-w-[340px] flex-wrap items-center gap-2">
        <Link
          to={`/admin/property-reviews/${property._id}?from=properties`}
          title="View property details"
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50"
        >
          <Eye size={15} />
          View
        </Link>

        {property.status === "published" && (
          <>
            <button
              type="button"
              onClick={() => handlePropertyAction(property, "unpublish")}
              disabled={Boolean(currentAction)}
              title="Move this property back to Draft"
              className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 px-3 py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-50 disabled:opacity-50"
            >
              <EyeOff size={15} />
              {currentAction === "unpublish" ? "Working..." : "Unpublish"}
            </button>

            <button
              type="button"
              onClick={() => handlePropertyAction(property, "archive")}
              disabled={Boolean(currentAction) || protectedStatus}
              title={
                protectedStatus
                  ? "Transaction-related statuses cannot be archived."
                  : "Archive property"
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Archive size={15} />
              {currentAction === "archive" ? "Working..." : "Archive"}
            </button>
          </>
        )}

        {property.status === "draft" && (
          <>
            {property.verificationStatus === "verified" && (
              <button
                type="button"
                onClick={() => handlePropertyAction(property, "republish")}
                disabled={Boolean(currentAction)}
                title="Publish this verified property"
                className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-50 disabled:opacity-50"
              >
                <Globe size={15} />
                {currentAction === "republish" ? "Working..." : "Republish"}
              </button>
            )}

            <button
              type="button"
              onClick={() => handlePropertyAction(property, "archive")}
              disabled={Boolean(currentAction)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <Archive size={15} />
              {currentAction === "archive" ? "Working..." : "Archive"}
            </button>
          </>
        )}

        {property.status === "archived" && (
          <button
            type="button"
            onClick={() => handlePropertyAction(property, "restore")}
            disabled={Boolean(currentAction)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-50 disabled:opacity-50"
          >
            <RotateCcw size={15} />
            {currentAction === "restore" ? "Working..." : "Restore"}
          </button>
        )}

        {protectedStatus && (
          <span className="text-xs text-slate-400">
            Transaction protected
          </span>
        )}

        <div className="my-1 w-full border-t border-slate-100 pt-3">
          {assignedAgent ? (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <UserRound size={16} className="shrink-0 text-green-700" />
                <span className="text-xs font-semibold text-slate-800">
                  {getPersonName(assignedAgent)}
                </span>
              </div>

              <p className="break-all text-xs text-slate-500">
                {assignedAgent.email || "No email available"}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700">
                  Agent assigned
                </span>

                <button
                  type="button"
                  onClick={() => handleAgentRevocation(property)}
                  disabled={isAssignmentLoading}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
                >
                  <UserMinus size={13} />
                  {isAssignmentLoading ? "Revoking..." : "Revoke"}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <select
                aria-label={`Select agent for ${property.title}`}
                value={selectedAgents[property._id] || ""}
                onChange={(event) =>
                  setSelectedAgents((current) => ({
                    ...current,
                    [property._id]: event.target.value,
                  }))
                }
                disabled={isAssignmentLoading || agents.length === 0}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#1769AA] disabled:bg-slate-100"
              >
                <option value="">
                  {agents.length
                    ? "Select approved agent"
                    : "No approved agents"}
                </option>

                {agents.map((agent) => (
                  <option key={agent._id} value={agent._id}>
                    {getPersonName(agent)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => handleAgentAssignment(property)}
                disabled={
                  isAssignmentLoading || !selectedAgents[property._id]
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-green-50 px-3 py-2 text-xs font-semibold text-green-700 transition hover:bg-green-100 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <UserPlus size={14} />
                {isAssignmentLoading ? "Assigning..." : "Assign agent"}
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-[#159447]">
            Administration
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            All Properties
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage property listings, monitor verification, and assign approved
            agents.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchProperties(pagination.page || 1)}
          disabled={loading}
          className={`${buttonClass} border border-slate-200 bg-white text-slate-700 hover:bg-slate-50`}
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Total properties</p>
            <Building2 className="text-[#159447]" size={21} />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {(pagination.total || 0).toLocaleString()}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm text-slate-500">Current page</p>
            <SlidersHorizontal className="text-[#1769AA]" size={21} />
          </div>
          <p className="mt-2 text-3xl font-bold text-slate-900">
            {pagination.totalPages
              ? `${pagination.page} / ${pagination.totalPages}`
              : "0"}
          </p>
        </div>
      </div>

      {loadError && (
        <div className="flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span className="flex-1">{loadError}</span>
          <button
            type="button"
            onClick={() => fetchProperties(pagination.page || 1)}
            className="font-semibold underline"
          >
            Retry
          </button>
        </div>
      )}

      <form
        onSubmit={handleSearch}
        className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
      >
        <div className="mb-4 flex items-center gap-2">
          <SlidersHorizontal size={18} className="text-[#159447]" />
          <h2 className="font-semibold text-slate-900">Search and filters</h2>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative sm:col-span-2 lg:col-span-3">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              name="search"
              value={filters.search}
              onChange={handleFilterChange}
              placeholder="Search title, location, city or state..."
              className="w-full rounded-xl border border-slate-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[#159447] focus:ring-2 focus:ring-green-100"
            />
          </div>

          <select
            name="propertyType"
            value={filters.propertyType}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#159447]"
          >
            <option value="">All property types</option>
            <option value="land">Land</option>
            <option value="house">House</option>
            <option value="apartment">Apartment</option>
            <option value="commercial">Commercial</option>
            <option value="other">Other</option>
          </select>

          <select
            name="transactionType"
            value={filters.transactionType}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#159447]"
          >
            <option value="">All transaction types</option>
            <option value="sale">Sale</option>
            <option value="lease">Lease</option>
            <option value="rent">Rent</option>
          </select>

          <select
            name="status"
            value={filters.status}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#159447]"
          >
            <option value="">All listing statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
            <option value="leased">Leased</option>
            <option value="rented">Rented</option>
            <option value="archived">Archived</option>
          </select>

          <select
            name="verificationStatus"
            value={filters.verificationStatus}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#159447]"
          >
            <option value="">All verification statuses</option>
            <option value="not_submitted">Not submitted</option>
            <option value="pending_review">Pending review</option>
            <option value="under_review">Under review</option>
            <option value="verified">Verified</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            name="sort"
            value={filters.sort}
            onChange={handleFilterChange}
            className="rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none focus:border-[#159447]"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
          </select>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="submit"
            className={`${buttonClass} bg-[#159447] px-5 text-white hover:bg-[#117b3b]`}
          >
            <Search size={16} />
            Apply filters
          </button>

          <button
            type="button"
            onClick={clearFilters}
            className={`${buttonClass} border border-slate-200 px-5 text-slate-600 hover:bg-slate-50`}
          >
            Clear filters
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-900">Property listings</h2>
          <span className="text-sm text-slate-500">
            {(pagination.total || 0).toLocaleString()} results
          </span>
        </div>

        {loading ? (
          <div className="p-5">
            <TableSkeleton rows={5} columns={7} />
          </div>
        ) : properties.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 size={34} className="mx-auto text-slate-300" />
            <p className="mt-3 font-semibold text-slate-700">
              No properties found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Try changing your search or filter options.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1250px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4">Property</th>
                    <th className="px-5 py-4">Owner</th>
                    <th className="px-5 py-4">Price</th>
                    <th className="px-5 py-4">Listing status</th>
                    <th className="px-5 py-4">Verification</th>
                    <th className="px-5 py-4">Date added</th>
                    <th className="px-5 py-4">Actions / Agent</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {properties.map((property) => {
                    const location = property.location || {};
                    const owner = property.owner || {};
                    const frequency = formatPriceFrequency(property);

                    return (
                      <tr
                        key={property._id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {property.title}
                          </p>
                          <p className="mt-1 text-xs capitalize text-slate-500">
                            {property.propertyType} · {property.transactionType}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {[location.area, location.city, location.state]
                              .filter(Boolean)
                              .join(", ") || "Location unavailable"}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-800">
                            {[owner.firstName, owner.lastName]
                              .filter(Boolean)
                              .join(" ") || "Unknown owner"}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {owner.email || "No email available"}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 font-semibold text-slate-800">
                          {formatPrice(property.price, property.currency)}
                          {frequency && (
                            <p className="mt-1 text-xs font-normal text-slate-500">
                              {frequency}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge value={property.status} />
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge value={property.verificationStatus} />
                        </td>

                        <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                          {property.createdAt
                            ? new Date(property.createdAt).toLocaleDateString(
                                "en-NG",
                              )
                            : "—"}
                        </td>

                        <td className="px-5 py-4">
                          {renderActions(property)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-500">
                Page {pagination.page || 1} of {pagination.totalPages || 1}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={
                    !(
                      pagination.hasPreviousPage ||
                      (pagination.page || 1) > 1
                    ) || loading
                  }
                  onClick={() =>
                    fetchProperties((pagination.page || 1) - 1)
                  }
                  className={`${buttonClass} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                >
                  <ChevronLeft size={16} />
                  Previous
                </button>

                <button
                  type="button"
                  disabled={
                    !(
                      pagination.hasNextPage ||
                      (pagination.page || 1) < (pagination.totalPages || 0)
                    ) || loading
                  }
                  onClick={() =>
                    fetchProperties((pagination.page || 1) + 1)
                  }
                  className={`${buttonClass} border border-slate-200 text-slate-700 hover:bg-slate-50`}
                >
                  Next
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
