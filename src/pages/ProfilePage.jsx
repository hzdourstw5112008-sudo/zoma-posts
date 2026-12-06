import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Camera } from "lucide-react";
import { authApi, postsApi } from "../api/client";
import PostCard from "../components/PostCard";
import { DEFAULT_AVATAR, getEntityId } from "../utils/format";

export default function ProfilePage({
  currentUser,
  onUserUpdate,
  posts,
  onOpenPost,
  onLikePost,
  onBookmarkPost,
  onEditPost,
  onDeletePost,
  onQuickComment,
  showToast,
}) {
  const { userId } = useParams();
  const myId = getEntityId(currentUser);
  const targetId = userId || myId;
  const isOwnProfile = !userId || userId === myId;

  const [profile, setProfile] = useState(isOwnProfile ? currentUser : null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [userPosts, setUserPosts] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [tab, setTab] = useState("posts");
  const [loading, setLoading] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    if (!targetId) return;
    setLoading(true);
    setError("");
    try {
      const [profileRes, postsRes, bookmarksRes] = await Promise.all([
        isOwnProfile
          ? authApi.getMyProfile()
          : authApi.getUserProfile(targetId),
        postsApi.getUserPosts(targetId, 1, 30),
        isOwnProfile ? authApi.getBookmarks() : Promise.resolve(null),
      ]);

      const fetchedUser = profileRes?.data?.user;
      if (fetchedUser) {
        setProfile(fetchedUser);
        if (isOwnProfile) {
          onUserUpdate(fetchedUser);
        }
      }
      if (!isOwnProfile) {
        setIsFollowing(Boolean(profileRes?.data?.isFollowing));
      }
      setUserPosts(postsRes?.data?.posts || []);
      if (bookmarksRes) {
        setBookmarks(bookmarksRes?.data?.bookmarks || []);
      }
    } catch (err) {
      setError(err.message || "Failed to load profile.");
    } finally {
      setLoading(false);
    }
  }, [targetId, isOwnProfile, onUserUpdate]);

  useEffect(() => {
    setTab("posts");
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    setUserPosts((prev) =>
      prev.map((up) => {
        const match = posts.find((p) => getEntityId(p) === getEntityId(up));
        return match ? { ...up, ...match } : up;
      })
    );
  }, [posts]);

  async function handlePhotoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setError("");
    try {
      const res = await authApi.uploadProfilePhoto(file);
      const newPhoto = res?.data?.photo || res?.data?.user?.photo;
      if (newPhoto) {
        const updated = { ...profile, photo: newPhoto };
        setProfile(updated);
        onUserUpdate(updated);
        setUserPosts((prev) =>
          prev.map((p) =>
            getEntityId(p.user) === myId && typeof p.user === "object"
              ? { ...p, user: { ...p.user, photo: newPhoto } }
              : p
          )
        );
      } else {
        await loadProfile();
      }
      showToast("Profile photo updated!", "success");
    } catch (err) {
      setError(err.message || "Failed to upload profile photo.");
    } finally {
      setUploadingPhoto(false);
      e.target.value = "";
    }
  }

  async function handleToggleFollow() {
    if (isOwnProfile || followLoading) return;
    setFollowLoading(true);
    try {
      const res = await authApi.followUser(targetId);
      const followingNow = res?.data?.following ?? !isFollowing;
      setIsFollowing(followingNow);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              followersCount:
                res?.data?.followersCount ??
                Math.max(0, (prev.followersCount || 0) + (followingNow ? 1 : -1)),
            }
          : prev
      );
      showToast(
        followingNow
          ? `You are now following ${profile?.name || "this user"}.`
          : `Unfollowed ${profile?.name || "this user"}.`,
        "info"
      );
    } catch (err) {
      setError(err.message || "Failed to update follow status.");
    } finally {
      setFollowLoading(false);
    }
  }

  function handleDeleteInProfile(postId) {
    onDeletePost(postId, () => {
      setUserPosts((prev) => prev.filter((p) => getEntityId(p) !== postId));
      setBookmarks((prev) => prev.filter((p) => getEntityId(p) !== postId));
    });
  }

  async function handleBookmarkInProfile(postId) {
    const res = await onBookmarkPost(postId);
    if (res) {
      setUserPosts((prev) =>
        prev.map((p) =>
          getEntityId(p) === postId ? { ...p, bookmarked: res.bookmarked } : p
        )
      );
      if (isOwnProfile) {
        if (!res.bookmarked) {
          setBookmarks((prev) => prev.filter((p) => getEntityId(p) !== postId));
        } else {
          const bmRes = await authApi.getBookmarks();
          setBookmarks(bmRes?.data?.bookmarks || []);
        }
      }
    }
  }

  async function handleLikeInProfile(postId) {
    const res = await onLikePost(postId);
    if (res) {
      const patch = (list) =>
        list.map((p) =>
          getEntityId(p) === postId
            ? {
                ...p,
                likes: res.likes ?? p.likes,
                likesCount: res.likesCount ?? p.likesCount,
              }
            : p
        );
      setUserPosts(patch);
      setBookmarks(patch);
    }
  }

  async function handleQuickCommentInProfile(postId, content) {
    const created = await onQuickComment(postId, content);
    if (created) {
      const patch = (list) =>
        list.map((p) =>
          getEntityId(p) === postId
            ? {
                ...p,
                commentsCount: (p.commentsCount || 0) + 1,
                topComment: p.topComment || created,
              }
            : p
        );
      setUserPosts(patch);
      setBookmarks(patch);
    }
  }

  const activeList = tab === "bookmarks" ? bookmarks : userPosts;

  return (
    <div className="profile-page">
      <div
        className="profile-cover"
        style={
          profile?.cover
            ? {
                backgroundImage: `url(${profile.cover})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
              }
            : undefined
        }
      >
        <div className="cover-glow" />
      </div>

      <section className="profile-info">
        <div className="profile-avatar-wrap">
          <img
            className="profile-avatar"
            src={profile?.photo || DEFAULT_AVATAR}
            alt={profile?.name || "Profile"}
          />
          {isOwnProfile && (
            <label
              className="avatar-upload-btn"
              title={uploadingPhoto ? "Uploading..." : "Change profile photo"}
            >
              <Camera size={15} />
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                disabled={uploadingPhoto}
              />
            </label>
          )}
        </div>

        <div className="profile-top-row">
          <div className="profile-main">
            <h2>{profile?.name || "Loading..."}</h2>
            <p>
              {profile?.username ? `@${profile.username}` : ""}
              {isOwnProfile && profile?.email ? ` · ${profile.email}` : ""}
            </p>
          </div>
          {!isOwnProfile && profile && (
            <button
              type="button"
              className={isFollowing ? "secondary" : "primary"}
              onClick={handleToggleFollow}
              disabled={followLoading}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
          )}
        </div>

        <div className="profile-counts">
          <div>
            <b>{userPosts.length}</b>
            <small>Posts</small>
          </div>
          <div>
            <b>{profile?.followersCount ?? 0}</b>
            <small>Followers</small>
          </div>
          <div>
            <b>{profile?.followingCount ?? 0}</b>
            <small>Following</small>
          </div>
        </div>
      </section>

      {error && <div className="error-banner">{error}</div>}

      <div className="section-heading">
        <div className="profile-tabs">
          <button
            type="button"
            className={tab === "posts" ? "tab-pill active" : "tab-pill"}
            onClick={() => setTab("posts")}
          >
            {isOwnProfile ? "My Posts" : "Posts"} ({userPosts.length})
          </button>
          {isOwnProfile && (
            <button
              type="button"
              className={tab === "bookmarks" ? "tab-pill active" : "tab-pill"}
              onClick={() => setTab("bookmarks")}
            >
              Bookmarks ({bookmarks.length})
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="empty">Loading profile...</div>
      ) : (
        <div className="feed">
          {activeList.map((post) => (
            <PostCard
              key={getEntityId(post)}
              post={post}
              currentUser={currentUser}
              onOpen={onOpenPost}
              onLike={handleLikeInProfile}
              onBookmark={handleBookmarkInProfile}
              onEdit={onEditPost}
              onDelete={handleDeleteInProfile}
              onQuickComment={handleQuickCommentInProfile}
            />
          ))}
          {!activeList.length && (
            <div className="empty">
              {tab === "bookmarks"
                ? "No bookmarked posts yet."
                : "No posts published yet."}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
