
import { useState } from "react";

import {
  AlertCircle,
  CheckCircle2,
  LoaderCircle,
  Send,
} from "lucide-react";

import { api } from "../services/api.js";

export default function ProfessionalEnquiryForm({
  entityType,
  entityId,
  entityName,
}) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const enquiryId =
    entityType === "property"
      ? "property-professional-enquiry"
      : "estate-professional-enquiry";

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));

    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!entityId) {
      setError(
        "The enquiry destination is unavailable. Please refresh the page.",
      );
      return;
    }

    if (!["property", "estate"].includes(entityType)) {
      setError("This enquiry type is not supported.");
      return;
    }

    try {
      setSubmitting(true);

      const payload =
        entityType === "property"
          ? await api.createPropertyEnquiry(entityId, form)
          : await api.createEstateEnquiry(entityId, form);

      setSuccess(
        payload.message ||
          "Your enquiry has been submitted successfully.",
      );

      setForm({
        name: "",
        email: "",
        phone: "",
        message: "",
      });
    } catch (err) {
      setError(
        err.message ||
          "Unable to submit your enquiry. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id={enquiryId}
      className="scroll-mt-24 rounded-2xl border border-blue-100 bg-white p-6 shadow-sm"
    >
      <h2 className="text-xl font-bold text-slate-900">
        Contact the{" "}
        {entityType === "property"
          ? "property agent"
          : "estate developer"}
      </h2>

      <p className="mt-2 text-sm leading-6 text-slate-600">
        Send an enquiry about {entityName || "this listing"}. Our team will
        direct it to the currently assigned professional where one is
        available.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor={`${entityType}-enquiry-name`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Full name
          </label>

          <input
            id={`${entityType}-enquiry-name`}
            name="name"
            value={form.name}
            onChange={updateField}
            required
            maxLength={120}
            autoComplete="name"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
            placeholder="Your full name"
          />
        </div>

        <div>
          <label
            htmlFor={`${entityType}-enquiry-email`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Email address
          </label>

          <input
            id={`${entityType}-enquiry-email`}
            name="email"
            type="email"
            value={form.email}
            onChange={updateField}
            required
            maxLength={254}
            autoComplete="email"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
            placeholder="you@example.com"
          />
        </div>

        <div>
          <label
            htmlFor={`${entityType}-enquiry-phone`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Phone number
          </label>

          <input
            id={`${entityType}-enquiry-phone`}
            name="phone"
            type="tel"
            value={form.phone}
            onChange={updateField}
            required
            maxLength={30}
            autoComplete="tel"
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
            placeholder="Your contact number"
          />
        </div>

        <div>
          <label
            htmlFor={`${entityType}-enquiry-message`}
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Your message
          </label>

          <textarea
            id={`${entityType}-enquiry-message`}
            name="message"
            value={form.message}
            onChange={updateField}
            required
            maxLength={3000}
            rows={5}
            className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
            placeholder="Tell us what you would like to know..."
          />

          <p className="mt-1 text-right text-xs text-slate-500">
            {form.message.length}/3000
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle size={18} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-700"
          >
            <CheckCircle2 size={18} className="shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-semibold text-white transition hover:bg-[#12558b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <>
              <LoaderCircle size={18} className="animate-spin" />
              Sending enquiry...
            </>
          ) : (
            <>
              <Send size={18} />
              Send enquiry
            </>
          )}
        </button>
      </form>
    </section>
  );
}








// import { useState } from "react";
// import { AlertCircle, CheckCircle2, LoaderCircle, Send } from "lucide-react";
// import { api } from "../services/api.js";

// export default function ProfessionalEnquiryForm({
//   entityType,
//   entityId,
//   entityName,
// }) {
//   const [form, setForm] = useState({
//     name: "",
//     email: "",
//     phone: "",
//     message: "",
//   });

//   const [submitting, setSubmitting] = useState(false);
//   const [success, setSuccess] = useState("");
//   const [error, setError] = useState("");

//   function updateField(event) {
//     const { name, value } = event.target;

//     setForm((current) => ({
//       ...current,
//       [name]: value,
//     }));

//     setError("");
//     setSuccess("");
//   }

//   async function handleSubmit(event) {
//     event.preventDefault();
//     setError("");
//     setSuccess("");

//     if (!entityId) {
//       setError("The enquiry destination is unavailable. Please refresh.");
//       return;
//     }

//     try {
//       setSubmitting(true);

//       const payload =
//         entityType === "property"
//           ? await api.createPropertyEnquiry(entityId, form)
//           : await api.createEstateEnquiry(entityId, form);

//       setSuccess(
//         payload.message || "Your enquiry has been submitted successfully.",
//       );

//       setForm({
//         name: "",
//         email: "",
//         phone: "",
//         message: "",
//       });
//     } catch (err) {
//       setError(err.message || "Unable to submit your enquiry. Please try again.");
//     } finally {
//       setSubmitting(false);
//     }
//   }

//   return (
//     <section
//       id="professional-enquiry"
//       className="rounded-2xl border border-blue-100 bg-white p-6 shadow-sm"
//     >
//       <h2 className="text-xl font-bold text-slate-900">
//         Contact the {entityType === "property" ? "property agent" : "estate developer"}
//       </h2>

//       <p className="mt-2 text-sm leading-6 text-slate-600">
//         Send an enquiry about {entityName || "this listing"}. Our team will
//         direct it to the currently assigned professional where one is available.
//       </p>

//       <form onSubmit={handleSubmit} className="mt-6 space-y-4">
//         <div>
//           <label htmlFor={`${entityType}-enquiry-name`} className="mb-2 block text-sm font-medium text-slate-700">
//             Full name
//           </label>
//           <input
//             id={`${entityType}-enquiry-name`}
//             name="name"
//             value={form.name}
//             onChange={updateField}
//             required
//             maxLength={120}
//             autoComplete="name"
//             className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
//             placeholder="Your full name"
//           />
//         </div>

//         <div>
//           <label htmlFor={`${entityType}-enquiry-email`} className="mb-2 block text-sm font-medium text-slate-700">
//             Email address
//           </label>
//           <input
//             id={`${entityType}-enquiry-email`}
//             name="email"
//             type="email"
//             value={form.email}
//             onChange={updateField}
//             required
//             maxLength={254}
//             autoComplete="email"
//             className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
//             placeholder="you@example.com"
//           />
//         </div>

//         <div>
//           <label htmlFor={`${entityType}-enquiry-phone`} className="mb-2 block text-sm font-medium text-slate-700">
//             Phone number
//           </label>
//           <input
//             id={`${entityType}-enquiry-phone`}
//             name="phone"
//             type="tel"
//             value={form.phone}
//             onChange={updateField}
//             required
//             maxLength={30}
//             autoComplete="tel"
//             className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
//             placeholder="Your contact number"
//           />
//         </div>

//         <div>
//           <label htmlFor={`${entityType}-enquiry-message`} className="mb-2 block text-sm font-medium text-slate-700">
//             Your message
//           </label>
//           <textarea
//             id={`${entityType}-enquiry-message`}
//             name="message"
//             value={form.message}
//             onChange={updateField}
//             required
//             maxLength={3000}
//             rows={5}
//             className="w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-[#1769AA] focus:ring-2 focus:ring-blue-100"
//             placeholder="Tell us what you would like to know..."
//           />
//           <p className="mt-1 text-right text-xs text-slate-500">
//             {form.message.length}/3000
//           </p>
//         </div>

//         {error && (
//           <div role="alert" className="flex gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
//             <AlertCircle size={18} className="shrink-0" />
//             {error}
//           </div>
//         )}

//         {success && (
//           <div role="status" className="flex gap-2 rounded-xl bg-green-50 p-3 text-sm text-green-700">
//             <CheckCircle2 size={18} className="shrink-0" />
//             {success}
//           </div>
//         )}

//         <button
//           type="submit"
//           disabled={submitting}
//           className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1769AA] px-5 py-3 font-semibold text-white transition hover:bg-[#12558b] disabled:cursor-not-allowed disabled:opacity-60"
//         >
//           {submitting ? (
//             <>
//               <LoaderCircle size={18} className="animate-spin" />
//               Sending enquiry...
//             </>
//           ) : (
//             <>
//               <Send size={18} />
//               Send enquiry
//             </>
//           )}
//         </button>
//       </form>
//     </section>
//   );
// }
