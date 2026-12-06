import React, { useEffect, useState } from "react";
import { Image as ImageIcon, Plus, X } from "lucide-react";
import PostCard from "../components/PostCard";
import { DEFAULT_AVATAR, getEntityId } from "../utils/format";

export default function HomePage({
  posts,
  loading,
  error,
  pagination,
  loadingMore,
  onLoadMore,
  user,
  onCreatePost,
  onOpenPost,
  onLikePost,
  onBookmarkPost,
  onEditPost,
  onDeletePost,
  onQuickComment,
  search,
}) {
  const [body, setBody] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl("");
      return undefined;
    }
    const url = URL.createObjectURL(imageFile);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const query = search.trim().toLowerCase();
  const filtered = query
    ? posts.filter((p) => {
        const text = [
          p.user?.name,
          p.user?.username,
          p.body,
          p.sharedPost?.body,
          p.sharedPost?.user?.name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return text.includes(query);
      })
    : posts;

  async function handleCreate(e) {
    e.preventDefault();
    if (!body.trim() && !imageFile) {
      setFormError("Write something or attach an image to post.");
      return;
    }
    setFormError("");
    setCreating(true);
    try {
      await onCreatePost({ body, image: imageFile });
      setBody("");
      setImageFile(null);
    } catch (err) {
      setFormError(err.message || "Could not create post.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <>
      <div className="page-title">
        <div>
          <h1>Home</h1>
          <p className="muted">See what's happening in your community.</p>
        </div>
        <span className="online-pill">
          <i /> Community live
        </span>
      </div>

      <form className="composer" onSubmit={handleCreate}>
        <div className="composer-top">
          <img
            className="avatar"
            src={user?.photo || DEFAULT_AVATAR}
            alt={user?.name || "User"}
          />
          <input
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Create a post..."
          />
        </div>

        {previewUrl && (
          <div className="composer-preview">
            <img src={previewUrl} alt="Upload preview" />
            <button
              type="button"
              className="remove-preview"
              aria-label="Remove image"
              onClick={() => setImageFile(null)}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {formError && <p className="form-error composer-error">{formError}</p>}

        <div className="composer-bottom">
          <label className="image-input">
            <ImageIcon size={18} />
            <span>{imageFile ? imageFile.name : "Attach image"}</span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
            />
          </label>
          <button type="submit" className="primary" disabled={creating}>
            <Plus size={17} /> {creating ? "Posting..." : "Post"}
          </button>
        </div>
      </form>

      {error && <div className="error-banner">{error}</div>}

      {loading ? (
        <div className="empty">Loading posts...</div>
      ) : (
        <div className="feed">
          {filtered.map((post) => (
            <PostCard
              key={getEntityId(post)}
              post={post}
              currentUser={user}
              onOpen={onOpenPost}
              onLike={onLikePost}
              onBookmark={onBookmarkPost}
              onEdit={onEditPost}
              onDelete={onDeletePost}
              onQuickComment={onQuickComment}
            />
          ))}
          {!filtered.length && (
            <div className="empty">
              {query ? "No posts match your search." : "No posts yet."}
            </div>
          )}
        </div>
      )}

      {!loading && pagination?.nextPage && !query && (
        <div className="load-more-wrap">
          <button
            type="button"
            className="secondary"
            onClick={onLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? "Loading..." : "Load more posts"}
          </button>
        </div>
      )}
    </>
  );
}
