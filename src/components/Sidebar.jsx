import { NavLink } from "react-router-dom";

export default function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="logo">
        <h2>
          Study<span>Plan.</span>
        </h2>
        <p>Your learning space</p>
      </div>

      <nav>
        <NavLink to="/" end>🏠 Dashboard</NavLink>
        <NavLink to="/modules">📖 My Modules</NavLink>
        <NavLink to="/self-test">☑ Self-Test</NavLink>
        <NavLink to="/schedule">📅 Schedule</NavLink>
        <NavLink to="/stats">📊 Stats</NavLink>
        <NavLink to="/notes">📝 Notes</NavLink>
        <NavLink to="/goals">🎯 Goals</NavLink>
        <NavLink to="/settings">⚙ Settings</NavLink>
      </nav>

      <div className="sidebar-bottom">
        <p>Keep showing up 🌱</p>
        <small>Every step counts.</small>
      </div>
    </aside>
  );
}