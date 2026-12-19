
import { useState, useEffect } from "react";
import "./App.css";
import Auth from "./Auth";
import courses from "./data/courses";
import MyCourses from "./MyCourses";
import CourseDetails from "./CourseDetails";
import AIAssistant from "./AIAssistant";
import AIQuiz from "./AIQuiz";
import { getCourseProgress } from "./utils/courseProgress";

function App() {
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [selectedCourse, setSelectedCourse] = useState(null);

  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  });

  const [stats, setStats] = useState({
    enrolledCourses: courses.length,
    completedLessons: 0,
    averageQuizScore: 0,
    learningStreak: 0,
  });

  // Unique ID of the logged-in student
  const userId = user?._id || user?.id;

  // Read localStorage safely
  const readStorage = (key, fallback = []) => {
    try {
      const data = JSON.parse(
        localStorage.getItem(key) || "null"
      );

      return data ?? fallback;
    } catch {
      return fallback;
    }
  };

  // ========================================
  // USER-SPECIFIC QUIZ HISTORY
  // ========================================
  const quizHistory = userId
    ? readStorage(`quizScores-${userId}`, [])
    : [];

  // ========================================
  // USER-SPECIFIC LEARNING ACTIVITY
  // ========================================
  const activityDates = userId
    ? readStorage(`learningActivityDates-${userId}`, [])
    : [];

  // ========================================
  // CALCULATE DASHBOARD STATISTICS
  // ========================================
  const updateDashboardStats = () => {
    let totalCompletedLessons = 0;

    if (userId) {
      courses.forEach((course) => {
        const completed = readStorage(
          `completedLessons-${userId}-${course.id}`,
          []
        );

        totalCompletedLessons += Array.isArray(completed)
          ? completed.length
          : 0;
      });
    }

    // Calculate average quiz score
    const validScores = Array.isArray(quizHistory)
      ? quizHistory
      : [];

    const averageQuizScore =
      validScores.length > 0
        ? Math.round(
            validScores.reduce(
              (total, quiz) =>
                total + Number(quiz.percentage || 0),
              0
            ) / validScores.length
          )
        : 0;

    // Calculate learning streak
    let learningStreak = 0;

    if (Array.isArray(activityDates)) {
      const uniqueDates = [...new Set(activityDates)]
        .sort()
        .reverse();

      const formatDate = (date) =>
        [
          date.getFullYear(),
          String(date.getMonth() + 1).padStart(2, "0"),
          String(date.getDate()).padStart(2, "0"),
        ].join("-");

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      if (
        uniqueDates[0] === formatDate(today) ||
        uniqueDates[0] === formatDate(yesterday)
      ) {
        const currentDate = new Date(
          `${uniqueDates[0]}T00:00:00`
        );

        for (const dateString of uniqueDates) {
          if (dateString !== formatDate(currentDate)) {
            break;
          }

          learningStreak++;

          currentDate.setDate(
            currentDate.getDate() - 1
          );
        }
      }
    }

    setStats({
      enrolledCourses: courses.length,
      completedLessons: totalCompletedLessons,
      averageQuizScore,
      learningStreak,
    });
  };

  // Refresh statistics when user or page changes
  useEffect(() => {
    updateDashboardStats();
  }, [activeTab, selectedCourse, userId]);

  // ========================================
  // LOGOUT
  // ========================================
  const handleLogout = () => {
    localStorage.removeItem("user");

    setUser(null);
    setActiveTab("Dashboard");
    setSelectedCourse(null);

    setStats({
      enrolledCourses: courses.length,
      completedLessons: 0,
      averageQuizScore: 0,
      learningStreak: 0,
    });
  };

  // ========================================
  // OPEN COURSE
  // ========================================
  const handleViewCourse = (course) => {
    setSelectedCourse(course);
  };

  // ========================================
  // BACK TO COURSES
  // ========================================
  const handleBackToCourses = () => {
    setSelectedCourse(null);
    setActiveTab("My Courses");
  };

  // ========================================
  // COURSE PROGRESS DETAILS
  // ========================================
  const courseProgressData = courses.map((course) => ({
    ...course,
    progress: getCourseProgress(course),
  }));

  const completedCourses = courseProgressData.filter(
    (course) => course.progress >= 100
  ).length;

  const inProgressCourses = courseProgressData.filter(
    (course) =>
      course.progress > 0 && course.progress < 100
  ).length;

  const notStartedCourses = courseProgressData.filter(
    (course) => course.progress === 0
  ).length;

  // ========================================
  // LOGIN PAGE
  // ========================================
  if (!user) {
    return <Auth onLogin={setUser} />;
  }

  return (
    <div className="app-container">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <div className="logo">
          <span className="logo-icon">✦</span>
          <span>SmartLearn</span>
        </div>

        <p className="menu-title">MENU</p>

        {[
          "Dashboard",
          "My Courses",
          "Learning Roadmap",
          "AI Assistant",
          "AI Quiz",
          "My Progress",
        ].map((item) => (
          <button
            key={item}
            className={`menu-item ${
              activeTab === item ? "active" : ""
            }`}
            onClick={() => {
              setActiveTab(item);
              setSelectedCourse(null);
            }}
          >
            {item === "Dashboard" && "▦"}
            {item === "My Courses" && "▣"}
            {item === "Learning Roadmap" && "⌁"}
            {item === "AI Assistant" && "✧"}
            {item === "AI Quiz" && "▤"}
            {item === "My Progress" && "◔"}

            <span>{item}</span>
          </button>
        ))}

        {/* STUDENT PROFILE */}
        <div className="sidebar-bottom">
          <div className="student-profile">

            <div className="avatar">
              {(user?.name || "Student")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <h4>{user?.name || "Student"}</h4>
              <p>Learning Account</p>
            </div>

          </div>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main-content">

        {selectedCourse ? (

          <CourseDetails
            course={selectedCourse}
            onBack={handleBackToCourses}
          />

        ) : activeTab === "My Courses" ? (

          <MyCourses
            courses={courses}
            onViewCourse={handleViewCourse}
          />

        ) : activeTab === "AI Assistant" ? (

          <AIAssistant />

        ) : activeTab === "AI Quiz" ? (

          <AIQuiz />

        ) : activeTab === "Learning Roadmap" ? (

          /* LEARNING ROADMAP */

          <div className="progress-page">

            <header className="header">
              <div>
                <p className="welcome-label">
                  YOUR PERSONAL LEARNING PATH
                </p>
                <h1>Learning Roadmap</h1>
              </div>

              <div className="header-right">
                <div className="header-avatar">
                  {(user?.name || "Student")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <button
                  className="logout-button"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            </header>

            <section className="welcome-card">
              <div className="welcome-text">
                <span className="welcome-badge">
                  ✨ Your Learning Journey
                </span>

                <h2>
                  Learn step by step.
                  <br />
                  Achieve your goals.
                </h2>

                <p>
                  Follow your courses, complete lessons,
                  practice regularly, and track your progress
                  as you move towards your learning goals.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setActiveTab("My Courses")}
                >
                  Explore Courses →
                </button>
              </div>

              <div className="welcome-illustration">
                <div className="illustration-circle">
                  🗺️
                </div>
              </div>
            </section>

            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon purple">📚</div>
                <p>Total Courses</p>
                <h2>{courses.length}</h2>
                <span>Your learning subjects</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <p>Completed Courses</p>
                <h2>{completedCourses}</h2>
                <span>Successfully finished</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">📖</div>
                <p>In Progress</p>
                <h2>{inProgressCourses}</h2>
                <span>Keep moving forward</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon pink">⏳</div>
                <p>Not Started</p>
                <h2>{notStartedCourses}</h2>
                <span>Ready to explore</span>
              </div>

            </section>

            <section className="courses-section">

              <div className="section-heading">
                <div>
                  <h2>Your Course Roadmap</h2>
                  <p>Complete each course to move forward.</p>
                </div>
              </div>

              <div className="courses-grid">

                {courseProgressData.map((course) => (

                  <div className="course-card" key={course.id}>

                    <div
                      className="course-image"
                      style={{
                        backgroundColor: course.color,
                      }}
                    >
                      <span>{course.icon}</span>

                      <span className="course-level">
                        {course.level}
                      </span>
                    </div>

                    <div className="course-content">

                      <p className="course-category">
                        {course.category}
                      </p>

                      <h3>{course.title}</h3>

                      <div className="progress-info">
                        <span>Learning Progress</span>
                        <strong>{course.progress}%</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${course.progress}%`,
                          }}
                        />
                      </div>

                      <p style={{ margin: "12px 0" }}>
                        {course.progress >= 100
                          ? "✓ Course Completed"
                          : course.progress > 0
                          ? "Continue your learning journey"
                          : "Start this course"}
                      </p>

                      <button
                        className="continue-button"
                        onClick={() => handleViewCourse(course)}
                      >
                        {course.progress >= 100
                          ? "Review Course →"
                          : course.progress > 0
                          ? "Continue Learning →"
                          : "Start Learning →"}
                      </button>

                    </div>
                  </div>

                ))}

              </div>
            </section>

            <section className="recommendation-section">
              <div className="recommendation-icon">💡</div>

              <div className="recommendation-content">
                <span>LEARNING TIP</span>

                <h3>Build a consistent learning habit</h3>

                <p>
                  Complete at least one lesson every day.
                  Practice what you learn and take quizzes
                  to check your understanding.
                </p>
              </div>
            </section>

          </div>

        ) : activeTab === "My Progress" ? (

          /* MY PROGRESS */

          <div className="progress-page">

            <header className="header">
              <div>
                <p className="welcome-label">
                  YOUR LEARNING PERFORMANCE
                </p>
                <h1>My Progress</h1>
              </div>

              <div className="header-right">
                <div className="header-avatar">
                  {(user?.name || "Student")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <button
                  className="logout-button"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            </header>

            <section className="welcome-card">
              <div className="welcome-text">
                <span className="welcome-badge">
                  🏆 Learning Achievements
                </span>

                <h2>
                  Every lesson counts.
                  <br />
                  Keep getting better.
                </h2>

                <p>
                  Track your completed lessons, course progress,
                  quiz performance, and learning consistency
                  in one place.
                </p>
              </div>

              <div className="welcome-illustration">
                <div className="illustration-circle">
                  📈
                </div>
              </div>
            </section>

            {/* OVERALL STATISTICS */}
            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon purple">📚</div>
                <p>Enrolled Courses</p>
                <h2>{stats.enrolledCourses}</h2>
                <span>Total available courses</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <p>Completed Lessons</p>
                <h2>{stats.completedLessons}</h2>
                <span>Lessons finished</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">🎯</div>
                <p>Average Quiz Score</p>
                <h2>{stats.averageQuizScore}%</h2>
                <span>Across your quiz attempts</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon pink">🔥</div>
                <p>Learning Streak</p>
                <h2>{stats.learningStreak} Days</h2>
                <span>Consecutive active days</span>
              </div>

            </section>

            {/* COURSE-WISE PROGRESS */}
            <section className="courses-section">

              <div className="section-heading">
                <div>
                  <h2>Course-wise Progress</h2>
                  <p>
                    See how much of each course you have completed.
                  </p>
                </div>
              </div>

              <div className="courses-grid">

                {courseProgressData.map((course) => (

                  <div className="course-card" key={course.id}>

                    <div
                      className="course-image"
                      style={{
                        backgroundColor: course.color,
                      }}
                    >
                      <span>{course.icon}</span>

                      <span className="course-level">
                        {course.level}
                      </span>
                    </div>

                    <div className="course-content">

                      <p className="course-category">
                        {course.category}
                      </p>

                      <h3>{course.title}</h3>

                      <div className="progress-info">
                        <span>Completed</span>
                        <strong>{course.progress}%</strong>
                      </div>

                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{
                            width: `${course.progress}%`,
                          }}
                        />
                      </div>

                      <button
                        className="continue-button"
                        onClick={() => handleViewCourse(course)}
                      >
                        View Course →
                      </button>

                    </div>
                  </div>

                ))}

              </div>
            </section>

            {/* QUIZ HISTORY */}
            <section className="courses-section">

              <div className="section-heading">
                <div>
                  <h2>Quiz Performance History</h2>
                  <p>Review your previous quiz attempts.</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActiveTab("AI Quiz")}
                >
                  Take a Quiz →
                </button>
              </div>

              {quizHistory.length === 0 ? (

                <div className="course-card" style={{ padding: "25px" }}>
                  <h3>No quiz attempts yet</h3>
                  <p>
                    Complete your first AI Quiz to see your
                    scores and performance history here.
                  </p>

                  <button
                    className="continue-button"
                    onClick={() => setActiveTab("AI Quiz")}
                  >
                    Start Your First Quiz →
                  </button>
                </div>

              ) : (

                <div
                  className="course-card"
                  style={{
                    padding: "20px",
                    overflowX: "auto",
                  }}
                >
                  <table
                    style={{
                      width: "100%",
                      borderCollapse: "collapse",
                      textAlign: "left",
                    }}
                  >
                    <thead>
                      <tr>
                        <th style={{ padding: "12px" }}>Topic</th>
                        <th style={{ padding: "12px" }}>Difficulty</th>
                        <th style={{ padding: "12px" }}>Score</th>
                        <th style={{ padding: "12px" }}>Percentage</th>
                        <th style={{ padding: "12px" }}>Date</th>
                      </tr>
                    </thead>

                    <tbody>
                      {quizHistory.map((quiz, index) => (
                        <tr key={index}>
                          <td style={{ padding: "12px" }}>
                            {quiz.topic}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {quiz.difficulty || "Not recorded"}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {quiz.score}/{quiz.total}
                          </td>

                          <td style={{ padding: "12px" }}>
                            {quiz.percentage}%
                          </td>

                          <td style={{ padding: "12px" }}>
                            {quiz.date
                              ? new Date(quiz.date).toLocaleDateString()
                              : "-"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

              )}

            </section>

            <section className="recommendation-section">
              <div className="recommendation-icon">🌟</div>

              <div className="recommendation-content">
                <span>YOUR NEXT GOAL</span>

                <h3>Improve your learning performance</h3>

                <p>
                  Complete unfinished lessons and practice
                  more quizzes to improve your average score.
                </p>
              </div>

              <button
                className="recommendation-button"
                onClick={() => setActiveTab("Learning Roadmap")}
              >
                View Roadmap →
              </button>
            </section>

          </div>

        ) : (

          /* DASHBOARD */

          <>
            <header className="header">

              <div>
                <p className="welcome-label">
                  YOUR LEARNING SPACE
                </p>

                <h1>My Learning Dashboard</h1>
              </div>

              <div className="header-right">

                <button className="notification-button">
                  ♧
                </button>

                <div className="header-avatar">
                  {(user?.name || "Student")
                    .charAt(0)
                    .toUpperCase()}
                </div>

                <button
                  className="logout-button"
                  onClick={handleLogout}
                >
                  Logout
                </button>

              </div>
            </header>

            {/* WELCOME SECTION */}
            <section className="welcome-card">

              <div className="welcome-text">

                <span className="welcome-badge">
                  ✨ Personalized Learning
                </span>

                <h2>
                  Learn at your own pace.
                  <br />
                  Grow without limits.
                </h2>

                <p>
                  Your AI learning companion helps you discover
                  your strengths, improve your skills, and reach
                  your learning goals.
                </p>

                <button
                  className="primary-button"
                  onClick={() => setActiveTab("My Courses")}
                >
                  Explore My Courses →
                </button>

              </div>

              <div className="welcome-illustration">

                <div className="illustration-circle">
                  🧠
                </div>

                <div className="floating-card">
                  <span>✦ AI Insight</span>
                  <p>Keep learning. You're improving!</p>
                </div>

              </div>

            </section>

            {/* DYNAMIC STATISTICS */}
            <section className="stats-grid">

              <div className="stat-card">
                <div className="stat-icon purple">📚</div>
                <p>Enrolled Courses</p>
                <h2>{stats.enrolledCourses}</h2>
                <span>Keep up your learning</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon green">✓</div>
                <p>Completed Lessons</p>
                <h2>{stats.completedLessons}</h2>
                <span>Great progress!</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon orange">🎯</div>
                <p>Average Quiz Score</p>
                <h2>{stats.averageQuizScore}%</h2>
                <span>Based on your quiz attempts</span>
              </div>

              <div className="stat-card">
                <div className="stat-icon pink">🔥</div>
                <p>Learning Streak</p>
                <h2>{stats.learningStreak} Days</h2>
                <span>Keep your learning habit alive</span>
              </div>

            </section>

            {/* COURSE SECTION */}
            <section className="courses-section">

              <div className="section-heading">

                <div>
                  <h2>Continue Learning</h2>
                  <p>Pick up where you left off.</p>
                </div>

                <button
                  className="text-button"
                  onClick={() => setActiveTab("My Courses")}
                >
                  View all →
                </button>

              </div>

              <div className="courses-grid">

                {courses.slice(0, 3).map((course) => {
                  const progress = getCourseProgress(course);

                  return (
                    <div className="course-card" key={course.id}>

                      <div
                        className="course-image"
                        style={{
                          backgroundColor: course.color,
                        }}
                      >
                        <span>{course.icon}</span>

                        <span className="course-level">
                          {course.level}
                        </span>
                      </div>

                      <div className="course-content">

                        <p className="course-category">
                          {course.category}
                        </p>

                        <h3>{course.title}</h3>

                        <div className="progress-info">
                          <span>Course Progress</span>
                          <strong>{progress}%</strong>
                        </div>

                        <div className="progress-track">
                          <div
                            className="progress-fill"
                            style={{
                              width: `${progress}%`,
                            }}
                          />
                        </div>

                        <button
                          className="continue-button"
                          onClick={() => handleViewCourse(course)}
                        >
                          Continue Learning →
                        </button>

                      </div>
                    </div>
                  );
                })}

              </div>
            </section>

            {/* AI RECOMMENDATIONS */}
            <section className="recommendation-section">

              <div className="recommendation-icon">
                ✨
              </div>

              <div className="recommendation-content">

                <span>AI LEARNING INSIGHT</span>

                <h3>Your next learning recommendation</h3>

                <p>
                  Focus on Python loops today. Practicing this
                  topic can help you build a stronger programming
                  foundation.
                </p>

              </div>

              <button
                className="recommendation-button"
                onClick={() => setActiveTab("Learning Roadmap")}
              >
                View Roadmap →
              </button>

            </section>

            <footer className="footer">
              © 2026 SmartLearn | AI-Personalized Learning Management System
            </footer>

          </>

        )}

      </main>
    </div>
  );
}

export default App;
