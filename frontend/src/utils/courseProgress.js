
export const getCourseProgress = (course) => {
  try {
    const user = JSON.parse(localStorage.getItem("user") || "null");

    const userId = user?._id || user?.id;

    if (!userId) {
      return 0;
    }

    const storageKey = `completedLessons-${userId}-${course.id}`;

    const completedLessons =
      JSON.parse(localStorage.getItem(storageKey)) || [];

    const totalLessons = 5;

    return Math.round(
      (completedLessons.length / totalLessons) * 100
    );
  } catch {
    return 0;
  }
};
