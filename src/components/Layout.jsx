import React from "react";
import { Link, NavLink } from "react-router-dom";
import { Home, UserRound, Settings, LogOut, Search, Moon, Sun } from "lucide-react";
import { DEFAULT_AVATAR } from "../utils/format";

export function Sidebar({ user, onLogout }) {
  return (
    <aside className="sidebar">
      <Link to="/" className="logo">
        <span className="brand-mark small">z</span> ZOMA
      </Link>
      <nav>
        <NavLink to="/" end>
          <Home size={18} /> Home
        </NavLink>
        <NavLink to="/profile">
          <UserRound size={18} /> Profile
        </NavLink>
        <NavLink to="/settings">
          <Settings size={18} /> Settings
        </NavLink>
      </nav>
      <button type="button" className="logout" onClick={onLogout}>
        <LogOut size={17} /> Logout
      </button>
      <Link to="/profile" className="side-user">
        <img src={user?.photo || DEFAULT_AVATAR} alt={user?.name || "User"} />
        <div>
          <b>{user?.name || "User"}</b>
          <small>{user?.username ? `@${user.username}` : user?.email}</small>
        </div>
      </Link>
    </aside>
  );
}

export function Topbar({ user, search, setSearch, theme, onToggleTheme }) {
  const isDark = theme === "dark";
  return (
    <header className="topbar">
      <div className="search">
        <Search size={17} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search posts or authors..."
        />
      </div>
      <div className="top-actions">
        <button
          type="button"
          className="theme-toggle"
          onClick={onToggleTheme}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          title={isDark ? "Light mode" : "Dark mode"}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <Link to="/profile" className="avatar-link" title={user?.name || "Profile"}>
          <img
            className="avatar"
            src={user?.photo || DEFAULT_AVATAR}
            alt={user?.name || "Profile"}
          />
        </Link>
      </div>
    </header>
  );
}
