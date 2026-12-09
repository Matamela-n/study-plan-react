import { useState, useRef } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage.js";

function getWeeklyTargetHours() {
  const settings = readStorage("studyPlanSettings", {});
  const goalStr = settings?.preferences?.studyGoal || "2 hours";
  const match = String(goalStr).match(/\d+/);
  const dailyHours = match ? Number(match[0]) : 2;
  return dailyHours * 5;
}

const starterGoals = [
  {
    id: "goal-1",
    title: "Complete Programming 2A",
    description: "Finish all learning units and practise programming exercises.",
    category: "Academic",
    priority: "High",
    deadline: "20 December",
    progress: 60,
    completed: false,
  },
  {
    id: "goal-2",
    title: "Study 2 Hours Daily",
    description: "Build a consistent routine by dedicating time to focused learning.",
    category: "Productivity",
    priority: "Medium",
    deadline: "Ongoing",
    progress: 80,
    completed: false,
  },
  {
    id: "goal-3",
    title: "Complete 5 Practice Tests",
    description: "Improve your understanding through regular self-assessment.",
    category: "Learning",
    priority: "Medium",
    deadline: "18 December",
    progress: 40,
    completed: false,
  },
  {
    id: "goal-4",
    title: "Build My Portfolio",
    description: "Develop projects that demonstrate my software development skills.",
    category: "Career",
    priority: "High",
    deadline: "31 December",
    progress: 65,
    completed: false,
  },
  {
    id: "goal-5",
    title: "Organise Study Notes",
    description: "Create clear and organised revision notes for every module.",
    category: "Organisation",
    priority: "Medium",
    deadline: "22 December",
    progress: 50,
    completed: false,
  },
  {
    id: "goal-6",
    title: "Maintain a 7-Day Streak",
    description: "Stay consistent by completing at least one learning activity each day.",
    category: "Personal Growth",
    priority: "Medium",
    deadline: "Weekly",
    progress: 71,
    completed: false,
  },
];

function readStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getMonday(date) {
  const monday = new Date(date);
  const day = monday.getDay();
  monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function formatDeadline(deadline) {
  if (!deadline) return "Ongoing";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline)) return deadline;
  const date = new Date(`${deadline}T00:00:00`);
  if (Number.isNaN(date.getTime())) return deadline;
  return date.toLocaleDateString("en-ZA", { day: "numeric", month: "long" });
}

function getCategoryStyle(category) {
  const key = (category || "").toLowerCase();
  if (key.includes("academic")) return { icon: "📚", iconClass: "blue-goal", fillClass: "goal-blue-fill" };
  if (key.includes("productivity")) return { icon: "⏰", iconClass: "slime-goal", fillClass: "goal-slime-fill" };
  if (key.includes("learning")) return { icon: "🧠", iconClass: "plum-goal", fillClass: "goal-plum-fill" };
  if (key.includes("career")) return { icon: "💻", iconClass: "blue-goal", fillClass: "goal-blue-fill" };
  if (key.includes("organisation")) return { icon: "📝", iconClass: "slime-goal", fillClass: "goal-slime-fill" };
  return { icon: "🌟", iconClass: "plum-goal", fillClass: "goal-plum-fill" };
}

