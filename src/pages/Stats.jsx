import { Link } from "react-router-dom";
import { defaultModules } from "../data/defaultModules.js";

function readStorage(key, fallback = {}) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch (error) {
    console.warn(`Could not read ${key}:`, error);
    return fallback;
  }
}

function timeToMinutes(time) {
  if (!time || typeof time !== "string") return 0;
  const parts = time.split(":").map(Number);
  if (parts.length !== 2 || parts.some(Number.isNaN)) return 0;
  return parts[0] * 60 + parts[1];
}

function getSessionMinutes(session) {
  const start = timeToMinutes(session.start || session.startTime);
  const end = timeToMinutes(session.end || session.endTime);
  return end > start ? end - start : 0;
}

function getMonday(date) {
  const monday = new Date(date);
  const day = monday.getDay();
  monday.setDate(monday.getDate() + (day === 0 ? -6 : 1 - day));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getSessionDate(session) {
  if (session.date) return session.date;
  if (typeof session.day === "number") {
    const monday = getMonday(new Date());
    const date = new Date(monday);
    date.setDate(monday.getDate() + session.day);
    return dateKey(date);
  }
  return null;
}

function getQuizScore(attempt) {
  const score = Number(
    attempt.percentage ?? attempt.score ?? attempt.finalScore
  );
  if (!Number.isFinite(score)) return null;
  return score > 0 && score <= 1 ? score * 100 : score;
}

function parseLocalDate(dateStr) {
  if (!dateStr) return null;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(dateStr)
    ? `${dateStr}T00:00:00`
    : dateStr;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

export default function Stats() {
  const moduleData = readStorage("studyPlanModulesData", {});
  const quizData = readStorage("studyPlanQuizResults", {});
  const scheduleData = readStorage("studyPlanSchedule", {});

  const sessions = Array.isArray(scheduleData.sessions) ? scheduleData.sessions : [];
  const deadlines = Array.isArray(scheduleData.deadlines) ? scheduleData.deadlines : [];

  const quizAttempts = Array.isArray(quizData)
    ? quizData
    : Array.isArray(quizData.results)
    ? quizData.results
    : Array.isArray(quizData.attempts)
    ? quizData.attempts
    : [];

  const moduleList =
    Array.isArray(moduleData.modules) && moduleData.modules.length > 0
      ? moduleData.modules
      : defaultModules;

  const completedSessions = sessions.filter(
    (s) => s.completed === true || s.status === "completed"
  );
  const completedDeadlines = deadlines.filter((d) => d.completed === true);

  const totalStudyMinutes = completedSessions.reduce(
    (sum, s) => sum + getSessionMinutes(s),
    0
  );
  const totalStudyHours = totalStudyMinutes / 60;

  const currentMonday = getMonday(new Date());
  const currentSunday = new Date(currentMonday);
  currentSunday.setDate(currentMonday.getDate() + 6);
  currentSunday.setHours(23, 59, 59, 999);

  const weeklySessions = completedSessions.filter((session) => {
    const dateStr = getSessionDate(session);
    if (!dateStr) return false;
    const sessionDate = new Date(`${dateStr}T00:00:00`);
    return sessionDate >= currentMonday && sessionDate <= currentSunday;
  });

  const weeklyMinutes = weeklySessions.reduce(
    (sum, s) => sum + getSessionMinutes(s),
    0
  );
  const weeklyHours = weeklyMinutes / 60;

  // Modules stats
  const completedModules = moduleList.filter(
    (m) => m.completed === true || m.status === "completed"
  ).length;
  const inProgressModules = moduleList.filter(
    (m) => m.status === "progress" || m.status === "in progress" || m.status === "in-progress"
  ).length;
  const xp = Number(moduleData.xp) || 0;

  // Weekly chart bars
  const weekDays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const dailyMinutes = Array(7).fill(0);

  completedSessions.forEach((session) => {
    const dateStr = getSessionDate(session);
    if (!dateStr) return;
    const sessionDate = new Date(`${dateStr}T00:00:00`);
    if (sessionDate < currentMonday || sessionDate > currentSunday) return;
    const dayIndex = (sessionDate.getDay() + 6) % 7;
    dailyMinutes[dayIndex] += getSessionMinutes(session);
  });

  const highestDailyMinutes = Math.max(...dailyMinutes, 60);

  // Productivity score
  const scheduledSessions = sessions.filter(
    (s) => s.date || typeof s.day === "number"
  );
  const productivity = scheduledSessions.length
    ? Math.min(100, Math.round((completedSessions.length / scheduledSessions.length) * 100))
    : 0;

  // Study streak
  const activeDates = new Set();
  const activity = moduleData.activity || moduleData.dailyActivity || {};
  Object.keys(activity).forEach((k) => {
    if (activity[k]) activeDates.add(k);
  });
  completedSessions.forEach((s) => {
    const d = getSessionDate(s);
    if (d) activeDates.add(d);
  });

  const cursor = new Date();
  if (!activeDates.has(dateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let streak = 0;
  while (activeDates.has(dateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  const achievements = [
    {
      icon: "🌱",
      title: "First Steps",
      description: "Start your learning journey.",
      unlocked: completedSessions.length > 0 || quizAttempts.length > 0 || xp > 0,
    },
    {
      icon: "📖",
      title: "Bookworm",
      description: "Complete your first study session.",
      unlocked: completedSessions.length >= 1,
    },
    {
      icon: "🔥",
      title: "Study Streak",
      description: "Study for 7 days in a row.",
      unlocked: streak >= 7,
    },
    {
      icon: "🏆",
      title: "Module Master",
      description: "Complete an entire module.",
      unlocked: completedModules >= 1,
    },
  ];

  // Recent activity
  const recentItems = [
    ...completedSessions.map((session) => ({
      title: session.title || "Study session",
      description: `${(getSessionMinutes(session) / 60).toFixed(1)} hours studied`,
      date: getSessionDate(session),
      icon: "📚",
    })),
    ...quizAttempts.map((attempt) => {
      const score = getQuizScore(attempt);
      return {
        title: attempt.quizTitle || attempt.title || attempt.quiz || "Practice Quiz",
        description: score === null ? "Quiz completed" : `Score: ${Math.round(score)}%`,
        date: attempt.date || attempt.completedAt || attempt.timestamp,
        icon: "☑️",
      };
    }),
  ]
    .sort((a, b) => (parseLocalDate(b.date)?.getTime() || 0) - (parseLocalDate(a.date)?.getTime() || 0))
    .slice(0, 5);

  const progressColors = ["var(--ceramic-blue)", "var(--deep-plum)", "var(--slime)", "var(--slime)"];

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">YOUR PROGRESS JOURNEY</p>
          <h1>My Statistics 📊</h1>
          <p>See how far you've come and where you're growing.</p>
        </div>

        <div className="profile">
          <div className="profile-avatar">S</div>
          <span>Student</span>
        </div>
      </header>

      <section className="stats-banner">
        <div>
          <span className="stats-tag">SMALL STEPS. BIG PROGRESS.</span>
          <h2>Your effort is adding up! 🌱</h2>
          <p>
            Every study session, completed task and revision session brings you closer to
            your goals.
          </p>
        </div>

        <div className="stats-banner-icon">🏆</div>
      </section>

      <section className="stats-overview">
        <div className="stats-card">
          <div className="stats-card-top">
            <span>⏱️</span>
            <small>STUDY TIME</small>
          </div>
          <h2>
            {totalStudyHours.toFixed(1)} <small>hrs</small>
          </h2>
          <p>Completed study hours</p>
          <span className="stats-highlight">+{weeklyHours.toFixed(1)} hrs this week</span>
        </div>

        <div className="stats-card">
          <div className="stats-card-top">
            <span>✅</span>
            <small>TASKS</small>
          </div>
          <h2>{completedSessions.length + completedDeadlines.length}</h2>
          <p>Completed sessions and deadlines</p>
          <span className="stats-highlight">
            {completedSessions.length} study sessions completed
          </span>
        </div>

        <div className="stats-card">
          <div className="stats-card-top">
            <span>📚</span>
            <small>MODULES</small>
          </div>
          <h2>
            {inProgressModules} <small>/ {moduleList.length}</small>
          </h2>
          <p>Modules in progress</p>
          <span className="stats-highlight">{completedModules} completed</span>
        </div>

        <div className="stats-card">
          <div className="stats-card-top">
            <span>⭐</span>
            <small>EXPERIENCE</small>
          </div>
          <h2>
            {xp} <small>XP</small>
          </h2>
          <p>Total experience points</p>
          <span className="stats-highlight">
            Level {Math.max(1, Math.floor(xp / 150) + 1)} learner
          </span>
        </div>
      </section>

      <section className="stats-main-grid">
        <div className="stats-panel study-hours-panel">
          <div className="stats-heading">
            <div>
              <h2>Study Activity</h2>
              <p>Your weekly study hours.</p>
            </div>
            <span className="chart-label">THIS WEEK</span>
          </div>

          <div className="hours-summary">
            <h3>
              {weeklyHours.toFixed(1)} <span>hours</span>
            </h3>
            <p>Completed study time this week</p>
          </div>

          <div className="hours-chart">
            {weekDays.map((day, index) => {
              const hours = dailyMinutes[index] / 60;
              const height = (dailyMinutes[index] / highestDailyMinutes) * 100;
              return (
                <div className="chart-column" key={day}>
                  <div
                    className="chart-bar"
                    style={{ height: `${Math.max(height, 3)}%` }}
                    title={`${hours.toFixed(1)} hours`}
                  />
                  <span>{day}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="stats-panel productivity-panel">
          <div className="stats-heading">
            <div>
              <h2>Productivity Score</h2>
              <p>Your overall consistency.</p>
            </div>
          </div>

          <div
            className="productivity-circle"
            style={{
              background: `conic-gradient(#430626 ${productivity}%, #EAF1F3 0)`,
            }}
          >
            <div className="circle-inner">
              <h3>{productivity}%</h3>
              <p>Productivity</p>
            </div>
          </div>

          <div className="productivity-message">
            <span>✨</span>
            <p>
              {productivity >= 75
                ? "Amazing consistency! Keep building your study routine."
                : productivity >= 40
                ? "You're making progress. Keep completing your planned sessions."
                : "Every completed session counts. Start with one small step."}
            </p>
          </div>
        </div>
      </section>

      <section className="stats-panel module-progress-panel">
        <div className="stats-heading">
          <div>
            <h2>Module Performance</h2>
            <p>Track your learning progress across modules.</p>
          </div>
          <Link to="/modules">View modules →</Link>
        </div>

        <div className="module-progress-list">
          {moduleList.slice(0, 4).map((mod, idx) => (
            <div className="progress-item" key={mod.id}>
              <div className="progress-info">
                <div>
                  <span className="progress-icon">{mod.emoji}</span>
                  <strong>{mod.name}</strong>
                </div>
                <span>{mod.progress}%</span>
              </div>

              <div className="stats-progress-track">
                <div
                  className="stats-progress-fill"
                  style={{
                    width: `${mod.progress}%`,
                    background: progressColors[idx % progressColors.length],
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="stats-bottom-grid">
        <div className="stats-panel achievements-panel">
          <div className="stats-heading">
            <div>
              <h2>Achievements 🏅</h2>
              <p>Celebrate your milestones.</p>
            </div>
          </div>

          <div className="achievement-list">
            {achievements.map((item) => (
              <div
                key={item.title}
                className={`achievement-item ${
                  item.unlocked ? "unlocked" : "locked-achievement"
                }`}
              >
                <span>{item.icon}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
                <span className={item.unlocked ? "achievement-status" : "locked-status"}>
                  {item.unlocked ? "Unlocked" : "Locked"}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="stats-panel recent-activity-panel">
          <div className="stats-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Your latest learning activities.</p>
            </div>
          </div>

          {recentItems.length === 0 ? (
            <p className="no-stats-activity">
              Your completed study sessions and quizzes will appear here.
            </p>
          ) : (
            recentItems.map((item, idx) => {
              const d = parseLocalDate(item.date);
              const dateLabel = d
                ? d.toLocaleDateString("en-ZA", { day: "numeric", month: "short" })
                : "Recently";

              return (
                <div className="recent-activity-item" key={`${item.title}-${idx}`}>
                  <span className="activity-icon">{item.icon}</span>
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                    <small>{dateLabel}</small>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="stats-motivation">
        <span>💜</span>
        <div>
          <h3>Progress is not always linear.</h3>
          <p>
            Some days you will achieve more than others. What matters is that you keep
            learning, improving and showing up for yourself.
          </p>
        </div>
      </section>
    </>
  );
}