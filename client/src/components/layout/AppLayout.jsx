
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import BottomNavigation from "./BottomNavigation";
import Header from "./Header";

function AppLayout() {
  return (
    <div className="min-h-screen bg-[#080B12] text-white lg:flex">

      <Sidebar />

      <div className="min-w-0 flex-1">

        <Header />

        <main className="mx-auto min-h-[calc(100vh-64px)]
          max-w-7xl px-4 py-6 pb-28 lg:px-8 lg:py-8">

          <Outlet />

        </main>

        <BottomNavigation />

      </div>
    </div>
  );
}

export default AppLayout;
