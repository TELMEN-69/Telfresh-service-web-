import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { useAppContext } from "../context/AppContext";
import "../styles/Auth.css";

interface FormData {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  agreeToTerms: boolean;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  agreeToTerms?: string;
}

function SignupPage() {
  const navigate = useNavigate();
  const { signup, authLoading, authError, t } = useAppContext();
  const [formData, setFormData] = useState<FormData>({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
    agreeToTerms: false,
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [successMessage, setSuccessMessage] = useState("");
  const [apiError, setApiError] = useState("");

  const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {};

    if (!formData.fullName.trim()) {
      newErrors.fullName = t("errors.required");
    }

    if (!formData.email.trim()) {
      newErrors.email = t("errors.required");
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = t("errors.invalidEmail");
    }

    if (!formData.password) {
      newErrors.password = t("errors.required");
    } else if (formData.password.length < 6) {
      newErrors.password = t("errors.passwordTooShort");
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = t("errors.required");
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = t("errors.passwordMismatch");
    }

    if (!formData.agreeToTerms) {
      newErrors.agreeToTerms = t("errors.agreeToTerms");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
    if (errors[name as keyof FormErrors]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
    if (apiError) {
      setApiError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMessage("");
    setApiError("");

    if (!validateForm()) {
      return;
    }

    const success = await signup(formData.fullName, formData.email, formData.password);
    if (success) {
      setSuccessMessage(t("auth.signupTitle") + " successful! Redirecting...");
      setTimeout(() => {
        navigate("/");
      }, 1500);
    } else {
      setApiError(authError);
    }
  };

  return (
    <AuthLayout
      title={t("auth.signupTitle")}
      subtitle={t("auth.signupSubtitle")}
      switchText={t("auth.switchText")}
      switchLink="/login"
    >
      {successMessage ? (
        <div className="success-message">
          <span className="success-icon">OK</span>
          {successMessage}
        </div>
      ) : null}

      {apiError ? (
        <div className="error-banner">
          <span className="error-icon">!</span>
          {apiError}
        </div>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="fullName" className="form-label">
            {t("auth.fullName")}
          </label>
          <input
            type="text"
            id="fullName"
            name="fullName"
            placeholder="John Doe"
            value={formData.fullName}
            onChange={handleInputChange}
            className={`form-input ${errors.fullName ? "form-input-error" : ""}`}
            required
            disabled={authLoading}
          />
          {errors.fullName ? <span className="form-error">{errors.fullName}</span> : null}
        </div>

        <div className="form-group">
          <label htmlFor="email" className="form-label">
            {t("auth.email")}
          </label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleInputChange}
            className={`form-input ${errors.email ? "form-input-error" : ""}`}
            required
            disabled={authLoading}
          />
          {errors.email ? <span className="form-error">{errors.email}</span> : null}
        </div>


        <div className="form-group">
          <label htmlFor="password" className="form-label">
            {t("auth.password")}
          </label>
          <div className="password-input-wrapper">
            <input
              type={showPassword ? "text" : "password"}
              id="password"
              name="password"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleInputChange}
              className={`form-input ${errors.password ? "form-input-error" : ""}`}
              required
              disabled={authLoading}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              disabled={authLoading}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.password ? <span className="form-error">{errors.password}</span> : null}
        </div>

        <div className="form-group">
          <label htmlFor="confirmPassword" className="form-label">
            {t("auth.confirmPassword")}
          </label>
          <div className="password-input-wrapper">
            <input
              type={showConfirmPassword ? "text" : "password"}
              id="confirmPassword"
              name="confirmPassword"
              placeholder="••••••••"
              value={formData.confirmPassword}
              onChange={handleInputChange}
              className={`form-input ${errors.confirmPassword ? "form-input-error" : ""}`}
              required
              disabled={authLoading}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              aria-label={showConfirmPassword ? "Hide password" : "Show password"}
              disabled={authLoading}
            >
              {showConfirmPassword ? "Hide" : "Show"}
            </button>
          </div>
          {errors.confirmPassword ? <span className="form-error">{errors.confirmPassword}</span> : null}
        </div>

        <div className="form-checkbox">
          <input
            type="checkbox"
            id="agreeToTerms"
            name="agreeToTerms"
            checked={formData.agreeToTerms}
            onChange={handleInputChange}
            className="checkbox-input"
            disabled={authLoading}
          />
          <label htmlFor="agreeToTerms" className="checkbox-label">
            {t("auth.agreeToTerms")}{" "}
            <a href="#terms" className="terms-link">
              {t("auth.terms")}
            </a>{" "}
            and{" "}
            <a href="#privacy" className="terms-link">
              {t("auth.privacy")}
            </a>
          </label>
          {errors.agreeToTerms ? <span className="form-error">{errors.agreeToTerms}</span> : null}
        </div>

        <div className="space-y-3">
          <button
            type="submit"
            className={`auth-button ${authLoading ? "auth-button-loading" : ""}`}
            disabled={authLoading}
          >
            {authLoading ? t("auth.creatingAccount") : t("auth.signUp")}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}

export default SignupPage;
