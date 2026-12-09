import { useEffect } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Modules from "./pages/Modules.jsx";
import SelfTest from "./pages/SelfTest.jsx";
import Schedule from "./pages/Schedule.jsx";
import Stats from "./pages/Stats.jsx";
import Notes from "./pages/Notes.jsx";
import Goals from "./pages/Goals.jsx";
import Settings from "./pages/Settings.jsx";

export default function App() {
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("studyPlanSettings"));
      const theme = saved?.appearance?.theme || "Citrus";
      const mode = saved?.appearance?.displayMode === "Dark Mode" ? "dark" : "light";
      document.documentElement.dataset.theme = theme.toLowerCase();
      document.documentElement.dataset.mode = mode;
    } catch {
      document.documentElement.dataset.theme = "citrus";
      document.documentElement.dataset.mode = "light";
    }
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/modules" element={<Modules />} />
          <Route path="/self-test" element={<SelfTest />} />
          <Route path="/schedule" element={<Schedule />} />
          <Route path="/stats" element={<Stats />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/goals" element={<Goals />} />
          <Route path="/settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}