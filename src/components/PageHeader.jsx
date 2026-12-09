function getSavedProfile() {
  try {
    const saved = JSON.parse(localStorage.getItem("studyPlanSettings"));
    const firstName = saved?.profile?.firstName || "Student";
    const photo = saved?.profile?.photo || "";
    const initial = firstName.trim().charAt(0).toUpperCase() || "S";
    return { firstName, photo, initial };
  } catch {
    return { firstName: "Student", photo: "", initial: "S" };
  }
}

export default function PageHeader({
  eyebrow,
  title,
  subtitle,
  topbar = false,
  showProfile = true,
}) {
  const { firstName, photo, initial } = getSavedProfile();

  const avatarStyle = photo
    ? {
        backgroundImage: `url("${photo}")`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }
    : undefined;

  if (topbar) {
    return (
      <header className="topbar">
        <div>
          <h1>{title.replace("{name}", firstName)}</h1>
          <p>{subtitle}</p>
        </div>

        {showProfile && (
          <div className="profile">
            <span className="notification">🔔</span>
            <span className="avatar" style={avatarStyle}>
              {photo ? "" : initial}
            </span>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="page-header">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>

      {showProfile && (
        <div className="profile">
          <div className="profile-avatar" style={avatarStyle}>
            {photo ? "" : initial}
          </div>
          <span>{firstName}</span>
        </div>
      )}
    </header>
  );
}