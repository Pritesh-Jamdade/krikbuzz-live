
import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, LockKeyhole, Eye, EyeOff } from "lucide-react";
import api from "../services/api";

function ChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const data = await api.patch("/auth/change-password", {
        currentPassword,
        newPassword
      });

      setMessage(data.message || "Password changed successfully.");

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

    } catch (err) {
      setError(err.message || "Failed to change password.");
    } finally {
      setLoading(false);
    }
  };

  const renderPasswordInput = (
    label,
    value,
    setValue,
    visible,
    setVisible
  ) => (
    <div>
      <label className="mb-2 block text-sm text-gray-300">
        {label}
      </label>

      <div className="relative">
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          required
          className="w-full rounded-xl border border-white/10 bg-[#080D18] px-4 py-3 pr-12 text-white outline-none focus:border-[#B6F34A]"
        />

        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
          aria-label={visible ? "Hide password" : "Show password"}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <Link
        to="/profile"
        className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-[#B6F34A]"
      >
        <ArrowLeft size={18} />
        Back to Profile
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-white">
          Change Password
        </h1>

        <p className="mt-1 text-sm text-gray-400">
          Update your password to keep your account secure.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-white/10 bg-[#151C29] p-6"
      >
        <div className="flex items-center gap-3 border-b border-white/10 pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B6F34A]/10">
            <LockKeyhole size={24} className="text-[#B6F34A]" />
          </div>

          <div>
            <h2 className="font-semibold text-white">
              Password Settings
            </h2>
            <p className="text-xs text-gray-400">
              Choose a strong new password.
            </p>
          </div>
        </div>

        {renderPasswordInput(
          "Current Password",
          currentPassword,
          setCurrentPassword,
          showCurrent,
          setShowCurrent
        )}

        {renderPasswordInput(
          "New Password",
          newPassword,
          setNewPassword,
          showNew,
          setShowNew
        )}

        {renderPasswordInput(
          "Confirm New Password",
          confirmPassword,
          setConfirmPassword,
          showConfirm,
          setShowConfirm
        )}

        <p className="text-xs text-gray-500">
          Password must be at least 8 characters long.
        </p>

        {message && (
          <p role="status" className="text-sm text-green-400">
            {message}
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-xl bg-[#B6F34A] py-3 font-bold text-[#080D18] disabled:opacity-50"
        >
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}

export default ChangePassword;
