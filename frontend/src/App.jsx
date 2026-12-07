import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Layout from "./components/Layout";
import Cast from "./pages/Cast";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Creators from "./pages/Creators";
import AdminDashboard from "./pages/AdminDashboard";
import AI from "./pages/AI";
import AdminLogin from "./pages/AdminLogin";
import AdminAcceptInvitation from "./pages/AdminAcceptInvitation";
import About from "./pages/About";

import AdminProtectedRoute from "./components/AdminProtectedRoute";

import "./App.css";
import "./styles/cinematic.css";
import "./styles/foundation.css";
import "./styles/components.css";
import "./styles/typography.css";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Admin login */}
        <Route
          path="/admin/login"
          element={<AdminLogin />}
        />

        {/* Admin invitation acceptance */}
        <Route
          path="/admin/accept-invitation"
          element={<AdminAcceptInvitation />}
        />

        {/* Protected admin dashboard */}
        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          }
        />

        {/* Public website routes */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/home" element={<Home />} />
          <Route path="/explore" element={<Explore />} />
          <Route path="/creators" element={<Creators />} />
          <Route path="/ai" element={<AI />} />
          <Route path="/cast" element={<Cast />} />
          <Route path="/about" element={<About />} />

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;