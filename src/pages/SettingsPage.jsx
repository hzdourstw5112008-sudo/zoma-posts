import React, { useState } from "react";
import { LockKeyhole } from "lucide-react";
import { authApi, saveAuthSession } from "../api/client";

export default function SettingsPage({ user, showToast }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword.length < 8) {
      setError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await authApi.changePassword({
        password: currentPassword,
        newPassword,
      });
      if (res?.data?.token) {
        saveAuthSession(res.data.token, user);
      }
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setMessage(res?.message || "Password updated successfully.");
      showToast("Password updated successfully!", "success");
    } catch (err) {
      setError(err.message || "Failed to change password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="settings-page">
      <div className="page-title">
        <div>
          <h1>Settings</h1>
          <p className="muted">Manage your account and security.</p>
        </div>
      </div>

      <form className="settings-card" onSubmit={handleSubmit}>
        <div className="settings-icon">
          <LockKeyhole size={25} />
        </div>
        <h2>Change Password</h2>
        <p className="muted">
          Choose a strong password (e.g. Aa@123456) to keep your account secure.
        </p>

        <label>
          Current Password
          <input
            type="password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
            placeholder="Current password"
          />
        </label>

        <label>
          New Password
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            placeholder="New password"
          />
        </label>

        <label>
          Confirm New Password
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            placeholder="Confirm new password"
          />
        </label>

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-message">{message}</p>}

        <button type="submit" className="primary wide" disabled={loading}>
          {loading ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
