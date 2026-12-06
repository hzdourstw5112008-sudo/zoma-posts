import React, { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AtSign,
  Calendar,
  Eye,
  EyeOff,
  Heart,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Moon,
  Sparkles,
  Sun,
  User,
} from "lucide-react";
import { authApi, saveAuthSession } from "../api/client";

function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: "", color: "" };
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", color: "#ef476f" };
  if (score === 2) return { score: 2, label: "Fair", color: "#f59e0b" };
  if (score === 3) return { score: 3, label: "Good", color: "#3b82f6" };
  return { score: 4, label: "Strong", color: "#22c55e" };
}

export default function AuthPage({ mode, onAuth, theme, onToggleTheme }) {
  const isSignup = mode === "signup";
  const isDark = theme === "dark";
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("male");
  const [password, setPassword] = useState("");
  const [rePassword, setRePassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showRePassword, setShowRePassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = useMemo(() => getPasswordStrength(password), [password]);
  const passwordsMatch = !rePassword || password === rePassword;

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (isSignup && password !== rePassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      let res;
      if (isSignup) {
        res = await authApi.signup({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          dateOfBirth,
          gender,
          password,
          rePassword,
        });
      } else {
        const identifier = email.trim();
        const payload = identifier.includes("@")
          ? { email: identifier, password }
          : { username: identifier, password };
        res = await authApi.signin(payload);
      }

      const token = res?.data?.token;
      const user = res?.data?.user;
      if (!token || !user) {
        throw new Error("Invalid authentication response from server.");
      }
      saveAuthSession(token, user);
      onAuth(user, isSignup ? "signup" : "login");
      navigate("/");
    } catch (err) {
      setError(err.message || "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <button
        type="button"
        className="theme-toggle auth-theme-btn"
        onClick={onToggleTheme}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
        title={isDark ? "Light mode" : "Dark mode"}
      >
        {isDark ? <Sun size={18} /> : <Moon size={18} />}
      </button>

      <div className="auth-brand">
        <div className="brand-glow g1" />
        <div className="brand-glow g2" />
        <div className="brand-grid-bg" />

        <div className="brand-inner">
          <div className="brand-badge">
            <Sparkles size={14} /> Route Posts Community
          </div>
          <div className="brand-hero-logo">
            <div className="brand-mark">z</div>
            <div>
              <h1>ZOMA</h1>
              <p>Connect · Share · Inspire</p>
            </div>
          </div>

          <div className="showcase-stack">
            <div className="showcase-card main-preview">
              <div className="sc-head">
                <div className="sc-avatar">A</div>
                <div>
                  <b>Ahmed Ali</b>
                  <small>@ahmed_ali · Just now</small>
                </div>
                <span className="sc-tag">Live</span>
              </div>
              <p className="sc-text">
                Just launched my new project on ZOMA! Share your thoughts and drop a
                comment below.
              </p>
              <div className="sc-footer">
                <span>
                  <Heart size={14} fill="#ef476f" color="#ef476f" /> 128
                </span>
                <span>
                  <MessageCircle size={14} /> 24 comments
                </span>
              </div>
            </div>

            <div className="showcase-pill p1">
              <Heart size={14} fill="#ef476f" color="#ef476f" />
              <span>New like on your post</span>
            </div>

            <div className="showcase-pill p2">
              <MessageCircle size={14} color="#80aaff" />
              <span>&ldquo;Looks awesome!&rdquo;</span>
            </div>
          </div>

          <div className="brand-features">
            <span>Instant Feed</span>
            <span>Media Posts</span>
            <span>Live Comments</span>
          </div>
        </div>
      </div>

      <div className="auth-panel">
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="auth-tabs">
            <Link
              to="/login"
              className={!isSignup ? "auth-tab active" : "auth-tab"}
              onClick={() => setError("")}
            >
              Login
            </Link>
            <Link
              to="/signup"
              className={isSignup ? "auth-tab active" : "auth-tab"}
              onClick={() => setError("")}
            >
              Sign Up
            </Link>
          </div>

          <div className="auth-header">
            <span className="eyebrow">
              {isSignup ? "START YOUR JOURNEY" : "WELCOME BACK"}
            </span>
            <h2>{isSignup ? "Create your account" : "Sign in to ZOMA"}</h2>
            <p className="muted">
              {isSignup
                ? "Fill in your details below to join the community."
                : "Enter your credentials to jump back into your feed."}
            </p>
          </div>

          {isSignup && (
            <div className="auth-row">
              <div className="field-box">
                <User size={16} className="field-icon" />
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  required
                />
              </div>
              <div className="field-box">
                <AtSign size={16} className="field-icon" />
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Username"
                  required
                />
              </div>
            </div>
          )}

          <div className="field-box">
            <Mail size={16} className="field-icon" />
            <input
              type={isSignup ? "email" : "text"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isSignup ? "Email address" : "Email or username"}
              required
            />
          </div>

          {isSignup && (
            <div className="auth-row">
              <div className="field-box">
                <Calendar size={16} className="field-icon" />
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  aria-label="Date of birth"
                  required
                />
              </div>
              <div className="gender-toggle" role="group" aria-label="Gender">
                <button
                  type="button"
                  className={gender === "male" ? "gender-btn active" : "gender-btn"}
                  onClick={() => setGender("male")}
                >
                  Male
                </button>
                <button
                  type="button"
                  className={gender === "female" ? "gender-btn active" : "gender-btn"}
                  onClick={() => setGender("female")}
                >
                  Female
                </button>
              </div>
            </div>
          )}

          <div className="field-box">
            <Lock size={16} className="field-icon" />
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isSignup ? "Password (e.g. Aa@123456)" : "Enter your password"
              }
              required
            />
            <button
              type="button"
              className="eye-btn"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {isSignup && password && (
            <div className="pw-meter">
              <div className="pw-bars">
                {[1, 2, 3, 4].map((level) => (
                  <span
                    key={level}
                    className="pw-bar"
                    style={{
                      background:
                        strength.score >= level ? strength.color : "var(--border)",
                    }}
                  />
                ))}
              </div>
              <small style={{ color: strength.color }}>{strength.label}</small>
            </div>
          )}

          {isSignup && (
            <div
              className={`field-box ${!passwordsMatch ? "field-invalid" : ""}`}
            >
              <Lock size={16} className="field-icon" />
              <input
                type={showRePassword ? "text" : "password"}
                value={rePassword}
                onChange={(e) => setRePassword(e.target.value)}
                placeholder="Confirm password"
                required
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowRePassword((prev) => !prev)}
                aria-label={showRePassword ? "Hide password" : "Show password"}
              >
                {showRePassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          )}

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="primary wide auth-submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={17} className="spin" />
                {isSignup ? "Creating account..." : "Signing in..."}
              </>
            ) : isSignup ? (
              "Create Account"
            ) : (
              "Sign In"
            )}
          </button>

          <p className="switch-auth">
            {isSignup ? "Already have an account?" : "Don't have an account?"}
            <Link to={isSignup ? "/login" : "/signup"}>
              {isSignup ? "Login" : "Sign up"}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
