import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { useAppContext } from "../context/AppContext";
import { authApi } from "../services/api";
import "../styles/Auth.css";

interface FormData {
  email: string;
  password: string;
  rememberMe: boolean;
}

interface FormErrors {
  email?: string;
  password?: string;
}

type AuthStep = "login" | "forgot" | "reset";

function LoginPage() {
  const navigate = useNavigate();
  const context = useAppContext();
  const { login, authLoading, authError } = context;
  const t = context.t;

  const [formData, setFormData] = useState<FormData>({
    email: "",
    password: "",
    rememberMe: false,
  });

  const [forgotEmail, setForgotEmail] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [step, setStep] = useState<AuthStep>("login");
  const [errors, setErrors] = useState<FormErrors>({});
  const [successMessage, setSuccessMessage] = useState("");
  const [apiError, setApiError] = useState("");
  const [resetTokenPreview, setResetTokenPreview] = useState("");

  const isValidEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const validateLoginForm = (values: Pick<FormData, "email" | "password">): boolean => {
    const newErrors: FormErrors = {};

    if (!values.email.trim()) {
      newErrors.email = t("errors.required");
    } else if (!isValidEmail(values.email)) {
      newErrors.email = t("errors.invalidEmail");
    }

    if (!values.password) {
      newErrors.password = t("errors.required");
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

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessMessage("");
    setApiError("");

    const submittedForm = e.currentTarget;
    const formValues = new FormData(submittedForm);
    const submittedValues = {
      email: String(formValues.get("email") ?? formData.email),
      password: String(formValues.get("password") ?? formData.password),
    };

    if (!validateLoginForm(submittedValues)) {
      return;
    }

    const signedInUser = await login(submittedValues.email, submittedValues.password);
    if (signedInUser) {
      if (signedInUser.role === "admin") {
        navigate("/admin", { replace: true });
        return;
      }

      if (signedInUser.role === "businessman") {
        navigate("/business", { replace: true });
        return;
      }

      setSuccessMessage(t("auth.loginSuccess"));
      setTimeout(() => {
        navigate("/", { replace: true });
      }, 800);
    } else {
      setApiError(authError);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApiError("");
    setSuccessMessage("");

    const email = forgotEmail.trim();
    if (!email) {
      setApiError(t("errors.required"));
      return;
    }

    if (!isValidEmail(email)) {
      setApiError(t("errors.invalidEmail"));
      return;
    }

    try {
      const result = await authApi.forgotPassword(email);
      if (!result.resetToken) {
        setSuccessMessage("Хэрэв бүртгэлтэй имэйл бол сэргээх токен үүсгэлээ.");
        setResetTokenPreview("");
        return;
      }

      setResetToken(result.resetToken);
      setResetTokenPreview(result.resetToken);
      setStep("reset");
      setSuccessMessage("Нууц үг сэргээх токен үүсгэлээ. Доор оруулж шинэ нууц үгээ тохируулна уу.");
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Сэргээх хүсэлт илгээх үед алдаа гарлаа.");
    }
  };

  const handleResetPassword = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setApiError("");
    setSuccessMessage("");

    if (!resetToken.trim()) {
      setApiError("Reset token is required");
      return;
    }

    if (!newPassword || newPassword.length < 6) {
      setApiError(t("errors.passwordTooShort"));
      return;
    }

    if (newPassword !== confirmPassword) {
      setApiError(t("errors.passwordMismatch"));
      return;
    }

    try {
      await authApi.resetPassword(resetToken.trim(), newPassword, confirmPassword);
      setSuccessMessage("Нууц үг амжилттай шинэчлэгдлээ.");
      setStep("login");
      setResetToken("");
      setNewPassword("");
      setConfirmPassword("");
      setResetTokenPreview("");
      setForgotEmail("");
    } catch (error) {
      setApiError(error instanceof Error ? error.message : "Нууц үг шинэчлэх үед алдаа гарлаа.");
    }
  };

  const renderLoginForm = () => (
    <form className="auth-form" onSubmit={handleLoginSubmit} noValidate>
      <div className="form-group">
        <label htmlFor="email" className="form-label">
          {t("auth.email")}
        </label>
        <input
          type="email"
          id="email"
          name="email"
          placeholder={t("auth.placeholderEmail")}
          value={formData.email}
          onChange={handleInputChange}
          className={`form-input ${errors.email ? "form-input-error" : ""}`}
          autoComplete="email"
          disabled={authLoading}
        />
        {errors.email ? <span className="form-error">{errors.email}</span> : null}
      </div>

      <div className="form-group">
        <div className="form-label-row">
          <label htmlFor="password" className="form-label">
            {t("auth.password")}
          </label>
          <button
            type="button"
            className="form-link"
            onClick={() => setStep("forgot")}
            disabled={authLoading}
          >
            {t("auth.forgotPassword")}
          </button>
        </div>
        <div className="password-input-wrapper">
          <input
            type={showPassword ? "text" : "password"}
            id="password"
            name="password"
            placeholder={t("auth.placeholderPassword")}
            value={formData.password}
            onChange={handleInputChange}
            className={`form-input ${errors.password ? "form-input-error" : ""}`}
            autoComplete="current-password"
            disabled={authLoading}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
            disabled={authLoading}
          >
            {showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
          </button>
        </div>
        {errors.password ? <span className="form-error">{errors.password}</span> : null}
      </div>

      <div className="form-checkbox">
        <input
          type="checkbox"
          id="rememberMe"
          name="rememberMe"
          checked={formData.rememberMe}
          onChange={handleInputChange}
          className="checkbox-input"
          disabled={authLoading}
        />
        <label htmlFor="rememberMe" className="checkbox-label">
          {t("auth.rememberMe")}
        </label>
      </div>

      <div className="space-y-3">
        <button
          type="submit"
          className={`auth-button ${authLoading ? "auth-button-loading" : ""}`}
          disabled={authLoading}
        >
          {authLoading ? t("auth.loggingIn") : t("auth.logIn")}
        </button>
      </div>
    </form>
  );

  const renderForgotForm = () => (
    <form className="auth-form" onSubmit={handleForgotPassword} noValidate>
      <div className="form-group">
        <label htmlFor="forgotEmail" className="form-label">
          Имэйл
        </label>
        <input
          type="email"
          id="forgotEmail"
          name="forgotEmail"
          placeholder={t("auth.placeholderEmail")}
          value={forgotEmail}
          onChange={(e) => setForgotEmail(e.target.value)}
          className="form-input"
          autoComplete="email"
          disabled={authLoading}
        />
      </div>

      <div className="space-y-3">
        <button
          type="submit"
          className={`auth-button ${authLoading ? "auth-button-loading" : ""}`}
          disabled={authLoading}
        >
          {authLoading ? "Илгээж байна..." : "Сэргээх токен авах"}
        </button>

        <button
          type="button"
          className="auth-button"
          onClick={() => setStep("login")}
          disabled={authLoading}
        >
          Буцах
        </button>
      </div>
    </form>
  );

  const renderResetForm = () => (
    <form className="auth-form" onSubmit={handleResetPassword} noValidate>
      <div className="form-group">
        <label htmlFor="resetToken" className="form-label">
          Reset token
        </label>
        <textarea
          id="resetToken"
          value={resetToken}
          onChange={(e) => setResetToken(e.target.value)}
          className="form-input min-h-[120px]"
          placeholder="Сэргээх токеныг энд оруулна уу"
          disabled={authLoading}
        />
        {resetTokenPreview ? (
          <p className="mt-2 break-all text-xs text-slate-500">
            Token үүссэн байна. Хэрэв хүсвэл үүнийг түр хадгалж ашиглана уу.
          </p>
        ) : null}
      </div>

      <div className="form-group">
        <label htmlFor="newPassword" className="form-label">
          Шинэ нууц үг
        </label>
        <div className="password-input-wrapper">
          <input
            type={showNewPassword ? "text" : "password"}
            id="newPassword"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="form-input"
            placeholder={t("auth.placeholderPassword")}
            disabled={authLoading}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowNewPassword(!showNewPassword)}
            disabled={authLoading}
          >
            {showNewPassword ? t("auth.hidePassword") : t("auth.showPassword")}
          </button>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="confirmPassword" className="form-label">
          Нууц үг давтах
        </label>
        <div className="password-input-wrapper">
          <input
            type={showConfirmPassword ? "text" : "password"}
            id="confirmPassword"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="form-input"
            placeholder={t("auth.placeholderPassword")}
            disabled={authLoading}
          />
          <button
            type="button"
            className="password-toggle"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            disabled={authLoading}
          >
            {showConfirmPassword ? t("auth.hidePassword") : t("auth.showPassword")}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        <button
          type="submit"
          className={`auth-button ${authLoading ? "auth-button-loading" : ""}`}
          disabled={authLoading}
        >
          {authLoading ? "Шинэчилж байна..." : "Нууц үг шинэчлэх"}
        </button>

        <button
          type="button"
          className="auth-button"
          onClick={() => setStep("login")}
          disabled={authLoading}
        >
          Буцах
        </button>
      </div>
    </form>
  );

  return (
    <AuthLayout
      title={step === "login" ? t("auth.loginTitle") : step === "forgot" ? "Нууц үг сэргээх" : "Нууц үг шинэчлэх"}
      subtitle={step === "login" ? t("auth.loginSubtitle") : "Fake emailгүй, бодит reset token ашиглана."}
      switchText={t("auth.switchText")}
      switchLink="/signup"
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

      {step === "login" ? renderLoginForm() : null}
      {step === "forgot" ? renderForgotForm() : null}
      {step === "reset" ? renderResetForm() : null}

      <p className="auth-terms">
        {t("auth.agreeTerms")}{" "}
        <a href="#terms" className="terms-link">
          {t("auth.terms")}
        </a>{" "}
        <a href="#privacy" className="terms-link">
          {t("auth.privacy")}
        </a>
      </p>
    </AuthLayout>
  );
}

export default LoginPage;
