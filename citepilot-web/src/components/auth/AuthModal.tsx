"use client";

import React, { useState } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { Mail, Lock, User, Sparkles, CheckCircle2, AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import Modal from "../ui/Modal";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: "login" | "signup";
  onSuccess?: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  initialMode = "signup",
  onSuccess,
}: AuthModalProps) {
  const { signInWithPassword, signUpWithPassword, signInWithOAuth } = useAuth();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      if (mode === "signup") {
        if (!fullName.trim()) {
          setErrorMsg("Please enter your full name.");
          setLoading(false);
          return;
        }
        const res = await signUpWithPassword(email, password, fullName);
        if (res.error) {
          setErrorMsg(res.error.message);
        } else if (res.needsEmailVerification) {
          setSuccessMsg("Check your inbox for a confirmation link to activate your account.");
        } else {
          setSuccessMsg("Account created successfully!");
          setTimeout(() => {
            onClose();
            if (onSuccess) onSuccess();
          }, 1000);
        }
      } else {
        const res = await signInWithPassword(email, password);
        if (res.error) {
          setErrorMsg(res.error.message || "Invalid email or password.");
        } else {
          setSuccessMsg("Signed in successfully!");
          setTimeout(() => {
            onClose();
            if (onSuccess) onSuccess();
          }, 800);
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleOAuth = async (provider: "google") => {
    setErrorMsg(null);
    setOauthLoading(true);
    const res = await signInWithOAuth(provider);
    if (res.error) {
      setErrorMsg(res.error.message);
      setOauthLoading(false);
    }
  };

  return (
    <Modal
      open={isOpen}
      onClose={onClose}
      title={mode === "signup" ? "Create your CitePilot account" : "Welcome back"}
      description={
        mode === "signup"
          ? "Join researchers who audit citations before they submit."
          : "Sign in to access your saved audit reports and subscription perks."
      }
      initialFocusId="auth-email"
      bodyClassName="p-6 sm:p-8"
    >
      <div className="text-center mb-5">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-lg bg-[#E7F0EC] text-[#1E5E4B]">
          <Sparkles className="w-6 h-6" aria-hidden="true" />
        </div>
      </div>

      <div aria-live="polite" className="min-h-0">
        {errorMsg && (
          <div
            role="alert"
            className="mb-4 p-3 bg-[#f3dcd6] border border-[#ddb3aa] text-[#a32b21] text-sm rounded-lg flex items-start gap-2"
          >
            <AlertCircle className="w-5 h-5 shrink-0 text-[#a32b21] mt-0.5" aria-hidden="true" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div
            role="status"
            className="mb-4 p-3 bg-[#E7F0EC] border border-[#BFD3C0] text-[#1E5E4B] text-sm rounded-lg flex items-start gap-2"
          >
            <CheckCircle2 className="w-5 h-5 shrink-0 text-[#1E5E4B] mt-0.5" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label
              htmlFor="auth-full-name"
              className="block text-xs font-semibold text-[#5c5344] uppercase tracking-wider mb-1"
            >
              Full name
            </label>
            <div className="relative">
              <User
                className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6152]"
                aria-hidden="true"
              />
              <input
                id="auth-full-name"
                type="text"
                required
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Dr. Eleanor Vance"
                className="w-full pl-10 pr-4 py-2.5 bg-[#ffffff] border border-[#8f836c] rounded-lg text-sm text-[#221d16] focus:outline-none focus:ring-2 focus:ring-[#1E5E4B] focus:border-transparent transition-all"
              />
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="block text-xs font-semibold text-[#5c5344] uppercase tracking-wider mb-1"
          >
            Email address
          </label>
          <div className="relative">
            <Mail
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6152]"
              aria-hidden="true"
            />
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="eleanor.vance@university.edu"
              className="w-full pl-10 pr-4 py-2.5 bg-[#ffffff] border border-[#8f836c] rounded-lg text-sm text-[#221d16] focus:outline-none focus:ring-2 focus:ring-[#1E5E4B] focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block text-xs font-semibold text-[#5c5344] uppercase tracking-wider mb-1"
          >
            Password
          </label>
          <div className="relative">
            <Lock
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6b6152]"
              aria-hidden="true"
            />
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              className="w-full pl-10 pr-4 py-2.5 bg-[#ffffff] border border-[#8f836c] rounded-lg text-sm text-[#221d16] focus:outline-none focus:ring-2 focus:ring-[#1E5E4B] focus:border-transparent transition-all"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || oauthLoading}
          className="w-full py-2.5 px-4 bg-[#1E5E4B] hover:bg-[#174A3B] text-white text-sm font-semibold rounded-lg shadow-none flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
          ) : mode === "signup" ? (
            <>
              Create account <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </>
          ) : (
            "Sign in"
          )}
        </button>
      </form>

      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-[#d9cfb8]"></div>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-[#ffffff] px-2 text-[#6b6152] font-medium">Or continue with</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => handleOAuth("google")}
        disabled={loading || oauthLoading}
        className="w-full py-2.5 px-4 bg-[#ffffff] hover:bg-[#faf6ec] border border-[#221d16] text-[#221d16] text-sm font-semibold rounded-lg flex items-center justify-center gap-2.5 shadow-none transition-all disabled:opacity-50 cursor-pointer"
      >
        {oauthLoading ? (
          <Loader2 className="w-4 h-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
        ) : (
          <>
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
              />
            </svg>
            <span>Continue with Google</span>
          </>
        )}
      </button>

      <div className="mt-6 text-center text-xs text-[#6b6152]">
        {mode === "signup" ? (
          <p>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="text-[#1E5E4B] font-bold hover:underline cursor-pointer"
            >
              Sign in
            </button>
          </p>
        ) : (
          <p>
            Don&apos;t have an account?{" "}
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className="text-[#1E5E4B] font-bold hover:underline cursor-pointer"
            >
              Create one now
            </button>
          </p>
        )}
      </div>
    </Modal>
  );
}
