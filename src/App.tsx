import { Routes, Route, Navigate } from "react-router-dom";
import { ScrollManager } from "./lib/scroll";
import { SmoothScroll } from "./components/SmoothScroll";
import { RouteTransition } from "./components/RouteTransition";
import { HomePage } from "./pages/HomePage";
import { AboutPage } from "./pages/AboutPage";
import { ResearchPage } from "./pages/ResearchPage";
import { TeamsPage } from "./pages/TeamsPage";
import { EventsPage } from "./pages/EventsPage";
import { MembersPage } from "./pages/MembersPage";
import { JoinPage } from "./pages/JoinPage";
import { QConnectPage } from "./pages/QConnectPage";
import { AnimatePage } from "./pages/AnimatePage";
import { AnimateRegisterPage } from "./pages/AnimateRegisterPage";
import { AnimateSuccessPage, AnimateAudienceSuccessPage, AnimateFailurePage } from "./pages/AnimateResultPages";

export default function App() {
  return (
    <>
      <SmoothScroll />
      <ScrollManager />
      <RouteTransition>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/research" element={<ResearchPage />} />
          <Route path="/teams" element={<TeamsPage />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/members" element={<MembersPage />} />
          <Route path="/join" element={<JoinPage />} />
          {/* Q-Connect — completed 2nd event (read-only highlights) */}
          <Route path="/qconnect" element={<QConnectPage />} />
          {/* Animate & Dominate 2026 — 3rd event (team + audience registration) */}
          <Route path="/animate" element={<AnimatePage />} />
          <Route path="/animate/register" element={<AnimateRegisterPage />} />
          <Route path="/animate/success" element={<AnimateSuccessPage />} />
          <Route path="/animate/audience/success" element={<AnimateAudienceSuccessPage />} />
          <Route path="/animate/failure" element={<AnimateFailurePage />} />
          {/* Q-Connect is completed — old registration/submission links land on the completed page */}
          <Route path="/qconnect/register" element={<Navigate to="/qconnect" replace />} />
          <Route path="/qconnect/success" element={<Navigate to="/qconnect" replace />} />
          <Route path="/qconnect/failure" element={<Navigate to="/qconnect" replace />} />
          {/* Legacy secret path → canonical Q-Connect page */}
          <Route path="/transmission" element={<Navigate to="/qconnect" replace />} />
          <Route path="/transmission/:rest*" element={<Navigate to="/qconnect" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RouteTransition>
    </>
  );
}
