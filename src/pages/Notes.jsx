import { useState, useRef } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage.js";

const nowIso = new Date().toISOString();

const starterNotes = [
  {
    id: "note-1",
    title: "Programming Fundamentals",
    content:
      "Variables, data types, operators and control structures. Important concepts for revision.",
    module: "Programming 2A",
    pinned: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "note-2",
    title: "SQL Quick Reference",
    content:
      "Common SQL commands, SELECT statements, filtering records and joining tables.",
    module: "Advanced Databases",
    pinned: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "note-3",
    title: "HTML & CSS Cheat Sheet",
    content:
      "HTML structure, semantic elements, CSS selectors and layout properties.",
    module: "Web Development",
    pinned: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "note-4",
    title: "Object-Oriented Programming",
    content: "Classes, objects, inheritance, encapsulation and polymorphism.",
    module: "Programming 2A",
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "note-5",
    title: "Usability Principles",
    content:
      "Learn about usability, accessibility, user experience and interface design.",
    module: "Human Computer Interaction",
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "note-6",
    title: "CSS Flexbox & Grid",
    content: "Understanding responsive layouts, alignment and spacing.",
    module: "Web Development",
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
  {
    id: "note-7",
    title: "Database Relationships",
    content: "One-to-one, one-to-many and many-to-many relationships.",
    module: "Advanced Databases",
    pinned: false,
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

function createId() {
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "Recently updated";

  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) return "Updated today";
  if (date.toDateString() === yesterday.toDateString()) return "Updated yesterday";

  return (
    "Updated " +
    date.toLocaleDateString("en-ZA", {
      day: "numeric",
      month: "short",
      year: "numeric",
    })
  );
}

function getModuleIcon(moduleName) {
  const icons = {
    "Programming 2A": "💻",
    "Programming 2B": "⚙️",
    "Web Development": "🌐",
    "Advanced Databases": "🗄️",
    "Human Computer Interaction": "🎨",
    Other: "📝",
  };
  return icons[moduleName] || "📄";
}

function getNoteColour(moduleName) {
  const colours = {
    "Programming 2A": "note-blue",
    "Programming 2B": "note-plum",
    "Web Development": "note-slime",
    "Advanced Databases": "note-plum",
    "Human Computer Interaction": "note-blue",
    Other: "note-white",
  };
  return colours[moduleName] || "note-white";
}

export default function Notes() {
  const [notes, setNotes] = useLocalStorage("studyPlanNotes", starterNotes);

  const [searchTerm, setSearchTerm] = useState("");
  const [selectedModule, setSelectedModule] = useState("All Modules");
  const [sortType, setSortType] = useState("Recently Updated");

  // Editor state
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [title, setTitle] = useState("");
  const [moduleChoice, setModuleChoice] = useState("Select a module");
  const [content, setContent] = useState("");
  const [feedback, setFeedback] = useState({ message: "", error: false });
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const editorRef = useRef(null);
  const titleInputRef = useRef(null);

  // Overview stats
  const pinnedTotal = notes.filter((n) => n.pinned).length;
  const coveredModules = new Set(notes.map((n) => n.module)).size;
  const latestNote = [...notes].sort(
    (a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)
  )[0];

  // Filtered + sorted notes
  const query = searchTerm.toLowerCase().trim();
  const filteredNotes = [...notes]
    .filter((note) => {
      const matchesSearch =
        !query ||
        note.title.toLowerCase().includes(query) ||
        note.content.toLowerCase().includes(query) ||
        note.module.toLowerCase().includes(query);
      const matchesModule =
        selectedModule === "All Modules" || note.module === selectedModule;
      return matchesSearch && matchesModule;
    })
    .sort((a, b) => {
      if (sortType === "Oldest First") {
        return new Date(a.updatedAt) - new Date(b.updatedAt);
      }
      if (sortType === "A - Z") {
        return a.title.localeCompare(b.title);
      }
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });

  const pinnedNotes = filteredNotes.filter((n) => n.pinned);

  function clearEditor() {
    setTitle("");
    setModuleChoice("Select a module");
    setContent("");
    setEditingNoteId(null);
  }

  function handleSaveNote() {
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle || !trimmedContent) {
      setFeedback({
        message: "Please enter a title and some note content.",
        error: true,
      });
      return;
    }

    if (!moduleChoice || moduleChoice === "Select a module") {
      setFeedback({
        message: "Please choose a module for your note.",
        error: true,
      });
      return;
    }

    const now = new Date().toISOString();

    if (editingNoteId) {
      setNotes((prev) =>
        prev.map((note) =>
          note.id === editingNoteId
            ? {
                ...note,
                title: trimmedTitle,
                content: trimmedContent,
                module: moduleChoice,
                updatedAt: now,
              }
            : note
        )
      );
      setFeedback({ message: "Your note has been updated! ✨", error: false });
    } else {
      setNotes((prev) => [
        {
          id: createId(),
          title: trimmedTitle,
          content: trimmedContent,
          module: moduleChoice,
          pinned: false,
          createdAt: now,
          updatedAt: now,
        },
        ...prev,
      ]);
      setFeedback({ message: "Your new note has been saved! 🌱", error: false });
    }

    clearEditor();
  }

  function handleEditNote(note) {
    setEditingNoteId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setModuleChoice(note.module);
    setFeedback({ message: `You are editing: ${note.title}`, error: false });
    editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleTogglePin(id) {
    const now = new Date().toISOString();
    setNotes((prev) =>
      prev.map((note) =>
        note.id === id ? { ...note, pinned: !note.pinned, updatedAt: now } : note
      )
    );
  }

  function handleDeleteNote(id) {
    if (confirmDeleteId !== id) {
      setConfirmDeleteId(id);
      setTimeout(() => setConfirmDeleteId((curr) => (curr === id ? null : curr)), 3500);
      return;
    }

    setNotes((prev) => prev.filter((note) => note.id !== id));
    if (editingNoteId === id) clearEditor();
    setConfirmDeleteId(null);
    setFeedback({ message: "Note deleted.", error: false });
  }

  function renderNoteCard(note) {
    return (
      <article className={`note-card ${getNoteColour(note.module)}`} key={note.id}>
        <div className="note-card-top">
          <span className="note-type">
            {getModuleIcon(note.module)} {note.module.toUpperCase()}
          </span>

          <button
            type="button"
            className="note-pin-button"
            aria-label={note.pinned ? "Unpin note" : "Pin note"}
            onClick={() => handleTogglePin(note.id)}
          >
            {note.pinned ? "📌" : "📍"}
          </button>
        </div>

        <h3>{note.title}</h3>
        <p>{note.content}</p>

        <div className="note-card-footer">
          <span>{formatDate(note.updatedAt)}</span>

          <div className="note-card-actions">
            <button type="button" onClick={() => handleEditNote(note)}>
              Open note →
            </button>

            <button
              type="button"
              className="delete-note-button"
              aria-label="Delete note"
              onClick={() => handleDeleteNote(note.id)}
            >
              {confirmDeleteId === note.id ? "Confirm?" : "🗑️"}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">YOUR PERSONAL KNOWLEDGE SPACE</p>
          <h1>My Study Notes 📝</h1>
          <p>Capture ideas, organise information and learn smarter.</p>
        </div>

        <div className="profile">
          <div className="profile-avatar">S</div>
          <span>Student</span>
        </div>
      </header>

      <section className="notes-banner">
        <div>
          <span className="notes-tag">THINK IT. WRITE IT. REMEMBER IT.</span>
          <h2>Your ideas deserve a space.</h2>
          <p>
            Keep all your learning material in one place. Organise your thoughts and make
            revision easier.
          </p>

          <a
            href="#note-editor"
            className="notes-banner-button"
            onClick={(e) => {
              e.preventDefault();
              editorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
              setTimeout(() => titleInputRef.current?.focus(), 150);
            }}
          >
            Write a note →
          </a>
        </div>

        <div className="notes-banner-icon">📓</div>
      </section>

      <section className="notes-overview">
        <div className="notes-stat-card">
          <span>📚</span>
          <div>
            <h3>{notes.length}</h3>
            <p>Total Notes</p>
          </div>
        </div>

        <div className="notes-stat-card">
          <span>📌</span>
          <div>
            <h3>{pinnedTotal}</h3>
            <p>Pinned Notes</p>
          </div>
        </div>

        <div className="notes-stat-card">
          <span>📖</span>
          <div>
            <h3>{coveredModules}</h3>
            <p>Modules Covered</p>
          </div>
        </div>

        <div className="notes-stat-card">
          <span>🕒</span>
          <div>
            <h3>
              {latestNote
                ? formatDate(latestNote.updatedAt).replace("Updated ", "")
                : "—"}
            </h3>
            <p>Last Updated</p>
          </div>
        </div>
      </section>

      <section className="notes-toolbar">
        <div className="notes-search">
          <span>🔍</span>
          <input
            type="search"
            placeholder="Search your notes..."
            aria-label="Search your notes"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        <select
          aria-label="Filter notes by module"
          value={selectedModule}
          onChange={(e) => setSelectedModule(e.target.value)}
        >
          <option>All Modules</option>
          <option>Programming 2A</option>
          <option>Programming 2B</option>
          <option>Web Development</option>
          <option>Advanced Databases</option>
          <option>Human Computer Interaction</option>
        </select>

        <select
          aria-label="Sort notes"
          value={sortType}
          onChange={(e) => setSortType(e.target.value)}
        >
          <option>Recently Updated</option>
          <option>Oldest First</option>
          <option>A - Z</option>
        </select>
      </section>

      <section className="notes-section">
        <div className="notes-section-heading">
          <div>
            <h2>📌 Pinned Notes</h2>
            <p>Your most important study material.</p>
          </div>
          <span className="notes-count">{pinnedTotal} pinned</span>
        </div>

        <div className="notes-grid">
          {pinnedNotes.length > 0 ? (
            pinnedNotes.map(renderNoteCard)
          ) : (
            <p className="empty-notes">
              No pinned notes found. Pin a note to keep it here! 📌
            </p>
          )}
        </div>
      </section>

      <section className="notes-section">
        <div className="notes-section-heading">
          <div>
            <h2>All Notes</h2>
            <p>Browse your study material by module.</p>
          </div>
          <span className="notes-count">{notes.length} notes</span>
        </div>

        <div className="notes-grid">
          {filteredNotes.length > 0 ? (
            filteredNotes.map(renderNoteCard)
          ) : (
            <p className="empty-notes">
              No notes found. Try another search or create a new note. 📝
            </p>
          )}
        </div>
      </section>

      <section className="note-editor-section" id="note-editor" ref={editorRef}>
        <div className="notes-section-heading">
          <div>
            <h2>Quick Note Editor ✍️</h2>
            <p>Start writing down your thoughts.</p>
          </div>

          <span className="editor-label">
            {editingNoteId ? "EDITING NOTE" : "NEW NOTE"}
          </span>
        </div>

        <div className="note-editor">
          <div className="editor-toolbar">
            <input
              ref={titleInputRef}
              type="text"
              placeholder="Give your note a title..."
              aria-label="Note title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />

            <select
              aria-label="Choose a module"
              value={moduleChoice}
              onChange={(e) => setModuleChoice(e.target.value)}
            >
              <option>Select a module</option>
              <option>Programming 2A</option>
              <option>Programming 2B</option>
              <option>Web Development</option>
              <option>Advanced Databases</option>
              <option>Human Computer Interaction</option>
            </select>
          </div>

          <textarea
            placeholder={
              "Start writing your notes here...\n\nYou can add definitions, examples, important concepts and revision questions."
            }
            aria-label="Write your note"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />

          <div className="editor-footer">
            <span>📝 Your learning journey starts with one note.</span>

            <div>
              {editingNoteId && (
                <button
                  type="button"
                  className="cancel-note-button"
                  onClick={() => {
                    clearEditor();
                    setFeedback({ message: "Editing cancelled.", error: false });
                  }}
                >
                  Cancel
                </button>
              )}

              <button
                type="button"
                className="save-note-button"
                onClick={handleSaveNote}
              >
                {editingNoteId ? "Update Note →" : "Save Note →"}
              </button>
            </div>
          </div>

          {feedback.message && (
            <p
              className={`note-feedback ${feedback.error ? "error" : ""}`}
              role="status"
            >
              {feedback.message}
            </p>
          )}
        </div>
      </section>

      <section className="notes-tip">
        <span>💡</span>
        <div>
          <h3>Make your notes work for you.</h3>
          <p>
            Try summarising difficult concepts in your own words. Use short explanations
            and examples to make revision easier.
          </p>
        </div>
      </section>
    </>
  );
}