
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LogIn,
  ShieldCheck,
  Infinity,
  House,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

const GREEN = "#159447";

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

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { login } = useAuth();
  const { success, error: showError, warning } = useToast();

  const successMessage = location.state?.message || "";

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (successMessage) {
      success(successMessage);
      navigate(location.pathname, {
        replace: true,
        state: { from: location.state?.from },
      });
    }
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const result = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      success("Welcome back! You have signed in successfully.");

      const role = result.user?.role;
      const requestedPath = location.state?.from?.pathname;

      let destination;

      if (role === "admin" || role === "superadmin") {
        destination = requestedPath?.startsWith("/admin")
          ? requestedPath
          : "/admin";
      } else {
        destination =
          requestedPath && !requestedPath.startsWith("/admin")
            ? requestedPath
            : "/dashboard";
      }

      navigate(destination, { replace: true });
    } catch (err) {
      if (err.code === "EMAIL_NOT_VERIFIED") {
        warning(
          "Please verify your email address before signing in. You can request another verification email from the verification page.",
          { duration: 6500 }
        );
      } else {
        showError(
          err.message || "Login failed. Please check your details.",
          { duration: 5000 }
        );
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
          src="https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1500&q=90"
          alt="Elegant modern residential property"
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
              WELCOME TO AMANAH ESTATES
            </span>

            <h1 className="mt-7 text-5xl font-extrabold leading-tight xl:text-6xl">
              Welcome back.
              <span className="block text-[#e6bd6e]">
                Your journey continues.
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-white/80">
              Sign in to explore property opportunities, manage your
              activities and stay connected with the AMANAH ESTATES team.
            </p>

            <div className="mt-9 flex items-center gap-3 text-sm text-green-100">
              <ShieldCheck size={21} className="text-[#e6bd6e]" />
              Property with confidence.
            </div>
          </motion.div>

          <p className="text-xs tracking-wider text-white/60">
            AMANAH ESTATES · PROPERTY WITH CONFIDENCE
          </p>
        </div>
      </section>

      {/* LOGIN FORM */}
      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-between lg:hidden">
            <Link to="/" className="flex items-center gap-2">
              <Infinity size={32} color={GREEN} />
              <span className="font-extrabold tracking-widest text-gray-900">
                AMANAH ESTATES
              </span>
            </Link>
          </div>

          <div className="mb-9">
            <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-green-50 text-[#159447]">
              <LogIn size={26} />
            </div>

            <span className="text-xs font-bold tracking-[0.2em] text-[#159447]">
              YOUR ACCOUNT
            </span>

            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
              Sign in to continue
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              Welcome back. Enter your account details to access your
              property dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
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
                Password
              </label>

              <div className="relative">
                <input
                  className={`${inputClass} pr-12`}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 transition hover:text-[#159447]"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              <div className="mt-3 flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-[#1769AA] transition hover:text-[#159447]"
                >
                  Forgot password?
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-3 rounded-xl bg-[#159447] px-5 py-4 font-bold text-white shadow-lg shadow-green-900/10 transition hover:-translate-y-0.5 hover:bg-[#117c3b] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign in"}
              {!loading && <ArrowRight size={19} />}
            </button>
          </form>

          <div className="my-8 flex items-center gap-4">
            <div className="h-px flex-1 bg-gray-200" />
            <span className="text-xs font-medium text-gray-400">
              NEW TO AMANAH?
            </span>
            <div className="h-px flex-1 bg-gray-200" />
          </div>

          <Link
            to="/register"
            className="flex w-full items-center justify-center rounded-xl border border-[#159447]/30 bg-white px-5 py-4 text-sm font-bold text-[#159447] transition hover:border-[#159447] hover:bg-green-50"
          >
            Create an account
          </Link>

          <p className="mt-8 text-center text-xs text-gray-400">
            AMANAH ESTATES · PROPERTY WITH CONFIDENCE
          </p>
        </div>
      </section>
    </main>
  );
}
