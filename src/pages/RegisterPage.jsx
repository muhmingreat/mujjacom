
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  UserPlus,
  ShieldCheck,
  Infinity,
  House,
} from "lucide-react";
import { api } from "../services/api.js";
import { useToast } from "../context/ToastContext.jsx";

const GREEN = "#159447";
const BLUE = "#1769AA";

function BrandMark() {
  return (
    <Link to="/" className="inline-flex items-center gap-3">
      <motion.div
        animate={{ rotate: [0, 5, -5, 0] }}
        transition={{ duration: 6, repeat: Infinity }}
        className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15"
      >
        <Infinity size={31} className="text-white" />
      </motion.div>
      <div>
        <p className="text-lg font-extrabold tracking-[0.16em] text-white">
          AMANAH
        </p>
        <p className="text-[10px] font-semibold tracking-[0.35em] text-green-100">
          ESTATES
        </p>
      </div>
    </Link>
  );
}

export default function RegisterPage() {
  const navigate = useNavigate();
  const { success, error: showError, warning } = useToast();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (form.password.length < 8) {
      warning("Password must contain at least 8 characters.");
      return;
    }

    if (form.password.length > 72) {
      warning("Password must not exceed 72 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      warning("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await api.register({
        firstName: form.firstName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });

      success(
        "Your account has been created. Please verify your email address."
      );

      navigate(
        `/verify-email?email=${encodeURIComponent(
          form.email.trim().toLowerCase()
        )}`,
        { state: { registered: true } }
      );
    } catch (err) {
      if (err.code === "VERIFICATION_EMAIL_FAILED") {
        warning(
          "Your account was created, but the verification email could not be sent. Please use the resend verification option.",
          { duration: 15000 }
        );
      } else {
        showError(err.message || "Registration failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-[#159447] focus:ring-4 focus:ring-green-50";

  return (
    <main className="min-h-screen bg-[#f5f8f6] lg:grid lg:grid-cols-2">
      {/* VISUAL PANEL */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#102c20] lg:block">
        <img
          src="https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1500&q=90"
          alt="Contemporary luxury home"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-b from-[#071b13]/85 via-[#102c20]/45 to-[#071b13]/95" />

        <div className="relative flex min-h-screen flex-col justify-between p-12 xl:p-16">
          <BrandMark />

          <motion.div
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-xl text-white"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold tracking-widest text-green-100 backdrop-blur">
              <House size={15} />
              YOUR PROPERTY JOURNEY STARTS HERE
            </span>

            <h1 className="mt-7 text-5xl font-extrabold leading-tight xl:text-6xl">
              Find your place.
              <span className="block text-[#e6bd6e]">
                Build your future.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-white/80">
              Discover land, homes and estate opportunities through a
              property experience built around transparency, confidence
              and trust.
            </p>

            <div className="mt-9 flex items-center gap-3 text-sm text-green-100">
              <ShieldCheck size={21} className="text-[#e6bd6e]" />
              A more considered way to discover property.
            </div>
          </motion.div>

          <p className="text-xs tracking-wider text-white/60">
            AMANAH ESTATES · PROPERTY WITH CONFIDENCE
          </p>
        </div>
      </section>

      {/* FORM PANEL */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
        <div className="w-full max-w-xl">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <Infinity size={32} color={GREEN} />
              <span className="font-extrabold tracking-widest text-gray-900">
                AMANAH ESTATES
              </span>
            </Link>
          </div>

          <div className="mb-8">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-[#159447]">
              <UserPlus size={26} />
            </div>

            <span className="text-xs font-bold tracking-[0.2em] text-[#159447]">
              CREATE YOUR ACCOUNT
            </span>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              Join AMANAH ESTATES
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              Create your account and take the next step in your property
              journey.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  First name
                </label>
                <input
                  className={inputClass}
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                  placeholder="First name"
                  autoComplete="given-name"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Last name
                </label>
                <input
                  className={inputClass}
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                  placeholder="Last name"
                  autoComplete="family-name"
                  required
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Email address
              </label>
              <input
                className={inputClass}
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Phone number <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <input
                className={inputClass}
                type="tel"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Your phone number"
                autoComplete="tel"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Password
              </label>
              <div className="relative">
                <input
                  className={`${inputClass} pr-12`}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  minLength={8}
                  maxLength={72}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#159447]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Confirm password
              </label>
              <div className="relative">
                <input
                  className={`${inputClass} pr-12`}
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Enter your password again"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((value) => !value)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#159447]"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#159447] px-5 py-4 font-bold text-white shadow-lg shadow-green-900/10 transition hover:-translate-y-0.5 hover:bg-[#117c3b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating account..." : "Create account"}
              {!loading && <ArrowRight size={19} />}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-gray-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-bold text-[#159447] hover:underline"
            >
              Sign in
            </Link>
          </p>

          <p className="mt-6 text-center text-xs text-gray-400">
            By creating an account, you can access AMANAH ESTATES services.
          </p>
        </div>
      </section>
    </main>
  );
}
