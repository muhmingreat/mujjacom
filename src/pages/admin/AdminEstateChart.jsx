
import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, Link } from "react-router-dom";
import {
  Map,
  MapPin,
  Circle,
  Home,
  RefreshCw,
  Search,
  X,
  LockKeyhole,
  Unlock,
  Building2,
  Layers3,
  Info,
} from "lucide-react";

import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { PageSkeleton } from "../../components/ui/LoadingState.jsx";

const STAGES = {
  completed: {
    title: "Completed Estate Plots",
    subtitle: "Manage plots in estates with completed development.",
    color: "#1769AA",
    soft: "#EAF3FC",
    description: "Completed development",
    icon: Home,
  },
  foundation: {
    title: "Foundation Estate Plots",
    subtitle: "Manage plots in estates undergoing development.",
    color: "#159447",
    soft: "#EAF7EF",
    description: "Foundation and construction",
    icon: Building2,
  },
  land: {
    title: "Just Land Plots",
    subtitle: "Manage surveyed and pegged vacant land plots.",
    color: "#B7791F",
    soft: "#FFF7E8",
    description: "Vacant surveyed land",
    icon: Map,
  },
};

const TOTAL_PLOTS = 48;

function getEstateStage(estate) {
  const status = String(estate.developmentStatus || "").toLowerCase();
  const progress = Number(
    estate.construction?.progressPercentage || 0
  );

  if (status === "completed" || progress >= 100) {
    return "completed";
  }

  if (progress > 0) {
    return "foundation";
  }

  return "land";
}

function createPlots() {
  return Array.from({ length: TOTAL_PLOTS }, (_, index) => ({
    id: `P-${String(index + 1).padStart(3, "0")}`,
    number: String(index + 1).padStart(3, "0"),
  }));
}

