import { Route, Routes, useParams } from "react-router";
import { CircleAlert } from "lucide-react";
import RootLayout from "./pages/RootLayout";
import NewCoursePage from "./pages/NewCoursePage";
import CourseLayout from "./pages/CourseLayout";
import TopicLayout from "./pages/TopicLayout";
import TheoryTab from "./pages/TheoryTab";
import TasksTab from "./pages/TasksTab";
import CourseView from "./components/CourseView";
import ReviewPage from "./pages/ReviewPage";
import LoginPage from "./pages/LoginPage";
import SecurityDemoPage from "./pages/SecurityDemoPage";
import useAuth from "./hooks/useAuth";
import EmptyState from "./components/EmptyState";
import { isUuid } from "./utils/validation";

// Ids from the address are checked before any request uses them: a crafted
// link like /courses/..%2Fsettings%2Fopenrouter-key would otherwise send the
// requests (with the login cookie) to another endpoint.
function ValidIds({ children }) {
  const params = useParams();
  const valid = Object.values(params).every((value) => isUuid(value ?? ""));
  return valid ? (
    children
  ) : (
    <EmptyState
      icon={CircleAlert}
      title="Not found"
      text="This address does not point to a course or topic."
    />
  );
}

function App() {
  const auth = useAuth();

  // Nothing is shown while the login is checked, so the login page does not flash.
  if (auth.user === undefined) return null;
  if (auth.user === null) return <LoginPage auth={auth} />;

  return (
    <Routes>
      <Route element={<RootLayout auth={auth} />}>
        <Route index element={<NewCoursePage />} />
        <Route path="security-demo" element={<SecurityDemoPage />} />
        <Route
          path="courses/:courseId"
          element={
            <ValidIds>
              <CourseLayout />
            </ValidIds>
          }
        >
          <Route index element={<CourseView />} />
          <Route path="review" element={<ReviewPage />} />
          <Route
            path="topics/:topicId"
            element={
              <ValidIds>
                <TopicLayout />
              </ValidIds>
            }
          >
            <Route index element={<TheoryTab />} />
            <Route path="tasks" element={<TasksTab />} />
          </Route>
        </Route>
      </Route>
    </Routes>
  );
}

export default App;
