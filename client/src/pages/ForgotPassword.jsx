import { useState } from "react";
import api from "../services/api";
import { Link } from "react-router-dom";

const ForgotPassword = () => {
    const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
const [message, setMessage] = useState("");
const [error, setError] = useState("");
const [otp, setOtp] = useState("");
const [step, setStep] = useState("email");
const [resetToken, setResetToken] = useState("");
const [newPassword, setNewPassword] = useState("");
const [confirmPassword, setConfirmPassword] = useState("");

const handleSubmit = async (e) => {
  e.preventDefault();

  setLoading(true);
  setMessage("");
  setError("");

  try {
    const response = await api.post("/auth/forgot-password", {
      email
    });

    setMessage(response.message || "If the account exists, an OTP has been sent to your email.");
    setStep("otp");
  } catch (err) {
    setError(err.message || "Failed to send OTP. Please try again.");
  } finally {
    setLoading(false);
  }
};

const handleVerifyOTP = async (e) => {
  e.preventDefault();

  setLoading(true);
  setMessage("");
  setError("");

  try {
    const response = await api.post("/auth/verify-reset-otp", {
      email,
      otp
    });

    setResetToken(response.resetToken);
    setMessage("OTP verified successfully!");
    setStep("password");

  } catch (err) {
    setError(err.message || "Invalid or expired OTP.");
  } finally {
    setLoading(false);
  }

};

const handleResetPassword = async (e) => {
  e.preventDefault();

  setMessage("");
  setError("");

  if (newPassword !== confirmPassword) {
    setError("Passwords do not match.");
    return;
  }

  if (newPassword.length < 8) {
    setError("Password must be at least 8 characters.");
    return;
  }

  setLoading(true);

  try {
    const response = await api.post("/auth/reset-password", {
      resetToken,
      newPassword
    });

    setMessage(response.message || "Password reset successfully!");
    setStep("success");

  } catch (err) {
    setError(err.message || "Failed to reset password.");
  } finally {
    setLoading(false);
  }
};

 return (
  <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4 py-10">
    <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900 p-6 sm:p-8 shadow-xl">

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">
          {step === "success" ? "Password Updated!" : "Forgot Password?"}
        </h1>

        <p className="mt-2 text-sm leading-relaxed text-slate-400">
          {step === "email" && "Enter your registered email address to receive a password reset OTP."}
          {step === "otp" && `Enter the 6-digit OTP sent to ${email}.`}
          {step === "password" && "Create a strong new password for your account."}
          {step === "success" && "Your account password has been successfully updated."}
        </p>
      </div>

      {/* Success and error messages */}
      {message && step !== "success" && (
        <p className="mb-4 rounded-lg border border-green-500/20 bg-green-500/10 p-3 text-sm text-green-400">
          {message}
        </p>
      )}

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-400">
          {error}
        </p>
      )}

      {/* Email stage */}
      {step === "email" && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-500 outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Sending OTP..." : "Send OTP"}
          </button>
        </form>
      )}

      {/* OTP stage */}
      {step === "otp" && (
        <form onSubmit={handleVerifyOTP} className="space-y-4">
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            placeholder="Enter 6-digit OTP"
            maxLength={6}
            pattern="[0-9]{6}"
            inputMode="numeric"
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-center text-lg tracking-widest text-white placeholder:text-slate-500 outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>
      )}

      {/* New password stage */}
      {step === "password" && (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Enter new password"
            minLength={8}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-500 outline-none focus:border-blue-500"
          />

          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm new password"
            minLength={8}
            required
            className="w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white placeholder:text-slate-500 outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? "Resetting Password..." : "Reset Password"}
          </button>
        </form>
      )}

      {/* Success stage */}
      {step === "success" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-green-500/20 bg-green-500/10 p-4 text-center text-green-400">
            Password reset successfully!
          </div>

          <Link
            to="/login"
            className="block w-full rounded-lg bg-blue-600 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
          >
            Back to Login
          </Link>
        </div>
      )}

      {step !== "success" && (
        <div className="mt-6 text-center">
          <Link
            to="/login"
            className="text-sm text-slate-400 transition hover:text-blue-400"
          >
            Back to Login
          </Link>
        </div>
      )}

    </div>
  </div>
);
};

export default ForgotPassword;