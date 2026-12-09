import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { defaultModules } from "../data/defaultModules.js";
import PageHeader from "../components/PageHeader.jsx";

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export default function Dashboard() {
  const [modulesData] = useLocalStorage("studyPlanModulesData", {
    xp: 0,
    sessions: 0,
    dailyActivity: {},
    modules: defaultModules,
  });

  const scheduleData = readStorage("studyPlanSchedule", {
    sessions: [],
    deadlines: [],
  });

  const modules =
    Array.isArray(modulesData.modules) && modulesData.modules.length > 0
      ? modulesData.modules
      : defaultModules;

  const sessions = Array.isArray(scheduleData.sessions) ? scheduleData.sessions : [];
  const deadlines = Array.isArray(scheduleData.deadlines) ? scheduleData.deadlines : [];

  const completedTasks =
    sessions.filter((s) => s.completed).length +
    deadlines.filter((d) => d.completed).length;

  const focusMinutes = Object.values(modulesData.dailyActivity || {}).reduce(
    (sum, mins) => sum + (Number(mins) || 0),
    0
  );

  const sessionMinutes = sessions
    .filter((s) => s.completed && s.start && s.end)
    .reduce((sum, s) => {
      const [sh, sm] = s.start.split(":").map(Number);
      const [eh, em] = s.end.split(":").map(Number);
      const diff = eh * 60 + em - (sh * 60 + sm);
      return diff > 0 ? sum + diff : sum;
    }, 0);

  const totalHours = ((focusMinutes + sessionMinutes) / 60).toFixed(1);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingTasks =
    sessions.filter(
      (s) => !s.completed && (!s.date || new Date(`${s.date}T00:00:00`) >= today)
    ).length +
    deadlines.filter(
      (d) => !d.completed && new Date(`${d.date}T23:59:59`) >= today
    ).length;

  return (
    <>
      <PageHeader
        topbar
        title="Welcome back, {name}!"
        subtitle="Let's crush it this week."
      />

      <section className="overview">
        <h2>Study Overview</h2>

        <div className="overview-grid">
          <div className="overview-card">
            <span>📚</span>
            <h3>{modules.length}</h3>
            <p>Total Modules</p>
          </div>

          <div className="overview-card">
            <span>✅</span>
            <h3>{completedTasks}</h3>
            <p>Tasks Completed</p>
          </div>

          <div className="overview-card">
            <span>⏱️</span>
            <h3>{totalHours} hrs</h3>
            <p>Study Hours</p>
          </div>

          <div className="overview-card">
            <span>📅</span>
            <h3>{upcomingTasks}</h3>
            <p>Upcoming Tasks</p>
          </div>
        </div>
      </section>

      <section className="card subjects">
        <div className="section-heading">
          <div>
            <h2>My Modules</h2>
            <p>Keep track of your learning progress.</p>
          </div>

          <Link to="/modules">View all →</Link>
        </div>

        <div className="subject-list">
          {modules.slice(0, 3).map((mod) => (
            <div className="subject" key={mod.id}>
              <span className="subject-icon">{mod.emoji}</span>

              <div className="subject-info">
                <h3>{mod.name}</h3>
                <p>{mod.description}</p>
                <progress value={mod.progress} max="100" />
              </div>

              <span>{mod.progress}%</span>
            </div>
          ))}
        </div>
      </section>

      <section className="quick-access">
        <h2>Quick Access</h2>

        <div className="quick-grid">
          <Link to="/self-test" className="quick-card">
            <span>☑</span>
            <h3>Take a Self-Test</h3>
            <p>Test what you have learned.</p>
          </Link>

          <Link to="/schedule" className="quick-card">
            <span>📅</span>
            <h3>Study Schedule</h3>
            <p>Plan your study sessions.</p>
          </Link>

          <Link to="/notes" className="quick-card">
            <span>📝</span>
            <h3>My Notes</h3>
            <p>Review your study notes.</p>
          </Link>
        </div>
      </section>
    </>
  );
}