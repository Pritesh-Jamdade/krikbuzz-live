
import { NavLink } from "react-router-dom";
import {
  Radio,
  Target,
  Trophy,
  MessageCircle,
  Sparkles
} from "lucide-react";

const navItems = [
  { name: "Match Centre", path: "/match", icon: Radio },
  { name: "Predictions", path: "/predictions", icon: Target },
  { name: "Leaderboard", path: "/leaderboard", icon: Trophy },
  { name: "Fan Chat", path: "/chat", icon: MessageCircle },
  { name: "Ask the Match", path: "/ask", icon: Sparkles }
];

function Sidebar() {
  return (
    <aside className="hidden lg:flex w-64 min-h-screen flex-col
      border-r border-white/10 bg-[#0D131E] p-6">

      <h1 className="text-2xl font-black">
        KRIK<span className="text-[#B6F34A]">BUZZ</span>
      </h1>

      <p className="mt-2 text-[10px] tracking-[3px] text-gray-500">
        YOUR LIVE CRICKET CENTRE
      </p>

      <nav className="mt-12 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3
                text-sm transition-colors ${
                  isActive
                    ? "bg-[#B6F34A]/10 text-[#B6F34A]"
                    : "text-gray-400 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icon size={19} />
              {item.name}
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto rounded-xl border border-white/10 p-4">
        <p className="text-xs font-semibold text-white">
          KRikbuzz Live
        </p>
        <p className="mt-1 text-xs text-gray-500">
          Real-time cricket experience
        </p>
      </div>
    </aside>
  );
}

export default Sidebar;
