
import { useEffect, useState } from "react";
import { ArrowLeft, UserRound, Save } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";

function PersonalInformation() {
  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await api.get("/auth/me");
        setUser(data.user);
        setName(data.user.name);
      } catch (err) {
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    const cleanName = name.trim();

    if (cleanName.length < 2 || cleanName.length > 50) {
      setError("Name must be between 2 and 50 characters.");
      return;
    }

    try {
      setSaving(true);

    const data = await api.request("/auth/me", {
        method: "PATCH",
        body: JSON.stringify({
            name: cleanName
        })
        });

      setUser(data.user);
      setName(data.user.name);
      setMessage(data.message || "Profile updated successfully.");
    } catch (err) {
      setError(err.message || "Failed to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-400">
        Loading personal information...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="p-8 text-center text-red-400">
        {error || "Unable to load profile."}
      </div>
    );
  }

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
          Personal Information
        </h1>
        <p className="mt-1 text-sm text-gray-400">
          Manage your personal account details.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-2xl border border-white/10 bg-[#151C29] p-6"
      >
        <div className="flex items-center gap-3 border-b border-white/10 pb-5">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#B6F34A]/10">
            <UserRound size={24} className="text-[#B6F34A]" />
          </div>

          <div>
            <h2 className="font-semibold text-white">
              Account Details
            </h2>
            <p className="text-xs text-gray-400">
              Your registered information
            </p>
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Full Name
          </label>

          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            minLength={2}
            maxLength={50}
            required
            className="w-full rounded-xl border border-white/10 bg-[#080D18] px-4 py-3 text-white outline-none focus:border-[#B6F34A]"
          />
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Email Address
          </label>

          <input
            type="email"
            value={user.email}
            disabled
            className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#080D18] px-4 py-3 text-gray-500"
          />

          <p className="mt-2 text-xs text-gray-500">
            Email address cannot be changed here.
          </p>
        </div>

        <div>
          <label className="mb-2 block text-sm text-gray-300">
            Account Role
          </label>

          <input
            type="text"
            value={user.role}
            disabled
            className="w-full cursor-not-allowed rounded-xl border border-white/10 bg-[#080D18] px-4 py-3 text-gray-500"
          />
        </div>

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
          disabled={saving || name.trim() === user.name}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#B6F34A] py-3 font-bold text-[#080D18] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Save size={18} />
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </form>
    </div>
  );
}

export default PersonalInformation;
