import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { defaultModules } from "../data/defaultModules.js";
import PageHeader from "../components/PageHeader.jsx";

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getFocusMinutes() {
  try {
    const settings = JSON.parse(localStorage.getItem("studyPlanSettings"));
    const mins = parseInt(settings?.preferences?.timerDuration, 10);
    return Number.isFinite(mins) && mins > 0 ? mins : 25;
  } catch {
    return 25;
  }
}

function getSavedFirstName() {
  try {
    const settings = JSON.parse(localStorage.getItem("studyPlanSettings"));
    return settings?.profile?.firstName || "Student";
  } catch {
    return "Student";
  }
}

function getUpcomingDeadlines() {
  try {
    const schedule = JSON.parse(localStorage.getItem("studyPlanSchedule"));
    const deadlines = Array.isArray(schedule?.deadlines) ? schedule.deadlines : [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return [...deadlines]
      .filter((d) => !d.completed && new Date(`${d.date}T23:59:59`) >= today)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 4);
  } catch {
    return [];
  }
}

export default function Modules() {
  const [studyData, setStudyData] = useLocalStorage("studyPlanModulesData", {
    xp: 0,
    sessions: 0,
    dailyActivity: {},
    modules: defaultModules,
  });

  const modules =
    Array.isArray(studyData.modules) && studyData.modules.length > 0
      ? studyData.modules
      : defaultModules;

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Focus Timer state
  const focusMinutes = getFocusMinutes();
  const focusSeconds = focusMinutes * 60;
  const [selectedModule, setSelectedModule] = useState(
    modules[0]?.name || "Programming 2A"
  );
  const [timeLeft, setTimeLeft] = useState(focusSeconds);
  const [isRunning, setIsRunning] = useState(false);
  const [timerMessage, setTimerMessage] = useState("Time to focus! 🎯");

  const timerRef = useRef(null);
  const upcomingDeadlines = getUpcomingDeadlines();
  const firstName = getSavedFirstName();

  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (!isRunning || timeLeft > 0) return;

    const today = getDateKey(new Date());

    setIsRunning(false);
    setStudyData((prev) => {
      const currentModules =
        Array.isArray(prev.modules) && prev.modules.length > 0
          ? prev.modules
          : defaultModules;

      const updatedModules = currentModules.map((mod) => {
        if (mod.name !== selectedModule) return mod;
        const nextProgress = Math.min(100, (Number(mod.progress) || 0) + 10);
        const nextStatus =
          nextProgress === 100
            ? "completed"
            : nextProgress > 0
            ? "progress"
            : "not-started";
        return { ...mod, progress: nextProgress, status: nextStatus };
      });

      return {
        ...prev,
        xp: (prev.xp || 0) + 10,
        sessions: (prev.sessions || 0) + 1,
        modules: updatedModules,
        dailyActivity: {
          ...(prev.dailyActivity || {}),
          [today]: ((prev.dailyActivity || {})[today] || 0) + focusMinutes,
        },
      };
    });

    setTimerMessage(
      `Amazing work! +10 XP and +10% progress in ${selectedModule}! 🎉`
    );
    setTimeLeft(focusSeconds);
  }, [isRunning, timeLeft, focusMinutes, focusSeconds, selectedModule, setStudyData]);

  function handleUpdateProgress(id, delta) {
    setStudyData((prev) => {
      const currentModules =
        Array.isArray(prev.modules) && prev.modules.length > 0
          ? prev.modules
          : defaultModules;

      const updatedModules = currentModules.map((mod) => {
        if (mod.id !== id) return mod;
        const nextProgress = Math.min(
          100,
          Math.max(0, (Number(mod.progress) || 0) + delta)
        );
        const nextStatus =
          nextProgress === 100
            ? "completed"
            : nextProgress > 0
            ? "progress"
            : "not-started";
        return { ...mod, progress: nextProgress, status: nextStatus };
      });

      return { ...prev, modules: updatedModules };
    });
  }

  function startTimer() {
    if (isRunning) return;
    setTimerMessage(`Focusing on ${selectedModule} 💻`);
    setIsRunning(true);
  }

  function pauseTimer() {
    if (!isRunning) return;
    setIsRunning(false);
    setTimerMessage("Timer paused. Take a breath! 🌸");
  }

  function resetTimer() {
    setIsRunning(false);
    setTimeLeft(focusSeconds);
    setTimerMessage("Time to focus! 🎯");
  }

  function handleStudyModuleClick(moduleName) {
    setSelectedModule(moduleName);
    if (!isRunning) {
      setTimerMessage(`Ready to study ${moduleName}? 📚`);
    }
    timerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const filteredModules = modules.filter((mod) => {
    const query = searchTerm.toLowerCase().trim();
    const matchesSearch =
      mod.name.toLowerCase().includes(query) ||
      mod.description.toLowerCase().includes(query);
    const matchesFilter = statusFilter === "all" || mod.status === statusFilter;
    return matchesSearch && matchesFilter;
  });

  const inProgressCount = modules.filter((m) => m.status === "progress").length;
  const completedCount = modules.filter((m) => m.status === "completed").length;

  const weekDayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const today = new Date();
  const currentDay = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - (currentDay === 0 ? 6 : currentDay - 1));
  monday.setHours(0, 0, 0, 0);

  const weekMinutes = weekDayNames.map((_, index) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + index);
    return (studyData.dailyActivity || {})[getDateKey(d)] || 0;
  });

  const highestMinutes = Math.max(...weekMinutes, 1);
  const totalWeekMinutes = weekMinutes.reduce((sum, mins) => sum + mins, 0);
  const weekHours = Math.floor(totalWeekMinutes / 60);
  const weekRemainingMinutes = totalWeekMinutes % 60;

  const hasHalfwayProgress = modules.some((m) => Number(m.progress) >= 50);

  let studyStreak = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    if (((studyData.dailyActivity || {})[getDateKey(d)] || 0) > 0) {
      studyStreak++;
    } else if (i > 0) {
      break;
    }
  }

  const achievements = [
    {
      icon: "🌱",
      title: "Getting Started",
      description: "Begin your learning journey.",
      unlocked: true,
    },
    {
      icon: "🔥",
      title: "Study Streak",
      description: "Study consistently for 7 days.",
      unlocked: studyStreak >= 7,
    },
    {
      icon: "⭐",
      title: "Halfway Hero",
      description: "Reach 50% module progress.",
      unlocked: hasHalfwayProgress,
    },
    {
      icon: "🏆",
      title: "Module Master",
      description: "Complete a module.",
      unlocked: completedCount >= 1,
    },
  ];

  const minutesDisplay = String(Math.floor(timeLeft / 60)).padStart(2, "0");
  const secondsDisplay = String(timeLeft % 60).padStart(2, "0");

  return (
    <>
      <PageHeader
        topbar
        title="My Learning Hub ✨"
        subtitle="Every study session brings you closer to your goals."
      />

      <section className="welcome-banner">
        <div>
          <span className="banner-label">YOUR LEARNING JOURNEY</span>
          <h2>Keep growing, {firstName}! 🌱</h2>
          <p>
            Small steps every day lead to big achievements. Keep showing up for yourself!
          </p>
          <div className="streak">🔥 Your study journey starts here!</div>
        </div>

        <div className="banner-icon">🏆</div>
      </section>

      <section className="overview">
        <h2>Your Achievements</h2>

        <div className="overview-grid">
          <div className="overview-card">
            <span>📚</span>
            <h3>{modules.length}</h3>
            <p>Total Modules</p>
          </div>

          <div className="overview-card">
            <span>🚀</span>
            <h3>{inProgressCount}</h3>
            <p>In Progress</p>
          </div>

          <div className="overview-card">
            <span>🏅</span>
            <h3>{completedCount}</h3>
            <p>Completed</p>
          </div>

          <div className="overview-card">
            <span>⭐</span>
            <h3>{studyData.xp || 0} XP</h3>
            <p>Experience Points</p>
          </div>
        </div>
      </section>

      <section className="module-controls">
        <div className="module-search">
          <span>🔍</span>
          <input
            type="search"
            id="moduleSearch"
            placeholder="Search your modules..."
            aria-label="Search modules"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          id="moduleFilter"
          aria-label="Filter modules"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">All Modules</option>
          <option value="progress">In Progress</option>
          <option value="not-started">Not Started</option>
          <option value="completed">Completed</option>
        </select>
      </section>

      <section className="modules-section">
        <div className="section-heading">
          <div>
            <h2>My Modules 📖</h2>
            <p>Choose a module and keep building your knowledge.</p>
          </div>

          <span className="module-count" id="moduleCount">
            {filteredModules.length}{" "}
            {filteredModules.length === 1 ? "Module" : "Modules"}
          </span>
        </div>

        <div className="module-grid" id="moduleGrid">
          {filteredModules.map((mod) => {
            const statusLabel =
              mod.status === "completed"
                ? "Completed"
                : mod.status === "progress"
                ? "In Progress"
                : "Not Started";

            const footerHint =
              mod.status === "completed"
                ? "🏆 Completed!"
                : mod.progress >= 50
                ? "⭐ Great progress!"
                : mod.status === "progress"
                ? "🌱 Keep growing"
                : "🌱 Ready to begin?";

            return (
              <article className="module-card" data-status={mod.status} key={mod.id}>
                <div className="module-card-top">
                  <span className="module-emoji">{mod.emoji}</span>
                  <span className="module-status">{statusLabel}</span>
                </div>

                <h3>{mod.name}</h3>
                <p>{mod.description}</p>

                <div className="module-progress-info">
                  <span>Learning progress</span>
                  <strong>{mod.progress}%</strong>
                </div>

                <progress value={mod.progress} max="100" />

                <div className="module-card-footer">
                  <span>{footerHint}</span>

                  <div className="module-progress-actions">
                    <button
                      type="button"
                      disabled={mod.progress <= 0}
                      aria-label={`Decrease ${mod.name} progress`}
                      onClick={() => handleUpdateProgress(mod.id, -10)}
                    >
                      -10%
                    </button>
                    <button
                      type="button"
                      disabled={mod.progress >= 100}
                      aria-label={`Increase ${mod.name} progress`}
                      onClick={() => handleUpdateProgress(mod.id, 10)}
                    >
                      +10%
                    </button>
                  </div>

                  <a
                    href="#studyTimer"
                    onClick={(e) => {
                      e.preventDefault();
                      handleStudyModuleClick(mod.name);
                    }}
                  >
                    Study now →
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {filteredModules.length === 0 && (
          <p className="no-modules" id="noModules">
            No modules found. Try another search or filter.
          </p>
        )}
      </section>

      <section className="modules-bottom-grid">
        <div className="card assessment-card">
          <div className="section-heading">
            <div>
              <h2>Upcoming Assessments 📅</h2>
              <p>Keep an eye on your deadlines.</p>
            </div>
            <Link to="/schedule">Manage →</Link>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <div className="empty-assessment">
              <span>📝</span>
              <h3>Your deadlines will appear here</h3>
              <p>
                Add your assignments, tests and submission dates in your Schedule.
              </p>
            </div>
          ) : (
            upcomingDeadlines.map((deadline) => {
              const d = new Date(`${deadline.date}T00:00:00`);
              return (
                <div className="deadline-item" key={deadline.id}>
                  <div className="deadline-date">
                    <strong>{String(d.getDate()).padStart(2, "0")}</strong>
                    <small>
                      {d.toLocaleDateString("en-ZA", { month: "short" }).toUpperCase()}
                    </small>
                  </div>

                  <div>
                    <h3>{deadline.title}</h3>
                    <p>{deadline.module}</p>
                  </div>

                  <span
                    className={`priority ${
                      deadline.priority === "high" ? "high" : "medium-priority"
                    }`}
                  >
                    {deadline.priority}
                  </span>
                </div>
              );
            })
          )}
        </div>

        <div className="card timer-card" id="studyTimer" ref={timerRef}>
          <div className="section-heading">
            <div>
              <h2>Focus Timer ⏱️</h2>
              <p>Make every study minute count.</p>
            </div>
          </div>

          <label htmlFor="timerModule">Choose a module</label>
          <select
            id="timerModule"
            value={selectedModule}
            onChange={(e) => {
              setSelectedModule(e.target.value);
              if (!isRunning) {
                setTimerMessage(`Ready to study ${e.target.value}? 📚`);
              }
            }}
          >
            {modules.map((mod) => (
              <option key={mod.id} value={mod.name}>
                {mod.name}
              </option>
            ))}
          </select>

          <div className="timer-display" id="timerDisplay">
            {minutesDisplay}:{secondsDisplay}
          </div>

          <p className="timer-message" id="timerMessage">
            {timerMessage}
          </p>

          <div className="timer-buttons">
            <button type="button" id="startTimer" onClick={startTimer}>
              Start
            </button>
            <button type="button" id="pauseTimer" onClick={pauseTimer}>
              Pause
            </button>
            <button type="button" id="resetTimer" onClick={resetTimer}>
              Reset
            </button>
          </div>
        </div>

        <div className="card activity-card">
          <div className="section-heading">
            <div>
              <h2>Weekly Study Activity 📈</h2>
              <p>Your study time throughout the week.</p>
            </div>
          </div>

          <div className="activity-chart">
            {weekDayNames.map((dayName, index) => {
              const mins = weekMinutes[index];
              const height =
                mins === 0 ? 0 : Math.max((mins / highestMinutes) * 100, 5);
              return (
                <div className="activity-day" key={dayName}>
                  <div
                    className="activity-bar"
                    style={{ height: `${height}%` }}
                    title={`${mins} study minutes`}
                  />
                  <span>{dayName}</span>
                </div>
              );
            })}
          </div>

          <p className="activity-note">
            You've studied {weekHours}h {weekRemainingMinutes}m this week. Keep it up! 🌱
          </p>
        </div>
      </section>

      <section className="card achievement-section">
        <div className="section-heading">
          <div>
            <h2>Your Achievement Shelf 🏆</h2>
            <p>Celebrate the milestones along your learning journey.</p>
          </div>
        </div>

        <div className="achievement-grid">
          {achievements.map((item) => (
            <div
              className={`achievement ${item.unlocked ? "" : "locked"}`}
              key={item.title}
            >
              <span>{item.icon}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              {(!item.unlocked || item.title !== "Getting Started") && (
                <small>{item.unlocked ? "Unlocked! ✨" : "Locked"}</small>
              )}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}