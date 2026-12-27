
import { useEffect, useState } from "react";
import {
  UserRound,
  LockKeyhole,
  LogOut,
  ChevronRight
} from "lucide-react";
import api from "../services/api";

import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";



function Profile() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  

  const { logout } = useAuth();
const navigate = useNavigate();


const handleLogout = () => {
  logout();
  navigate("/login", { replace: true });
};


  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const data = await api.get("/auth/me");
        setUser(data.user);
      } catch (err) {
        setError(err.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  if (loading) {
    return (
      <div className="p-8 text-center text-gray-400">
        Loading profile...
      </div>
    );
  }

  

  if (error) {
    return (
      <div className="p-8 text-center text-red-400">
        {error}
      </div>
    );
  }

  const menuItems = [
    {
      icon: UserRound,
      title: "Personal Information",
      description: "View your account details",
    },
    {
      icon: LockKeyhole,
      title: "Change Password",
      description: "Update your password",
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4 lg:p-8">
      <div>
        <h1 className="text-2xl font-bold text-white">My Profile</h1>
        <p className="mt-1 text-sm text-gray-400">
          Manage your account and preferences.
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#151C29] p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#B6F34A]/10">
            <UserRound size={32} className="text-[#B6F34A]" />
          </div>

          <div>
            <h2 className="text-lg font-semibold text-white">
              {user.name}
            </h2>
            <p className="text-sm text-gray-400">
              {user.email}
            </p>
            <span className="mt-2 inline-block rounded-full bg-[#B6F34A]/10 px-3 py-1 text-xs font-semibold text-[#B6F34A]">
              {user.role}
            </span>
          </div>
        </div>
      </div>

   <div className="space-y-3">
  {menuItems.map((item) => {
    const Icon = item.icon;

    return (
      <button
        key={item.title}
        type="button"
       onClick={() => {
  if (item.title === "Personal Information") {
    navigate("/profile/personal-information");
  } else if (item.title === "Change Password") {
    navigate("/profile/change-password");
  }
}}
        className="flex w-full items-center gap-4 rounded-xl border border-white/10 bg-[#151C29] p-4 text-left transition hover:border-[#B6F34A]/40"
      >
        <Icon className="text-[#B6F34A]" size={22} />

        <div className="flex-1">
          <p className="font-medium text-white">{item.title}</p>
          <p className="text-xs text-gray-400">
            {item.description}
          </p>
        </div>

        <ChevronRight size={20} className="text-gray-500" />
      </button>
    );
  })}
</div>

      <button
        type="button"
        className="flex w-full items-center gap-4 rounded-xl border border-red-500/20 bg-red-500/5 p-4 text-left text-red-400"
      onClick={handleLogout}
      >
        
        <LogOut size={22} />
        <span className="font-medium">Logout</span>
      </button>
    </div>
  );
}

export default Profile;
