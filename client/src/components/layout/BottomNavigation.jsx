
// import { NavLink } from "react-router-dom";
// import {
//   Radio,
//   Target,
//   Trophy,
//   MessageCircle,
//   Sparkles
// } from "lucide-react";

// const items = [
//   { name: "Match", path: "/match", icon: Radio },
//   { name: "Predict", path: "/predictions", icon: Target },
//   { name: "Ranks", path: "/leaderboard", icon: Trophy },
//   { name: "Chat", path: "/chat", icon: MessageCircle },
//   { name: "Ask AI", path: "/ask", icon: Sparkles }
// ];

// function BottomNavigation() {
//   return (
//     <nav
//       aria-label="Main navigation"
//       className="fixed bottom-0 left-0 right-0 z-50
//         border-t border-white/10 bg-[#101722]/95
//         backdrop-blur-xl lg:hidden
//         pb-[env(safe-area-inset-bottom)]"
//     >
//       <div className="flex justify-around px-1 py-3">

//         {items.map((item) => {
//           const Icon = item.icon;

//           return (
//             <NavLink
//               key={item.path}
//               to={item.path}
//               aria-label={item.name}
//               className={({ isActive }) =>
//                 `flex min-w-0 flex-1 flex-col items-center
//                 justify-center gap-1 ${
//                   isActive ? "text-[#B6F34A]" : "text-gray-500"
//                 }`
//               }
//             >
//               <Icon size={20} strokeWidth={2} />

//               <span className="text-[10px] font-medium">
//                 {item.name}
//               </span>
//             </NavLink>
//           );
//         })}

//       </div>
//     </nav>
//   );
// }

// export default BottomNavigation;



import { NavLink } from "react-router-dom";
import {
  Radio,
  ChartColumn,
  Target,
  Trophy,
  MessageCircle,
  Sparkles
} from "lucide-react";

const items = [
  { name: "Match", path: "/match", icon: Radio },
  { name: "Overs", path: "/overs", icon: ChartColumn },
  { name: "Predict", path: "/predictions", icon: Target },
  { name: "Ranks", path: "/leaderboard", icon: Trophy },
  { name: "Chat", path: "/chat", icon: MessageCircle },
  { name: "Ask AI", path: "/ask", icon: Sparkles }
];

function BottomNavigation() {
  return (
    <nav
      aria-label="Main navigation"
      className="fixed bottom-0 left-0 right-0 z-50
        border-t border-white/10 bg-[#101722]/95
        backdrop-blur-xl lg:hidden
        pb-[env(safe-area-inset-bottom)]"
    >
      <div className="flex justify-around px-1 py-3">
        {items.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              aria-label={item.name}
              className={({ isActive }) =>
                `flex min-w-0 flex-1 flex-col items-center
                justify-center gap-1 ${
                  isActive ? "text-[#B6F34A]" : "text-gray-500"
                }`
              }
            >
              <Icon size={20} strokeWidth={2} />

              <span className="text-[10px] font-medium">
                {item.name}
              </span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export default BottomNavigation;
