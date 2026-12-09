import { useState, useRef } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { quizzes } from "../data/quizzes.js";

function getDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getPracticeStreak(practiceDates) {
  const dates = new Set(practiceDates || []);
  const cursor = new Date();
  let streak = 0;

  if (!dates.has(getDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (dates.has(getDateKey(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

export default function SelfTest() {
  const [quizData, setQuizData] = useLocalStorage("studyPlanQuizResults", {
    results: [],
    practiceDates: [],
  });

  // Sample question state (shown before a quiz is started)
  const [sampleSelected, setSampleSelected] = useState(null);
  const [sampleAnswered, setSampleAnswered] = useState(false);
  const [sampleFeedback, setSampleFeedback] = useState(
    "Select an answer to test your knowledge."
  );

  // Active quiz state
  const [activeQuizIndex, setActiveQuizIndex] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [feedback, setFeedback] = useState("Select an answer to continue.");
  const [score, setScore] = useState(0);
  const [showResults, setShowResults] = useState(false);

  const previewRef = useRef(null);
  const libraryRef = useRef(null);

  const results = Array.isArray(quizData.results) ? quizData.results : [];
  const totalTests = results.length;
  const averageScore =
    totalTests > 0
      ? Math.round(results.reduce((sum, r) => sum + r.percentage, 0) / totalTests)
      : 0;
  const streak = getPracticeStreak(quizData.practiceDates);
  const unlockedAchievements = [
    totalTests >= 1,
    totalTests >= 3,
    averageScore >= 80,
    streak >= 7,
  ].filter(Boolean).length;

  function startQuiz(index) {
    setActiveQuizIndex(index);
    setCurrentQuestion(0);
    setSelectedOption(null);
    setAnswered(false);
    setFeedback("Select an answer to continue.");
    setScore(0);
    setShowResults(false);
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function handleCheckSample() {
    if (sampleSelected === null) {
      setSampleFeedback("Please select an answer first. 🌸");
      return;
    }

    setSampleAnswered(true);
    if (sampleSelected === "A") {
      setSampleFeedback("Correct! 🎉 A variable is a container used to store data.");
    } else {
      setSampleFeedback(
        "Not quite! The correct answer is A: A container used to store data. Keep practising! 🌱"
      );
    }
  }

  const currentQuiz = activeQuizIndex !== null ? quizzes[activeQuizIndex] : null;
  const questionData = currentQuiz ? currentQuiz.questions[currentQuestion] : null;

  function handleCheckQuizAnswer() {
    if (answered || !questionData) return;

    if (selectedOption === null) {
      setFeedback("Please select an answer first. 🌸");
      return;
    }

    setAnswered(true);
    if (selectedOption === questionData.answer) {
      setScore((prev) => prev + 1);
      setFeedback(`Correct! 🎉 ${questionData.explanation}`);
    } else {
      const correctOption = questionData.options[questionData.answer];
      setFeedback(
        `Not quite! The correct answer is: ${correctOption}. ${questionData.explanation}`
      );
    }
  }

  function handleNextQuestion() {
    if (!currentQuiz) return;

    const nextIndex = currentQuestion + 1;
    if (nextIndex < currentQuiz.questions.length) {
      setCurrentQuestion(nextIndex);
      setSelectedOption(null);
      setAnswered(false);
      setFeedback("Select an answer to continue.");
    } else {
      const totalQuestions = currentQuiz.questions.length;
      const percentage = Math.round((score / totalQuestions) * 100);
      const today = getDateKey(new Date());

      setQuizData((prev) => {
        const prevResults = Array.isArray(prev.results) ? prev.results : [];
        const prevDates = Array.isArray(prev.practiceDates) ? prev.practiceDates : [];
        return {
          results: [
            ...prevResults,
            {
              quiz: currentQuiz.title,
              score,
              total: totalQuestions,
              percentage,
              date: today,
            },
          ],
          practiceDates: prevDates.includes(today) ? prevDates : [...prevDates, today],
        };
      });

      setShowResults(true);
    }
  }

  const finalPercentage = currentQuiz
    ? Math.round((score / currentQuiz.questions.length) * 100)
    : 0;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">PRACTICE MAKES PROGRESS</p>
          <h1>Self-Test Centre 🧠</h1>
          <p>Test your knowledge and build confidence.</p>
        </div>
      </header>

      <section className="test-banner">
        <div>
          <span className="banner-tag">YOUR KNOWLEDGE, YOUR PACE</span>
          <h2>Ready to challenge yourself?</h2>
          <p>
            Practise what you've learned, identify your weak areas and celebrate every
            improvement.
          </p>

          <a
            href="#quiz-library"
            className="test-banner-button"
            onClick={(e) => {
              e.preventDefault();
              libraryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
            }}
          >
            Explore quizzes →
          </a>
        </div>

        <div className="test-banner-icon">🎯</div>
      </section>

      <section className="test-overview">
        <div className="test-stat-card">
          <span>📝</span>
          <div>
            <h3>{totalTests}</h3>
            <p>Tests Completed</p>
          </div>
        </div>

        <div className="test-stat-card">
          <span>⭐</span>
          <div>
            <h3>{averageScore}%</h3>
            <p>Average Score</p>
          </div>
        </div>

        <div className="test-stat-card">
          <span>🔥</span>
          <div>
            <h3>{streak}</h3>
            <p>Practice Streak</p>
          </div>
        </div>

        <div className="test-stat-card">
          <span>🏆</span>
          <div>
            <h3>{unlockedAchievements}</h3>
            <p>Achievements</p>
          </div>
        </div>
      </section>

      <section className="quiz-library" id="quiz-library" ref={libraryRef}>
        <div className="section-heading">
          <div>
            <h2>Choose your challenge</h2>
            <p>Select a subject and start practising.</p>
          </div>

          <span className="quiz-count">{quizzes.length} quizzes available</span>
        </div>

        <div className="quiz-grid">
          {quizzes.map((quiz, index) => (
            <article className="quiz-card" key={quiz.id}>
              <div className="quiz-card-top">
                <span className="quiz-icon">{quiz.icon}</span>
                <span className={`difficulty ${quiz.difficulty}`}>{quiz.difficultyLabel}</span>
              </div>

              <p className="quiz-category">{quiz.category.toUpperCase()}</p>
              <h3>{quiz.title}</h3>
              <p>{quiz.description}</p>

              <div className="quiz-details">
                <span>📝 {quiz.questions.length} Questions</span>
                <span>⏱ {quiz.duration}</span>
              </div>

              <a
                href="#quiz-preview"
                className="quiz-button"
                onClick={(e) => {
                  e.preventDefault();
                  startQuiz(index);
                }}
              >
                Start Quiz →
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="quiz-preview" id="quiz-preview" ref={previewRef}>
        {!currentQuiz && (
          <>
            <div className="section-heading">
              <div>
                <h2>Quick practice</h2>
                <p>Warm up with a sample question.</p>
              </div>
              <span className="preview-label">SAMPLE QUESTION</span>
            </div>

            <div className="question-card">
              <div className="question-progress">
                <span>Question 1 of 1</span>
                <span>Programming</span>
              </div>

              <div className="question-progress-bar">
                <div style={{ width: "100%" }} />
              </div>

              <h3>Which of the following best describes a variable in programming?</h3>

              <div className="answer-options">
                {[
                  { value: "A", label: "A. A container used to store data" },
                  { value: "B", label: "B. A programming language" },
                  { value: "C", label: "C. A type of computer hardware" },
                  { value: "D", label: "D. A method of deleting files" },
                ].map((opt) => (
                  <label className="answer-option" key={opt.value}>
                    <input
                      type="radio"
                      name="sampleAnswer"
                      value={opt.value}
                      checked={sampleSelected === opt.value}
                      disabled={sampleAnswered}
                      onChange={() => setSampleSelected(opt.value)}
                    />
                    <span>{opt.label}</span>
                  </label>
                ))}
              </div>

              <button
                className="submit-answer"
                type="button"
                disabled={sampleAnswered}
                onClick={handleCheckSample}
              >
                Check Answer
              </button>

              <p className="preview-note" aria-live="polite">
                {sampleFeedback}
              </p>
            </div>
          </>
        )}

        {currentQuiz && !showResults && questionData && (
          <>
            <div className="section-heading">
              <div>
                <h2>{currentQuiz.title}</h2>
                <p>Take your time and choose the best answer.</p>
              </div>
              <span className="preview-label">QUIZ IN PROGRESS</span>
            </div>

            <div className="question-card">
              <div className="question-progress">
                <span>
                  Question {currentQuestion + 1} of {currentQuiz.questions.length}
                </span>
                <span>{currentQuiz.category}</span>
              </div>

              <div className="question-progress-bar">
                <div
                  style={{
                    width: `${((currentQuestion + 1) / currentQuiz.questions.length) * 100}%`,
                  }}
                />
              </div>

              <h3>{questionData.question}</h3>

              <div className="answer-options">
                {questionData.options.map((option, idx) => (
                  <label className="answer-option" key={idx}>
                    <input
                      type="radio"
                      name="quizAnswer"
                      checked={selectedOption === idx}
                      disabled={answered}
                      onChange={() => setSelectedOption(idx)}
                    />
                    <span>
                      {String.fromCharCode(65 + idx)}. {option}
                    </span>
                  </label>
                ))}
              </div>

              <button
                className="submit-answer"
                type="button"
                disabled={answered}
                onClick={handleCheckQuizAnswer}
              >
                Check Answer
              </button>

              <p className="preview-note" aria-live="polite">
                {feedback}
              </p>

              {answered && (
                <button
                  className="submit-answer"
                  type="button"
                  onClick={handleNextQuestion}
                >
                  {currentQuestion === currentQuiz.questions.length - 1
                    ? "See My Results →"
                    : "Next Question →"}
                </button>
              )}
            </div>
          </>
        )}

        {currentQuiz && showResults && (
          <div className="question-card quiz-results">
            <div className="results-icon">
              {finalPercentage >= 80 ? "🏆" : finalPercentage >= 50 ? "🌟" : "🌱"}
            </div>

            <p className="preview-label">QUIZ COMPLETED</p>

            <h2>
              {finalPercentage >= 80
                ? "Amazing work!"
                : finalPercentage >= 50
                ? "Good effort!"
                : "Keep practising!"}
            </h2>

            <p>You completed {currentQuiz.title}.</p>

            <div className="final-score">
              {score}/{currentQuiz.questions.length}
            </div>

            <h3>{finalPercentage}%</h3>

            <p>
              {finalPercentage >= 80
                ? "You have a strong understanding of this topic."
                : finalPercentage >= 50
                ? "You're making progress. Review the questions you missed."
                : "Every attempt is a learning opportunity. Try again!"}
            </p>

            <button
              className="submit-answer"
              type="button"
              onClick={() => startQuiz(activeQuizIndex)}
            >
              Try Again ↻
            </button>

            <button
              className="submit-answer"
              type="button"
              onClick={() =>
                libraryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
            >
              Explore Other Quizzes →
            </button>
          </div>
        )}
      </section>

      <section className="test-tip">
        <span>💡</span>
        <div>
          <h3>Study tip of the day</h3>
          <p>
            Don't just memorise answers. Try to understand why an answer is correct.
            Understanding helps you remember information for longer.
          </p>
        </div>
      </section>
    </>
  );
}