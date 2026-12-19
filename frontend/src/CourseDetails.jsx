
import { useState, useEffect, useRef } from "react";
import "./CourseDetails.css";

// Load YouTube IFrame API
let youtubeApiPromise = null;

function loadYouTubeAPI() {
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT);
  }

  if (youtubeApiPromise) {
    return youtubeApiPromise;
  }

  youtubeApiPromise = new Promise((resolve, reject) => {
    const existingScript = document.getElementById(
      "youtube-iframe-api"
    );

    const previousCallback = window.onYouTubeIframeAPIReady;

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === "function") {
        previousCallback();
      }

      resolve(window.YT);
    };

    if (!existingScript) {
      const script = document.createElement("script");

      script.id = "youtube-iframe-api";
      script.src = "https://www.youtube.com/iframe_api";

      script.onerror = () => {
        youtubeApiPromise = null;
        reject(new Error("Could not load YouTube API"));
      };

      document.body.appendChild(script);
    }
  });

  return youtubeApiPromise;
}

function CourseDetails({ course, onBack }) {
  // Get lesson videos from courses.js
  const lessonVideos = course.lessonVideos || [
    {
      title: "Introduction to " + course.title,
      videoId: course.videoId || "",
    },
    { title: "Understanding the Fundamentals", videoId: "" },
    { title: "Core Concepts and Theory", videoId: "" },
    { title: "Practical Examples", videoId: "" },
    { title: "Hands-on Practice", videoId: "" },
  ];

  const lessonTitles = lessonVideos.map(
    (lesson) => lesson.title
  );

  // Get logged-in user
  let user = null;

  try {
    user = JSON.parse(
      localStorage.getItem("user") || "null"
    );
  } catch {
    user = null;
  }

  const userId = user?._id || user?.id;

  // User-specific storage keys
  const storageKey = userId
    ? `completedLessons-${userId}-${course.id}`
    : null;

  const activityStorageKey = userId
    ? `learningActivityDates-${userId}`
    : null;

  const watchedStorageKey = userId
    ? `watchedLessons-${userId}-${course.id}`
    : null;

  // Selected lesson
  const [selectedLesson, setSelectedLesson] = useState(0);

  // Load completed lessons
  const [completedLessons, setCompletedLessons] = useState(() => {
    if (!storageKey) return [];

    try {
      const saved = JSON.parse(
        localStorage.getItem(storageKey) || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  // Load watched lessons
  const [watchedLessons, setWatchedLessons] = useState(() => {
    if (!watchedStorageKey) return [];

    try {
      const saved = JSON.parse(
        localStorage.getItem(watchedStorageKey) || "[]"
      );

      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const playerContainerRef = useRef(null);
  const playerRef = useRef(null);

  // Selected lesson video ID
  const selectedVideoId =
    lessonVideos[selectedLesson]?.videoId || "";

  const videoWatched = watchedLessons.includes(selectedLesson);

  // Save completed lessons
  useEffect(() => {
    if (!storageKey) return;

    localStorage.setItem(
      storageKey,
      JSON.stringify(completedLessons)
    );
  }, [completedLessons, storageKey]);

  // Save watched lessons
  useEffect(() => {
    if (!watchedStorageKey) return;

    localStorage.setItem(
      watchedStorageKey,
      JSON.stringify(watchedLessons)
    );
  }, [watchedLessons, watchedStorageKey]);

  // Initialize and track the selected YouTube video
  useEffect(() => {
    if (!selectedVideoId || !playerContainerRef.current) {
      return;
    }

    let cancelled = false;
    let player = null;
    let intervalId = null;

    let watchedSeconds = 0;
    let lastTime = null;
    let duration = 0;

    const container = playerContainerRef.current;

    // Stop playback tracking
    const stopTracking = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const initializePlayer = async () => {
      try {
        const YT = await loadYouTubeAPI();

        if (cancelled || !container) return;

        // Create a fresh player element for every lesson
        container.innerHTML = "";

        const playerElement = document.createElement("div");

        playerElement.style.width = "100%";
        playerElement.style.height = "100%";

        container.appendChild(playerElement);

        player = new YT.Player(playerElement, {
          videoId: selectedVideoId,

          width: "100%",
          height: "100%",

          playerVars: {
            enablejsapi: 1,
            origin: window.location.origin,
            rel: 0,
          },

          events: {
            onReady: (event) => {
              duration = event.target.getDuration();
            },

            onStateChange: (event) => {
              // Video playing
              if (event.data === YT.PlayerState.PLAYING) {
                stopTracking();

                lastTime = event.target.getCurrentTime();

                intervalId = setInterval(() => {
                  if (!player) return;

                  const currentTime = player.getCurrentTime();

                  const difference =
                    lastTime === null
                      ? 0
                      : currentTime - lastTime;

                  // Count normal playback, not large seeking jumps
                  if (
                    difference > 0 &&
                    difference <= 1.5
                  ) {
                    watchedSeconds += difference;
                  }

                  lastTime = currentTime;
                }, 500);
              }

              // Video paused or buffering
              if (
                event.data === YT.PlayerState.PAUSED ||
                event.data === YT.PlayerState.BUFFERING
              ) {
                stopTracking();
                lastTime = null;
              }

              // Video ended
              if (event.data === YT.PlayerState.ENDED) {
                stopTracking();

                duration =
                  duration || event.target.getDuration();

                const percentage =
                  duration > 0
                    ? (watchedSeconds / duration) * 100
                    : 0;

                if (percentage >= 95) {
                  setWatchedLessons((previous) => {
                    if (previous.includes(selectedLesson)) {
                      return previous;
                    }

                    return [...previous, selectedLesson];
                  });
                } else {
                  alert(
                    "Please watch at least 95% of this video without skipping before completing the lesson."
                  );
                }
              }
            },
          },
        });

        playerRef.current = player;
      } catch (error) {
        console.error("YouTube player error:", error);
      }
    };

    initializePlayer();

    // Cleanup when another lesson is selected
    return () => {
      cancelled = true;

      stopTracking();

      if (player) {
        try {
          player.destroy();
        } catch (error) {
          console.error("Player cleanup error:", error);
        }
      }

      if (playerRef.current === player) {
        playerRef.current = null;
      }

      container.innerHTML = "";
    };
  }, [selectedVideoId, selectedLesson]);

  // Get today's local date
  const getLocalDate = () => {
    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  // Manually complete a watched lesson
  const toggleLesson = (index) => {
    if (!watchedLessons.includes(index)) return;

    const alreadyCompleted = completedLessons.includes(index);

    // Save learning activity
    if (!alreadyCompleted && activityStorageKey) {
      try {
        const activityDates = JSON.parse(
          localStorage.getItem(activityStorageKey) || "[]"
        );

        const safeDates = Array.isArray(activityDates)
          ? activityDates
          : [];

        const today = getLocalDate();

        if (!safeDates.includes(today)) {
          safeDates.push(today);

          localStorage.setItem(
            activityStorageKey,
            JSON.stringify(safeDates)
          );
        }
      } catch (error) {
        console.error("Could not save activity:", error);
      }
    }

    setCompletedLessons((previous) => {
      if (previous.includes(index)) {
        return previous.filter((item) => item !== index);
      }

      return [...previous, index];
    });
  };

  // Calculate progress
  const progress = Math.round(
    (completedLessons.length / lessonTitles.length) * 100
  );

  return (
    <div className="course-details-page">

      <button className="back-button" onClick={onBack}>
        ← Back to Courses
      </button>

      {/* Course header */}
      <div className="course-details-header">
        <span>{course.category}</span>

        <h1>{course.title}</h1>

        <p>{course.description}</p>

        <div className="course-info">
          <span>📚 {course.level}</span>
          <span>⏱ {course.duration}</span>
          <span>📖 {course.lessons} Lessons</span>
          <span>👨‍🏫 {course.instructor}</span>
        </div>
      </div>

      {/* Course progress */}
      <div className="lesson-progress-card">
        <div className="lesson-progress-heading">
          <h2>Your Learning Progress</h2>
          <strong>{progress}%</strong>
        </div>

        <div className="lesson-progress-track">
          <div
            className="lesson-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>

        <p>
          {completedLessons.length} of {lessonTitles.length} lessons completed
        </p>
      </div>

      {/* Selected lesson video */}
      <div className="course-video-section">
        <h2>Course Video</h2>

        <h3>{lessonTitles[selectedLesson]}</h3>

        <div className="video-container">
          {selectedVideoId ? (
            <div
              ref={playerContainerRef}
              key={`${course.id}-${selectedLesson}-${selectedVideoId}`}
              style={{
                width: "100%",
                aspectRatio: "16 / 9",
              }}
            />
          ) : (
            <div className="video-unavailable">
              <p>📹 Video not added for this lesson yet.</p>
            </div>
          )}
        </div>

        <p>
          {videoWatched
            ? "✓ Video watched successfully. You can now mark this lesson as completed."
            : selectedVideoId
              ? "Watch at least 95% of this video and let it finish to unlock completion."
              : "This lesson is locked until its video is added."}
        </p>
      </div>

      {/* Lesson list */}
      <div className="lesson-list-section">
        <h2>Course Lessons</h2>

        <p>
          Select a lesson to watch its video. Complete it after watching.
        </p>

        {lessonVideos.map((lesson, index) => {
          const isCompleted = completedLessons.includes(index);
          const isWatched = watchedLessons.includes(index);
          const hasVideo = Boolean(lesson.videoId);

          return (
            <div
              className="lesson-item"
              key={index}
              style={{
                border:
                  selectedLesson === index
                    ? "2px solid #6366f1"
                    : undefined,
                padding: "12px",
              }}
            >
              <div>
                <button
                  type="button"
                  onClick={() => setSelectedLesson(index)}
                  disabled={!hasVideo}
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: hasVideo ? "pointer" : "not-allowed",
                    fontWeight:
                      selectedLesson === index ? "bold" : "normal",
                    textAlign: "left",
                  }}
                >
                  {index + 1}. {lesson.title}
                  {selectedLesson === index ? " ▶" : ""}
                </button>

                <label>
                  <input
                    type="checkbox"
                    checked={isCompleted}
                    disabled={!isWatched}
                    onChange={() => toggleLesson(index)}
                  />

                  <span
                    className={
                      isCompleted ? "completed-lesson" : ""
                    }
                  >
                    Mark as completed
                  </span>
                </label>
              </div>

              <span className="lesson-status">
                {isCompleted
                  ? "✓ Completed"
                  : isWatched
                    ? "Ready to complete"
                    : hasVideo
                      ? "Watch video first"
                      : "🔒 Video not added"}
              </span>
            </div>
          );
        })}
      </div>

    </div>
  );
}

export default CourseDetails;
