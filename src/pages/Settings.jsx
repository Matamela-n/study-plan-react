import { useState, useEffect, useRef } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage.js";

const APP_DATA_KEYS = [
  "studyPlanModulesData",
  "studyPlanQuizResults",
  "studyPlanSchedule",
  "studyPlanNotes",
  "studyPlanGoals",
  "studyPlanSettings",
];

const defaultSettings = {
  profile: {
    firstName: "Student",
    lastName: "",
    email: "",
    course: "Diploma in IT - Software Development",
    photo: "",
  },
  preferences: {
    studyGoal: "2 hours",
    studySession: "Afternoon",
    breakDuration: "10 minutes",
    timerDuration: "25 minutes",
  },
  appearance: {
    theme: "Citrus",
    displayMode: "Light Mode",
  },
  notifications: {
    studyReminders: true,
    upcomingDeadlines: true,
    goalAchievements: true,
    weeklySummary: false,
  },
  privacy: {
    visibility: "PRIVATE",
  },
};

export default function Settings() {
  const [settings, setSettings] = useLocalStorage("studyPlanSettings", defaultSettings);

  const [activeMenu, setActiveMenu] = useState("#profile-settings");

  // Profile form draft state
  const [firstName, setFirstName] = useState(settings.profile?.firstName || "Student");
  const [lastName, setLastName] = useState(settings.profile?.lastName || "");
  const [email, setEmail] = useState(settings.profile?.email || "");
  const [course, setCourse] = useState(
    settings.profile?.course || "Diploma in IT - Software Development"
  );

  // Study preferences draft state
  const [studyGoal, setStudyGoal] = useState(settings.preferences?.studyGoal || "2 hours");
  const [studySession, setStudySession] = useState(
    settings.preferences?.studySession || "Afternoon"
  );
  const [breakDuration, setBreakDuration] = useState(
    settings.preferences?.breakDuration || "10 minutes"
  );
  const [timerDuration, setTimerDuration] = useState(
    settings.preferences?.timerDuration || "25 minutes"
  );

  // Inline boxes & feedback state
  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showDataBox, setShowDataBox] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const [feedback, setFeedback] = useState({});
  const photoInputRef = useRef(null);

  const activeTheme = settings.appearance?.theme || "Citrus";
  const displayMode = settings.appearance?.displayMode || "Light Mode";

  useEffect(() => {
    document.documentElement.dataset.theme = activeTheme.toLowerCase();
    document.documentElement.dataset.mode = displayMode === "Dark Mode" ? "dark" : "light";
  }, [activeTheme, displayMode]);

  function setPanelFeedback(panel, message, error = false) {
    setFeedback((prev) => ({ ...prev, [panel]: { message, error } }));
  }

  function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setPanelFeedback("profile", "Please choose an image smaller than 2MB.", true);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSettings((prev) => ({
        ...prev,
        profile: { ...(prev.profile || {}), photo: String(reader.result || "") },
      }));
      setPanelFeedback("profile", "Profile photo updated! ✨");
    };
    reader.readAsDataURL(file);
  }

  function handleSaveProfile() {
    const trimmedFirst = firstName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedFirst) {
      setPanelFeedback("profile", "First name cannot be empty.", true);
      return;
    }

    if (trimmedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setPanelFeedback("profile", "Please enter a valid email address.", true);
      return;
    }

    setSettings((prev) => ({
      ...prev,
      profile: {
        ...(prev.profile || {}),
        firstName: trimmedFirst,
        lastName: lastName.trim(),
        email: trimmedEmail,
        course: course.trim(),
      },
    }));
    setPanelFeedback("profile", "Profile details saved! 🌱");
  }

  function handleSavePreferences() {
    setSettings((prev) => ({
      ...prev,
      preferences: { studyGoal, studySession, breakDuration, timerDuration },
    }));
    setPanelFeedback("study", "Study preferences saved! 📚");
  }

  function handleSelectTheme(themeName) {
    setSettings((prev) => ({
      ...prev,
      appearance: { ...(prev.appearance || {}), theme: themeName },
    }));
    setPanelFeedback("appearance", `Theme switched to ${themeName}! 🎨`);
  }

  function handleToggleDisplayMode() {
    const nextMode = displayMode === "Light Mode" ? "Dark Mode" : "Light Mode";
    setSettings((prev) => ({
      ...prev,
      appearance: { ...(prev.appearance || {}), displayMode: nextMode },
    }));
  }

  function handleToggleNotification(key) {
    setSettings((prev) => ({
      ...prev,
      notifications: {
        ...(prev.notifications || {}),
        [key]: !prev.notifications?.[key],
      },
    }));
    setPanelFeedback("notifications", "Notification preferences updated. 🔔");
  }

  function handleToggleVisibility() {
    const next =
      (settings.privacy?.visibility || "PRIVATE") === "PRIVATE" ? "STANDARD" : "PRIVATE";
    setSettings((prev) => ({
      ...prev,
      privacy: { ...(prev.privacy || {}), visibility: next },
    }));
    setPanelFeedback("privacy", `Account visibility set to ${next}.`);
  }

  function handleUpdatePassword() {
    if (newPassword.length < 8) {
      setPanelFeedback("privacy", "Password must be at least 8 characters.", true);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPanelFeedback("privacy", "Passwords do not match.", true);
      return;
    }
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswordBox(false);
    setPanelFeedback("privacy", "Password updated successfully! 🔒");
  }

  function handleExportData() {
    const payload = {};
    APP_DATA_KEYS.forEach((key) => {
      const value = localStorage.getItem(key);
      if (value) payload[key] = JSON.parse(value);
    });

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "studyplan-backup.json";
    link.click();
    URL.revokeObjectURL(url);
    setPanelFeedback("privacy", "Your StudyPlan backup has been downloaded! 📦");
  }

  function handleResetData() {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 4000);
      return;
    }

    APP_DATA_KEYS.forEach((key) => localStorage.removeItem(key));
    setSettings(defaultSettings);
    setFirstName(defaultSettings.profile.firstName);
    setLastName(defaultSettings.profile.lastName);
    setEmail(defaultSettings.profile.email);
    setCourse(defaultSettings.profile.course);
    setStudyGoal(defaultSettings.preferences.studyGoal);
    setStudySession(defaultSettings.preferences.studySession);
    setBreakDuration(defaultSettings.preferences.breakDuration);
    setTimerDuration(defaultSettings.preferences.timerDuration);
    setShowDataBox(false);
    setConfirmReset(false);
    setPanelFeedback("privacy", "All saved StudyPlan data has been reset.");
  }

  const savedProfile = settings.profile || defaultSettings.profile;
  const fullName =
    [savedProfile.firstName, savedProfile.lastName].filter(Boolean).join(" ").trim() ||
    "Student";
  const initial = (savedProfile.firstName || "S").trim().charAt(0).toUpperCase();
  const avatarStyle = savedProfile.photo
    ? {
        backgroundImage: `url("${savedProfile.photo}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : undefined;

  const menuItems = [
    { href: "#profile-settings", icon: "👤", label: "My Profile" },
    { href: "#study-settings", icon: "📚", label: "Study Preferences" },
    { href: "#appearance-settings", icon: "🎨", label: "Appearance" },
    { href: "#notification-settings", icon: "🔔", label: "Notifications" },
    { href: "#privacy-settings", icon: "🔒", label: "Privacy & Security" },
    { href: "#support-settings", icon: "💬", label: "Help & Support" },
  ];

  const supportItems = [
    {
      title: "❓ Frequently Asked Questions",
      subtitle: "Find answers to common questions.",
      message:
        "FAQ: Your modules, notes, goals, schedule, and quiz progress are automatically saved in your browser.",
    },
    {
      title: "📖 User Guide",
      subtitle: "Learn how to use StudyPlan.",
      message:
        "User Guide: Use My Modules for the focus timer, Self-Test for quizzes, Schedule for sessions, and Stats to track progress.",
    },
    {
      title: "✉️ Contact Support",
      subtitle: "Get help with your StudyPlan experience.",
      message:
        "Support: Need help? Reach out to your study coordinator or email support@studyplan.app.",
    },
  ];

  function renderFeedback(panel) {
    const item = feedback[panel];
    if (!item?.message) return null;
    return (
      <p
        className="settings-feedback"
        aria-live="polite"
        style={{ color: item.error ? "#b91c1c" : "#15803d", marginTop: "12px", fontSize: "12px" }}
      >
        {item.message}
      </p>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">MAKE IT YOURS</p>
          <h1>Settings ⚙️</h1>
          <p>Customise your StudyPlan experience.</p>
        </div>

        <div className="profile">
          <div className="profile-avatar" style={avatarStyle}>
            {savedProfile.photo ? "" : initial}
          </div>
          <span>{savedProfile.firstName || "Student"}</span>
        </div>
      </header>

      <section className="settings-banner">
        <div>
          <span className="settings-banner-label">YOUR PERSONAL LEARNING SPACE</span>
          <h2>A space that works for you. 💜</h2>
          <p>
            Personalise your preferences, organise your learning environment and make
            StudyPlan yours.
          </p>
        </div>

        <div className="settings-banner-icon">⚙️</div>
      </section>

      <div className="settings-layout">
        <aside className="settings-menu">
          <h3>ACCOUNT SETTINGS</h3>

          {menuItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={activeMenu === item.href ? "settings-menu-active" : ""}
              onClick={() => setActiveMenu(item.href)}
            >
              <span>{item.icon}</span>
              {item.label}
            </a>
          ))}
        </aside>

        <div className="settings-content">
          {/* PROFILE SETTINGS */}
          <section className="settings-panel" id="profile-settings">
            <div className="settings-panel-heading">
              <div>
                <h2>My Profile 👤</h2>
                <p>Manage your personal information.</p>
              </div>
              <span className="settings-section-icon">👤</span>
            </div>

            <div className="profile-edit">
              <div className="profile-large-avatar" style={avatarStyle}>
                {savedProfile.photo ? "" : initial}
              </div>

              <div>
                <h3>{fullName}</h3>
                <p>{savedProfile.course || "Student"}</p>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handlePhotoChange}
                />
                <button
                  type="button"
                  className="secondary-settings-button"
                  onClick={() => photoInputRef.current?.click()}
                >
                  Change Photo
                </button>
              </div>
            </div>

            <div className="settings-form-grid">
              <div className="settings-field">
                <label htmlFor="firstName">First Name</label>
                <input
                  type="text"
                  id="firstName"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                />
              </div>

              <div className="settings-field">
                <label htmlFor="lastName">Last Name</label>
                <input
                  type="text"
                  id="lastName"
                  placeholder="Enter your surname"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                />
              </div>

              <div className="settings-field">
                <label htmlFor="email">Email Address</label>
                <input
                  type="email"
                  id="email"
                  placeholder="student@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <div className="settings-field">
                <label htmlFor="course">Course of Study</label>
                <input
                  type="text"
                  id="course"
                  value={course}
                  onChange={(e) => setCourse(e.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              className="primary-settings-button"
              onClick={handleSaveProfile}
            >
              Save Changes
            </button>

            {renderFeedback("profile")}
          </section>

          {/* STUDY PREFERENCES */}
          <section className="settings-panel" id="study-settings">
            <div className="settings-panel-heading">
              <div>
                <h2>Study Preferences 📚</h2>
                <p>Set up your ideal learning routine.</p>
              </div>
              <span className="settings-section-icon">📚</span>
            </div>

            <div className="settings-field">
              <label htmlFor="studyGoal">Daily Study Goal</label>
              <select
                id="studyGoal"
                value={studyGoal}
                onChange={(e) => setStudyGoal(e.target.value)}
              >
                <option>1 hour</option>
                <option>2 hours</option>
                <option>3 hours</option>
                <option>4 hours</option>
                <option>5 hours or more</option>
              </select>
            </div>

            <div className="settings-field">
              <label htmlFor="studySession">Preferred Study Session</label>
              <select
                id="studySession"
                value={studySession}
                onChange={(e) => setStudySession(e.target.value)}
              >
                <option>Morning</option>
                <option>Afternoon</option>
                <option>Evening</option>
                <option>Late Night</option>
              </select>
            </div>

            <div className="settings-field">
              <label htmlFor="breakDuration">Break Duration</label>
              <select
                id="breakDuration"
                value={breakDuration}
                onChange={(e) => setBreakDuration(e.target.value)}
              >
                <option>5 minutes</option>
                <option>10 minutes</option>
                <option>15 minutes</option>
                <option>20 minutes</option>
              </select>
            </div>

            <div className="settings-field">
              <label htmlFor="timerDuration">Focus Session Duration</label>
              <select
                id="timerDuration"
                value={timerDuration}
                onChange={(e) => setTimerDuration(e.target.value)}
              >
                <option>15 minutes</option>
                <option>25 minutes</option>
                <option>30 minutes</option>
                <option>45 minutes</option>
                <option>60 minutes</option>
              </select>
            </div>

            <button
              type="button"
              className="primary-settings-button"
              onClick={handleSavePreferences}
            >
              Save Preferences
            </button>

            {renderFeedback("study")}
          </section>

          {/* APPEARANCE */}
          <section className="settings-panel" id="appearance-settings">
            <div className="settings-panel-heading">
              <div>
                <h2>Appearance 🎨</h2>
                <p>Choose how your StudyPlan workspace looks.</p>
              </div>
              <span className="settings-section-icon">🎨</span>
            </div>

            <div className="appearance-option">
              <div>
                <h3>Colour Theme</h3>
                <p>Your current theme is {activeTheme}.</p>
              </div>
              <span className="current-theme">{activeTheme.toUpperCase()}</span>
            </div>

            <div className="theme-options">
              {[
                { name: "Citrus", previewClass: "citrus-preview" },
                { name: "Ocean", previewClass: "ocean-preview" },
                { name: "Lavender", previewClass: "lavender-preview" },
              ].map((theme) => {
                const isSelected = activeTheme === theme.name;
                return (
                  <div
                    key={theme.name}
                    className={`theme-card ${isSelected ? "selected-theme" : ""}`}
                    style={{ cursor: "pointer" }}
                    onClick={() => handleSelectTheme(theme.name)}
                  >
                    <div className={`theme-preview ${theme.previewClass}`}>
                      <span />
                      <span />
                      <span />
                    </div>
                    <h4>{theme.name}</h4>
                    <small>{isSelected ? "Current theme" : "Click to apply"}</small>
                  </div>
                );
              })}
            </div>

            <div className="appearance-option">
              <div>
                <h3>Display Mode</h3>
                <p>Choose your preferred display.</p>
              </div>
              <span
                className="current-theme"
                style={{ cursor: "pointer" }}
                title="Click to toggle Light / Dark mode"
                onClick={handleToggleDisplayMode}
              >
                {displayMode.toUpperCase()}
              </span>
            </div>

            {renderFeedback("appearance")}
          </section>

          {/* NOTIFICATIONS */}
          <section className="settings-panel" id="notification-settings">
            <div className="settings-panel-heading">
              <div>
                <h2>Notifications 🔔</h2>
                <p>Choose which reminders you would like to receive.</p>
              </div>
              <span className="settings-section-icon">🔔</span>
            </div>

            {[
              {
                key: "studyReminders",
                title: "Study Reminders",
                description: "Get reminded when it's time to study.",
              },
              {
                key: "upcomingDeadlines",
                title: "Upcoming Deadlines",
                description: "Receive reminders about approaching assessments.",
              },
              {
                key: "goalAchievements",
                title: "Goal Achievements",
                description: "Celebrate when you complete a learning goal.",
              },
              {
                key: "weeklySummary",
                title: "Weekly Progress Summary",
                description: "Receive a summary of your weekly study activity.",
              },
            ].map((item) => (
              <div className="notification-option" key={item.key}>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>

                <label className="toggle-switch">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.notifications?.[item.key])}
                    onChange={() => handleToggleNotification(item.key)}
                  />
                  <span className="toggle-slider" />
                </label>
              </div>
            ))}

            {renderFeedback("notifications")}
          </section>

          {/* PRIVACY AND SECURITY */}
          <section className="settings-panel" id="privacy-settings">
            <div className="settings-panel-heading">
              <div>
                <h2>Privacy & Security 🔒</h2>
                <p>Manage your account security.</p>
              </div>
              <span className="settings-section-icon">🔒</span>
            </div>

            <div className="security-option">
              <div>
                <h3>Password</h3>
                <p>Keep your account secure with a strong password.</p>
              </div>
              <button
                type="button"
                className="secondary-settings-button"
                onClick={() => setShowPasswordBox((v) => !v)}
              >
                Change Password
              </button>
            </div>

            {showPasswordBox && (
              <div style={{ margin: "12px 0" }}>
                <div className="settings-form-grid">
                  <div className="settings-field">
                    <label htmlFor="newPassword">New Password</label>
                    <input
                      type="password"
                      id="newPassword"
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                    />
                  </div>
                  <div className="settings-field">
                    <label htmlFor="confirmPassword">Confirm Password</label>
                    <input
                      type="password"
                      id="confirmPassword"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                    />
                  </div>
                </div>
                <button
                  type="button"
                  className="primary-settings-button"
                  onClick={handleUpdatePassword}
                >
                  Update Password
                </button>
              </div>
            )}

            <div className="security-option">
              <div>
                <h3>Account Visibility</h3>
                <p>Your study information is private by default.</p>
              </div>
              <span
                className="privacy-status"
                style={{ cursor: "pointer" }}
                onClick={handleToggleVisibility}
              >
                {settings.privacy?.visibility || "PRIVATE"}
              </span>
            </div>

            <div className="security-option">
              <div>
                <h3>Data & Progress</h3>
                <p>Manage your saved study information.</p>
              </div>
              <button
                type="button"
                className="secondary-settings-button"
                onClick={() => setShowDataBox((v) => !v)}
              >
                Manage Data
              </button>
            </div>

            {showDataBox && (
              <div style={{ display: "flex", gap: "10px", marginTop: "12px" }}>
                <button
                  type="button"
                  className="secondary-settings-button"
                  onClick={handleExportData}
                >
                  Export Study Data (JSON)
                </button>
                <button
                  type="button"
                  className="secondary-settings-button"
                  onClick={handleResetData}
                >
                  {confirmReset ? "Click again to confirm reset" : "Reset All Data"}
                </button>
              </div>
            )}

            {renderFeedback("privacy")}
          </section>

          {/* HELP AND SUPPORT */}
          <section className="settings-panel" id="support-settings">
            <div className="settings-panel-heading">
              <div>
                <h2>Help & Support 💬</h2>
                <p>Need assistance? We're here to help.</p>
              </div>
              <span className="settings-section-icon">💬</span>
            </div>

            {supportItems.map((item) => (
              <a
                href="#support-settings"
                className="support-link"
                key={item.title}
                onClick={(e) => {
                  e.preventDefault();
                  setPanelFeedback("support", item.message);
                }}
              >
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.subtitle}</p>
                </div>
                <span>→</span>
              </a>
            ))}

            {renderFeedback("support")}
          </section>

          {/* ACCOUNT ACTION */}
          <section className="account-action-panel">
            <div>
              <h3>Sign Out</h3>
              <p>Finished studying? Remember to take a break!</p>
              {renderFeedback("account")}
            </div>

            <button
              type="button"
              className="sign-out-button"
              onClick={() =>
                setPanelFeedback(
                  "account",
                  "You're signed out of this session. Great work today—enjoy your break! 🌱"
                )
              }
            >
              Sign Out
            </button>
          </section>
        </div>
      </div>

      <footer className="settings-footer">
        <p>StudyPlan. | Budget Better, Stress Less. 🌱</p>
        <small>Made for students, by students.</small>
      </footer>
    </>
  );
}