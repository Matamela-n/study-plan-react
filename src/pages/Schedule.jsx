import { useState, useRef } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { sampleSessions, sampleDeadlines } from "../data/sampleSchedule.js";

const DAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

function getMonday(date) {
  const monday = new Date(date);
  const day = monday.getDay();
  monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1));
  monday.setHours(0, 0, 0, 0);
  return monday;
}

function addDays(date, amount) {
  const result = new Date(date);
  result.setDate(result.getDate() + amount);
  return result;
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const suffix = hours >= 12 ? "PM" : "AM";
  const displayHours = hours % 12 || 12;
  return `${displayHours}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

function formatDate(date) {
  return date.toLocaleDateString("en-ZA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getDuration(start, end) {
  const [startHour, startMinute] = start.split(":").map(Number);
  const [endHour, endMinute] = end.split(":").map(Number);
  return endHour * 60 + endMinute - (startHour * 60 + startMinute);
}

export default function Schedule() {
  const [scheduleData, setScheduleData] = useLocalStorage("studyPlanSchedule", {
    sessions: sampleSessions,
    deadlines: sampleDeadlines,
  });

  const sessions = Array.isArray(scheduleData.sessions) ? scheduleData.sessions : [];
  const deadlines = Array.isArray(scheduleData.deadlines) ? scheduleData.deadlines : [];

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [showForm, setShowForm] = useState(false);

  const [title, setTitle] = useState("");
  const [dateValue, setDateValue] = useState(() => formatDateKey(new Date()));
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [sessionType, setSessionType] = useState("blue-event");
  const [feedback, setFeedback] = useState("");
  const [showDeadlineForm, setShowDeadlineForm] = useState(false);
  const [deadlineTitle, setDeadlineTitle] = useState("");
  const [deadlineModule, setDeadlineModule] = useState("");
  const [deadlineDate, setDeadlineDate] = useState("");
  const [deadlinePriority, setDeadlinePriority] = useState("high");
  const [deadlineFeedback, setDeadlineFeedback] = useState("");

  const titleInputRef = useRef(null);

  const monday = addDays(getMonday(new Date()), weekOffset * 7);
  const sunday = addDays(monday, 6);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayKey = formatDateKey(today);

  function openAddForm() {
    const nextOpen = !showForm;
    setShowForm(nextOpen);
    setDateValue(formatDateKey(selectedDate));
    setFeedback("");
    if (nextOpen) {
      setTimeout(() => titleInputRef.current?.focus(), 0);
    }
  }

  function handleCancelForm() {
    setShowForm(false);
    setTitle("");
    setStartTime("");
    setEndTime("");
    setSessionType("blue-event");
    setFeedback("");
  }

  function handleAddSession(e) {
    e.preventDefault();

    const trimmedTitle = title.trim();
    if (!trimmedTitle || !dateValue || !startTime || !endTime) {
      setFeedback("Please complete all the fields.");
      return;
    }

    if (endTime <= startTime) {
      setFeedback("End time must be after start time.");
      return;
    }

    const sessionDate = new Date(`${dateValue}T00:00:00`);
    if (sessionDate < today) {
      setFeedback("Please choose today or a future date.");
      return;
    }

    const weekdayIndex = (sessionDate.getDay() + 6) % 7;
    const sameDaySessions = sessions.filter((session) =>
      session.date ? session.date === dateValue : session.day === weekdayIndex
    );

    const overlaps = sameDaySessions.some(
      (session) => startTime < session.end && endTime > session.start
    );

    if (overlaps) {
      setFeedback("This session overlaps with another session.");
      return;
    }

    const newSession = {
      id: `session-${Date.now()}`,
      date: dateValue,
      title: trimmedTitle,
      start: startTime,
      end: endTime,
      type: sessionType,
      completed: false,
    };

    setScheduleData((prev) => ({
      ...prev,
      sessions: [...(prev.sessions || []), newSession],
    }));

    setSelectedDate(sessionDate);
    setWeekOffset(
      Math.round(
        (getMonday(sessionDate) - getMonday(new Date())) / (7 * 24 * 60 * 60 * 1000)
      )
    );

    handleCancelForm();
  }

  function toggleSessionComplete(id) {
    setScheduleData((prev) => ({
      ...prev,
      sessions: (prev.sessions || []).map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      ),
    }));
  }

  function deleteSession(id) {
    setScheduleData((prev) => ({
      ...prev,
      sessions: (prev.sessions || []).filter((item) => item.id !== id),
    }));
  }

  function completeDeadline(id) {
    setScheduleData((prev) => ({
      ...prev,
      deadlines: (prev.deadlines || []).map((item) =>
        item.id === id ? { ...item, completed: true } : item
      ),
    }));
  }
  function handleAddDeadline(e) {
    e.preventDefault();
    const trimmedTitle = deadlineTitle.trim();
    const trimmedModule = deadlineModule.trim();

    if (!trimmedTitle || !trimmedModule || !deadlineDate) {
      setDeadlineFeedback("Please complete all deadline fields.");
      return;
    }

    const newDeadline = {
      id: `d-${Date.now()}`,
      title: trimmedTitle,
      module: trimmedModule,
      date: deadlineDate,
      priority: deadlinePriority,
      completed: false,
    };

    setScheduleData((prev) => ({
      ...prev,
      deadlines: [...(prev.deadlines || []), newDeadline],
    }));

    setDeadlineTitle("");
    setDeadlineModule("");
    setDeadlineDate("");
    setDeadlinePriority("high");
    setDeadlineFeedback("");
    setShowDeadlineForm(false);
  }

  // Summary statistics
  const currentMonday = getMonday(today);
  const upcomingSessions = sessions.filter((session) => {
    const date = session.date
      ? new Date(`${session.date}T00:00:00`)
      : addDays(currentMonday, session.day);
    return date >= today;
  });

  const totalMinutes = upcomingSessions.reduce(
    (sum, session) => sum + getDuration(session.start, session.end),
    0
  );
  const plannedHours = (totalMinutes / 60).toFixed(1);

  const visibleDeadlines = [...deadlines]
    .sort((a, b) => a.date.localeCompare(b.date))
    .filter((d) => !d.completed && new Date(`${d.date}T23:59:59`) >= today);

  const completedTasks =
    sessions.filter((s) => s.completed).length +
    deadlines.filter((d) => d.completed).length;

  // Daily agenda sessions for selectedDate
  const selectedKey = formatDateKey(selectedDate);
  const selectedWeekday = (selectedDate.getDay() + 6) % 7;
  const todaysSessions = sessions
    .filter((session) =>
      session.date ? session.date === selectedKey : session.day === selectedWeekday
    )
    .sort((a, b) => a.start.localeCompare(b.start));

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">PLAN WITH PURPOSE</p>
          <h1>My Schedule 📅</h1>
          <p>Organise your time. Make room for progress.</p>
        </div>

        <div className="profile">
          <div className="profile-avatar">S</div>
          <span>Student</span>
        </div>
      </header>

      <section className="schedule-banner">
        <div>
          <span className="schedule-tag">YOUR TIME, YOUR GOALS</span>
          <h2>A little planning goes a long way.</h2>
          <p>
            Stay on top of your classes, study sessions and upcoming assessments.
          </p>
        </div>

        <div className="schedule-banner-icon">🗓️</div>
      </section>

      <section className="schedule-overview">
        <div className="schedule-stat">
          <span>📚</span>
          <div>
            <h3>{upcomingSessions.length}</h3>
            <p>Study Sessions</p>
          </div>
        </div>

        <div className="schedule-stat">
          <span>⏳</span>
          <div>
            <h3>{plannedHours} hrs</h3>
            <p>Planned Study Time</p>
          </div>
        </div>

        <div className="schedule-stat">
          <span>📝</span>
          <div>
            <h3>{visibleDeadlines.length}</h3>
            <p>Upcoming Deadlines</p>
          </div>
        </div>

        <div className="schedule-stat">
          <span>✅</span>
          <div>
            <h3>{completedTasks}</h3>
            <p>Completed Tasks</p>
          </div>
        </div>
      </section>

      <section className="weekly-calendar">
        <div className="schedule-section-heading">
          <div>
            <h2>Weekly Planner</h2>
            <p>Your study week at a glance.</p>
          </div>

          <span className="week-label">
            {formatDate(monday)} – {formatDate(sunday)}
          </span>
        </div>

        <div className="planner-controls">
          <div className="week-navigation">
            <button type="button" onClick={() => setWeekOffset((w) => w - 1)}>
              ← Previous
            </button>
            <button
              type="button"
              onClick={() => {
                setWeekOffset(0);
                setSelectedDate(new Date());
              }}
            >
              This Week
            </button>
            <button type="button" onClick={() => setWeekOffset((w) => w + 1)}>
              Next →
            </button>
          </div>

          <button type="button" className="add-session-button" onClick={openAddForm}>
            + Add Study Session
          </button>
        </div>

        {showForm && (
          <div className="schedule-form-container">
            <form className="schedule-form" onSubmit={handleAddSession}>
              <h3>Add a Study Session ✨</h3>

              <label htmlFor="sessionTitle">Session name</label>
              <input
                ref={titleInputRef}
                type="text"
                id="sessionTitle"
                placeholder="e.g. Programming revision"
                required
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <label htmlFor="sessionDay">Choose a day</label>
              <input
                type="date"
                id="sessionDay"
                min={todayKey}
                required
                value={dateValue}
                onChange={(e) => setDateValue(e.target.value)}
              />

              <label htmlFor="sessionStart">Start time</label>
              <input
                type="time"
                id="sessionStart"
                required
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
              />

              <label htmlFor="sessionEnd">End time</label>
              <input
                type="time"
                id="sessionEnd"
                required
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
              />

              <label htmlFor="sessionType">Session type</label>
              <select
                id="sessionType"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
              >
                <option value="blue-event">Study Session</option>
                <option value="plum-event">Revision</option>
                <option value="slime-event">Personal Study</option>
              </select>

              <div className="form-buttons">
                <button type="submit">Save Session</button>
                <button type="button" onClick={handleCancelForm}>
                  Cancel
                </button>
              </div>

              <p aria-live="polite">{feedback}</p>
            </form>
          </div>
        )}

        <div className="calendar-grid">
          {DAYS.map((dayName, index) => {
            const date = addDays(monday, index);
            const dateKey = formatDateKey(date);
            const isToday = dateKey === todayKey;

            const daySessions = sessions
              .filter((session) =>
                session.date ? session.date === dateKey : session.day === index
              )
              .sort((a, b) => a.start.localeCompare(b.start));

            return (
              <div
                className="calendar-day"
                key={dateKey}
                onClick={() => setSelectedDate(date)}
              >
                <div className={`day-heading ${isToday ? "today" : ""}`}>
                  <span>{dayName}</span>
                  <strong>{String(date.getDate()).padStart(2, "0")}</strong>
                </div>

                <div className="calendar-date-label">
                  {date.toLocaleDateString("en-ZA", { month: "short" })}
                </div>

                <div className="day-events">
                  {daySessions.length > 0 ? (
                    daySessions.map((session) => (
                      <div
                        key={session.id}
                        className={`calendar-event ${session.type || "blue-event"} ${
                          session.completed ? "session-completed" : ""
                        }`}
                      >
                        <strong>{session.title}</strong>
                        <small>
                          {formatTime(session.start)} - {formatTime(session.end)}
                        </small>

                        <div className="event-actions">
                          <button
                            type="button"
                            aria-label="Toggle session completion"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleSessionComplete(session.id);
                            }}
                          >
                            {session.completed ? "↶ Undo" : "✓ Done"}
                          </button>

                          <button
                            type="button"
                            aria-label="Delete session"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSession(session.id);
                            }}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="calendar-empty">No sessions planned 🌱</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="calendar-legend">
          <span>
            <i className="legend-blue" /> Study session
          </span>
          <span>
            <i className="legend-plum" /> Revision
          </span>
          <span>
            <i className="legend-slime" /> Personal study
          </span>
        </div>
      </section>

      <section className="schedule-bottom">
        <div className="daily-agenda">
          <div className="schedule-section-heading">
            <div>
              <h2>Daily Agenda</h2>
              <p>Your planned activities.</p>
            </div>
          </div>

          <p className="agenda-selected-date">{formatDate(selectedDate)}</p>

          {todaysSessions.length > 0 ? (
            todaysSessions.map((session) => (
              <div
                key={session.id}
                className={`agenda-item ${session.completed ? "agenda-completed" : ""}`}
              >
                <div className="agenda-time">{formatTime(session.start)}</div>
                <div
                  className={`agenda-line ${
                    session.type === "plum-event"
                      ? "plum-line"
                      : session.type === "slime-event"
                      ? "slime-line"
                      : "blue-line"
                  }`}
                />
                <div className="agenda-content">
                  <h3>{session.title}</h3>
                  <p>
                    {formatTime(session.start)} – {formatTime(session.end)}
                  </p>
                  <span>{getDuration(session.start, session.end)} minutes</span>
                  <small>{session.completed ? "Completed ✓" : "Planned session"}</small>
                </div>
              </div>
            ))
          ) : (
            <div className="calendar-empty">
              Nothing planned for this day. Enjoy the space! 🌱
            </div>
          )}
        </div>

        <div className="deadlines-card">
          <div className="schedule-section-heading">
            <div>
              <h2>Upcoming Deadlines</h2>
              <p>Keep your priorities in sight.</p>
            </div>

            <span className="deadline-icon">📌</span>
          </div>

          {visibleDeadlines.length === 0 ? (
            <p className="no-deadlines">You're all caught up! 🎉</p>
          ) : (
            visibleDeadlines.map((deadline) => {
              const date = new Date(`${deadline.date}T00:00:00`);
              return (
                <div className="deadline-item" key={deadline.id}>
                  <div className="deadline-date">
                    <strong>{String(date.getDate()).padStart(2, "0")}</strong>
                    <small>
                      {date.toLocaleDateString("en-ZA", { month: "short" }).toUpperCase()}
                    </small>
                  </div>

                  <div className="deadline-details">
                    <h3>{deadline.title}</h3>
                    <p>{deadline.module}</p>
                    <small>{formatDate(date)}</small>
                  </div>

                  <span
                    className={`priority ${
                      deadline.priority === "high" ? "high" : "medium-priority"
                    }`}
                  >
                    {deadline.priority}
                  </span>

                  <button
                    type="button"
                    className="complete-deadline"
                    onClick={() => completeDeadline(deadline.id)}
                  >
                    Mark done
                  </button>
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="schedule-motivation">
        <span>🌱</span>
        <div>
          <h3>Remember to take breaks!</h3>
          <p>
            A balanced schedule includes rest. You don't have to do everything in
            one go 😌.
          </p>
        </div>
      </section>
    </>
  );
}