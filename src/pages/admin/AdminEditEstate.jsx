
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Save,
  Upload,
  ImagePlus,
  Video,
  Trash2,
  MapPin,
  Building2,
  RefreshCw,
  AlertCircle,
  Plus,
  CalendarDays,
  Clock,
  CheckCircle2,
  CircleDashed,
  X,
} from "lucide-react";

import { api } from "../../services/api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { PageSkeleton } from "../../components/ui/LoadingState.jsx";

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-4 focus:ring-blue-100";

const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#12558B] disabled:cursor-not-allowed disabled:opacity-50";

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

const dangerButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50";

const emptyForm = {
  name: "",
  description: "",
  estateType: "residential",
  developmentStatus: "under_construction",
  area: "",
  address: "",
  city: "",
  state: "",
  country: "Nigeria",
  progressPercentage: "0",
  startDate: "",
  estimatedCompletionDate: "",
  actualCompletionDate: "",
  amenities: "",
  highlights: "",
};

const milestoneStatuses = [
  { value: "planned", label: "Planned" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "delayed", label: "Delayed" },
];

function toDateInput(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toISOString().slice(0, 10);
}

function toDateValue(value) {
  return value ? new Date(`${value}T00:00:00.000Z`) : null;
}

function splitLines(value) {
  return value
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function getGallery(estate) {
  return Array.isArray(estate?.gallery) ? estate.gallery : [];
}

function getMilestoneKey(milestone) {
  return milestone._id || milestone.clientKey;
}

function getMilestoneMedia(milestone) {
  return Array.isArray(milestone?.media) ? milestone.media : [];
}

function validateFiles(files, type, notifyError) {
  const imageTypes = ["image/jpeg", "image/png", "image/webp"];

  const videoTypes = [
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-m4v",
    "video/x-msvideo",
    "video/avi",
  ];

  const allowedTypes = type === "image" ? imageTypes : videoTypes;
  const maxSize =
    type === "image"
      ? 10 * 1024 * 1024
      : 100 * 1024 * 1024;

  for (const file of files) {
    if (!allowedTypes.includes(file.type)) {
      notifyError(`Unsupported ${type} format: ${file.name}`);
      return false;
    }

    if (file.size > maxSize) {
      notifyError(
        `${file.name} exceeds the ${
          type === "image" ? "10 MB" : "100 MB"
        } limit.`
      );
      return false;
    }
  }

  return true;
}

function getMilestoneStatusStyle(status) {
  switch (status) {
    case "completed":
      return "bg-green-50 text-green-700 border-green-200";

    case "in_progress":
      return "bg-blue-50 text-blue-700 border-blue-200";

    case "delayed":
      return "bg-red-50 text-red-700 border-red-200";

    default:
      return "bg-slate-100 text-slate-600 border-slate-200";
  }
}

export default function AdminEditEstate() {
  const { estateId } = useParams();
  const { token } = useAuth();
  const { success, error, info } = useToast();

  const [estate, setEstate] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [milestones, setMilestones] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [coverUploading, setCoverUploading] = useState(false);
  const [imagesUploading, setImagesUploading] = useState(false);
  const [videosUploading, setVideosUploading] = useState(false);

  const [deletingMedia, setDeletingMedia] = useState({});
  const [milestoneUploads, setMilestoneUploads] = useState({});
  const [deletingMilestoneMedia, setDeletingMilestoneMedia] =
    useState({});

  const [coverFile, setCoverFile] = useState(null);
  const [imageFiles, setImageFiles] = useState([]);
  const [videoFiles, setVideoFiles] = useState([]);

  const [milestoneFileInputs, setMilestoneFileInputs] = useState({});

  const isArchived = estate?.publicationStatus === "archived";

  // =========================================================
  // LOAD ESTATE
  // =========================================================

  const fetchEstate = useCallback(async () => {
    if (!token) {
      setLoading(false);
      error("Your admin session is unavailable. Please sign in again.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.getAdminEstate(estateId, token);
      const data = response.data;

      if (!data) {
        throw new Error("Estate details were not returned.");
      }

      setEstate(data);

      setForm({
        name: data.name || "",
        description: data.description || "",
        estateType: data.estateType || "residential",
        developmentStatus:
          data.developmentStatus || "under_construction",

        area: data.location?.area || "",
        address: data.location?.address || "",
        city: data.location?.city || "",
        state: data.location?.state || "",
        country: data.location?.country || "Nigeria",

        progressPercentage: String(
          data.construction?.progressPercentage ?? 0
        ),

        startDate: toDateInput(data.construction?.startDate),

        estimatedCompletionDate: toDateInput(
          data.construction?.estimatedCompletionDate
        ),

        actualCompletionDate: toDateInput(
          data.construction?.actualCompletionDate
        ),

        amenities: Array.isArray(data.amenities)
          ? data.amenities.join("\n")
          : "",

        highlights: Array.isArray(data.highlights)
          ? data.highlights.join("\n")
          : "",
      });

      setMilestones(
        (Array.isArray(data.milestones) ? data.milestones : []).map(
          (milestone) => ({
            ...milestone,
            clientKey: milestone._id || `existing-${Date.now()}-${Math.random()}`,
            title: milestone.title || "",
            description: milestone.description || "",
            date: toDateInput(milestone.date),
            status: milestone.status || "planned",
            progressPercentage: String(
              milestone.progressPercentage ?? 0
            ),
            media: Array.isArray(milestone.media)
              ? milestone.media
              : [],
          })
        )
      );

      setMilestoneUploads({});
      setMilestoneFileInputs({});
    } catch (err) {
      error(err.message || "Unable to load estate details.");
    } finally {
      setLoading(false);
    }
  }, [estateId, token, error]);

  useEffect(() => {
    fetchEstate();
  }, [fetchEstate]);

  // =========================================================
  // GENERAL FORM HANDLERS
  // =========================================================

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  // =========================================================
  // MILESTONE MANAGEMENT
  // =========================================================

  function addMilestone() {
    if (isArchived) return;

    setMilestones((current) => [
      ...current,
      {
        clientKey: `new-${Date.now()}-${Math.random()}`,
        title: "",
        description: "",
        date: "",
        status: "planned",
        progressPercentage: "0",
        media: [],
      },
    ]);
  }

  function updateMilestone(index, field, value) {
    setMilestones((current) =>
      current.map((milestone, milestoneIndex) =>
        milestoneIndex === index
          ? { ...milestone, [field]: value }
          : milestone
      )
    );
  }

  function removeMilestone(index) {
    if (isArchived || saving) return;

    const milestone = milestones[index];

    if (!milestone) return;

    const media = getMilestoneMedia(milestone);

    if (media.length > 0) {
      error(
        "Remove this milestone's images and videos before deleting the milestone."
      );
      return;
    }

    const confirmed = window.confirm(
      `Remove the milestone "${milestone.title || "Untitled milestone"}"? Save your estate changes afterward to confirm the removal.`
    );

    if (!confirmed) return;

    setMilestones((current) =>
      current.filter((_, milestoneIndex) => milestoneIndex !== index)
    );

    info("Milestone removed from the editor. Save the estate to apply the change.");
  }

  function validateMilestones() {
    for (let index = 0; index < milestones.length; index += 1) {
      const milestone = milestones[index];

      if (!milestone.title.trim()) {
        error(`Enter a title for milestone ${index + 1}.`);
        return false;
      }

      if (!milestone.date) {
        error(`Select a date for milestone "${milestone.title}".`);
        return false;
      }

      const progress = Number(milestone.progressPercentage);

      if (
        !Number.isFinite(progress) ||
        progress < 0 ||
        progress > 100
      ) {
        error(
          `Progress for "${milestone.title}" must be between 0 and 100.`
        );
        return false;
      }

      if (
        !milestoneStatuses.some(
          (item) => item.value === milestone.status
        )
      ) {
        error(`Choose a valid status for "${milestone.title}".`);
        return false;
      }
    }

    return true;
  }

  function updateMilestoneSelectedFiles(milestone, type, files) {
    const key = getMilestoneKey(milestone);

    setMilestoneUploads((current) => ({
      ...current,
      [key]: {
        ...(current[key] || {}),
        [type]: files,
      },
    }));
  }

  function clearMilestoneSelectedFiles(milestone, type) {
    const key = getMilestoneKey(milestone);

    setMilestoneUploads((current) => ({
      ...current,
      [key]: {
        ...(current[key] || {}),
        [type]: [],
      },
    }));

    setMilestoneFileInputs((current) => ({
      ...current,
      [`${key}-${type}`]: Date.now(),
    }));
  }

  async function handleMilestoneMediaUpload(milestone, type) {
    if (isArchived) {
      error("Restore this estate before uploading milestone media.");
      return;
    }

    if (!milestone?._id) {
      error(
        "Save the estate and milestone first. You can upload media after the milestone has been saved."
      );
      return;
    }

    const key = getMilestoneKey(milestone);
    const selectedFiles = milestoneUploads[key]?.[type] || [];

    if (!selectedFiles.length) {
      error(`Select at least one milestone ${type} first.`);
      return;
    }

    if (!validateFiles(selectedFiles, type, error)) return;

    const existingMedia = getMilestoneMedia(milestone);
    const existingCount = existingMedia.filter(
      (item) => item.type === type
    ).length;

    const maximum = type === "image" ? 10 : 3;

    if (existingCount + selectedFiles.length > maximum) {
      error(
        `A milestone can have a maximum of ${maximum} ${type}${
          maximum === 1 ? "" : "s"
        }.`
      );
      return;
    }

    const uploadKey = `${key}-${type}`;

    try {
      setMilestoneUploads((current) => ({
        ...current,
        [`busy-${uploadKey}`]: true,
      }));

      if (type === "image") {
        await api.uploadAdminEstateMilestoneImages(
          estateId,
          milestone._id,
          selectedFiles,
          token
        );
      } else {
        await api.uploadAdminEstateMilestoneVideos(
          estateId,
          milestone._id,
          selectedFiles,
          token
        );
      }

      clearMilestoneSelectedFiles(milestone, type);

      success(`Milestone ${type}s uploaded successfully.`);
      await fetchEstate();
    } catch (err) {
      error(
        err.message || `Unable to upload milestone ${type}s.`
      );
    } finally {
      setMilestoneUploads((current) => ({
        ...current,
        [`busy-${uploadKey}`]: false,
      }));
    }
  }

  async function handleDeleteMilestoneMedia(milestone, media) {
    if (isArchived) return;

    if (!milestone?._id || !media?._id) {
      error("This milestone media item does not have a valid ID.");
      return;
    }

    const confirmed = window.confirm(
      "Remove this media item from the milestone?"
    );

    if (!confirmed) return;

    const deleteKey = `${milestone._id}-${media._id}`;

    try {
      setDeletingMilestoneMedia((current) => ({
        ...current,
        [deleteKey]: true,
      }));

      await api.deleteAdminEstateMilestoneMedia(
        estateId,
        milestone._id,
        media._id,
        token
      );

      success("Milestone media removed successfully.");
      await fetchEstate();
    } catch (err) {
      error(err.message || "Unable to remove milestone media.");
    } finally {
      setDeletingMilestoneMedia((current) => ({
        ...current,
        [deleteKey]: false,
      }));
    }
  }

  // =========================================================
  // SAVE ESTATE AND MILESTONES
  // =========================================================

  async function handleSave(event) {
    event.preventDefault();

    if (!estate) return;

    if (isArchived) {
      error("Restore this estate before editing it.");
      return;
    }

    if (!validateMilestones()) return;

    const progress = Number(form.progressPercentage);

    if (
      !Number.isFinite(progress) ||
      progress < 0 ||
      progress > 100
    ) {
      error("Development progress must be between 0 and 100.");
      return;
    }

    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !form.city.trim() ||
      !form.state.trim() ||
      !form.country.trim()
    ) {
      error("Complete all required estate information.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        estateType: form.estateType,
        developmentStatus: form.developmentStatus,

        location: {
          area: form.area.trim(),
          address: form.address.trim(),
          city: form.city.trim(),
          state: form.state.trim(),
          country: form.country.trim(),
        },

        construction: {
          progressPercentage: progress,
          startDate: toDateValue(form.startDate),
          estimatedCompletionDate: toDateValue(
            form.estimatedCompletionDate
          ),
          actualCompletionDate: toDateValue(
            form.actualCompletionDate
          ),
        },

        amenities: splitLines(form.amenities),
        highlights: splitLines(form.highlights),

        milestones: milestones.map((milestone) => ({
          ...(milestone._id ? { _id: milestone._id } : {}),
          title: milestone.title.trim(),
          description: milestone.description.trim(),
          date: toDateValue(milestone.date),
          status: milestone.status,
          progressPercentage: Number(
            milestone.progressPercentage
          ),
          media: getMilestoneMedia(milestone),
        })),
      };

      await api.updateAdminEstate(estateId, payload, token);

      success("Estate details and construction milestones updated successfully.");

      await fetchEstate();
    } catch (err) {
      error(err.message || "Unable to update estate details.");
    } finally {
      setSaving(false);
    }
  }

  // =========================================================
  // COVER IMAGE
  // =========================================================

  async function handleCoverUpload(event) {
    event.preventDefault();

    if (isArchived) return;

    if (!coverFile) {
      error("Select a cover image first.");
      return;
    }

    if (!validateFiles([coverFile], "image", error)) return;

    try {
      setCoverUploading(true);

      await api.uploadAdminEstateCover(
        estateId,
        coverFile,
        token
      );

      setCoverFile(null);

      success("Estate cover image updated successfully.");
      await fetchEstate();
    } catch (err) {
      error(err.message || "Unable to upload cover image.");
    } finally {
      setCoverUploading(false);
    }
  }

  // =========================================================
  // ESTATE GALLERY
  // =========================================================

  async function handleGalleryUpload(type) {
    if (isArchived) return;

    const isImage = type === "image";
    const files = isImage ? imageFiles : videoFiles;

    if (!files.length) {
      error(`Select at least one gallery ${type} first.`);
      return;
    }

    if (!validateFiles(files, type, error)) return;

    const gallery = getGallery(estate);

    const existingCount = gallery.filter(
      (item) => item.type === type
    ).length;

    const maximum = isImage ? 10 : 3;

    if (existingCount + files.length > maximum) {
      error(
        `You can have a maximum of ${maximum} gallery ${type}${
          maximum === 1 ? "" : "s"
        }.`
      );
      return;
    }

    try {
      if (isImage) {
        setImagesUploading(true);

        await api.uploadAdminEstateGalleryImages(
          estateId,
          files,
          token
        );
      } else {
        setVideosUploading(true);

        await api.uploadAdminEstateGalleryVideos(
          estateId,
          files,
          token
        );
      }

      if (isImage) {
        setImageFiles([]);

        const input = document.getElementById(
          "estate-gallery-images"
        );

        if (input) input.value = "";
      } else {
        setVideoFiles([]);

        const input = document.getElementById(
          "estate-gallery-videos"
        );

        if (input) input.value = "";
      }

      success(`Gallery ${type}s uploaded successfully.`);
      await fetchEstate();
    } catch (err) {
      error(err.message || `Unable to upload gallery ${type}s.`);
    } finally {
      setImagesUploading(false);
      setVideosUploading(false);
    }
  }

  async function handleDeleteMedia(media) {
    if (isArchived) return;

    if (!media?._id) {
      error("This gallery item has no valid media ID.");
      return;
    }

    if (!window.confirm("Remove this item from the estate gallery?")) {
      return;
    }

    try {
      setDeletingMedia((current) => ({
        ...current,
        [media._id]: true,
      }));

      await api.deleteAdminEstateGalleryMedia(
        estateId,
        media._id,
        token
      );

      success("Gallery item removed successfully.");
      await fetchEstate();
    } catch (err) {
      error(err.message || "Unable to remove this gallery item.");
    } finally {
      setDeletingMedia((current) => ({
        ...current,
        [media._id]: false,
      }));
    }
  }

  // =========================================================
  // LOADING AND ERROR STATES
  // =========================================================

  if (loading) {
    return <PageSkeleton />;
  }

  if (!estate) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <div className="flex items-center gap-3 text-red-700">
            <AlertCircle size={20} />

            <p className="font-semibold">
              Unable to load this estate.
            </p>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={fetchEstate}
              className={primaryButton}
            >
              <RefreshCw size={16} />
              Retry
            </button>

            <Link
              to="/admin/estates"
              className={secondaryButton}
            >
              Back to estates
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // =========================================================
  // DERIVED VALUES
  // =========================================================

  const gallery = getGallery(estate);

  const imageCount = gallery.filter(
    (item) => item.type === "image"
  ).length;

  const videoCount = gallery.filter(
    (item) => item.type === "video"
  ).length;

  const completedMilestones = milestones.filter(
    (item) => item.status === "completed"
  ).length;

  const milestoneCount = milestones.length;

  const coverImageUrl =
    typeof estate.coverImage === "string"
      ? estate.coverImage
      : estate.coverImage?.url;

  // =========================================================
  // PAGE
  // =========================================================

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* PAGE HEADER */}

      <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <Link
            to="/admin/estates"
            className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#1769AA] hover:underline"
          >
            <ArrowLeft size={16} />
            Back to estates
          </Link>

          <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-[#1769AA]">
            Estate Management
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Edit Estate
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage estate information, construction milestones, media,
            and public-facing project updates.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={fetchEstate}
            disabled={loading || saving}
            className={secondaryButton}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          <Link
            to="/admin/estates"
            className={secondaryButton}
          >
            Estate directory
          </Link>
        </div>
      </div>

      {isArchived && (
        <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          This estate is archived. Restore it from the estate directory
          before making changes.
        </div>
      )}

      {/* MAIN ESTATE FORM */}

      <form
        onSubmit={handleSave}
        className="mb-8 space-y-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
      >
        {/* ESTATE INFORMATION */}

        <section>
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1769AA]">
              <Building2 size={22} />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Estate information
              </h2>

              <p className="text-sm text-slate-500">
                Update the main details displayed to prospective buyers.
              </p>
            </div>
          </div>

          <fieldset
            disabled={saving || isArchived}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Estate name *
                </label>

                <input
                  required
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Estate type
                </label>

                <select
                  name="estateType"
                  value={form.estateType}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="residential">Residential</option>
                  <option value="commercial">Commercial</option>
                  <option value="mixed_use">Mixed use</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Development status
                </label>

                <select
                  name="developmentStatus"
                  value={form.developmentStatus}
                  onChange={handleChange}
                  className={inputClass}
                >
                  <option value="under_construction">
                    Under construction
                  </option>
                  <option value="completed">Completed</option>
                  <option value="paused">Paused</option>
                </select>
              </div>

              <div>
                <label className={labelClass}>
                  Development progress (%)
                </label>

                <input
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  name="progressPercentage"
                  value={form.progressPercentage}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>
                Estate description *
              </label>

              <textarea
                required
                rows={5}
                name="description"
                value={form.description}
                onChange={handleChange}
                className={inputClass}
              />
            </div>

            {/* LOCATION */}

            <div className="border-t border-slate-100 pt-6">
              <h3 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
                <MapPin size={18} className="text-[#1769AA]" />
                Estate location
              </h3>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <div>
                  <label className={labelClass}>
                    Area / neighbourhood
                  </label>

                  <input
                    name="area"
                    value={form.area}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Street address
                  </label>

                  <input
                    name="address"
                    value={form.address}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>City *</label>

                  <input
                    required
                    name="city"
                    value={form.city}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>State *</label>

                  <input
                    required
                    name="state"
                    value={form.state}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Country *</label>

                  <input
                    required
                    name="country"
                    value={form.country}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* CONSTRUCTION DATES */}

            <div className="border-t border-slate-100 pt-6">
              <h3 className="mb-4 font-bold text-slate-900">
                Construction overview
              </h3>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div>
                  <label className={labelClass}>
                    Start date
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={form.startDate}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Estimated completion
                  </label>

                  <input
                    type="date"
                    name="estimatedCompletionDate"
                    value={form.estimatedCompletionDate}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Actual completion
                  </label>

                  <input
                    type="date"
                    name="actualCompletionDate"
                    value={form.actualCompletionDate}
                    onChange={handleChange}
                    className={inputClass}
                  />
                </div>
              </div>
            </div>

            {/* AMENITIES AND HIGHLIGHTS */}

            <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 md:grid-cols-2">
              <div>
                <label className={labelClass}>
                  Amenities
                </label>

                <textarea
                  rows={5}
                  name="amenities"
                  value={form.amenities}
                  onChange={handleChange}
                  placeholder={
                    "Swimming pool\n24-hour security\nRecreation centre"
                  }
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter one amenity per line.
                </p>
              </div>

              <div>
                <label className={labelClass}>
                  Highlights
                </label>

                <textarea
                  rows={5}
                  name="highlights"
                  value={form.highlights}
                  onChange={handleChange}
                  placeholder={
                    "Strategic location\nModern infrastructure\nFlexible payment options"
                  }
                  className={inputClass}
                />

                <p className="mt-2 text-xs text-slate-500">
                  Enter one highlight per line.
                </p>
              </div>
            </div>
          </fieldset>
        </section>

        {/* CONSTRUCTION MILESTONES */}

        <section className="border-t border-slate-200 pt-7">
          <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <CalendarDays
                  size={21}
                  className="text-[#1769AA]"
                />

                <h2 className="text-xl font-bold text-slate-900">
                  Construction milestones
                </h2>
              </div>

              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                Create a project timeline showing important construction
                stages, their expected dates, progress, and supporting
                photos or videos.
              </p>
            </div>

            <button
              type="button"
              onClick={addMilestone}
              disabled={saving || isArchived}
              className={primaryButton}
            >
              <Plus size={17} />
              Add milestone
            </button>
          </div>

          {/* MILESTONE SUMMARY */}

          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold text-slate-500">
                Total milestones
              </p>

              <p className="mt-1 text-2xl font-bold text-slate-900">
                {milestoneCount}
              </p>
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="text-xs font-semibold text-green-700">
                Completed
              </p>

              <p className="mt-1 text-2xl font-bold text-green-800">
                {completedMilestones}
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-blue-200 bg-blue-50 p-4 sm:col-span-1">
              <p className="text-xs font-semibold text-blue-700">
                Remaining
              </p>

              <p className="mt-1 text-2xl font-bold text-blue-800">
                {milestoneCount - completedMilestones}
              </p>
            </div>
          </div>

          {milestones.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-5 py-12 text-center">
              <CalendarDays
                size={34}
                className="mx-auto mb-3 text-slate-400"
              />

              <h3 className="font-bold text-slate-800">
                No construction milestones yet
              </h3>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                Add milestones such as land preparation, foundation,
                structural work, roofing, finishing, and project completion.
              </p>

              <button
                type="button"
                onClick={addMilestone}
                disabled={saving || isArchived}
                className={`${primaryButton} mt-5`}
              >
                <Plus size={16} />
                Create first milestone
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {milestones.map((milestone, index) => {
                const key = getMilestoneKey(milestone);
                const media = getMilestoneMedia(milestone);

                const milestoneImages = media.filter(
                  (item) => item.type === "image"
                );

                const milestoneVideos = media.filter(
                  (item) => item.type === "video"
                );

                const selectedImages =
                  milestoneUploads[key]?.image || [];

                const selectedVideos =
                  milestoneUploads[key]?.video || [];

                const imageBusy = Boolean(
                  milestoneUploads[`busy-${key}-image`]
                );

                const videoBusy = Boolean(
                  milestoneUploads[`busy-${key}-video`]
                );

                const imageInputId = `milestone-images-${key}`;
                const videoInputId = `milestone-videos-${key}`;

                return (
                  <article
                    key={key}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    {/* MILESTONE HEADER */}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50 px-4 py-4 sm:px-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 font-bold text-[#1769AA]">
                          {index + 1}
                        </div>

                        <div>
                          <p className="font-bold text-slate-900">
                            Milestone {index + 1}
                          </p>

                          <p className="text-xs text-slate-500">
                            {milestone._id
                              ? "Saved milestone"
                              : "New milestone · Not saved yet"}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${getMilestoneStatusStyle(
                            milestone.status
                          )}`}
                        >
                          {milestoneStatuses.find(
                            (item) =>
                              item.value === milestone.status
                          )?.label || "Planned"}
                        </span>

                        <button
                          type="button"
                          onClick={() => removeMilestone(index)}
                          disabled={saving || isArchived}
                          className={dangerButton}
                        >
                          <Trash2 size={14} />
                          Remove milestone
                        </button>
                      </div>
                    </div>

                    {/* MILESTONE DETAILS */}

                    <div className="space-y-5 p-4 sm:p-5">
                      <fieldset
                        disabled={saving || isArchived}
                        className="space-y-5"
                      >
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          <div>
                            <label className={labelClass}>
                              Milestone title *
                            </label>

                            <input
                              required
                              value={milestone.title}
                              onChange={(event) =>
                                updateMilestone(
                                  index,
                                  "title",
                                  event.target.value
                                )
                              }
                              placeholder="e.g. Foundation completed"
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>
                              Expected date *
                            </label>

                            <input
                              required
                              type="date"
                              value={milestone.date}
                              onChange={(event) =>
                                updateMilestone(
                                  index,
                                  "date",
                                  event.target.value
                                )
                              }
                              className={inputClass}
                            />
                          </div>

                          <div>
                            <label className={labelClass}>
                              Milestone status
                            </label>

                            <select
                              value={milestone.status}
                              onChange={(event) =>
                                updateMilestone(
                                  index,
                                  "status",
                                  event.target.value
                                )
                              }
                              className={inputClass}
                            >
                              {milestoneStatuses.map((status) => (
                                <option
                                  key={status.value}
                                  value={status.value}
                                >
                                  {status.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className={labelClass}>
                              Milestone progress (%)
                            </label>

                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              value={milestone.progressPercentage}
                              onChange={(event) =>
                                updateMilestone(
                                  index,
                                  "progressPercentage",
                                  event.target.value
                                )
                              }
                              className={inputClass}
                            />
                          </div>
                        </div>

                        <div>
                          <label className={labelClass}>
                            Milestone description
                          </label>

                          <textarea
                            rows={3}
                            value={milestone.description}
                            onChange={(event) =>
                              updateMilestone(
                                index,
                                "description",
                                event.target.value
                              )
                            }
                            placeholder="Describe the work completed or planned for this stage..."
                            className={inputClass}
                          />
                        </div>
                      </fieldset>

                      {/* PROGRESS BAR */}

                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <span className="text-xs font-semibold text-slate-600">
                            Stage progress
                          </span>

                          <span className="text-sm font-bold text-[#1769AA]">
                            {Number(
                              milestone.progressPercentage || 0
                            ) || 0}
                            %
                          </span>
                        </div>

                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#1769AA] transition-all"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.max(
                                  0,
                                  Number(
                                    milestone.progressPercentage
                                  ) || 0
                                )
                              )}%`,
                            }}
                          />
                        </div>
                      </div>

                      {/* MILESTONE MEDIA */}

                      <div className="border-t border-slate-100 pt-5">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                          <div>
                            <h4 className="font-bold text-slate-900">
                              Milestone media
                            </h4>

                            <p className="mt-1 text-xs text-slate-500">
                              Add photos and videos documenting this stage.
                            </p>
                          </div>

                          <div className="flex gap-2">
                            <span className="rounded-full bg-blue-50 px-3 py-1.5 text-xs font-semibold text-[#1769AA]">
                              {milestoneImages.length}/10 images
                            </span>

                            <span className="rounded-full bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                              {milestoneVideos.length}/3 videos
                            </span>
                          </div>
                        </div>

                        {!milestone._id && (
                          <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-800">
                            <AlertCircle
                              size={16}
                              className="mt-0.5 shrink-0"
                            />

                            <p>
                              Save the estate changes first. Once this
                              milestone has been saved, you can upload
                              its images and videos.
                            </p>
                          </div>
                        )}

                        {/* MEDIA UPLOAD CONTROLS */}

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div className="rounded-xl border border-dashed border-slate-300 p-4">
                            <h5 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                              <ImagePlus
                                size={17}
                                className="text-[#1769AA]"
                              />
                              Milestone images
                            </h5>

                            <p className="mb-3 text-xs leading-5 text-slate-500">
                              JPG, PNG or WebP. Maximum 10 images per
                              milestone, 10 MB each.
                            </p>

                            <input
                              key={
                                milestoneFileInputs[
                                  `${key}-image`
                                ] || imageInputId
                              }
                              id={imageInputId}
                              type="file"
                              multiple
                              accept="image/jpeg,image/png,image/webp"
                              disabled={
                                !milestone._id ||
                                saving ||
                                isArchived ||
                                imageBusy ||
                                milestoneImages.length >= 10
                              }
                              onChange={(event) =>
                                updateMilestoneSelectedFiles(
                                  milestone,
                                  "image",
                                  Array.from(
                                    event.target.files || []
                                  )
                                )
                              }
                              className="block w-full text-xs text-slate-600"
                            />

                            {selectedImages.length > 0 && (
                              <p className="mt-2 text-xs text-slate-500">
                                {selectedImages.length} image(s)
                                selected
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleMilestoneMediaUpload(
                                  milestone,
                                  "image"
                                )
                              }
                              disabled={
                                !milestone._id ||
                                !selectedImages.length ||
                                imageBusy ||
                                isArchived ||
                                milestoneImages.length >= 10
                              }
                              className={`${primaryButton} mt-4 w-full`}
                            >
                              <Upload size={14} />

                              {imageBusy
                                ? "Uploading..."
                                : "Upload images"}
                            </button>
                          </div>

                          <div className="rounded-xl border border-dashed border-slate-300 p-4">
                            <h5 className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-800">
                              <Video
                                size={17}
                                className="text-[#1769AA]"
                              />
                              Milestone videos
                            </h5>

                            <p className="mb-3 text-xs leading-5 text-slate-500">
                              MP4, WebM, MOV, M4V or AVI. Maximum 3
                              videos per milestone, 100 MB each.
                            </p>

                            <input
                              key={
                                milestoneFileInputs[
                                  `${key}-video`
                                ] || videoInputId
                              }
                              id={videoInputId}
                              type="file"
                              multiple
                              accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-msvideo,video/avi"
                              disabled={
                                !milestone._id ||
                                saving ||
                                isArchived ||
                                videoBusy ||
                                milestoneVideos.length >= 3
                              }
                              onChange={(event) =>
                                updateMilestoneSelectedFiles(
                                  milestone,
                                  "video",
                                  Array.from(
                                    event.target.files || []
                                  )
                                )
                              }
                              className="block w-full text-xs text-slate-600"
                            />

                            {selectedVideos.length > 0 && (
                              <p className="mt-2 text-xs text-slate-500">
                                {selectedVideos.length} video(s)
                                selected
                              </p>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleMilestoneMediaUpload(
                                  milestone,
                                  "video"
                                )
                              }
                              disabled={
                                !milestone._id ||
                                !selectedVideos.length ||
                                videoBusy ||
                                isArchived ||
                                milestoneVideos.length >= 3
                              }
                              className={`${primaryButton} mt-4 w-full`}
                            >
                              <Upload size={14} />

                              {videoBusy
                                ? "Uploading..."
                                : "Upload videos"}
                            </button>
                          </div>
                        </div>

                        {/* EXISTING MILESTONE MEDIA */}

                        {media.length === 0 ? (
                          <div className="mt-4 rounded-xl bg-slate-50 px-4 py-7 text-center">
                            <ImagePlus
                              size={25}
                              className="mx-auto mb-2 text-slate-400"
                            />

                            <p className="text-sm font-semibold text-slate-700">
                              No media uploaded for this milestone
                            </p>
                          </div>
                        ) : (
                          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {media.map((item) => {
                              const deleteKey = `${milestone._id}-${item._id}`;

                              return (
                                <article
                                  key={item._id || item.url}
                                  className="overflow-hidden rounded-xl border border-slate-200"
                                >
                                  {item.type === "video" ? (
                                    <video
                                      src={item.url}
                                      controls
                                      preload="metadata"
                                      className="h-44 w-full bg-slate-950 object-contain"
                                    />
                                  ) : (
                                    <img
                                      src={item.url}
                                      alt={
                                        item.caption ||
                                        milestone.title
                                      }
                                      loading="lazy"
                                      className="h-44 w-full object-cover"
                                    />
                                  )}

                                  <div className="flex items-center justify-between gap-2 p-3">
                                    <span className="text-xs font-semibold capitalize text-slate-600">
                                      {item.type || "Media"}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleDeleteMilestoneMedia(
                                          milestone,
                                          item
                                        )
                                      }
                                      disabled={
                                        isArchived ||
                                        Boolean(
                                          deletingMilestoneMedia[
                                            deleteKey
                                          ]
                                        )
                                      }
                                      className={dangerButton}
                                    >
                                      <Trash2 size={13} />

                                      {deletingMilestoneMedia[
                                        deleteKey
                                      ]
                                        ? "Removing..."
                                        : "Remove"}
                                    </button>
                                  </div>
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* SAVE BUTTONS */}

        <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
          <Link
            to="/admin/estates"
            className={secondaryButton}
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving || isArchived}
            className={primaryButton}
          >
            <Save size={16} />

            {saving
              ? "Saving changes..."
              : "Save estate and milestones"}
          </button>
        </div>
      </form>

      {/* ESTATE COVER IMAGE */}

      <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5">
          <h2 className="text-xl font-bold text-slate-900">
            Estate cover image
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Replace the main image used on the estate showcase.
          </p>
        </div>

        {coverImageUrl && (
          <img
            src={coverImageUrl}
            alt={`${estate.name} cover`}
            className="mb-5 h-64 w-full rounded-xl object-cover"
          />
        )}

        <form
          onSubmit={handleCoverUpload}
          className="flex flex-col gap-4 sm:flex-row sm:items-center"
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={coverUploading || isArchived}
            onChange={(event) =>
              setCoverFile(event.target.files?.[0] || null)
            }
            className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1769AA] file:px-4 file:py-2 file:font-semibold file:text-white"
          />

          <button
            type="submit"
            disabled={!coverFile || coverUploading || isArchived}
            className={primaryButton}
          >
            <Upload size={16} />

            {coverUploading ? "Uploading..." : "Replace cover"}
          </button>
        </form>
      </section>

      {/* ESTATE GALLERY */}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Estate gallery
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Upload and manage the images and videos shown on the
              public estate page.
            </p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <span className="rounded-full bg-blue-50 px-3 py-2 text-[#1769AA]">
              {imageCount}/10 images
            </span>

            <span className="rounded-full bg-amber-50 px-3 py-2 text-amber-700">
              {videoCount}/3 videos
            </span>
          </div>
        </div>

        {/* GALLERY UPLOAD */}

        <div className="mb-7 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-xl border border-dashed border-slate-300 p-4">
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
              <ImagePlus
                size={18}
                className="text-[#1769AA]"
              />
              Upload gallery images
            </h3>

            <p className="mb-3 text-xs leading-5 text-slate-500">
              JPG, PNG or WebP. Maximum 10 images total, 10 MB per image.
            </p>

            <input
              id="estate-gallery-images"
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp"
              disabled={
                imagesUploading ||
                isArchived ||
                imageCount >= 10
              }
              onChange={(event) =>
                setImageFiles(
                  Array.from(event.target.files || [])
                )
              }
              className="block w-full text-sm text-slate-600"
            />

            {imageFiles.length > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                {imageFiles.length} image(s) selected
              </p>
            )}

            <button
              type="button"
              onClick={() => handleGalleryUpload("image")}
              disabled={
                !imageFiles.length ||
                imagesUploading ||
                isArchived ||
                imageCount >= 10
              }
              className={`${primaryButton} mt-4`}
            >
              <Upload size={15} />

              {imagesUploading ? "Uploading..." : "Upload images"}
            </button>
          </div>

          <div className="rounded-xl border border-dashed border-slate-300 p-4">
            <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
              <Video
                size={18}
                className="text-[#1769AA]"
              />
              Upload gallery videos
            </h3>

            <p className="mb-3 text-xs leading-5 text-slate-500">
              MP4, WebM, MOV, M4V or AVI. Maximum 3 videos total,
              100 MB per video.
            </p>

            <input
              id="estate-gallery-videos"
              type="file"
              multiple
              accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-msvideo,video/avi"
              disabled={
                videosUploading ||
                isArchived ||
                videoCount >= 3
              }
              onChange={(event) =>
                setVideoFiles(
                  Array.from(event.target.files || [])
                )
              }
              className="block w-full text-sm text-slate-600"
            />

            {videoFiles.length > 0 && (
              <p className="mt-2 text-xs text-slate-500">
                {videoFiles.length} video(s) selected
              </p>
            )}

            <button
              type="button"
              onClick={() => handleGalleryUpload("video")}
              disabled={
                !videoFiles.length ||
                videosUploading ||
                isArchived ||
                videoCount >= 3
              }
              className={`${primaryButton} mt-4`}
            >
              <Upload size={15} />

              {videosUploading ? "Uploading..." : "Upload videos"}
            </button>
          </div>
        </div>

        {/* GALLERY CONTENT */}

        {gallery.length === 0 ? (
          <div className="rounded-xl bg-slate-50 px-5 py-12 text-center">
            <ImagePlus
              size={30}
              className="mx-auto mb-3 text-slate-400"
            />

            <p className="font-semibold text-slate-700">
              No gallery media yet
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Upload images or videos to build this estate's gallery.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {gallery.map((media) => (
              <article
                key={media._id}
                className="overflow-hidden rounded-xl border border-slate-200 bg-white"
              >
                {media.type === "video" ? (
                  <video
                    src={media.url}
                    controls
                    preload="metadata"
                    className="h-52 w-full bg-slate-950 object-contain"
                  />
                ) : (
                  <img
                    src={media.url}
                    alt={media.caption || estate.name}
                    loading="lazy"
                    className="h-52 w-full object-cover"
                  />
                )}

                <div className="flex items-center justify-between gap-3 p-3">
                  <span className="text-xs font-semibold capitalize text-slate-600">
                    {media.type || "Media"}
                  </span>

                  <button
                    type="button"
                    onClick={() => handleDeleteMedia(media)}
                    disabled={
                      isArchived ||
                      Boolean(deletingMedia[media._id])
                    }
                    className={dangerButton}
                  >
                    <Trash2 size={14} />

                    {deletingMedia[media._id]
                      ? "Removing..."
                      : "Remove"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}










// import { useCallback, useEffect, useState } from "react";
// import { Link, useNavigate, useParams } from "react-router-dom";
// import {
//   ArrowLeft,
//   Save,
//   Upload,
//   ImagePlus,
//   Video,
//   Trash2,
//   MapPin,
//   Building2,
//   RefreshCw,
//   AlertCircle,
// } from "lucide-react";

// import { api } from "../../services/api.js";
// import { useAuth } from "../../context/AuthContext.jsx";
// import { useToast } from "../../context/ToastContext.jsx";
// import { PageSkeleton } from "../../components/ui/LoadingState.jsx";

// const inputClass =
//   "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#1769AA] focus:ring-4 focus:ring-blue-100";

// const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

// const primaryButton =
//   "inline-flex items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#12558B] disabled:cursor-not-allowed disabled:opacity-50";

// const secondaryButton =
//   "inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";

// const emptyForm = {
//   name: "",
//   description: "",
//   estateType: "residential",
//   developmentStatus: "under_construction",
//   area: "",
//   address: "",
//   city: "",
//   state: "",
//   country: "Nigeria",
//   progressPercentage: "0",
//   startDate: "",
//   estimatedCompletionDate: "",
//   actualCompletionDate: "",
//   amenities: "",
//   highlights: "",
// };

// function toDateInput(value) {
//   if (!value) return "";

//   const date = new Date(value);

//   if (Number.isNaN(date.getTime())) return "";

//   return date.toISOString().slice(0, 10);
// }

// function toDateValue(value) {
//   return value ? new Date(`${value}T00:00:00.000Z`) : null;
// }

// function splitLines(value) {
//   return value
//     .split(/\r?\n/)
//     .map((item) => item.trim())
//     .filter(Boolean);
// }

// function getGallery(estate) {
//   return Array.isArray(estate?.gallery) ? estate.gallery : [];
// }

// function validateFiles(files, type, notifyError) {
//   const imageTypes = ["image/jpeg", "image/png", "image/webp"];
//   const videoTypes = [
//     "video/mp4",
//     "video/webm",
//     "video/quicktime",
//     "video/x-m4v",
//     "video/x-msvideo",
//     "video/avi",
//   ];

//   const allowedTypes = type === "image" ? imageTypes : videoTypes;
//   const maxSize = type === "image" ? 10 * 1024 * 1024 : 100 * 1024 * 1024;

//   for (const file of files) {
//     if (!allowedTypes.includes(file.type)) {
//       notifyError(`Unsupported ${type} format: ${file.name}`);
//       return false;
//     }

//     if (file.size > maxSize) {
//       notifyError(
//         `${file.name} exceeds the ${type === "image" ? "10 MB" : "100 MB"} limit.`
//       );
//       return false;
//     }
//   }

//   return true;
// }

// export default function AdminEditEstate() {
//   const { estateId } = useParams();
//   const navigate = useNavigate();
//   const { token } = useAuth();
//   const { success, error, info } = useToast();

//   const [estate, setEstate] = useState(null);
//   const [form, setForm] = useState(emptyForm);
//   const [loading, setLoading] = useState(true);
//   const [saving, setSaving] = useState(false);
//   const [coverUploading, setCoverUploading] = useState(false);
//   const [imagesUploading, setImagesUploading] = useState(false);
//   const [videosUploading, setVideosUploading] = useState(false);
//   const [deletingMedia, setDeletingMedia] = useState({});

//   const [coverFile, setCoverFile] = useState(null);
//   const [imageFiles, setImageFiles] = useState([]);
//   const [videoFiles, setVideoFiles] = useState([]);

//   const [milestones, setMilestones] = useState([]);
// const [milestoneUploads, setMilestoneUploads] = useState({});
// const [deletingMilestoneMedia, setDeletingMilestoneMedia] = useState({});

//   const fetchEstate = useCallback(async () => {
//     if (!token) {
//       setLoading(false);
//       error("Your admin session is unavailable. Please sign in again.");
//       return;
//     }

//     try {
//       setLoading(true);

//       const response = await api.getAdminEstate(estateId, token);
//       const data = response.data;

//       if (!data) {
//         throw new Error("Estate details were not returned.");
//       }

//       setEstate(data);

//       setForm({
//         name: data.name || "",
//         description: data.description || "",
//         estateType: data.estateType || "residential",
//         developmentStatus:
//           data.developmentStatus || "under_construction",

//         area: data.location?.area || "",
//         address: data.location?.address || "",
//         city: data.location?.city || "",
//         state: data.location?.state || "",
//         country: data.location?.country || "Nigeria",

//         progressPercentage: String(
//           data.construction?.progressPercentage ?? 0
//         ),

//         startDate: toDateInput(data.construction?.startDate),
//         estimatedCompletionDate: toDateInput(
//           data.construction?.estimatedCompletionDate
//         ),
//         actualCompletionDate: toDateInput(
//           data.construction?.actualCompletionDate
//         ),

//         amenities: Array.isArray(data.amenities)
//           ? data.amenities.join("\n")
//           : "",

//         highlights: Array.isArray(data.highlights)
//           ? data.highlights.join("\n")
//           : "",
//       });
//     } catch (err) {
//       error(err.message || "Unable to load estate details.");
//     } finally {
//       setLoading(false);
//     }
//   }, [estateId, token, error]);

//   useEffect(() => {
//     fetchEstate();
//   }, [fetchEstate]);

//   function handleChange(event) {
//     const { name, value } = event.target;

//     setForm((current) => ({
//       ...current,
//       [name]: value,
//     }));
//   }

//   async function handleSave(event) {
//     event.preventDefault();

//     if (!estate) return;

//     if (estate.publicationStatus === "archived") {
//       error("Restore this estate before editing it.");
//       return;
//     }

//     const progress = Number(form.progressPercentage);

//     if (
//       !Number.isFinite(progress) ||
//       progress < 0 ||
//       progress > 100
//     ) {
//       error("Development progress must be between 0 and 100.");
//       return;
//     }

//     if (
//       !form.name.trim() ||
//       !form.description.trim() ||
//       !form.city.trim() ||
//       !form.state.trim() ||
//       !form.country.trim()
//     ) {
//       error("Complete all required estate information.");
//       return;
//     }

//     try {
//       setSaving(true);

//       await api.updateAdminEstate(
//         estateId,
//         {
//           name: form.name.trim(),
//           description: form.description.trim(),
//           estateType: form.estateType,
//           developmentStatus: form.developmentStatus,

//           location: {
//             area: form.area.trim(),
//             address: form.address.trim(),
//             city: form.city.trim(),
//             state: form.state.trim(),
//             country: form.country.trim(),
//           },

//           construction: {
//             progressPercentage: progress,
//             startDate: toDateValue(form.startDate),
//             estimatedCompletionDate: toDateValue(
//               form.estimatedCompletionDate
//             ),
//             actualCompletionDate: toDateValue(
//               form.actualCompletionDate
//             ),
//           },

//           amenities: splitLines(form.amenities),
//           highlights: splitLines(form.highlights),
//         },
//         token
//       );

//       success("Estate details updated successfully.");
//       await fetchEstate();
//     } catch (err) {
//       error(err.message || "Unable to update estate details.");
//     } finally {
//       setSaving(false);
//     }
//   }

//   async function handleCoverUpload(event) {
//     event.preventDefault();

//     if (!coverFile) {
//       error("Select a cover image first.");
//       return;
//     }

//     if (!validateFiles([coverFile], "image", error)) return;

//     try {
//       setCoverUploading(true);

//       await api.uploadAdminEstateCover(estateId, coverFile, token);

//       setCoverFile(null);
//       success("Estate cover image updated successfully.");
//       await fetchEstate();
//     } catch (err) {
//       error(err.message || "Unable to upload cover image.");
//     } finally {
//       setCoverUploading(false);
//     }
//   }

//   async function handleGalleryUpload(type) {
//     const isImage = type === "image";
//     const files = isImage ? imageFiles : videoFiles;

//     if (!files.length) {
//       error(`Select at least one gallery ${type} first.`);
//       return;
//     }

//     if (!validateFiles(files, type, error)) return;

//     const gallery = getGallery(estate);
//     const existingCount = gallery.filter(
//       (item) => item.type === type
//     ).length;

//     const maximum = isImage ? 10 : 3;

//     if (existingCount + files.length > maximum) {
//       error(
//         `You can have a maximum of ${maximum} gallery ${type}${maximum === 1 ? "" : "s"}.`
//       );
//       return;
//     }

//     try {
//       if (isImage) {
//         setImagesUploading(true);

//         await api.uploadAdminEstateGalleryImages(
//           estateId,
//           files,
//           token
//         );
//       } else {
//         setVideosUploading(true);

//         await api.uploadAdminEstateGalleryVideos(
//           estateId,
//           files,
//           token
//         );
//       }

//       if (isImage) {
//         setImageFiles([]);
//         const input = document.getElementById("estate-gallery-images");
//         if (input) input.value = "";
//       } else {
//         setVideoFiles([]);
//         const input = document.getElementById("estate-gallery-videos");
//         if (input) input.value = "";
//       }

//       success(`Gallery ${type}s uploaded successfully.`);
//       await fetchEstate();
//     } catch (err) {
//       error(err.message || `Unable to upload gallery ${type}s.`);
//     } finally {
//       setImagesUploading(false);
//       setVideosUploading(false);
//     }
//   }

//   async function handleDeleteMedia(media) {
//     if (!media?._id) {
//       error("This gallery item has no valid media ID.");
//       return;
//     }

//     if (!window.confirm("Remove this item from the estate gallery?")) {
//       return;
//     }

//     try {
//       setDeletingMedia((current) => ({
//         ...current,
//         [media._id]: true,
//       }));

//       await api.deleteAdminEstateGalleryMedia(
//         estateId,
//         media._id,
//         token
//       );

//       success("Gallery item removed successfully.");
//       await fetchEstate();
//     } catch (err) {
//       error(err.message || "Unable to remove this gallery item.");
//     } finally {
//       setDeletingMedia((current) => ({
//         ...current,
//         [media._id]: false,
//       }));
//     }
//   }

//   if (loading) {
//     return <PageSkeleton />;
//   }

//   if (!estate) {
//     return (
//       <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
//         <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
//           <div className="flex items-center gap-3 text-red-700">
//             <AlertCircle size={20} />
//             <p className="font-semibold">Unable to load this estate.</p>
//           </div>
//           <div className="mt-5 flex flex-wrap gap-3">
//             <button type="button" onClick={fetchEstate} className={primaryButton}>
//               <RefreshCw size={16} />
//               Retry
//             </button>
//             <Link to="/admin/estates" className={secondaryButton}>
//               Back to estates
//             </Link>
//           </div>
//         </div>
//       </main>
//     );
//   }

//   const gallery = getGallery(estate);
//   const imageCount = gallery.filter((item) => item.type === "image").length;
//   const videoCount = gallery.filter((item) => item.type === "video").length;
//   const isArchived = estate.publicationStatus === "archived";

//   return (
//     <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
//       <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
//         <div>
//           <Link
//             to="/admin/estates"
//             className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-[#1769AA] hover:underline"
//           >
//             <ArrowLeft size={16} />
//             Back to estates
//           </Link>

//           <p className="mb-2 text-sm font-semibold uppercase tracking-[0.16em] text-[#1769AA]">
//             Estate Management
//           </p>

//           <h1 className="text-3xl font-bold tracking-tight text-slate-900">
//             Edit Estate
//           </h1>

//           <p className="mt-2 text-sm text-slate-500">
//             Update estate information, construction details, cover image, and gallery.
//           </p>
//         </div>

//         <div className="flex flex-wrap gap-3">
//           <button
//             type="button"
//             onClick={fetchEstate}
//             disabled={loading || saving}
//             className={secondaryButton}
//           >
//             <RefreshCw size={16} />
//             Refresh
//           </button>

//           <Link to="/admin/estates" className={secondaryButton}>
//             Estate directory
//           </Link>
//         </div>
//       </div>

//       {isArchived && (
//         <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
//           This estate is archived. Restore it from the estate directory before making changes.
//         </div>
//       )}

//       <form
//         onSubmit={handleSave}
//         className="mb-8 space-y-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"
//       >
//         <div className="flex items-center gap-3">
//           <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-[#1769AA]">
//             <Building2 size={22} />
//           </div>
//           <div>
//             <h2 className="text-xl font-bold text-slate-900">
//               Estate information
//             </h2>
//             <p className="text-sm text-slate-500">
//               Update the main details displayed to prospective buyers.
//             </p>
//           </div>
//         </div>

//         <fieldset disabled={saving || isArchived} className="space-y-6">
//           <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
//             <div>
//               <label className={labelClass}>Estate name *</label>
//               <input
//                 required
//                 name="name"
//                 value={form.name}
//                 onChange={handleChange}
//                 className={inputClass}
//               />
//             </div>

//             <div>
//               <label className={labelClass}>Estate type</label>
//               <select
//                 name="estateType"
//                 value={form.estateType}
//                 onChange={handleChange}
//                 className={inputClass}
//               >
//                 <option value="residential">Residential</option>
//                 <option value="commercial">Commercial</option>
//                 <option value="mixed_use">Mixed use</option>
//               </select>
//             </div>

//             <div>
//               <label className={labelClass}>Development status</label>
//               <select
//                 name="developmentStatus"
//                 value={form.developmentStatus}
//                 onChange={handleChange}
//                 className={inputClass}
//               >
//                 <option value="under_construction">Under construction</option>
//                 <option value="completed">Completed</option>
//                 <option value="paused">Paused</option>
//               </select>
//             </div>

//             <div>
//               <label className={labelClass}>Development progress (%)</label>
//               <input
//                 type="number"
//                 min="0"
//                 max="100"
//                 step="1"
//                 name="progressPercentage"
//                 value={form.progressPercentage}
//                 onChange={handleChange}
//                 className={inputClass}
//               />
//             </div>
//           </div>

//           <div>
//             <label className={labelClass}>Estate description *</label>
//             <textarea
//               required
//               rows={5}
//               name="description"
//               value={form.description}
//               onChange={handleChange}
//               className={inputClass}
//             />
//           </div>

//           <div className="border-t border-slate-100 pt-6">
//             <h3 className="mb-4 flex items-center gap-2 font-bold text-slate-900">
//               <MapPin size={18} className="text-[#1769AA]" />
//               Estate location
//             </h3>

//             <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
//               <div>
//                 <label className={labelClass}>Area / neighbourhood</label>
//                 <input
//                   name="area"
//                   value={form.area}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>

//               <div>
//                 <label className={labelClass}>Street address</label>
//                 <input
//                   name="address"
//                   value={form.address}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>

//               <div>
//                 <label className={labelClass}>City *</label>
//                 <input
//                   required
//                   name="city"
//                   value={form.city}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>

//               <div>
//                 <label className={labelClass}>State *</label>
//                 <input
//                   required
//                   name="state"
//                   value={form.state}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>

//               <div>
//                 <label className={labelClass}>Country *</label>
//                 <input
//                   required
//                   name="country"
//                   value={form.country}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>
//             </div>
//           </div>

//           <div className="border-t border-slate-100 pt-6">
//             <h3 className="mb-4 font-bold text-slate-900">
//               Construction timeline
//             </h3>

//             <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
//               <div>
//                 <label className={labelClass}>Start date</label>
//                 <input
//                   type="date"
//                   name="startDate"
//                   value={form.startDate}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>

//               <div>
//                 <label className={labelClass}>Estimated completion</label>
//                 <input
//                   type="date"
//                   name="estimatedCompletionDate"
//                   value={form.estimatedCompletionDate}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>

//               <div>
//                 <label className={labelClass}>Actual completion</label>
//                 <input
//                   type="date"
//                   name="actualCompletionDate"
//                   value={form.actualCompletionDate}
//                   onChange={handleChange}
//                   className={inputClass}
//                 />
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-6 md:grid-cols-2">
//             <div>
//               <label className={labelClass}>Amenities</label>
//               <textarea
//                 rows={5}
//                 name="amenities"
//                 value={form.amenities}
//                 onChange={handleChange}
//                 placeholder={"Swimming pool\n24-hour security\nRecreation centre"}
//                 className={inputClass}
//               />
//               <p className="mt-2 text-xs text-slate-500">
//                 Enter one amenity per line.
//               </p>
//             </div>

//             <div>
//               <label className={labelClass}>Highlights</label>
//               <textarea
//                 rows={5}
//                 name="highlights"
//                 value={form.highlights}
//                 onChange={handleChange}
//                 placeholder={"Strategic location\nModern infrastructure\nFlexible payment options"}
//                 className={inputClass}
//               />
//               <p className="mt-2 text-xs text-slate-500">
//                 Enter one highlight per line.
//               </p>
//             </div>
//           </div>
//         </fieldset>

//         <div className="flex flex-wrap justify-end gap-3 border-t border-slate-100 pt-5">
//           <Link to="/admin/estates" className={secondaryButton}>
//             Cancel
//           </Link>

//           <button
//             type="submit"
//             disabled={saving || isArchived}
//             className={primaryButton}
//           >
//             <Save size={16} />
//             {saving ? "Saving changes..." : "Save estate changes"}
//           </button>
//         </div>
//       </form>

//       <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
//         <div className="mb-5">
//           <h2 className="text-xl font-bold text-slate-900">
//             Estate cover image
//           </h2>
//           <p className="mt-1 text-sm text-slate-500">
//             Replace the main image used on the estate showcase.
//           </p>
//         </div>

//         {estate.coverImage && (
//           <img
//             src={typeof estate.coverImage === "string" ? estate.coverImage : estate.coverImage.url}
//             alt={`${estate.name} cover`}
//             className="mb-5 h-64 w-full rounded-xl object-cover"
//           />
//         )}

//         <form
//           onSubmit={handleCoverUpload}
//           className="flex flex-col gap-4 sm:flex-row sm:items-center"
//         >
//           <input
//             type="file"
//             accept="image/jpeg,image/png,image/webp"
//             disabled={coverUploading || isArchived}
//             onChange={(event) => setCoverFile(event.target.files?.[0] || null)}
//             className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-[#1769AA] file:px-4 file:py-2 file:font-semibold file:text-white"
//           />

//           <button
//             type="submit"
//             disabled={!coverFile || coverUploading || isArchived}
//             className={primaryButton}
//           >
//             <Upload size={16} />
//             {coverUploading ? "Uploading..." : "Replace cover"}
//           </button>
//         </form>
//       </section>

//       <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
//         <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
//           <div>
//             <h2 className="text-xl font-bold text-slate-900">
//               Estate gallery
//             </h2>
//             <p className="mt-1 text-sm text-slate-500">
//               Upload and manage the images and videos shown on the public estate page.
//             </p>
//           </div>

//           <div className="flex flex-wrap gap-2 text-xs font-semibold">
//             <span className="rounded-full bg-blue-50 px-3 py-2 text-[#1769AA]">
//               {imageCount}/10 images
//             </span>
//             <span className="rounded-full bg-amber-50 px-3 py-2 text-amber-700">
//               {videoCount}/3 videos
//             </span>
//           </div>
//         </div>

//         <div className="mb-7 grid grid-cols-1 gap-5 md:grid-cols-2">
//           <div className="rounded-xl border border-dashed border-slate-300 p-4">
//             <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
//               <ImagePlus size={18} className="text-[#1769AA]" />
//               Upload gallery images
//             </h3>
//             <p className="mb-3 text-xs leading-5 text-slate-500">
//               JPG, PNG or WebP. Maximum 10 images total, 10 MB per image.
//             </p>
//             <input
//               id="estate-gallery-images"
//               type="file"
//               multiple
//               accept="image/jpeg,image/png,image/webp"
//               disabled={imagesUploading || isArchived || imageCount >= 10}
//               onChange={(event) =>
//                 setImageFiles(Array.from(event.target.files || []))
//               }
//               className="block w-full text-sm text-slate-600"
//             />
//             {imageFiles.length > 0 && (
//               <p className="mt-2 text-xs text-slate-500">
//                 {imageFiles.length} image(s) selected
//               </p>
//             )}
//             <button
//               type="button"
//               onClick={() => handleGalleryUpload("image")}
//               disabled={
//                 !imageFiles.length ||
//                 imagesUploading ||
//                 isArchived ||
//                 imageCount >= 10
//               }
//               className={`${primaryButton} mt-4`}
//             >
//               <Upload size={15} />
//               {imagesUploading ? "Uploading..." : "Upload images"}
//             </button>
//           </div>

//           <div className="rounded-xl border border-dashed border-slate-300 p-4">
//             <h3 className="mb-2 flex items-center gap-2 font-semibold text-slate-800">
//               <Video size={18} className="text-[#1769AA]" />
//               Upload gallery videos
//             </h3>
//             <p className="mb-3 text-xs leading-5 text-slate-500">
//               MP4, WebM, MOV, M4V or AVI. Maximum 3 videos total, 100 MB per video.
//             </p>
//             <input
//               id="estate-gallery-videos"
//               type="file"
//               multiple
//               accept="video/mp4,video/webm,video/quicktime,video/x-m4v,video/x-msvideo,video/avi"
//               disabled={videosUploading || isArchived || videoCount >= 3}
//               onChange={(event) =>
//                 setVideoFiles(Array.from(event.target.files || []))
//               }
//               className="block w-full text-sm text-slate-600"
//             />
//             {videoFiles.length > 0 && (
//               <p className="mt-2 text-xs text-slate-500">
//                 {videoFiles.length} video(s) selected
//               </p>
//             )}
//             <button
//               type="button"
//               onClick={() => handleGalleryUpload("video")}
//               disabled={
//                 !videoFiles.length ||
//                 videosUploading ||
//                 isArchived ||
//                 videoCount >= 3
//               }
//               className={`${primaryButton} mt-4`}
//             >
//               <Upload size={15} />
//               {videosUploading ? "Uploading..." : "Upload videos"}
//             </button>
//           </div>
//         </div>

//         {gallery.length === 0 ? (
//           <div className="rounded-xl bg-slate-50 px-5 py-12 text-center">
//             <ImagePlus size={30} className="mx-auto mb-3 text-slate-400" />
//             <p className="font-semibold text-slate-700">
//               No gallery media yet
//             </p>
//             <p className="mt-1 text-sm text-slate-500">
//               Upload images or videos to build this estate's gallery.
//             </p>
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
//             {gallery.map((media) => (
//               <article
//                 key={media._id}
//                 className="overflow-hidden rounded-xl border border-slate-200 bg-white"
//               >
//                 {media.type === "video" ? (
//                   <video
//                     src={media.url}
//                     controls
//                     preload="metadata"
//                     className="h-52 w-full bg-slate-950 object-contain"
//                   />
//                 ) : (
//                   <img
//                     src={media.url}
//                     alt={media.caption || estate.name}
//                     loading="lazy"
//                     className="h-52 w-full object-cover"
//                   />
//                 )}

//                 <div className="flex items-center justify-between gap-3 p-3">
//                   <span className="text-xs font-semibold capitalize text-slate-600">
//                     {media.type || "Media"}
//                   </span>

//                   <button
//                     type="button"
//                     onClick={() => handleDeleteMedia(media)}
//                     disabled={
//                       isArchived || Boolean(deletingMedia[media._id])
//                     }
//                     className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
//                   >
//                     <Trash2 size={14} />
//                     {deletingMedia[media._id] ? "Removing..." : "Remove"}
//                   </button>
//                 </div>
//               </article>
//             ))}
//           </div>
//         )}
//       </section>
//     </main>
//   );
// }