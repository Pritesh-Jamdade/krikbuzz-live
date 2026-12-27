
// import { Activity } from "lucide-react";

// function Header() {
//   return (
//     <header className="sticky top-0 z-40 flex h-16
//       items-center justify-between border-b border-white/10
//       bg-[#080B12]/95 px-4 backdrop-blur-lg lg:px-8">

//       <div className="lg:hidden">
//         <h1 className="text-xl font-black">
//           KRIK<span className="text-[#B6F34A]">BUZZ</span>
//         </h1>
//       </div>

//       <div className="hidden items-center gap-2 lg:flex">
//         <Activity size={18} className="text-[#B6F34A]" />
//         <span className="text-sm text-gray-400">
//           Live Cricket Centre
//         </span>
//       </div>

//       <div className="flex items-center gap-2">
//         <span className="h-2 w-2 animate-pulse rounded-full bg-[#B6F34A]" />
//         <span className="text-xs font-semibold text-[#B6F34A]">
//           DEMO
//         </span>
//       </div>

//     </header>
//   );
// }

// export default Header;



import { Activity, UserCircle } from "lucide-react";
import { Link } from "react-router-dom";

function Header() {
  return (
    <header className="sticky top-0 z-40 flex h-16
      items-center justify-between border-b border-white/10
      bg-[#080B12]/95 px-4 backdrop-blur-lg lg:px-8">

      <div className="lg:hidden">
        <h1 className="text-xl font-black">
          KRIK<span className="text-[#B6F34A]">BUZZ</span>
        </h1>
      </div>

      <div className="hidden items-center gap-2 lg:flex">
        <Activity size={18} className="text-[#B6F34A]" />
        <span className="text-sm text-gray-400">
          Live Cricket Centre
        </span>
      </div>

      <Link
        to="/profile"
        aria-label="Open profile"
        className="flex items-center justify-center rounded-full
          p-2 text-gray-300 transition hover:bg-white/10
          hover:text-[#B6F34A]"
      >
        <UserCircle size={26} />
      </Link>

    </header>
  );
}

export default Header;