export default function AdminEstateChart() {
  const { stage = "completed" } = useParams();
  const { token } = useAuth();
  const { success, error, info } = useToast();

  const [estates, setEstates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedEstateId, setSelectedEstateId] = useState("");
  const [selectedPlot, setSelectedPlot] = useState(null);
  const [search, setSearch] = useState("");
  const [showAllocated, setShowAllocated] = useState("all");
  const [saving, setSaving] = useState(false);

  const stageConfig = STAGES[stage] || STAGES.completed;
  const StageIcon = stageConfig.icon;

  const fetchEstates = useCallback(async () => {
    if (!token) {
      setLoadError("Your administrator session is unavailable.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setLoadError("");

      let allEstates = [];
      let page = 1;
      let totalPages = 1;

      do {
        const response = await api.getAllAdminEstates(
          { page, limit: 100, sort: "newest" },
          token
        );

        allEstates = [
          ...allEstates,
          ...(Array.isArray(response.data) ? response.data : []),
        ];

        totalPages = response.pagination?.totalPages || 1;
        page += 1;
      } while (page <= totalPages);

      const filtered = allEstates.filter(
        (estate) => getEstateStage(estate) === stage
      );

      setEstates(filtered);

      setSelectedEstateId((current) => {
        if (filtered.some((estate) => estate._id === current)) {
          return current;
        }

        return filtered[0]?._id || "";
      });
    } catch (err) {
      const message = err.message || "Unable to load estates.";
      setLoadError(message);
      error(message);
    } finally {
      setLoading(false);
    }
  }, [token, stage, error]);

  useEffect(() => {
    fetchEstates();
  }, [fetchEstates]);

  useEffect(() => {
    setSelectedPlot(null);
    setSearch("");
    setShowAllocated("all");
  }, [stage]);

  const plots = useMemo(() => createPlots(), []);

  const selectedEstate = estates.find(
    (estate) => estate._id === selectedEstateId
  );

  // MongoDB is the source of truth for plot allocation status.
  const allocations =
    selectedEstate?.plotAllocations?.[stage] || {};

  const allocatedCount = Object.values(allocations).filter(
    Boolean
  ).length;

  const availableCount = Math.max(
    0,
    TOTAL_PLOTS - allocatedCount
  );

  const visiblePlots = plots.filter((plot) => {
    const matchesSearch = plot.number.includes(search.trim());
    const isAllocated = Boolean(allocations[plot.id]);

    const matchesStatus =
      showAllocated === "all" ||
      (showAllocated === "allocated" && isAllocated) ||
      (showAllocated === "available" && !isAllocated);

    return matchesSearch && matchesStatus;
  });

  async function toggleAllocation(plot) {
    if (!selectedEstateId || !token || saving) return;

    const isCurrentlyAllocated = Boolean(
      allocations[plot.id]
    );

    const nextAllocations = {
      ...allocations,
      [plot.id]: !isCurrentlyAllocated,
    };

    setSaving(true);

    try {
      await api.updateAdminEstatePlotAllocations(
        selectedEstateId,
        stage,
        nextAllocations,
        token
      );

      setEstates((current) =>
        current.map((estate) =>
          estate._id === selectedEstateId
            ? {
                ...estate,
                plotAllocations: {
                  ...(estate.plotAllocations || {}),
                  [stage]: nextAllocations,
                },
              }
            : estate
        )
      );

      setSelectedPlot(plot);

      success(
        isCurrentlyAllocated
          ? `${plot.id} marked as available.`
          : `${plot.id} marked as allocated.`
      );
    } catch (err) {
      error(
        err.message || "Unable to save plot allocation."
      );
    } finally {
      setSaving(false);
    }
  }

  async function resetAllocations() {
    if (!selectedEstateId || !token || saving) return;

    const confirmed = window.confirm(
      "Reset all plot allocations for this estate and development stage?"
    );

    if (!confirmed) return;

    setSaving(true);

    try {
      await api.updateAdminEstatePlotAllocations(
        selectedEstateId,
        stage,
        {},
        token
      );

      setEstates((current) =>
        current.map((estate) =>
          estate._id === selectedEstateId
            ? {
                ...estate,
                plotAllocations: {
                  ...(estate.plotAllocations || {}),
                  [stage]: {},
                },
              }
            : estate
        )
      );

      setSelectedPlot(null);
      info("Plot allocations for this stage have been reset.");
    } catch (err) {
      error(
        err.message || "Unable to reset plot allocations."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <PageSkeleton />;
  }

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div>
          <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#159447]">
            <Map size={17} />
            ESTATE PLOT MANAGEMENT
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {stageConfig.title}
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {stageConfig.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={fetchEstates}
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#1769AA] hover:text-[#1769AA] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={resetAllocations}
            disabled={
              !selectedEstateId ||
              allocatedCount === 0 ||
              saving
            }
            className="inline-flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Unlock size={16} />
            Reset allocations
          </button>
        </div>
      </div>

      {/* Stage navigation */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {Object.entries(STAGES).map(([key, item]) => {
          const active = key === stage;

          return (
            <Link
              key={key}
              to={`/admin/estate-chart/${key}`}
              className={`group rounded-2xl border p-4 transition duration-300 hover:-translate-y-1 hover:shadow-lg ${
                active
                  ? "border-[#1769AA] bg-blue-50 shadow-sm"
                  : "border-slate-200 bg-white hover:border-slate-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{
                    background: item.soft,
                    color: item.color,
                  }}
                >
                  <item.icon size={21} />
                </span>

                {active && (
                  <span className="rounded-full bg-[#1769AA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                    Current view
                  </span>
                )}
              </div>

              <h3 className="mt-4 text-sm font-bold text-slate-900">
                {key === "completed"
                  ? "Completed Estates"
                  : key === "foundation"
                    ? "Foundation Estates"
                    : "Just Land"}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {item.description}
              </p>
            </Link>
          );
        })}
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      {/* Estate selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="flex-1">
            <label
              htmlFor="estate-chart-estate"
              className="mb-2 block text-sm font-bold text-slate-800"
            >
              Select an estate
            </label>

            <select
              id="estate-chart-estate"
              value={selectedEstateId}
              onChange={(event) => {
                setSelectedEstateId(event.target.value);
                setSelectedPlot(null);
              }}
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-4 focus:ring-blue-50 md:max-w-xl"
            >
              <option value="">Choose an estate</option>

              {estates.map((estate) => (
                <option key={estate._id} value={estate._id}>
                  {estate.name}
                </option>
              ))}
            </select>
          </div>

          {selectedEstate && (
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <MapPin size={16} className="text-[#159447]" />
              {[
                selectedEstate.location?.area,
                selectedEstate.location?.city,
                selectedEstate.location?.state,
              ]
                .filter(Boolean)
                .join(", ")}
            </div>
          )}
        </div>
      </section>

      {!selectedEstate ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <StageIcon
            className="mx-auto text-slate-300"
            size={42}
          />

          <h3 className="mt-4 text-lg font-bold text-slate-800">
            No estates in this category yet
          </h3>

          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
            Create or update an estate and its development
            progress to make it appear in this chart.
          </p>

          <Link
            to="/admin/estates"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#12558B]"
          >
            <Building2 size={17} />
            Manage estates
          </Link>
        </div>
      ) : (
        <>
          {/* Statistics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              label="Total plots"
              value={TOTAL_PLOTS}
              icon={Layers3}
              color="#1769AA"
            />

            <StatCard
              label="Available plots"
              value={availableCount}
              icon={Unlock}
              color="#159447"
            />

            <StatCard
              label="Allocated plots"
              value={allocatedCount}
              icon={LockKeyhole}
              color="#DC5555"
            />
          </div>

          {/* Chart */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="border-b border-slate-100 p-5 sm:p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {selectedEstate.name} — Plot Layout
                  </h2>

                  <p className="mt-1 text-sm text-slate-500">
                    Select a plot to inspect or update its allocation.
                  </p>
                </div>

                <div className="flex flex-wrap gap-3 text-xs font-semibold">
                  <Legend color="#159447" label="Available" />
                  <Legend color="#DC5555" label="Allocated" />
                  <Legend color="#1769AA" label="Selected" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 xl:grid-cols-[1fr_300px]">
              {/* Site plan */}
              <div className="rounded-2xl border border-slate-200 bg-[#F1F7F2] p-3 sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-lg bg-white px-3 py-2 text-[10px] font-extrabold tracking-widest text-slate-600 shadow-sm">
                    SITE PLAN
                  </span>

                  <span className="text-xs font-semibold text-slate-500">
                    {TOTAL_PLOTS} plots
                  </span>
                </div>

                <div className="rounded-xl border-2 border-dashed border-[#A5C6AE] bg-[#E6F0E7] p-3 sm:p-5">
                  <div className="mb-3 rounded-lg bg-slate-300/80 py-2 text-center text-[10px] font-extrabold tracking-[0.25em] text-slate-700">
                    MAIN ACCESS ROAD
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 sm:gap-2 lg:grid-cols-8">
                    {visiblePlots.map((plot, index) => {
                      const isAllocated = Boolean(
                        allocations[plot.id]
                      );

                      const isSelected =
                        selectedPlot?.id === plot.id;

                      return (
                        <button
                          key={plot.id}
                          type="button"
                          disabled={saving}
                          onClick={() => setSelectedPlot(plot)}
                          style={{
                            animationDelay: `${index * 15}ms`,
                            background: isSelected
                              ? "#1769AA"
                              : isAllocated
                                ? "#DC5555"
                                : "#159447",
                          }}
                          className={`plot-enter relative flex aspect-square flex-col items-center justify-center rounded-md border-2 text-white shadow-sm transition duration-200 hover:z-10 hover:-translate-y-1 hover:scale-105 hover:shadow-lg disabled:cursor-wait disabled:opacity-80 ${
                            isSelected
                              ? "border-blue-900 ring-4 ring-blue-200"
                              : "border-white/70"
                          }`}
                          title={`${plot.id} — ${
                            isAllocated ? "Allocated" : "Available"
                          }`}
                        >
                          {isAllocated ? (
                            <LockKeyhole size={12} />
                          ) : (
                            <Circle size={10} />
                          )}

                          <span className="mt-1 text-[9px] font-extrabold sm:text-[11px]">
                            {plot.number}
                          </span>

                          {isAllocated && (
                            <span className="mt-0.5 text-[7px] font-bold uppercase sm:text-[8px]">
                              SOLD
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {visiblePlots.length === 0 && (
                    <p className="py-12 text-center text-sm text-slate-500">
                      No plots match your search or filter.
                    </p>
                  )}

                  <div className="mt-3 rounded-lg bg-slate-300/80 py-2 text-center text-[10px] font-extrabold tracking-[0.25em] text-slate-700">
                    ACCESS ROAD
                  </div>
                </div>

                <p className="mt-3 text-center text-[10px] text-slate-500">
                  Illustrative plot arrangement — use the estate's
                  approved survey/site plan for actual plot positions.
                </p>
              </div>

              {/* Plot details */}
              <aside className="space-y-4">
                <div>
                  <label
                    htmlFor="estate-chart-search"
                    className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    Find plot
                  </label>

                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      id="estate-chart-search"
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                      placeholder="Search plot number..."
                      className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-3 text-sm outline-none focus:border-[#1769AA]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="estate-chart-status"
                    className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500"
                  >
                    Plot status
                  </label>

                  <select
                    id="estate-chart-status"
                    value={showAllocated}
                    onChange={(event) =>
                      setShowAllocated(event.target.value)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#1769AA]"
                  >
                    <option value="all">All plots</option>
                    <option value="available">Available only</option>
                    <option value="allocated">Allocated only</option>
                  </select>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  {selectedPlot ? (
                    <>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Selected plot
                        </span>

                        <button
                          type="button"
                          onClick={() => setSelectedPlot(null)}
                          disabled={saving}
                          className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700 disabled:opacity-50"
                          aria-label="Clear selected plot"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <h3 className="mt-3 text-2xl font-extrabold text-slate-900">
                        {selectedPlot.id}
                      </h3>

                      <div
                        className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                          allocations[selectedPlot.id]
                            ? "bg-red-100 text-red-700"
                            : "bg-green-100 text-green-700"
                        }`}
                      >
                        {allocations[selectedPlot.id] ? (
                          <LockKeyhole size={13} />
                        ) : (
                          <Unlock size={13} />
                        )}

                        {allocations[selectedPlot.id]
                          ? "ALLOCATED"
                          : "AVAILABLE"}
                      </div>

                      <p className="mt-4 text-xs leading-5 text-slate-500">
                        {allocations[selectedPlot.id]
                          ? "This plot is marked as allocated in the estate database."
                          : "This plot is currently available according to the saved estate allocation records."}
                      </p>

                      <button
                        type="button"
                        onClick={() =>
                          toggleAllocation(selectedPlot)
                        }
                        disabled={saving}
                        className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 ${
                          allocations[selectedPlot.id]
                            ? "bg-[#159447] hover:bg-green-700"
                            : "bg-red-500 hover:bg-red-600"
                        }`}
                      >
                        {saving ? (
                          <>
                            <RefreshCw
                              size={16}
                              className="animate-spin"
                            />
                            Saving...
                          </>
                        ) : allocations[selectedPlot.id] ? (
                          <>
                            <Unlock size={16} />
                            Mark as Available
                          </>
                        ) : (
                          <>
                            <LockKeyhole size={16} />
                            Allocate Plot
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <div className="py-8 text-center">
                      <MapPin
                        size={30}
                        className="mx-auto text-slate-300"
                      />

                      <p className="mt-3 text-sm font-bold text-slate-700">
                        No plot selected
                      </p>

                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Select a numbered plot on the site plan to
                        view its details and allocation controls.
                      </p>
                    </div>
                  )}
                </div>

                <div className="flex gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
                  <Info size={17} className="mt-0.5 shrink-0" />
                  <p>
                    Allocation changes are saved to the estate
                    database and can be displayed on the public
                    land chart for published estates.
                  </p>
                </div>
              </aside>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-500">
          {label}
        </p>

        <span
          className="flex h-10 w-10 items-center justify-center rounded-xl"
          style={{
            background: `${color}15`,
            color,
          }}
        >
          <Icon size={20} />
        </span>
      </div>

      <p className="mt-3 text-3xl font-extrabold text-slate-900">
        {value}
      </p>
    </div>
  );
}

function Legend({ color, label }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className="h-3 w-3 rounded-sm"
        style={{ background: color }}
      />
      {label}
    </span>
  );
}




// import { useCallback, useEffect, useMemo, useState } from "react";
// import { useParams, Link } from "react-router-dom";
// import {
//   Map,
//   MapPin,
//   CheckCircle2,
//   Circle,
//   Home,
//   RefreshCw,
//   Search,
//   X,
//   LockKeyhole,
//   Unlock,
//   Building2,
//   Layers3,
//   Info,
// } from "lucide-react";

// import { api } from "../../services/api.js";
// import { useAuth } from "../../context/AuthContext.jsx";
// import { useToast } from "../../context/ToastContext.jsx";
// import { PageSkeleton } from "../../components/ui/LoadingState.jsx";

// const STAGES = {
//   completed: {
//     title: "Completed Estate Plots",
//     subtitle: "Manage plots in estates with completed development.",
//     color: "#1769AA",
//     soft: "#EAF3FC",
//     description: "Completed development",
//     icon: Home,
//   },
//   foundation: {
//     title: "Foundation Estate Plots",
//     subtitle: "Manage plots in estates undergoing development.",
//     color: "#159447",
//     soft: "#EAF7EF",
//     description: "Foundation and construction",
//     icon: Building2,
//   },
//   land: {
//     title: "Just Land Plots",
//     subtitle: "Manage surveyed and pegged vacant land plots.",
//     color: "#B7791F",
//     soft: "#FFF7E8",
//     description: "Vacant surveyed land",
//     icon: Map,
//   },
// };

// const TOTAL_PLOTS = 48;

// function getEstateStage(estate) {
//   const status = String(estate.developmentStatus || "").toLowerCase();
//   const progress = Number(estate.construction?.progressPercentage || 0);

//   if (status === "completed" || progress >= 100) return "completed";
//   if (progress > 0) return "foundation";
//   return "land";
// }

// function createPlots() {
//   return Array.from({ length: TOTAL_PLOTS }, (_, index) => ({
//     id: `P-${String(index + 1).padStart(3, "0")}`,
//     number: String(index + 1).padStart(3, "0"),
//   }));
// }

// function getStorageKey(stage, estateId) {
//   return `amanah-estate-plots-${stage}-${estateId}`;
// }

// function readAllocations(stage, estateId) {
//   try {
//     return JSON.parse(
//       localStorage.getItem(getStorageKey(stage, estateId)) || "{}",
//     );
//   } catch {
//     return {};
//   }
// }

// export default function AdminEstateChart() {
//   const { stage = "completed" } = useParams();
//   const { token } = useAuth();
//   const { success, error, info } = useToast();

//   const [estates, setEstates] = useState([]);
//   const [loading, setLoading] = useState(true);
//   const [loadError, setLoadError] = useState("");
//   const [selectedEstateId, setSelectedEstateId] = useState("");
//   const [selectedPlot, setSelectedPlot] = useState(null);
//   const [allocations, setAllocations] = useState({});
//   const [search, setSearch] = useState("");
//   const [showAllocated, setShowAllocated] = useState("all");
//   const [saving, setSaving] = useState(false);

//   const stageConfig = STAGES[stage] || STAGES.completed;
//   const StageIcon = stageConfig.icon;

//   const fetchEstates = useCallback(async () => {
//     if (!token) {
//       setLoadError("Your administrator session is unavailable.");
//       setLoading(false);
//       return;
//     }

//     try {
//       setLoading(true);
//       setLoadError("");

//       let allEstates = [];
//       let page = 1;
//       let totalPages = 1;

//       do {
//         const response = await api.getAllAdminEstates(
//           { page, limit: 100, sort: "newest" },
//           token,
//         );

//         allEstates = [...allEstates, ...(response.data || [])];
//         totalPages = response.pagination?.totalPages || 1;
//         page += 1;
//       } while (page <= totalPages);

//       const filtered = allEstates.filter(
//         (estate) => getEstateStage(estate) === stage,
//       );

//       setEstates(filtered);

//       setSelectedEstateId((current) => {
//         if (filtered.some((estate) => estate._id === current)) return current;
//         return filtered[0]?._id || "";
//       });
//     } catch (err) {
//       setLoadError(err.message || "Unable to load estates.");
//       error(err.message || "Unable to load estates.");
//     } finally {
//       setLoading(false);
//     }
//   }, [token, stage, error]);

//   useEffect(() => {
//     fetchEstates();
//   }, [fetchEstates]);

//   useEffect(() => {
//     setSelectedPlot(null);
//     setSearch("");
//     setShowAllocated("all");
//   }, [stage]);

// //   useEffect(() => {
// //     if (!selectedEstateId) {
// //       setAllocations({});
// //       return;
// //     }

// //     setAllocations(readAllocations(stage, selectedEstateId));
// //     setSelectedPlot(null);
// //   }, [stage, selectedEstateId]);

// useEffect(() => {
//   if (!selectedEstateId) {
//     setAllocations({});
//     setSelectedPlot(null);
//     return;
//   }

//   const estate = estates.find(
//     (item) => item._id === selectedEstateId
//   );

//   setAllocations(
//     estate?.plotAllocations?.[stage] || {}
//   );

//   setSelectedPlot(null);
// }, [stage, selectedEstateId, estates]);

//   const plots = useMemo(() => createPlots(), []);

//   const selectedEstate = estates.find(
//     (estate) => estate._id === selectedEstateId,
//   );

//   const allocatedCount = Object.values(allocations).filter(Boolean).length;
//   const availableCount = TOTAL_PLOTS - allocatedCount;

//   const visiblePlots = plots.filter((plot) => {
//     const matchesSearch = plot.number.includes(search.trim());
//     const isAllocated = Boolean(allocations[plot.id]);

//     const matchesStatus =
//       showAllocated === "all" ||
//       (showAllocated === "allocated" && isAllocated) ||
//       (showAllocated === "available" && !isAllocated);

//     return matchesSearch && matchesStatus;
//   });

// //   function toggleAllocation(plot) {
// //     const isCurrentlyAllocated = Boolean(allocations[plot.id]);

// //     const next = {
// //       ...allocations,
// //       [plot.id]: !isCurrentlyAllocated,
// //     };

// //     setAllocations(next);

// //     try {
// //       localStorage.setItem(
// //         getStorageKey(stage, selectedEstateId),
// //         JSON.stringify(next),
// //       );

// //       success(
// //         isCurrentlyAllocated
// //           ? `${plot.id} marked as available.`
// //           : `${plot.id} marked as allocated.`,
// //       );
// //     } catch {
// //       error("Unable to save this demo allocation in your browser.");
// //       return;
// //     }

// //     setSelectedPlot(plot);
// //   }

// async function toggleAllocation(plot) {
//   if (!selectedEstateId || saving) return;

//   const isCurrentlyAllocated = Boolean(allocations[plot.id]);

//   const next = {
//     ...allocations,
//     [plot.id]: !isCurrentlyAllocated,
//   };

//   setSaving(true);

//   try {
//     await api.updateAdminEstatePlotAllocations(
//       selectedEstateId,
//       stage,
//       next,
//       token
//     );

//     setAllocations(next);

//     setEstates((current) =>
//       current.map((estate) =>
//         estate._id === selectedEstateId
//           ? {
//               ...estate,
//               plotAllocations: {
//                 ...estate.plotAllocations,
//                 [stage]: next,
//               },
//             }
//           : estate
//       )
//     );

//     setSelectedPlot(plot);

//     success(
//       isCurrentlyAllocated
//         ? `${plot.id} marked as available.`
//         : `${plot.id} marked as allocated.`
//     );
//   } catch (err) {
//     error(err.message || "Unable to save plot allocation.");
//   } finally {
//     setSaving(false);
//   }
// }

// //   function resetAllocations() {
// //     if (!selectedEstateId) return;

// //     const confirmed = window.confirm(
// //       "Reset all demo plot allocations for this estate?",
// //     );

// //     if (!confirmed) return;

// //     localStorage.removeItem(getStorageKey(stage, selectedEstateId));
// //     setAllocations({});
// //     setSelectedPlot(null);
// //     info("Demo plot allocations have been reset.");
// //   }
// async function resetAllocations() {
//   if (!selectedEstateId || saving) return;

//   const confirmed = window.confirm(
//     "Reset all plot allocations for this estate and development stage?"
//   );

//   if (!confirmed) return;

//   setSaving(true);

//   try {
//     await api.updateAdminEstatePlotAllocations(
//       selectedEstateId,
//       stage,
//       {},
//       token
//     );

//     setAllocations({});

//     setEstates((current) =>
//       current.map((estate) =>
//         estate._id === selectedEstateId
//           ? {
//               ...estate,
//               plotAllocations: {
//                 ...estate.plotAllocations,
//                 [stage]: {},
//               },
//             }
//           : estate
//       )
//     );

//     setSelectedPlot(null);
//     info("All plot allocations for this stage have been reset.");
//   } catch (err) {
//     error(err.message || "Unable to reset plot allocations.");
//   } finally {
//     setSaving(false);
//   }
// }
//   if (loading) return <PageSkeleton />;

//   return (
//     <div className="space-y-7">
//       {/* Page heading */}
//       <div className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
//         <div>
//           <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#159447]">
//             <Map size={17} />
//             ESTATE PLOT MANAGEMENT
//           </div>

//           <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
//             {stageConfig.title}
//           </h1>

//           <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
//             {stageConfig.subtitle}
//           </p>
//         </div>

//         <div className="flex flex-wrap gap-2">
//           <button
//             onClick={fetchEstates}
//             className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#1769AA] hover:text-[#1769AA]"
//           >
//             <RefreshCw size={16} />
//             Refresh
//           </button>

//           <button
//             onClick={resetAllocations}
//             disabled={!selectedEstateId || allocatedCount === 0}
//             className="inline-flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-600 transition hover:bg-red-100 disabled:opacity-40"
//           >
//             <Unlock size={16} />
//             Reset demo allocations
//           </button>
//         </div>
//       </div>

//       {/* Stage navigation */}
//       <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
//         {Object.entries(STAGES).map(([key, item]) => {
//           const active = key === stage;

//           return (
//             <Link
//               key={key}
//               to={`/admin/estate-chart/${key}`}
//               className={`group rounded-2xl border p-4 transition duration-300 hover:-translate-y-1 hover:shadow-lg ${
//                 active
//                   ? "border-[#1769AA] bg-blue-50 shadow-sm"
//                   : "border-slate-200 bg-white hover:border-slate-300"
//               }`}
//             >
//               <div className="flex items-center justify-between">
//                 <span
//                   className="flex h-10 w-10 items-center justify-center rounded-xl"
//                   style={{ background: item.soft, color: item.color }}
//                 >
//                   <item.icon size={21} />
//                 </span>

//                 {active && (
//                   <span className="rounded-full bg-[#1769AA] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
//                     Current view
//                   </span>
//                 )}
//               </div>

//               <h3 className="mt-4 text-sm font-bold text-slate-900">
//                 {key === "completed"
//                   ? "Completed Estates"
//                   : key === "foundation"
//                     ? "Foundation Estates"
//                     : "Just Land"}
//               </h3>

//               <p className="mt-1 text-xs text-slate-500">
//                 {item.description}
//               </p>
//             </Link>
//           );
//         })}
//       </div>

//       {loadError && (
//         <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
//           {loadError}
//         </div>
//       )}

//       {/* Estate selector */}
//       <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
//         <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
//           <div className="flex-1">
//             <label className="mb-2 block text-sm font-bold text-slate-800">
//               Select an estate
//             </label>

//             <select
//               value={selectedEstateId}
//               onChange={(event) => setSelectedEstateId(event.target.value)}
//               className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-4 focus:ring-blue-50 md:max-w-xl"
//             >
//               <option value="">Choose an estate</option>

//               {estates.map((estate) => (
//                 <option key={estate._id} value={estate._id}>
//                   {estate.name}
//                 </option>
//               ))}
//             </select>
//           </div>

//           {selectedEstate && (
//             <div className="flex items-center gap-2 text-sm text-slate-500">
//               <MapPin size={16} className="text-[#159447]" />
//               {[
//                 selectedEstate.location?.area,
//                 selectedEstate.location?.city,
//                 selectedEstate.location?.state,
//               ]
//                 .filter(Boolean)
//                 .join(", ")}
//             </div>
//           )}
//         </div>
//       </section>

//       {!selectedEstate ? (
//         <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
//           <StageIcon className="mx-auto text-slate-300" size={42} />

//           <h3 className="mt-4 text-lg font-bold text-slate-800">
//             No estates in this category yet
//           </h3>

//           <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
//             Create or update an estate and its development progress to make it
//             appear in this chart.
//           </p>

//           <Link
//             to="/admin/estates"
//             className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#12558B]"
//           >
//             <Building2 size={17} />
//             Manage estates
//           </Link>
//         </div>
//       ) : (
//         <>
//           {/* Statistics */}
//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
//             <StatCard
//               label="Total demo plots"
//               value={TOTAL_PLOTS}
//               icon={Layers3}
//               color="#1769AA"
//             />

//             <StatCard
//               label="Available plots"
//               value={availableCount}
//               icon={Unlock}
//               color="#159447"
//             />

//             <StatCard
//               label="Allocated plots"
//               value={allocatedCount}
//               icon={LockKeyhole}
//               color="#DC5555"
//             />
//           </div>

//           {/* Chart */}
//           <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
//             <div className="border-b border-slate-100 p-5 sm:p-6">
//               <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
//                 <div>
//                   <h2 className="text-lg font-extrabold text-slate-900">
//                     {selectedEstate.name} — Plot Layout
//                   </h2>

//                   <p className="mt-1 text-sm text-slate-500">
//                     Select any plot to inspect or update its demo allocation.
//                   </p>
//                 </div>

//                 <div className="flex flex-wrap gap-3 text-xs font-semibold">
//                   <Legend color="#159447" label="Available" />
//                   <Legend color="#DC5555" label="Allocated" />
//                   <Legend color="#1769AA" label="Selected" />
//                 </div>
//               </div>
//             </div>

//             <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 xl:grid-cols-[1fr_300px]">
//               {/* Site plan */}
//               <div className="rounded-2xl border border-slate-200 bg-[#F1F7F2] p-3 sm:p-5">
//                 <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
//                   <span className="rounded-lg bg-white px-3 py-2 text-[10px] font-extrabold tracking-widest text-slate-600 shadow-sm">
//                     SITE PLAN
//                   </span>

//                   <span className="text-xs font-semibold text-slate-500">
//                     {TOTAL_PLOTS} demo plots
//                   </span>
//                 </div>

//                 <div className="rounded-xl border-2 border-dashed border-[#A5C6AE] bg-[#E6F0E7] p-3 sm:p-5">
//                   <div className="mb-3 rounded-lg bg-slate-300/80 py-2 text-center text-[10px] font-extrabold tracking-[0.25em] text-slate-700">
//                     MAIN ACCESS ROAD
//                   </div>

//                   <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 sm:gap-2 lg:grid-cols-8">
//                     {visiblePlots.map((plot, index) => {
//                       const isAllocated = Boolean(allocations[plot.id]);
//                       const isSelected = selectedPlot?.id === plot.id;

//                       return (
//                         <button
//                           key={plot.id}
//                           onClick={() => setSelectedPlot(plot)}
//                           style={{
//                             animationDelay: `${index * 15}ms`,
//                             background: isSelected
//                               ? "#1769AA"
//                               : isAllocated
//                                 ? "#DC5555"
//                                 : "#159447",
//                           }}
//                           className={`plot-enter relative flex aspect-square flex-col items-center justify-center rounded-md border-2 text-white shadow-sm transition duration-200 hover:z-10 hover:-translate-y-1 hover:scale-105 hover:shadow-lg ${
//                             isSelected
//                               ? "border-blue-900 ring-4 ring-blue-200"
//                               : "border-white/70"
//                           }`}
//                           title={`${plot.id} — ${isAllocated ? "Allocated" : "Available"}`}
//                         >
//                           {isAllocated ? (
//                             <LockKeyhole size={12} />
//                           ) : (
//                             <Circle size={10} />
//                           )}

//                           <span className="mt-1 text-[9px] font-extrabold sm:text-[11px]">
//                             {plot.number}
//                           </span>

//                           {isAllocated && (
//                             <span className="mt-0.5 text-[7px] font-bold uppercase sm:text-[8px]">
//                               SOLD
//                             </span>
//                           )}
//                         </button>
//                       );
//                     })}
//                   </div>

//                   {visiblePlots.length === 0 && (
//                     <p className="py-12 text-center text-sm text-slate-500">
//                       No plots match your search or filter.
//                     </p>
//                   )}

//                   <div className="mt-3 rounded-lg bg-slate-300/80 py-2 text-center text-[10px] font-extrabold tracking-[0.25em] text-slate-700">
//                     ACCESS ROAD
//                   </div>
//                 </div>

//                 <p className="mt-3 text-center text-[10px] text-slate-500">
//                   Illustrative plot arrangement — replace with the estate's
//                   approved survey/site plan for real plot positions.
//                 </p>
//               </div>

//               {/* Plot details */}
//               <aside className="space-y-4">
//                 <div>
//                   <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
//                     Find plot
//                   </label>

//                   <div className="relative">
//                     <Search
//                       size={16}
//                       className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
//                     />

//                     <input
//                       value={search}
//                       onChange={(event) => setSearch(event.target.value)}
//                       placeholder="Search plot number..."
//                       className="w-full rounded-xl border border-slate-200 py-3 pl-9 pr-3 text-sm outline-none focus:border-[#1769AA]"
//                     />
//                   </div>
//                 </div>

//                 <div>
//                   <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">
//                     Plot status
//                   </label>

//                   <select
//                     value={showAllocated}
//                     onChange={(event) => setShowAllocated(event.target.value)}
//                     className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm outline-none focus:border-[#1769AA]"
//                   >
//                     <option value="all">All plots</option>
//                     <option value="available">Available only</option>
//                     <option value="allocated">Allocated only</option>
//                   </select>
//                 </div>

//                 <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
//                   {selectedPlot ? (
//                     <>
//                       <div className="flex items-center justify-between">
//                         <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
//                           Selected plot
//                         </span>

//                         <button
//                           onClick={() => setSelectedPlot(null)}
//                           className="rounded-lg p-1 text-slate-400 hover:bg-white hover:text-slate-700"
//                           aria-label="Clear selected plot"
//                         >
//                           <X size={16} />
//                         </button>
//                       </div>

//                       <h3 className="mt-3 text-2xl font-extrabold text-slate-900">
//                         {selectedPlot.id}
//                       </h3>

//                       <div
//                         className={`mt-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
//                           allocations[selectedPlot.id]
//                             ? "bg-red-100 text-red-700"
//                             : "bg-green-100 text-green-700"
//                         }`}
//                       >
//                         {allocations[selectedPlot.id] ? (
//                           <LockKeyhole size={13} />
//                         ) : (
//                           <Unlock size={13} />
//                         )}

//                         {allocations[selectedPlot.id]
//                           ? "ALLOCATED"
//                           : "AVAILABLE"}
//                       </div>

//                       <p className="mt-4 text-xs leading-5 text-slate-500">
//                         {allocations[selectedPlot.id]
//                           ? "This plot is marked as allocated in this browser's demo chart."
//                           : "This plot is currently available in the demo chart."}
//                       </p>

//                       <button
//                         onClick={() => toggleAllocation(selectedPlot)}
//                         className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold text-white transition hover:-translate-y-0.5 ${
//                           allocations[selectedPlot.id]
//                             ? "bg-[#159447] hover:bg-green-700"
//                             : "bg-red-500 hover:bg-red-600"
//                         }`}
//                       >
//                         {allocations[selectedPlot.id] ? (
//                           <>
//                             <Unlock size={16} />
//                             Mark as Available
//                           </>
//                         ) : (
//                           <>
//                             <LockKeyhole size={16} />
//                             Allocate Plot
//                           </>
//                         )}
//                       </button>
//                     </>
//                   ) : (
//                     <div className="py-8 text-center">
//                       <MapPin
//                         size={30}
//                         className="mx-auto text-slate-300"
//                       />

//                       <p className="mt-3 text-sm font-bold text-slate-700">
//                         No plot selected
//                       </p>

//                       <p className="mt-1 text-xs leading-5 text-slate-500">
//                         Select a numbered plot on the site plan to view its
//                         details and allocation controls.
//                       </p>
//                     </div>
//                   )}
//                 </div>

//                 <div className="flex gap-2 rounded-xl border border-blue-100 bg-blue-50 p-3 text-xs leading-5 text-blue-800">
//                   <Info size={17} className="mt-0.5 shrink-0" />
//                   <p>
//                     Allocation changes are currently stored in this browser
//                     only. They are not official customer allocations.
//                   </p>
//                 </div>
//               </aside>
//             </div>
//           </section>
//         </>
//       )}
//     </div>
//   );
// }

// function StatCard({ label, value, icon: Icon, color }) {
//   return (
//     <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md">
//       <div className="flex items-center justify-between">
//         <p className="text-sm font-semibold text-slate-500">{label}</p>

//         <span
//           className="flex h-10 w-10 items-center justify-center rounded-xl"
//           style={{ background: `${color}15`, color }}
//         >
//           <Icon size={20} />
//         </span>
//       </div>

//       <p className="mt-3 text-3xl font-extrabold text-slate-900">{value}</p>
//     </div>
//   );
// }

// function Legend({ color, label }) {
//   return (
//     <span className="inline-flex items-center gap-2">
//       <span
//         className="h-3 w-3 rounded-sm"
//         style={{ background: color }}
//       />
//       {label}
//     </span>
//   );
// }
