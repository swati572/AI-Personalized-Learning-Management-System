
import { useState } from "react";
import "./MyCourses.css";
import { getCourseProgress } from "./utils/courseProgress";

function MyCourses({ courses, onViewCourse }) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const categories = [
    "All",
    ...new Set(courses.map((course) => course.category)),
  ];

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = course.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      selectedCategory === "All" ||
      course.category === selectedCategory;

    return matchesSearch && matchesCategory;
  });

  return (
    <div className="my-courses-page">
      <div className="my-courses-heading">
        <div>
          <span>YOUR LEARNING LIBRARY</span>
          <h1>My Courses</h1>
          <p>Explore courses and continue your learning journey.</p>
        </div>

        <div className="total-courses">
          <h2>{courses.length}</h2>
          <p>Available Courses</p>
        </div>
      </div>

      <div className="course-search">
        <input
          type="text"
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="category-filters">
        {categories.map((category) => (
          <button
            key={category}
            className={
              selectedCategory === category ? "selected" : ""
            }
            onClick={() => setSelectedCategory(category)}
          >
            {category}
          </button>
        ))}
      </div>

      <div className="my-courses-grid">
        {filteredCourses.length > 0 ? (
          filteredCourses.map((course) => {
            const progress = getCourseProgress(course);

            return (
              <div className="my-course-card" key={course.id}>
                <div
                  className="my-course-image"
                  style={{ backgroundColor: course.color }}
                >
                  <span>{course.icon}</span>

                  <span className="my-course-level">
                    {course.level}
                  </span>
                </div>

                <div className="my-course-content">
                  <p className="my-course-category">
                    {course.category}
                  </p>

                  <h3>{course.title}</h3>

                  <p className="my-course-description">
                    {course.description}
                  </p>

                  <div className="my-course-details">
                    <span>⏱ {course.duration}</span>
                    <span>📖 {course.lessons} Lessons</span>
                  </div>

                  <div className="my-course-progress">
                    <span>Progress</span>
                    <strong>{progress}%</strong>
                  </div>

                  <div className="my-course-progress-track">
                    <div
                      style={{ width: `${progress}%` }}
                    />
                  </div>

                  <button
                    className="my-course-button"
                    onClick={() => onViewCourse(course)}
                  >
                    View Course →
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <p className="no-courses">
            No courses found. Try another search.
          </p>
        )}
      </div>
    </div>
  );
}

export default MyCourses;
