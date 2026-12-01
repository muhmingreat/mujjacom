
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";
import ProfessionalEnquiryForm from "../components/ProfessionalEnquiryForm.jsx";

function formatStatus(status) {
  const labels = {
    under_construction: "Under construction",
    completed: "Completed",
    planned: "Planned development",
    paused: "Development paused",
  };

  return (
    labels[status] ||
    status?.replaceAll("_", " ") ||
    "Status unavailable"
  );
}

function formatDate(value) {
  if (!value) return "To be announced";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "To be announced";

  return date.toLocaleDateString("en-NG", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function getProfessionalName(professional) {
  return (
    [professional?.firstName, professional?.lastName]
      .filter(Boolean)
      .join(" ") || "AMANAH ESTATES Professional"
  );
}

function DetailSkeleton() {
  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl animate-pulse px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 h-5 w-32 rounded bg-slate-200" />

        <div className="h-72 rounded-3xl bg-slate-200 md:h-[480px]" />

        <div className="mt-8 h-8 w-2/3 rounded bg-slate-200" />

        <div className="mt-4 h-5 w-1/2 rounded bg-slate-200" />

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <div key={item} className="h-32 rounded-2xl bg-slate-200" />
          ))}
        </div>
      </div>
    </main>
  );
}

function normalizeGalleryItem(item) {
  if (typeof item === "string") {
    return {
      url: item,
      type: "image",
      caption: "",
    };
  }

  return {
    url: item?.url || item?.imageUrl || "",
    type: item?.type || "image",
    caption: item?.caption || "",
  };
}