function getStudyStreak() {
  const moduleData = readStorage("studyPlanModulesData", {});
  const quizData = readStorage("studyPlanQuizResults", {});
  const scheduleData = readStorage("studyPlanSchedule", {});
  const activeDates = new Set();

  Object.entries(moduleData.dailyActivity || {}).forEach(([date, mins]) => {
    if (mins > 0) activeDates.add(date);
  });

  if (Array.isArray(quizData.practiceDates)) {
    quizData.practiceDates.forEach((date) => activeDates.add(date));
  }

  if (Array.isArray(scheduleData.sessions)) {
    scheduleData.sessions.forEach((s) => {
      if (s.completed && s.date) activeDates.add(s.date);
    });
  }

  const cursor = new Date();
  if (!activeDates.has(getDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (activeDates.has(getDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

function getWeeklyHours() {
  const moduleData = readStorage("studyPlanModulesData", {});
  const scheduleData = readStorage("studyPlanSchedule", {});
  const monday = getMonday(new Date());
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  let totalMinutes = 0;

  Object.entries(moduleData.dailyActivity || {}).forEach(([dateStr, minutes]) => {
    const d = new Date(`${dateStr}T00:00:00`);
    if (d >= monday && d <= sunday) totalMinutes += Number(minutes) || 0;
  });

  if (Array.isArray(scheduleData.sessions)) {
    scheduleData.sessions.forEach((session) => {
      if (!session.completed) return;
      let sessionDate = null;
      if (session.date) {
        sessionDate = new Date(`${session.date}T00:00:00`);
      } else if (typeof session.day === "number") {
        sessionDate = new Date(monday);
        sessionDate.setDate(monday.getDate() + session.day);
      }

      if (!sessionDate || sessionDate < monday || sessionDate > sunday) return;

      const [sh, sm] = (session.start || "0:0").split(":").map(Number);
      const [eh, em] = (session.end || "0:0").split(":").map(Number);
      const diff = eh * 60 + em - (sh * 60 + sm);
      if (diff > 0) totalMinutes += diff;
    });
  }

  return totalMinutes / 60;
}

export default function Goals() {
  const [goals, setGoals] = useLocalStorage("studyPlanGoals", starterGoals);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Select a category");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState("Select priority");
  const [description, setDescription] = useState("");
  const [formNote, setFormNote] = useState(
    "Turn your intentions into achievable steps."
  );

  const createSectionRef = useRef(null);
  const titleInputRef = useRef(null);

  const activeGoals = goals.filter((g) => !g.completed);
  const completedGoals = goals.filter((g) => g.completed);
  const streak = getStudyStreak();
  const overallProgress =
    goals.length > 0
      ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
      : 0;

  const weeklyTargetHours = getWeeklyTargetHours();
  const weeklyHours = getWeeklyHours();
  const weeklyPercent = Math.min(
    100,
    Math.round((weeklyHours / weeklyTargetHours) * 100)
  );
  const weeklyRemaining = Math.max(0, weeklyTargetHours - weeklyHours);

  const badges = [
    {
      icon: "🌱",
      title: "Getting Started",
      description: "Complete your first goal.",
      unlocked: completedGoals.length >= 1,
    },
    {
      icon: "📚",
      title: "Knowledge Seeker",
      description: "Complete 3 learning goals.",
      unlocked: completedGoals.length >= 3,
    },
    {
      icon: "🔥",
      title: "Consistency King",
      description: "Maintain a 7-day study streak.",
      unlocked: streak >= 7,
    },
    {
      icon: "🏆",
      title: "Goal Crusher",
      description: "Complete 10 study goals.",
      unlocked: completedGoals.length >= 10,
    },
  ];

  function handleStepProgress(id) {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== id) return goal;
        const nextProgress = Math.min(100, goal.progress + 10);
        return {
          ...goal,
          progress: nextProgress,
          completed: nextProgress === 100,
        };
      })
    );
  }

  function handleToggleComplete(id) {
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== id) return goal;
        const nextCompleted = !goal.completed;
        return {
          ...goal,
          completed: nextCompleted,
          progress: nextCompleted ? 100 : Math.min(goal.progress, 90),
        };
      })
    );
  }

  function handleDeleteGoal(id) {
    setGoals((prev) => prev.filter((goal) => goal.id !== id));
  }

  function handleCreateGoal() {
    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setFormNote("Please enter a goal title. 🌸");
      return;
    }
    if (!category || category === "Select a category") {
      setFormNote("Please select a goal category. 📚");
      return;
    }
    if (!priority || priority === "Select priority") {
      setFormNote("Please choose a priority level. ⭐");
      return;
    }

    const newGoal = {
      id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: trimmedTitle,
      category,
      deadline: deadline || "Ongoing",
      priority,
      description: description.trim(),
      progress: 0,
      completed: false,
    };

    setGoals((prev) => [newGoal, ...prev]);
    setTitle("");
    setCategory("Select a category");
    setDeadline("");
    setPriority("Select priority");
    setDescription("");
    setFormNote("Your new goal has been added! 🎯");
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">DREAM IT. PLAN IT. ACHIEVE IT.</p>
          <h1>My Goals 🎯</h1>
          <p>Set your intentions and turn them into achievements.</p>
        </div>

        <div className="profile">
          <div className="profile-avatar">S</div>
          <span>Student</span>
        </div>
      </header>

      <section className="goals-banner">
        <div>
          <span className="goals-tag">YOUR NEXT CHAPTER STARTS HERE</span>
          <h2>Big goals start with small steps. 🌱</h2>
          <p>
            Every page you read, every task you complete and every hour you study brings
            you closer to success.
          </p>

          <a
            href="#create-goal"
            className="goals-banner-button"
            onClick={(e) => {
              e.preventDefault();
              createSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              setTimeout(() => titleInputRef.current?.focus(), 150);
            }}
          >
            Set a new goal →
          </a>
        </div>

        <div className="goals-banner-icon">🏆</div>
      </section>

      <section className="goals-overview">
        <div className="goal-stat-card">
          <span>🎯</span>
          <div>
            <h3>{activeGoals.length}</h3>
            <p>Active Goals</p>
          </div>
        </div>

        <div className="goal-stat-card">
          <span>✅</span>
          <div>
            <h3>{completedGoals.length}</h3>
            <p>Goals Completed</p>
          </div>
        </div>

        <div className="goal-stat-card">
          <span>🔥</span>
          <div>
            <h3>
              {streak} {streak === 1 ? "Day" : "Days"}
            </h3>
            <p>Current Streak</p>
          </div>
        </div>

        <div className="goal-stat-card">
          <span>⭐</span>
          <div>
            <h3>{overallProgress}%</h3>
            <p>Overall Progress</p>
          </div>
        </div>
      </section>

      <section className="weekly-goal-panel">
        <div className="goal-section-heading">
          <div>
            <h2>This Week's Focus</h2>
            <p>Make every study session count.</p>
          </div>

          <span className="goal-period">WEEKLY TARGET</span>
        </div>

        <div className="weekly-goal-content">
          <div className="weekly-goal-info">
            <span className="weekly-goal-icon">⏱️</span>
            <div>
              <h3>Study for {WEEKLY_TARGET_HOURS} hours</h3>
              <p>Your weekly study time target.</p>
            </div>
          </div>

          <div className="weekly-goal-progress">
            <div className="weekly-progress-label">
              <strong>{weeklyHours.toFixed(1)} hours completed</strong>
              <span>{weeklyPercent}%</span>
            </div>

            <div className="goal-progress-track">
              <div
                className="goal-progress-fill weekly-fill"
                style={{ width: `${weeklyPercent}%` }}
              />
            </div>

            <p>
              {weeklyRemaining === 0
                ? "You reached your weekly goal! 🎉"
                : `${weeklyRemaining.toFixed(1)} hours left to reach your goal!`}
            </p>
          </div>
        </div>
      </section>

      <section className="active-goals-section">
        <div className="goal-section-heading">
          <div>
            <h2>My Active Goals</h2>
            <p>Keep track of the targets you're working towards.</p>
          </div>

          <span className="goal-count">
            {activeGoals.length} active {activeGoals.length === 1 ? "goal" : "goals"}
          </span>
        </div>

        <div className="goals-grid">
          {goals.length === 0 ? (
            <p className="empty-goals">No goals yet. Create your first goal below! 🌱</p>
          ) : (
            goals.map((goal) => {
              const style = getCategoryStyle(goal.category);
              const statusText = goal.completed
                ? "Completed ✓"
                : goal.progress >= 70
                ? "Almost there!"
                : "In progress";

              return (
                <article
                  className={`goal-card ${goal.completed ? "goal-completed" : ""}`}
                  key={goal.id}
                >
                  <div className="goal-card-top">
                    <span className={`goal-icon ${style.iconClass}`}>{style.icon}</span>
                    <span className="goal-category">{goal.category.toUpperCase()}</span>
                  </div>

                  <h3>{goal.title}</h3>
                  <p>
                    {goal.description || "Stay consistent and keep moving forward."}
                  </p>

                  <div className="goal-progress-label">
                    <span>Progress</span>
                    <strong>{goal.progress}%</strong>
                  </div>

                  <div className="goal-progress-track">
                    <div
                      className={`goal-progress-fill ${style.fillClass}`}
                      style={{ width: `${goal.progress}%` }}
                    />
                  </div>

                  <div className="goal-card-footer">
                    <span>📅 {formatDeadline(goal.deadline)}</span>
                    <span>{statusText}</span>
                  </div>

                  <div className="goal-card-actions">
                    <button
                      type="button"
                      disabled={goal.completed}
                      onClick={() => handleStepProgress(goal.id)}
                    >
                      +10%
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(goal.id)}
                    >
                      {goal.completed ? "↶ Reopen" : "✓ Complete"}
                    </button>
                    <button
                      type="button"
                      aria-label="Delete goal"
                      onClick={() => handleDeleteGoal(goal.id)}
                    >
                      ✕
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      <section className="create-goal-section" id="create-goal" ref={createSectionRef}>
        <div className="goal-section-heading">
          <div>
            <h2>Create a New Goal ✨</h2>
            <p>Decide what you want to accomplish next.</p>
          </div>

          <span className="goal-period">NEW GOAL</span>
        </div>

        <div className="create-goal-card">
          <div className="goal-form-row">
            <div className="goal-form-group">
              <label htmlFor="goalTitle">Goal Title</label>
              <input
                ref={titleInputRef}
                type="text"
                id="goalTitle"
                placeholder="e.g. Complete all programming exercises"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="goal-form-group">
              <label htmlFor="goalCategory">Goal Category</label>
              <select
                id="goalCategory"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option>Select a category</option>
                <option>Academic</option>
                <option>Productivity</option>
                <option>Learning</option>
                <option>Career</option>
                <option>Personal Growth</option>
              </select>
            </div>
          </div>

          <div className="goal-form-row">
            <div className="goal-form-group">
              <label htmlFor="goalDeadline">Target Date</label>
              <input
                type="date"
                id="goalDeadline"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>

            <div className="goal-form-group">
              <label htmlFor="goalPriority">Priority</label>
              <select
                id="goalPriority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option>Select priority</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </select>
            </div>
          </div>

          <div className="goal-form-group">
            <label htmlFor="goalDescription">Goal Description</label>
            <textarea
              id="goalDescription"
              placeholder="Describe what you want to achieve and how you plan to do it..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="create-goal-button"
            onClick={handleCreateGoal}
          >
            + Create Goal
          </button>

          <p className="goal-form-note" aria-live="polite">
            {formNote}
          </p>
        </div>
      </section>

      <section className="goal-achievements">
        <div className="goal-section-heading">
          <div>
            <h2>Goal Achievements 🏅</h2>
            <p>Every milestone deserves recognition.</p>
          </div>
        </div>

        <div className="goal-badges-grid">
          {badges.map((badge) => (
            <div
              key={badge.title}
              className={`goal-badge ${
                badge.unlocked ? "unlocked-badge" : "locked-badge"
              }`}
            >
              <span>{badge.icon}</span>
              <h3>{badge.title}</h3>
              <p>{badge.description}</p>
              <small>{badge.unlocked ? "UNLOCKED" : "LOCKED"}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="goals-motivation">
        <span>💜</span>
        <div>
          <h3>Don't compare your progress to anyone else's.</h3>
          <p>
            Your journey is your own. Focus on becoming a little better than you were
            yesterday.
          </p>
        </div>
      </section>
    </>
  );
}