import { Outlet } from "react-router-dom";
import Sidebar from "./sidebar.jsx";

export default function Layout() {
  return (
    <div className="dashboard">
      <Sidebar />
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}