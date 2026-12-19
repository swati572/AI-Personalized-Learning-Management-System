
import { useState, useEffect } from "react";
import API from "./services/api";
import "./AIQuiz.css";

function AIQuiz() {
  const [topic, setTopic] = useState("");
  const [number, setNumber] = useState(5);
  const [difficulty, setDifficulty] = useState("Easy");

  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [timeLeft, setTimeLeft] = useState(0);

  // Get the logged-in user's ID
  const [userId] = useState(() => {
    try {
      const user = JSON.parse(localStorage.getItem("user"));
      return user?._id || user?.id || "guest";
    } catch {
      return "guest";
    }
  });

  // Each user gets a separate quiz history
  const quizStorageKey = `quizScores-${userId}`;

  const [quizHistory, setQuizHistory] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem(`quizScores-${userId}`) || "[]"
      );
    } catch {
      return [];
    }
  });

  // ========================================
  // GENERATE QUIZ
  // ========================================
  const generateQuiz = async () => {
    if (!topic.trim()) {
      setError("Please enter a topic first.");
      return;
    }

    setLoading(true);
    setError("");
    setQuestions([]);
    setAnswers({});
    setSubmitted(false);
    setTimeLeft(0);

    try {
      const response = await API.post("/ai/quiz", {
        topic: `${difficulty} difficulty: ${topic.trim()}`,
        number: Number(number)
      });

      const generatedQuestions = response.data.questions || [];

      if (generatedQuestions.length === 0) {
        throw new Error("No questions were generated.");
      }

      setQuestions(generatedQuestions);

      // One minute per question
      setTimeLeft(generatedQuestions.length * 60);

    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "Could not generate the quiz. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // CALCULATE SCORE
  // ========================================
  const score = questions.reduce((total, question, index) => {
    return total + (answers[index] === question.answer ? 1 : 0);
  }, 0);

  const percentage =
    questions.length > 0
      ? Math.round((score / questions.length) * 100)
      : 0;

  // ========================================
  // SUBMIT QUIZ AND SAVE RESULT
  // ========================================
  const submitQuiz = () => {
    if (questions.length === 0 || submitted) return;

    setSubmitted(true);

    const result = {
      topic: topic.trim(),
      difficulty,
      score,
      total: questions.length,
      percentage,
      date: new Date().toISOString()
    };

    try {
      const previousScores = JSON.parse(
        localStorage.getItem(quizStorageKey) || "[]"
      );

      const updatedScores = [result, ...previousScores];

      localStorage.setItem(
        quizStorageKey,
        JSON.stringify(updatedScores)
      );

      setQuizHistory(updatedScores);

    } catch (err) {
      console.error("Could not save quiz score:", err);
      setError("Your quiz result could not be saved.");
    }
  };

  // ========================================
  // QUIZ TIMER
  // ========================================
  useEffect(() => {
    if (
      questions.length === 0 ||
      submitted ||
      timeLeft <= 0
    ) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [questions, submitted, timeLeft]);

  // Automatically submit when timer reaches zero
  useEffect(() => {
    if (
      questions.length > 0 &&
      !submitted &&
      timeLeft === 0
    ) {
      submitQuiz();
    }
  }, [timeLeft, questions, submitted]);

  // ========================================
  // FORMAT TIMER
  // ========================================
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      remainingSeconds
    ).padStart(2, "0")}`;
  };

  // ========================================
  // CLEAR QUIZ HISTORY
  // ========================================
  const clearHistory = () => {
    if (
      window.confirm("Are you sure you want to clear quiz history?")
    ) {
      localStorage.removeItem(quizStorageKey);
      setQuizHistory([]);
    }
  };

  return (
    <div className="ai-quiz-page">

      {/* HEADER */}
      <div className="ai-quiz-header">
        <div className="ai-quiz-icon">✦</div>

        <div>
          <h1>AI Quiz Generator</h1>
          <p>Test your knowledge with AI-generated questions</p>
        </div>
      </div>

      {/* QUIZ GENERATOR */}
      <div className="ai-quiz-generator">
        <h2>Create Your Quiz</h2>

        <p>
          Enter a topic and let SmartLearn AI create a quiz for you.
        </p>

        <label>Quiz Topic</label>

        <input
          type="text"
          placeholder="Example: Python loops"
          value={topic}
          onChange={(event) => setTopic(event.target.value)}
          disabled={loading}
        />

        <label>Number of Questions</label>

        <select
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          disabled={loading}
        >
          <option value={5}>5 Questions</option>
          <option value={10}>10 Questions</option>
        </select>

        <label>Difficulty Level</label>

        <select
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value)}
          disabled={loading}
        >
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <button onClick={generateQuiz} disabled={loading}>
          {loading ? "Generating Quiz..." : "Generate Quiz ✨"}
        </button>

        {error && <p className="ai-quiz-error">{error}</p>}
      </div>

      {/* QUIZ QUESTIONS */}
      {questions.length > 0 && (
        <div className="ai-quiz-questions">

          <h2>Your Quiz</h2>

          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "20px"
          }}>
            <p>
              Difficulty: <strong>{difficulty}</strong>
            </p>

            <p style={{
              fontWeight: "bold",
              color: timeLeft <= 30 && !submitted
                ? "#e53935"
                : "inherit"
            }}>
              ⏱ Time Left: {formatTime(timeLeft)}
            </p>
          </div>

          {questions.map((question, index) => (
            <div className="ai-quiz-question" key={index}>

              <h3>
                {index + 1}. {question.question}
              </h3>

              <div className="ai-quiz-options">

                {question.options.map((option, optionIndex) => (
                  <label
                    className="ai-quiz-option"
                    key={optionIndex}
                  >
                    <input
                      type="radio"
                      name={`question-${index}`}
                      value={optionIndex}
                      checked={answers[index] === optionIndex}
                      disabled={submitted}
                      onChange={() =>
                        setAnswers((previous) => ({
                          ...previous,
                          [index]: optionIndex
                        }))
                      }
                    />

                    {option}
                  </label>
                ))}

              </div>

              {submitted && (
                <div className="ai-quiz-explanation">

                  <p>
                    <strong>
                      {answers[index] === question.answer
                        ? "Correct!"
                        : "Correct answer:"}
                    </strong>{" "}
                    {question.options[question.answer]}
                  </p>

                  {question.explanation && (
                    <p>{question.explanation}</p>
                  )}

                </div>
              )}

            </div>
          ))}

          {!submitted ? (
            <button
              className="ai-quiz-submit"
              onClick={submitQuiz}
            >
              Submit Quiz
            </button>
          ) : (
            <div className="ai-quiz-result">

              <h2>
                Your Score: {score} / {questions.length}
              </h2>

              <p>
                You answered {percentage}% correctly.
              </p>

              <p>
                Difficulty: {difficulty}
              </p>

              <button onClick={generateQuiz}>
                Generate Another Quiz
              </button>

            </div>
          )}

        </div>
      )}

      {/* QUIZ HISTORY */}
      <div className="ai-quiz-generator" style={{ marginTop: "25px" }}>

        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "10px"
        }}>
          <h2>📊 Quiz History</h2>

          {quizHistory.length > 0 && (
            <button onClick={clearHistory}>
              Clear History
            </button>
          )}
        </div>

        {quizHistory.length === 0 ? (
          <p>Your previous quiz attempts will appear here.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>

            <table style={{
              width: "100%",
              borderCollapse: "collapse",
              marginTop: "15px"
            }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", padding: "10px" }}>
                    Topic
                  </th>

                  <th style={{ textAlign: "left", padding: "10px" }}>
                    Difficulty
                  </th>

                  <th style={{ textAlign: "left", padding: "10px" }}>
                    Score
                  </th>

                  <th style={{ textAlign: "left", padding: "10px" }}>
                    Percentage
                  </th>

                  <th style={{ textAlign: "left", padding: "10px" }}>
                    Date
                  </th>
                </tr>
              </thead>

              <tbody>
                {quizHistory.map((item, index) => (
                  <tr key={index}>

                    <td style={{ padding: "10px" }}>
                      {item.topic}
                    </td>

                    <td style={{ padding: "10px" }}>
                      {item.difficulty || "Not recorded"}
                    </td>

                    <td style={{ padding: "10px" }}>
                      {item.score}/{item.total}
                    </td>

                    <td style={{ padding: "10px" }}>
                      {item.percentage}%
                    </td>

                    <td style={{ padding: "10px" }}>
                      {new Date(item.date).toLocaleDateString()}
                    </td>

                  </tr>
                ))}
              </tbody>
            </table>

          </div>
        )}

      </div>

    </div>
  );
}

export default AIQuiz;