export default function EstateDetailsPage() {
  const { slug } = useParams();
  const { error: showError } = useToast();

  const [estate, setEstate] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const fetchEstate = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    setEstate(null);

    try {
      const response = await api.getPublicEstate(slug);

      if (!response?.success || !response?.data) {
        throw new Error("Estate details could not be found.");
      }

      setEstate(response.data);
    } catch (err) {
      const message =
        err.message || "Unable to load this estate. Please try again.";

      setLoadError(message);
      showError(message);
    } finally {
      setLoading(false);
    }
  }, [slug, showError]);

  useEffect(() => {
    fetchEstate();
  }, [fetchEstate]);

  if (loading) {
    return <DetailSkeleton />;
  }

  if (loadError || !estate) {
    return (
      <main className="min-h-[60vh] bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Building2 className="mx-auto h-12 w-12 text-slate-400" />

          <h1 className="mt-5 text-2xl font-bold text-slate-900">
            Estate details unavailable
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-600">
            {loadError ||
              "We could not find the estate you are looking for."}
          </p>

          <button
            type="button"
            onClick={fetchEstate}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-semibold text-white transition hover:bg-[#12558b]"
          >
            <RefreshCw size={17} />
            Try again
          </button>

          <div className="mt-4">
            <Link
              to="/estates"
              className="text-sm font-semibold text-slate-600 hover:text-[#1769AA]"
            >
              Back to estates
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const location = estate.location || {};
  const construction = estate.construction || {};
  const assignedDeveloper = estate.activeAssignment?.developer;

  const galleryItems = (estate.gallery || [])
    .map(normalizeGalleryItem)
    .filter((item) => item.url);

  const galleryImages = galleryItems.filter(
    (item) => item.type !== "video",
  );

  const galleryVideos = galleryItems.filter(
    (item) => item.type === "video",
  );

  const progress = Math.min(
    100,
    Math.max(0, Number(construction.progressPercentage) || 0),
  );

  return (
    <main className="min-h-screen bg-slate-50 pb-16">
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Link
          to="/estates"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#1769AA]"
        >
          <ArrowLeft size={17} />
          Back to estates
        </Link>

        {/* Estate cover */}
        <section className="mt-6 overflow-hidden rounded-3xl bg-slate-200 shadow-sm">
          {estate.coverImage ? (
            <img
              src={estate.coverImage}
              alt={`${estate.name} estate`}
              className="h-[280px] w-full object-cover sm:h-[400px] lg:h-[500px]"
            />
          ) : (
            <div className="flex h-[280px] items-center justify-center sm:h-[400px] lg:h-[500px]">
              <Building2 className="h-20 w-20 text-slate-400" />
            </div>
          )}
        </section>

        {/* Estate heading */}
        <section className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="max-w-3xl">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold capitalize text-[#1769AA]">
                {estate.estateType || "Estate"}
              </span>

              <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                <Clock3 size={14} />
                {formatStatus(estate.developmentStatus)}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              {estate.name}
            </h1>

            <p className="mt-4 flex items-start gap-2 text-slate-600">
              <MapPin className="mt-1 shrink-0 text-[#1769AA]" size={19} />

              <span>
                {[
                  location.area,
                  location.city,
                  location.state,
                  location.country,
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:min-w-64">
            <p className="text-sm text-slate-500">
              Development progress
            </p>

            <div className="mt-2 flex items-end justify-between">
              <span className="text-3xl font-bold text-slate-900">
                {progress}%
              </span>

              <span className="text-xs font-medium text-slate-500">
                Reported progress
              </span>
            </div>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-[#1769AA] transition-all duration-700"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </section>

        {/* Overview and details */}
        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-8">
            {/* About */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <h2 className="text-xl font-bold text-slate-900">
                About this estate
              </h2>

              <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
                {estate.description ||
                  "Detailed information about this estate will be available soon."}
              </p>

              {location.address && (
                <div className="mt-6 rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Estate address
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-700">
                    {location.address}
                  </p>
                </div>
              )}
            </section>

            {/* Construction information */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
              <div className="flex items-center gap-3">
                <Building2 className="text-[#1769AA]" size={22} />

                <h2 className="text-xl font-bold text-slate-900">
                  Development information
                </h2>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">
                    Construction started
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {formatDate(construction.startDate)}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">
                    Estimated completion
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {formatDate(construction.estimatedCompletionDate)}
                  </p>
                </div>

                <div className="rounded-2xl bg-slate-50 p-4 sm:col-span-2">
                  <p className="text-xs text-slate-500">
                    Actual completion
                  </p>

                  <p className="mt-2 font-semibold text-slate-900">
                    {formatDate(construction.actualCompletionDate)}
                  </p>
                </div>
              </div>
            </section>

            {/* Gallery images */}
            {galleryImages.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Estate gallery
                </h2>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  {galleryImages.map((item, index) => (
                    <figure key={`${item.url}-${index}`}>
                      <img
                        src={item.url}
                        alt={
                          item.caption ||
                          `${estate.name} gallery image ${index + 1}`
                        }
                        loading="lazy"
                        className="h-56 w-full rounded-2xl object-cover"
                      />

                      {item.caption && (
                        <figcaption className="mt-2 text-sm text-slate-600">
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Estate videos */}
            {galleryVideos.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Estate videos
                </h2>

                <div className="mt-5 grid gap-6">
                  {galleryVideos.map((item, index) => (
                    <figure key={`${item.url}-${index}`}>
                      <video
                        controls
                        playsInline
                        preload="metadata"
                        poster={estate.coverImage || undefined}
                        className="w-full rounded-2xl bg-black"
                      >
                        <source src={item.url} />
                        Your browser does not support video playback.
                      </video>

                      {item.caption && (
                        <figcaption className="mt-3 text-sm text-slate-600">
                          {item.caption}
                        </figcaption>
                      )}
                    </figure>
                  ))}
                </div>
              </section>
            )}

            {/* Amenities */}
            {estate.amenities?.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Amenities and facilities
                </h2>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {estate.amenities.map((amenity, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700"
                    >
                      <CheckCircle2
                        size={17}
                        className="shrink-0 text-[#1769AA]"
                      />

                      {typeof amenity === "string"
                        ? amenity
                        : amenity?.name}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Highlights */}
            {estate.highlights?.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xl font-bold text-slate-900">
                  Estate highlights
                </h2>

                <ul className="mt-5 space-y-3">
                  {estate.highlights.map((highlight, index) => (
                    <li
                      key={index}
                      className="flex items-start gap-3 text-sm leading-6 text-slate-600"
                    >
                      <CheckCircle2
                        size={18}
                        className="mt-1 shrink-0 text-[#1769AA]"
                      />

                      {typeof highlight === "string"
                        ? highlight
                        : highlight?.title || highlight?.description}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Development milestones */}
            {estate.milestones?.length > 0 && (
              <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex items-center gap-3">
                  <CalendarDays className="text-[#1769AA]" size={22} />

                  <div>
                    <h2 className="text-xl font-bold text-slate-900">
                      Development milestones
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                      Follow the reported progress of this development.
                    </p>
                  </div>
                </div>

                <div className="mt-8 space-y-8">
                  {estate.milestones.map((milestone, index) => {
                    const status = milestone.status || "planned";

                    const statusStyles = {
                      planned: "bg-blue-50 text-blue-700",
                      in_progress: "bg-amber-50 text-amber-700",
                      completed: "bg-green-50 text-green-700",
                      delayed: "bg-red-50 text-red-700",
                    };

                    const statusLabels = {
                      planned: "Planned",
                      in_progress: "In progress",
                      completed: "Completed",
                      delayed: "Delayed",
                    };

                    const milestoneProgress = Math.min(
                      100,
                      Math.max(
                        0,
                        Number(milestone.progressPercentage) || 0,
                      ),
                    );

                    const milestoneMedia = (milestone.media || []).filter(
                      (item) => item?.url,
                    );

                    return (
                      <article
                        key={milestone._id || index}
                        className="relative"
                      >
                        {index !== estate.milestones.length - 1 && (
                          <div className="absolute left-[15px] top-10 h-[calc(100%+2rem)] w-px bg-slate-200" />
                        )}

                        <div className="flex gap-4">
                          <div
                            className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                              status === "completed"
                                ? "bg-green-100 text-green-700"
                                : status === "delayed"
                                  ? "bg-red-100 text-red-700"
                                  : status === "in_progress"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-blue-100 text-blue-700"
                            }`}
                          >
                            {status === "completed" ? (
                              <CheckCircle2 size={17} />
                            ) : (
                              <span className="text-xs font-bold">
                                {index + 1}
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <h3 className="font-semibold text-slate-900">
                                  {milestone.title || milestone.name}
                                </h3>

                                {milestone.date && (
                                  <p className="mt-1 text-xs text-slate-500">
                                    {formatDate(milestone.date)}
                                  </p>
                                )}
                              </div>

                              <span
                                className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
                                  statusStyles[status] ||
                                  "bg-slate-100 text-slate-600"
                                }`}
                              >
                                {statusLabels[status] ||
                                  formatStatus(status)}
                              </span>
                            </div>

                            {milestone.description && (
                              <p className="mt-3 text-sm leading-6 text-slate-600">
                                {milestone.description}
                              </p>
                            )}

                            <div className="mt-4">
                              <div className="flex items-center justify-between text-xs">
                                <span className="font-medium text-slate-500">
                                  Milestone progress
                                </span>

                                <span className="font-bold text-slate-800">
                                  {milestoneProgress}%
                                </span>
                              </div>

                              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className={`h-full rounded-full transition-all duration-700 ${
                                    status === "completed"
                                      ? "bg-green-600"
                                      : status === "delayed"
                                        ? "bg-red-500"
                                        : "bg-[#1769AA]"
                                  }`}
                                  style={{
                                    width: `${milestoneProgress}%`,
                                  }}
                                />
                              </div>
                            </div>

                            {milestoneMedia.length > 0 && (
                              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                                {milestoneMedia.map(
                                  (media, mediaIndex) => (
                                    <figure
                                      key={
                                        media._id ||
                                        `${media.url}-${mediaIndex}`
                                      }
                                      className="overflow-hidden rounded-2xl bg-slate-100"
                                    >
                                      {media.type === "video" ? (
                                        <video
                                          controls
                                          playsInline
                                          preload="metadata"
                                          className="aspect-video w-full bg-black object-cover"
                                        >
                                          <source src={media.url} />
                                          Your browser does not support video
                                          playback.
                                        </video>
                                      ) : (
                                        <img
                                          src={media.url}
                                          alt={
                                            media.caption ||
                                            `${milestone.title || milestone.name} update ${mediaIndex + 1}`
                                          }
                                          loading="lazy"
                                          className="aspect-video w-full object-cover"
                                        />
                                      )}

                                      {media.caption && (
                                        <figcaption className="p-3 text-xs leading-5 text-slate-600">
                                          {media.caption}
                                        </figcaption>
                                      )}
                                    </figure>
                                  ),
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right sidebar */}
          <aside className="h-fit space-y-5">
            {/* Assigned developer */}
            {assignedDeveloper && (
              <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1769AA]">
                    <UserRound size={25} />
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Assigned developer
                    </p>

                    <h2 className="mt-1 font-bold text-slate-900">
                      {getProfessionalName(assignedDeveloper)}
                    </h2>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
                  <ShieldCheck size={17} />
                  Approved Developer
                </div>

                <p className="mt-3 text-sm leading-6 text-slate-600">
                  This professional is assigned to oversee the development
                  of this estate.
                </p>
              </section>
            )}

            {/* Estate enquiry button */}
            <a
              href="#estate-professional-enquiry"
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#159447] px-5 py-3 font-semibold text-white transition hover:bg-[#117a3a]"
            >
              Make an enquiry
            </a>

            {/* Estate enquiry form */}
            <ProfessionalEnquiryForm
              entityType="estate"
              entityId={estate.slug}
              entityName={estate.name}
            />

            <p className="rounded-2xl border border-slate-200 bg-white p-5 text-xs leading-5 text-slate-500">
              Estate information is provided for discovery purposes.
              Property availability and transaction eligibility require
              confirmation.
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}











// import { useCallback, useEffect, useState } from "react";
// import { Link, useParams } from "react-router-dom";

// import {
//   ArrowLeft,
//   ArrowRight,
//   Building2,
//   CalendarDays,
//   CheckCircle2,
//   Clock3,
//   MapPin,
//   RefreshCw,
//   ShieldCheck,
//   UserRound,
// } from "lucide-react";

// import { api } from "../services/api.js";
// import { useToast } from "../context/ToastContext.jsx";

// function formatStatus(status) {
//   const labels = {
//     under_construction: "Under construction",
//     completed: "Completed",
//     planned: "Planned development",
//     paused: "Development paused",
//   };

//   return labels[status] || status?.replaceAll("_", " ") || "Status unavailable";
// }

// function formatDate(value) {
//   if (!value) return "To be announced";

//   const date = new Date(value);

//   if (Number.isNaN(date.getTime())) return "To be announced";

//   return date.toLocaleDateString("en-NG", {
//     day: "numeric",
//     month: "long",
//     year: "numeric",
//   });
// }

// function getProfessionalName(professional) {
//   return [professional?.firstName, professional?.lastName]
//     .filter(Boolean)
//     .join(" ") || "AMANAH ESTATES Professional";
// }

// function DetailSkeleton() {
//   return (
//     <main className="min-h-screen bg-slate-50">
//       <div className="mx-auto max-w-7xl animate-pulse px-4 py-8 sm:px-6 lg:px-8">
//         <div className="mb-8 h-5 w-32 rounded bg-slate-200" />
//         <div className="h-72 rounded-3xl bg-slate-200 md:h-[480px]" />
//         <div className="mt-8 h-8 w-2/3 rounded bg-slate-200" />
//         <div className="mt-4 h-5 w-1/2 rounded bg-slate-200" />
//         <div className="mt-8 grid gap-6 md:grid-cols-3">
//           {[1, 2, 3].map((item) => (
//             <div key={item} className="h-32 rounded-2xl bg-slate-200" />
//           ))}
//         </div>
//       </div>
//     </main>
//   );
// }

// function normalizeGalleryItem(item) {
//   if (typeof item === "string") {
//     return {
//       url: item,
//       type: "image",
//       caption: "",
//     };
//   }

//   return {
//     url: item?.url || item?.imageUrl || "",
//     type: item?.type || "image",
//     caption: item?.caption || "",
//   };
// }

// export default function EstateDetailsPage() {
//   const { slug } = useParams();
//   const { error: showError } = useToast();

//   const [estate, setEstate] = useState(null);
//   const [loading, setLoading] = useState(true);
//   const [loadError, setLoadError] = useState("");

//   const fetchEstate = useCallback(async () => {
//     setLoading(true);
//     setLoadError("");
//     setEstate(null);

//     try {
//       const response = await api.getPublicEstate(slug);

//       if (!response?.success || !response?.data) {
//         throw new Error("Estate details could not be found.");
//       }

//       setEstate(response.data);
//     } catch (err) {
//       const message =
//         err.message || "Unable to load this estate. Please try again.";

//       setLoadError(message);
//       showError(message);
//     } finally {
//       setLoading(false);
//     }
//   }, [slug, showError]);

//   useEffect(() => {
//     fetchEstate();
//   }, [fetchEstate]);

//   if (loading) {
//     return <DetailSkeleton />;
//   }

//   if (loadError || !estate) {
//     return (
//       <main className="min-h-[60vh] bg-slate-50 px-4 py-16">
//         <div className="mx-auto max-w-xl rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
//           <Building2 className="mx-auto h-12 w-12 text-slate-400" />

//           <h1 className="mt-5 text-2xl font-bold text-slate-900">
//             Estate details unavailable
//           </h1>

//           <p className="mt-3 text-sm leading-6 text-slate-600">
//             {loadError || "We could not find the estate you are looking for."}
//           </p>

//           <button
//             type="button"
//             onClick={fetchEstate}
//             className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-semibold text-white transition hover:bg-[#12558b]"
//           >
//             <RefreshCw size={17} />
//             Try again
//           </button>

//           <div className="mt-4">
//             <Link
//               to="/estates"
//               className="text-sm font-semibold text-slate-600 hover:text-[#1769AA]"
//             >
//               Back to estates
//             </Link>
//           </div>
//         </div>
//       </main>
//     );
//   }

//   const location = estate.location || {};
//   const construction = estate.construction || {};

//   // Publicly assigned developer supplied by the backend.
//   const assignedDeveloper = estate.activeAssignment?.developer;

//   const galleryItems = (estate.gallery || [])
//     .map(normalizeGalleryItem)
//     .filter((item) => item.url);

//   const galleryImages = galleryItems.filter((item) => item.type !== "video");
//   const galleryVideos = galleryItems.filter((item) => item.type === "video");

//   const progress = Math.min(
//     100,
//     Math.max(0, Number(construction.progressPercentage) || 0),
//   );

//   return (
//     <main className="min-h-screen bg-slate-50 pb-16">
//       <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
//         <Link
//           to="/estates"
//           className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-[#1769AA]"
//         >
//           <ArrowLeft size={17} />
//           Back to estates
//         </Link>

//         {/* Estate cover */}
//         <section className="mt-6 overflow-hidden rounded-3xl bg-slate-200 shadow-sm">
//           {estate.coverImage ? (
//             <img
//               src={estate.coverImage}
//               alt={`${estate.name} estate`}
//               className="h-[280px] w-full object-cover sm:h-[400px] lg:h-[500px]"
//             />
//           ) : (
//             <div className="flex h-[280px] items-center justify-center sm:h-[400px] lg:h-[500px]">
//               <Building2 className="h-20 w-20 text-slate-400" />
//             </div>
//           )}
//         </section>

//         {/* Estate heading */}
//         <section className="mt-8 flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
//           <div className="max-w-3xl">
//             <div className="flex flex-wrap items-center gap-3">
//               <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold capitalize text-[#1769AA]">
//                 {estate.estateType || "Estate"}
//               </span>

//               <span className="inline-flex items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
//                 <Clock3 size={14} />
//                 {formatStatus(estate.developmentStatus)}
//               </span>
//             </div>

//             <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
//               {estate.name}
//             </h1>

//             <p className="mt-4 flex items-start gap-2 text-slate-600">
//               <MapPin className="mt-1 shrink-0 text-[#1769AA]" size={19} />
//               <span>
//                 {[
//                   location.area,
//                   location.city,
//                   location.state,
//                   location.country,
//                 ]
//                   .filter(Boolean)
//                   .join(", ")}
//               </span>
//             </p>
//           </div>

//           <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:min-w-64">
//             <p className="text-sm text-slate-500">Development progress</p>

//             <div className="mt-2 flex items-end justify-between">
//               <span className="text-3xl font-bold text-slate-900">
//                 {progress}%
//               </span>
//               <span className="text-xs font-medium text-slate-500">
//                 Reported progress
//               </span>
//             </div>

//             <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
//               <div
//                 className="h-full rounded-full bg-[#1769AA] transition-all duration-700"
//                 style={{ width: `${progress}%` }}
//               />
//             </div>
//           </div>
//         </section>

//         {/* Overview and details */}
//         <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_340px]">
//           <div className="space-y-8">
//             {/* About */}
//             <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//               <h2 className="text-xl font-bold text-slate-900">
//                 About this estate
//               </h2>

//               <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-600">
//                 {estate.description ||
//                   "Detailed information about this estate will be available soon."}
//               </p>

//               {location.address && (
//                 <div className="mt-6 rounded-2xl bg-slate-50 p-4">
//                   <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
//                     Estate address
//                   </p>

//                   <p className="mt-2 text-sm leading-6 text-slate-700">
//                     {location.address}
//                   </p>
//                 </div>
//               )}
//             </section>

//             {/* Construction information */}
//             <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//               <div className="flex items-center gap-3">
//                 <Building2 className="text-[#1769AA]" size={22} />

//                 <h2 className="text-xl font-bold text-slate-900">
//                   Development information
//                 </h2>
//               </div>

//               <div className="mt-6 grid gap-4 sm:grid-cols-2">
//                 <div className="rounded-2xl bg-slate-50 p-4">
//                   <p className="text-xs text-slate-500">Construction started</p>

//                   <p className="mt-2 font-semibold text-slate-900">
//                     {formatDate(construction.startDate)}
//                   </p>
//                 </div>

//                 <div className="rounded-2xl bg-slate-50 p-4">
//                   <p className="text-xs text-slate-500">Estimated completion</p>

//                   <p className="mt-2 font-semibold text-slate-900">
//                     {formatDate(construction.estimatedCompletionDate)}
//                   </p>
//                 </div>

//                 <div className="rounded-2xl bg-slate-50 p-4 sm:col-span-2">
//                   <p className="text-xs text-slate-500">Actual completion</p>

//                   <p className="mt-2 font-semibold text-slate-900">
//                     {formatDate(construction.actualCompletionDate)}
//                   </p>
//                 </div>
//               </div>
//             </section>

//             {/* Gallery images */}
//             {galleryImages.length > 0 && (
//               <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//                 <h2 className="text-xl font-bold text-slate-900">
//                   Estate gallery
//                 </h2>

//                 <div className="mt-5 grid gap-4 sm:grid-cols-2">
//                   {galleryImages.map((item, index) => (
//                     <figure key={`${item.url}-${index}`}>
//                       <img
//                         src={item.url}
//                         alt={
//                           item.caption ||
//                           `${estate.name} gallery image ${index + 1}`
//                         }
//                         loading="lazy"
//                         className="h-56 w-full rounded-2xl object-cover"
//                       />

//                       {item.caption && (
//                         <figcaption className="mt-2 text-sm text-slate-600">
//                           {item.caption}
//                         </figcaption>
//                       )}
//                     </figure>
//                   ))}
//                 </div>
//               </section>
//             )}

//             {/* Estate videos */}
//             {galleryVideos.length > 0 && (
//               <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//                 <h2 className="text-xl font-bold text-slate-900">
//                   Estate videos
//                 </h2>

//                 <div className="mt-5 grid gap-6">
//                   {galleryVideos.map((item, index) => (
//                     <figure key={`${item.url}-${index}`}>
//                       <video
//                         controls
//                         playsInline
//                         preload="metadata"
//                         poster={estate.coverImage || undefined}
//                         className="w-full rounded-2xl bg-black"
//                       >
//                         <source src={item.url} />
//                         Your browser does not support video playback.
//                       </video>

//                       {item.caption && (
//                         <figcaption className="mt-3 text-sm text-slate-600">
//                           {item.caption}
//                         </figcaption>
//                       )}
//                     </figure>
//                   ))}
//                 </div>
//               </section>
//             )}

//             {/* Amenities */}
//             {estate.amenities?.length > 0 && (
//               <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//                 <h2 className="text-xl font-bold text-slate-900">
//                   Amenities and facilities
//                 </h2>

//                 <div className="mt-5 grid gap-3 sm:grid-cols-2">
//                   {estate.amenities.map((amenity, index) => (
//                     <div
//                       key={index}
//                       className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-sm text-slate-700"
//                     >
//                       <CheckCircle2
//                         size={17}
//                         className="shrink-0 text-[#1769AA]"
//                       />

//                       {typeof amenity === "string" ? amenity : amenity?.name}
//                     </div>
//                   ))}
//                 </div>
//               </section>
//             )}

//             {/* Highlights */}
//             {estate.highlights?.length > 0 && (
//               <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//                 <h2 className="text-xl font-bold text-slate-900">
//                   Estate highlights
//                 </h2>

//                 <ul className="mt-5 space-y-3">
//                   {estate.highlights.map((highlight, index) => (
//                     <li
//                       key={index}
//                       className="flex items-start gap-3 text-sm leading-6 text-slate-600"
//                     >
//                       <CheckCircle2
//                         size={18}
//                         className="mt-1 shrink-0 text-[#1769AA]"
//                       />

//                       {typeof highlight === "string"
//                         ? highlight
//                         : highlight?.title || highlight?.description}
//                     </li>
//                   ))}
//                 </ul>
//               </section>
//             )}

//             {/* Development milestones */}
//             {estate.milestones?.length > 0 && (
//               <section className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
//                 <div className="flex items-center gap-3">
//                   <CalendarDays className="text-[#1769AA]" size={22} />

//                   <div>
//                     <h2 className="text-xl font-bold text-slate-900">
//                       Development milestones
//                     </h2>

//                     <p className="mt-1 text-sm text-slate-500">
//                       Follow the reported progress of this development.
//                     </p>
//                   </div>
//                 </div>

//                 <div className="mt-8 space-y-8">
//                   {estate.milestones.map((milestone, index) => {
//                     const status = milestone.status || "planned";

//                     const statusStyles = {
//                       planned: "bg-blue-50 text-blue-700",
//                       in_progress: "bg-amber-50 text-amber-700",
//                       completed: "bg-green-50 text-green-700",
//                       delayed: "bg-red-50 text-red-700",
//                     };

//                     const statusLabels = {
//                       planned: "Planned",
//                       in_progress: "In progress",
//                       completed: "Completed",
//                       delayed: "Delayed",
//                     };

//                     const milestoneProgress = Math.min(
//                       100,
//                       Math.max(0, Number(milestone.progressPercentage) || 0),
//                     );

//                     const milestoneMedia = (milestone.media || []).filter(
//                       (item) => item?.url,
//                     );

//                     return (
//                       <article
//                         key={milestone._id || index}
//                         className="relative"
//                       >
//                         {index !== estate.milestones.length - 1 && (
//                           <div className="absolute left-[15px] top-10 h-[calc(100%+2rem)] w-px bg-slate-200" />
//                         )}

//                         <div className="flex gap-4">
//                           <div
//                             className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
//                               status === "completed"
//                                 ? "bg-green-100 text-green-700"
//                                 : status === "delayed"
//                                   ? "bg-red-100 text-red-700"
//                                   : status === "in_progress"
//                                     ? "bg-amber-100 text-amber-700"
//                                     : "bg-blue-100 text-blue-700"
//                             }`}
//                           >
//                             {status === "completed" ? (
//                               <CheckCircle2 size={17} />
//                             ) : (
//                               <span className="text-xs font-bold">
//                                 {index + 1}
//                               </span>
//                             )}
//                           </div>

//                           <div className="min-w-0 flex-1">
//                             <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
//                               <div>
//                                 <h3 className="font-semibold text-slate-900">
//                                   {milestone.title || milestone.name}
//                                 </h3>

//                                 {milestone.date && (
//                                   <p className="mt-1 text-xs text-slate-500">
//                                     {formatDate(milestone.date)}
//                                   </p>
//                                 )}
//                               </div>

//                               <span
//                                 className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
//                                   statusStyles[status] ||
//                                   "bg-slate-100 text-slate-600"
//                                 }`}
//                               >
//                                 {statusLabels[status] || formatStatus(status)}
//                               </span>
//                             </div>

//                             {milestone.description && (
//                               <p className="mt-3 text-sm leading-6 text-slate-600">
//                                 {milestone.description}
//                               </p>
//                             )}

//                             <div className="mt-4">
//                               <div className="flex items-center justify-between text-xs">
//                                 <span className="font-medium text-slate-500">
//                                   Milestone progress
//                                 </span>

//                                 <span className="font-bold text-slate-800">
//                                   {milestoneProgress}%
//                                 </span>
//                               </div>

//                               <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
//                                 <div
//                                   className={`h-full rounded-full transition-all duration-700 ${
//                                     status === "completed"
//                                       ? "bg-green-600"
//                                       : status === "delayed"
//                                         ? "bg-red-500"
//                                         : "bg-[#1769AA]"
//                                   }`}
//                                   style={{
//                                     width: `${milestoneProgress}%`,
//                                   }}
//                                 />
//                               </div>
//                             </div>

//                             {milestoneMedia.length > 0 && (
//                               <div className="mt-5 grid gap-3 sm:grid-cols-2">
//                                 {milestoneMedia.map((media, mediaIndex) => (
//                                   <figure
//                                     key={
//                                       media._id || `${media.url}-${mediaIndex}`
//                                     }
//                                     className="overflow-hidden rounded-2xl bg-slate-100"
//                                   >
//                                     {media.type === "video" ? (
//                                       <video
//                                         controls
//                                         playsInline
//                                         preload="metadata"
//                                         className="aspect-video w-full bg-black object-cover"
//                                       >
//                                         <source src={media.url} />
//                                         Your browser does not support video
//                                         playback.
//                                       </video>
//                                     ) : (
//                                       <img
//                                         src={media.url}
//                                         alt={
//                                           media.caption ||
//                                           `${milestone.title || milestone.name} update ${mediaIndex + 1}`
//                                         }
//                                         loading="lazy"
//                                         className="aspect-video w-full object-cover"
//                                       />
//                                     )}

//                                     {media.caption && (
//                                       <figcaption className="p-3 text-xs leading-5 text-slate-600">
//                                         {media.caption}
//                                       </figcaption>
//                                     )}
//                                   </figure>
//                                 ))}
//                               </div>
//                             )}
//                           </div>
//                         </div>
//                       </article>
//                     );
//                   })}
//                 </div>
//               </section>
//             )}
//           </div>

//           {/* Right sidebar */}
//           <aside className="h-fit space-y-5">
//             {/* Assigned developer */}
//             {assignedDeveloper && (
//               <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-sm">
//                 <div className="flex items-center gap-3">
//                   <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-[#1769AA]">
//                     <UserRound size={25} />
//                   </div>

//                   <div>
//                     <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
//                       Assigned developer
//                     </p>

//                     <h2 className="mt-1 font-bold text-slate-900">
//                       {getProfessionalName(assignedDeveloper)}
//                     </h2>
//                   </div>
//                 </div>

//                 <div className="mt-5 flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2 text-sm font-medium text-green-700">
//                   <ShieldCheck size={17} />
//                   Approved Developer
//                 </div>

//                 <p className="mt-3 text-sm leading-6 text-slate-600">
//                   This professional is assigned to oversee the development of
//                   this estate.
//                 </p>
//               </section>
//             )}

//             {/* Enquiry panel */}
//             <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
//               <div className="flex items-center gap-3">
//                 <ShieldCheck className="text-[#1769AA]" size={24} />

//                 <h2 className="font-bold text-slate-900">
//                   Interested in this estate?
//                 </h2>
//               </div>

//               <p className="mt-4 text-sm leading-6 text-slate-600">
//                 Contact the AMANAH ESTATES team to enquire about this
//                 development and receive information about available properties.
//               </p>

//               <Link
//                 to="/contact"
//                 className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-semibold text-white transition hover:bg-[#12558b]"
//               >
//                 Make an enquiry
//                 <ArrowRight size={17} />
//               </Link>

//               <p className="mt-4 text-xs leading-5 text-slate-500">
//                 Estate information is provided for discovery purposes. Property
//                 availability and transaction eligibility require confirmation.
//               </p>
//             </section>
//           </aside>
//         </div>
//       </div>
//     </main>
//   );
// }
