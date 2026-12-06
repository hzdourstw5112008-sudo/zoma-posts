import React, { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import {
  authApi,
  clearAuthSession,
  commentsApi,
  getStoredToken,
  getStoredUser,
  postsApi,
  saveAuthSession,
} from "./api/client";
import EditPostModal from "./components/EditPostModal";
import { ConfirmDialog, ToastContainer } from "./components/Feedback";
import { Sidebar, Topbar } from "./components/Layout";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/HomePage";
import PostDetailsPage from "./pages/PostDetailsPage";
import ProfilePage from "./pages/ProfilePage";
import SettingsPage from "./pages/SettingsPage";
import { getEntityId } from "./utils/format";

export default function App() {
  const navigate = useNavigate();

  const [user, setUser] = useState(() => (getStoredToken() ? getStoredUser() : null));
  const [posts, setPosts] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [postsLoading, setPostsLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [postsError, setPostsError] = useState("");
  const [search, setSearch] = useState("");
  const [editingPost, setEditingPost] = useState(null);
  const [savingPost, setSavingPost] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [confirmDialog, setConfirmDialog] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem("zoma_theme");
    if (saved === "dark" || saved === "light") return saved;
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  });

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
    localStorage.setItem("zoma_theme", theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = "success") => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const openConfirm = useCallback((config) => {
    setConfirmDialog(config);
  }, []);

  async function handleConfirmAction() {
    if (!confirmDialog?.onConfirm) {
      setConfirmDialog(null);
      return;
    }
    setConfirmLoading(true);
    try {
      await confirmDialog.onConfirm();
      setConfirmDialog(null);
    } catch (err) {
      showToast(err.message || "Action failed.", "error");
      setConfirmDialog(null);
    } finally {
      setConfirmLoading(false);
    }
  }

  const performLogout = useCallback(
    (message = "Logged out successfully.") => {
      clearAuthSession();
      setUser(null);
      setPosts([]);
      setPagination(null);
      navigate("/login");
      showToast(message, "info");
    },
    [navigate, showToast]
  );

  const requestLogout = useCallback(() => {
    openConfirm({
      title: "Log out of ZOMA?",
      message: "You can sign back in anytime with your account credentials.",
      confirmText: "Log Out",
      tone: "primary",
      icon: "logout",
      onConfirm: () => performLogout("Logged out successfully. See you soon!"),
    });
  }, [openConfirm, performLogout]);

  const handleUserUpdate = useCallback((updatedUser) => {
    setUser(updatedUser);
    saveAuthSession(null, updatedUser);
  }, []);

  const handleAuthSuccess = useCallback(
    (authedUser, mode) => {
      setUser(authedUser);
      showToast(
        mode === "signup"
          ? `Welcome to ZOMA, ${authedUser.name}! Account created.`
          : `Welcome back, ${authedUser.name}!`,
        "success"
      );
    },
    [showToast]
  );

  const fetchPosts = useCallback(
    async (page = 1, append = false) => {
      if (append) setLoadingMore(true);
      else setPostsLoading(true);
      setPostsError("");
      try {
        const res = await postsApi.getAll(page, 15);
        const list = res?.data?.posts || [];
        setPosts((prev) => (append ? [...prev, ...list] : list));
        setPagination(res?.meta?.pagination || null);
      } catch (err) {
        if (err.status === 401) {
          performLogout("Session expired. Please sign in again.");
          return;
        }
        setPostsError(err.message || "Failed to load posts.");
      } finally {
        setPostsLoading(false);
        setLoadingMore(false);
      }
    },
    [performLogout]
  );

  const isLoggedIn = Boolean(user);

  useEffect(() => {
    if (!isLoggedIn) return;
    let active = true;
    authApi
      .getMyProfile()
      .then((res) => {
        if (active && res?.data?.user) {
          handleUserUpdate(res.data.user);
        }
      })
      .catch((err) => {
        if (active && err.status === 401) {
          performLogout("Session expired. Please sign in again.");
        }
      });
    fetchPosts(1, false);
    return () => {
      active = false;
    };
  }, [isLoggedIn, fetchPosts, performLogout, handleUserUpdate]);

  async function handleCreatePost({ body, image }) {
    const res = await postsApi.create({ body, image });
    const created = res?.data?.post;
    if (created) {
      const normalized = {
        ...created,
        user:
          typeof created.user === "object" && created.user
            ? created.user
            : {
                _id: getEntityId(user),
                name: user.name,
                username: user.username,
                photo: user.photo,
              },
        commentsCount: created.commentsCount ?? 0,
        likesCount: created.likesCount ?? 0,
        bookmarked: false,
      };
      setPosts((prev) => [normalized, ...prev]);
      showToast("Post published successfully!", "success");
    }
  }

  async function handleSavePost(postId, { body, image }) {
    setSavingPost(true);
    try {
      const res = await postsApi.update(postId, { body, image });
      const updated = res?.data?.post;
      if (updated) {
        setPosts((prev) =>
          prev.map((p) => {
            if (getEntityId(p) !== postId) return p;
            return {
              ...p,
              ...updated,
              user:
                typeof updated.user === "object" && updated.user
                  ? updated.user
                  : p.user,
            };
          })
        );
        showToast("Post updated successfully!", "success");
      }
    } finally {
      setSavingPost(false);
    }
  }

  function handleDeletePost(postId, onAfterDelete) {
    openConfirm({
      title: "Delete this post?",
      message: "This post and its comments will be permanently removed.",
      confirmText: "Delete Post",
      tone: "danger",
      onConfirm: async () => {
        await postsApi.remove(postId);
        setPosts((prev) => prev.filter((p) => getEntityId(p) !== postId));
        showToast("Post deleted.", "info");
        if (onAfterDelete) onAfterDelete();
      },
    });
  }

  async function handleLikePost(postId) {
    try {
      const res = await postsApi.toggleLike(postId);
      const updatedPost = res?.data?.post;
      const likesCount = res?.data?.likesCount ?? updatedPost?.likesCount;
      const likes = updatedPost?.likes;

      setPosts((prev) =>
        prev.map((p) =>
          getEntityId(p) === postId
            ? {
                ...p,
                likes: likes ?? p.likes,
                likesCount: likesCount ?? p.likesCount,
              }
            : p
        )
      );
      return { likes, likesCount };
    } catch (err) {
      showToast(err.message || "Could not update like.", "error");
      return null;
    }
  }

  async function handleBookmarkPost(postId) {
    try {
      const res = await postsApi.toggleBookmark(postId);
      const bookmarked = Boolean(res?.data?.bookmarked);
      setPosts((prev) =>
        prev.map((p) => (getEntityId(p) === postId ? { ...p, bookmarked } : p))
      );
      showToast(
        bookmarked ? "Saved to bookmarks." : "Removed from bookmarks.",
        "info"
      );
      return { bookmarked };
    } catch (err) {
      showToast(err.message || "Could not update bookmark.", "error");
      return null;
    }
  }

  async function handleQuickComment(postId, content) {
    try {
      const res = await commentsApi.create(postId, { content });
      const created = res?.data?.comment;
      if (created) {
        setPosts((prev) =>
          prev.map((p) =>
            getEntityId(p) === postId
              ? {
                  ...p,
                  commentsCount: (p.commentsCount || 0) + 1,
                  topComment: p.topComment || created,
                }
              : p
          )
        );
        showToast("Comment added!", "success");
      }
      return created;
    } catch (err) {
      showToast(err.message || "Failed to add comment.", "error");
      return null;
    }
  }

  return (
    <>
      {!user ? (
        <Routes>
          <Route
            path="/signup"
            element={
              <AuthPage
                mode="signup"
                onAuth={handleAuthSuccess}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            }
          />
          <Route
            path="/login"
            element={
              <AuthPage
                mode="login"
                onAuth={handleAuthSuccess}
                theme={theme}
                onToggleTheme={toggleTheme}
              />
            }
          />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      ) : (
        <div className="app-shell">
          <Sidebar user={user} onLogout={requestLogout} />
          <main className="main-area">
            <Topbar
              user={user}
              search={search}
              setSearch={setSearch}
              theme={theme}
              onToggleTheme={toggleTheme}
            />
            <div className="content">
              <Routes>
                <Route
                  path="/"
                  element={
                    <HomePage
                      posts={posts}
                      loading={postsLoading}
                      error={postsError}
                      pagination={pagination}
                      loadingMore={loadingMore}
                      onLoadMore={() =>
                        pagination?.nextPage && fetchPosts(pagination.nextPage, true)
                      }
                      user={user}
                      onCreatePost={handleCreatePost}
                      onOpenPost={(id) => navigate(`/post/${id}`)}
                      onLikePost={handleLikePost}
                      onBookmarkPost={handleBookmarkPost}
                      onEditPost={setEditingPost}
                      onDeletePost={handleDeletePost}
                      onQuickComment={handleQuickComment}
                      search={search}
                    />
                  }
                />
                <Route
                  path="/post/:id"
                  element={
                    <PostDetailsPage
                      user={user}
                      posts={posts}
                      onEditPost={setEditingPost}
                      onDeletePost={handleDeletePost}
                      onLikePost={handleLikePost}
                      onBookmarkPost={handleBookmarkPost}
                      showToast={showToast}
                      openConfirm={openConfirm}
                    />
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProfilePage
                      currentUser={user}
                      onUserUpdate={handleUserUpdate}
                      posts={posts}
                      onOpenPost={(id) => navigate(`/post/${id}`)}
                      onLikePost={handleLikePost}
                      onBookmarkPost={handleBookmarkPost}
                      onEditPost={setEditingPost}
                      onDeletePost={handleDeletePost}
                      onQuickComment={handleQuickComment}
                      showToast={showToast}
                    />
                  }
                />
                <Route
                  path="/profile/:userId"
                  element={
                    <ProfilePage
                      currentUser={user}
                      onUserUpdate={handleUserUpdate}
                      posts={posts}
                      onOpenPost={(id) => navigate(`/post/${id}`)}
                      onLikePost={handleLikePost}
                      onBookmarkPost={handleBookmarkPost}
                      onEditPost={setEditingPost}
                      onDeletePost={handleDeletePost}
                      onQuickComment={handleQuickComment}
                      showToast={showToast}
                    />
                  }
                />
                <Route
                  path="/settings"
                  element={<SettingsPage user={user} showToast={showToast} />}
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>
          <EditPostModal
            post={editingPost}
            onClose={() => setEditingPost(null)}
            onSave={handleSavePost}
            saving={savingPost}
          />
        </div>
      )}

      <ConfirmDialog
        dialog={confirmDialog}
        loading={confirmLoading}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={handleConfirmAction}
      />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
