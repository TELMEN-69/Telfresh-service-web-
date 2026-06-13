import React from "react";
import { useNavigate } from "react-router-dom";
import { useAppContext } from "../context/AppContext";
import "../styles/Auth.css";
import TelFreshBrand from "./TelFreshBrand";

interface AuthLayoutProps {
  children?: React.ReactNode;
  title: string;
  subtitle: string;
  switchText: string;
  switchLink: string;
}

function AuthLayout({ children, title, subtitle, switchText, switchLink }: AuthLayoutProps) {
  const navigate = useNavigate();
  const { t } = useAppContext();

  return (
    <div className="auth-container">
      <div className="auth-background"></div>

      <div className="auth-wrapper">
        <div className="auth-card">
          {/* Logo / Branding */}
          <div className="auth-header">
            <TelFreshBrand variant="light" iconSize={56} wordmarkSize="lg" />
            <p className="auth-logo-subtitle">
              {t('common.premium')} {t('nav.services')}
            </p>
          </div>

          {/* Form Title */}
          <div className="auth-form-header">
            <h2 className="auth-title">{title}</h2>
            <p className="auth-subtitle">{subtitle}</p>
          </div>

          {/* Form Content */}
          <div className="auth-form-container">{children}</div>

          {/* Switch Page Link */}
          <div className="auth-footer">
            <p className="auth-switch-text">
              {switchText}{" "}
              <button
                onClick={() => navigate(switchLink)}
                className="auth-switch-link"
              >
                {switchLink === "/login" ? t('auth.switchLinkLogin') : t('auth.switchLinkSignup')}
              </button>
            </p>
          </div>
        </div>

        {/* Decorative Element */}
        <div className="auth-decorative">
          <div className="auth-decoration-circle-1"></div>
          <div className="auth-decoration-circle-2"></div>
        </div>
      </div>
    </div>
  );
}

export default AuthLayout;
