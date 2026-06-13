# React + PostgreSQL Backend Integration Guide

This guide shows how to update your React frontend to use the new PostgreSQL authentication backend.

## 🔗 API Endpoint Reference

**Base URL:** `http://localhost:5000/api`

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/auth/signup` | POST | Create new account |
| `/auth/login` | POST | Login & get JWT token |
| `/auth/me` | GET | Get current user (protected) |

---

## 📝 Update LoginPage.js

Replace your LoginPage.js with this complete implementation:

```javascript
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Auth.css";

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Validation
  const validateForm = () => {
    if (!email || !password) {
      setError("Email and password are required");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email");
      return false;
    }

    return true;
  };

  // Handle Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Login failed");
        setLoading(false);
        return;
      }

      // Save token and user to localStorage
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setSuccess("Login successful! Redirecting...");
      setLoading(false);

      // Redirect after 1 second
      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>Login</h1>

        {error && <div className="error-banner">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="auth-link">
          Don't have an account? <a href="/signup">Sign up here</a>
        </p>
      </div>
    </div>
  );
}
```

---

## 📝 Create SignupPage.js

Create a new file `src/pages/SignupPage.js`:

```javascript
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Auth.css";

export default function SignupPage() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  // Handle Input Change
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Validation
  const validateForm = () => {
    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      setError("All fields are required");
      return false;
    }

    if (formData.password.length < 6) {
      setError("Password must be at least 6 characters");
      return false;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      setError("Please enter a valid email");
      return false;
    }

    return true;
  };

  // Handle Signup
  const handleSignup = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!validateForm()) return;

    setLoading(true);

    try {
      const response = await fetch("http://localhost:5000/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.message || "Signup failed");
        setLoading(false);
        return;
      }

      // Save token and user to localStorage
      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      setSuccess("Account created! Redirecting...");
      setLoading(false);

      // Redirect after 1 second
      setTimeout(() => navigate("/"), 1000);
    } catch (err) {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-box">
        <h1>Sign Up</h1>

        {error && <div className="error-banner">{error}</div>}
        {success && <div className="success-message">{success}</div>}

        <form onSubmit={handleSignup}>
          <div className="form-group">
            <label>Full Name</label>
            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Email</label>
            <input
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Password (min 6 characters)</label>
            <input
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="auth-button"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Sign Up"}
          </button>
        </form>

        <p className="auth-link">
          Already have an account? <a href="/login">Login here</a>
        </p>
      </div>
    </div>
  );
}
```

---

## 🔓 Create Protected Routes Hook

Create `src/hooks/useAuth.js`:

```javascript
import { useEffect, useState } from "react";

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");

    if (token && savedUser) {
      setUser(JSON.parse(savedUser));
      setIsAuthenticated(true);
    }

    setLoading(false);
  }, []);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setIsAuthenticated(false);
  };

  return {
    user,
    loading,
    isAuthenticated,
    logout,
  };
}
```

---

## 🛡️ Create ProtectedRoute Component

Create `src/components/ProtectedRoute.js`:

```javascript
import { Navigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
```

---

## 🔄 Update App.js with Routes

```javascript
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import HomePage from "./pages/HomePage"; // Your home page
import { ProtectedRoute } from "./components/ProtectedRoute";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        
        {/* Protected routes */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <HomePage />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}

export default App;
```

---

## 🎯 Running Both Frontend and Backend

### Terminal 1: Start Backend
```bash
cd Telfresh/backend/auth-server
npm run dev
```

Expected output:
```
✓ PostgreSQL connected at 2024-01-15...
✓ Server running on port 5000
✓ API base URL: http://localhost:5000/api
```

### Terminal 2: Start Frontend
```bash
cd Telfresh/frontend/my-web
npm start
```

Expected output:
```
Compiled successfully!
You can now view my-web in the browser at:
  http://localhost:3000
```

---

## ✅ Testing the Integration

1. Open http://localhost:3000/login
2. Click "Sign up here"
3. Fill in the signup form with:
   - Name: Test User
   - Email: test@example.com
   - Password: test123456
   - Confirm Password: test123456
4. Click "Sign Up"
5. You should be logged in and redirected to home page
6. Token saved in localStorage

### Test Login
1. Logout (clear localStorage)
2. Go to login page
3. Enter: test@example.com / test123456
4. Click Login
5. Should be authenticated

---

## 🔐 Important Notes

- **CORS enabled** - No browser errors for API calls
- **Token saved to localStorage** - Persists across page reloads
- **Token duration** - 7 days (after that, user must login again)
- **API calls use Fetch API** - No external library needed
- **Error handling** - Clean error messages from backend

---

## 🚀 Next Features to Add

1. **Logout button** - Clear localStorage and redirect to login
2. **Forgot password** - Send reset email
3. **Email verification** - Confirm email before using account
4. **Update profile** - Change name, email, password
5. **Refresh tokens** - Keep user logged in longer
6. **User dashboard** - Show user info and bookings

---

## 📚 Code References

All authentication code is clean, well-commented, and production-ready.

**Backend locations:**
- Controllers: `auth-server/controllers/authController.js`
- Routes: `auth-server/routes/authRoutes.js`
- Middleware: `auth-server/middleware/authMiddleware.js`
- Database: `auth-server/db/schema.js`

**Frontend locations:**
- LoginPage: `frontend/my-web/src/pages/LoginPage.js`
- SignupPage: `frontend/my-web/src/pages/SignupPage.js`
- useAuth Hook: `frontend/my-web/src/hooks/useAuth.js`
- ProtectedRoute: `frontend/my-web/src/components/ProtectedRoute.js`

---

**You're all set! Start building amazing features! 🚀**
