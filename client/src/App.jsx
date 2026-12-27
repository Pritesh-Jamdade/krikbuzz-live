
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import AppLayout from "./components/layout/AppLayout";
import ProtectedRoute from "./components/ProtectedRoute";

import MatchCentre from "./pages/MatchCentre";
import Predictions from "./pages/Predictions";
import Leaderboard from "./pages/Leaderboard";
import FanChat from "./pages/FanChat";
import AskMatch from "./pages/AskMatch";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import OverPerformancePage from "./pages/OverPerformancePage";
import Profile from "./pages/Profile";
import VerifyEmail from "./pages/VerifyEmail";
import PersonalInformation from "./pages/PersonalInformation";
import ChangePassword from "./pages/ChangePassword";
import ForgotPassword from "./pages/ForgotPassword";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/" element={<Navigate to="/match" replace />} />
          <Route path="/match" element={<MatchCentre />} />
          <Route path="/overs" element={<OverPerformancePage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/profile/personal-information" element={<PersonalInformation />} />
          <Route
              path="/profile/change-password"
              element={<ChangePassword />}
            />
          <Route path="/predictions" element={<Predictions />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
          <Route path="/chat" element={<FanChat />} />
          <Route path="/ask" element={<AskMatch />} />
          
          
        </Route>

        <Route path="*" element={<Navigate to="/match" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App; 