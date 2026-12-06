import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Pencil,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { commentsApi, postsApi } from "../api/client";
import { DEFAULT_AVATAR, formatRelativeTime, getEntityId, isOwner } from "../utils/format";

export default function PostDetailsPage({
  user,
  onEditPost,
  onDeletePost,
  onLikePost,
  onBookmarkPost,
  posts,
  showToast,
  openConfirm,
}) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [newContent, setNewContent] = useState("");
  const [newImage, setNewImage] = useState(null);
  const [creating, setCreating] = useState(false);

  const [editingCommentId, setEditingCommentId] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editImage, setEditImage] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [postRes, commentsRes] = await Promise.all([
        postsApi.getById(id),
        commentsApi.getForPost(id, 1, 50),
      ]);
      setPost(postRes?.data?.post || null);
      setComments(commentsRes?.data?.comments || []);
    } catch (err) {
      setError(err.message || "Failed to load post details.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    const updated = posts.find((p) => getEntityId(p) === id);
    if (updated) {
      setPost((prev) => (prev ? { ...prev, ...updated } : updated));
    }
  }, [posts, id]);

  async function handleCreateComment(e) {
    e.preventDefault();
    if (!newContent.trim() && !newImage) return;
    setCreating(true);
    setError("");
    try {
      const res = await commentsApi.create(id, {
        content: newContent,
        image: newImage,
      });
      const created = res?.data?.comment;
      if (created) {
        setComments((prev) => [...prev, created]);
        setPost((prev) =>
          prev
            ? {
                ...prev,
                commentsCount: (prev.commentsCount || 0) + 1,
                topComment: prev.topComment || created,
              }
            : prev
        );
      }
      setNewContent("");
      setNewImage(null);
      showToast("Comment added!", "success");
    } catch (err) {
      setError(err.message || "Failed to add comment.");
    } finally {
      setCreating(false);
    }
  }

  function startEditComment(comment) {
    setEditingCommentId(getEntityId(comment));
    setEditContent(comment.content || "");
    setEditImage(null);
  }

  async function handleSaveComment(commentId) {
    if (!editContent.trim() && !editImage) return;
    setSavingEdit(true);
    setError("");
    try {
      const res = await commentsApi.update(id, commentId, {
        content: editContent,
        image: editImage,
      });
      const updated = res?.data?.comment;
      if (updated) {
        setComments((prev) =>
          prev.map((c) => (getEntityId(c) === commentId ? { ...c, ...updated } : c))
        );
        showToast("Comment updated!", "success");
      }
      setEditingCommentId("");
      setEditContent("");
      setEditImage(null);
    } catch (err) {
      setError(err.message || "Failed to update comment.");
    } finally {
      setSavingEdit(false);
    }
  }

  function handleDeleteComment(commentId) {
    openConfirm({
      title: "Delete this comment?",
      message: "Are you sure you want to remove this comment?",
      confirmText: "Delete",
      tone: "danger",
      onConfirm: async () => {
        await commentsApi.remove(id, commentId);
        setComments((prev) => prev.filter((c) => getEntityId(c) !== commentId));
        setPost((prev) =>
          prev
            ? { ...prev, commentsCount: Math.max(0, (prev.commentsCount || 1) - 1) }
            : prev
        );
        showToast("Comment deleted.", "info");
      },
    });
  }

  async function handleLikeComment(commentId) {
    try {
      const res = await commentsApi.toggleLike(id, commentId);
      const myId = getEntityId(user);
      setComments((prev) =>
        prev.map((c) => {
          if (getEntityId(c) !== commentId) return c;
          const liked = res?.data?.liked;
          const prevLikes = Array.isArray(c.likes) ? c.likes : [];
          const nextLikes = liked
            ? [...new Set([...prevLikes, myId])]
            : prevLikes.filter((uid) => uid !== myId);
          return {
            ...c,
            likes: nextLikes,
            likesCount: res?.data?.likesCount ?? nextLikes.length,
          };
        })
      );
    } catch (err) {
      setError(err.message || "Failed to toggle comment like.");
    }
  }

  async function handleLikeThisPost() {
    const res = await onLikePost(id);
    if (res) {
      setPost((prev) =>
        prev
          ? {
              ...prev,
              likes: res.likes ?? prev.likes,
              likesCount: res.likesCount ?? prev.likesCount,
            }
          : prev
      );
    }
  }

  async function handleBookmarkThisPost() {
    const res = await onBookmarkPost(id);
    if (res) {
      setPost((prev) => (prev ? { ...prev, bookmarked: res.bookmarked } : prev));
    }
  }

  function handleDeleteThisPost() {
    onDeletePost(id, () => navigate("/"));
  }

  if (loading) {
    return (
      <div className="details-page">
        <button type="button" className="back-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={18} /> Back
        </button>
        <div className="empty">Loading post...</div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="details-page">
        <button type="button" className="back-btn" onClick={() => navigate("/")}>
          <ArrowLeft size={18} /> Back to feed
        </button>
        <div className="empty">{error || "Post not found."}</div>
      </div>
    );
  }

  const author = typeof post.user === "object" && post.user ? post.user : null;
  const authorId = getEntityId(post.user);
  const postMine = isOwner(post.user, user);
  const myId = getEntityId(user);
  const isLiked = Array.isArray(post.likes) && post.likes.includes(myId);

  return (
    <div className="details-page">
      <button type="button" className="back-btn" onClick={() => navigate("/")}>
        <ArrowLeft size={18} /> Back to feed
      </button>

      <h1>Post Details</h1>
      {error && <div className="error-banner">{error}</div>}

      <article className="post-card detail-card">
        <div className="post-head">
          <Link to={authorId ? `/profile/${authorId}` : "/profile"}>
            <img
              className="avatar"
              src={author?.photo || DEFAULT_AVATAR}
              alt={author?.name || "Author"}
            />
          </Link>
          <div className="post-author">
            <Link to={authorId ? `/profile/${authorId}` : "/profile"} className="author-name">
              <b>{author?.name || "ZOMA Member"}</b>
            </Link>
            <small>
              {author?.username ? `@${author.username} · ` : ""}
              {formatRelativeTime(post.createdAt)}
            </small>
          </div>
          {postMine && (
            <div className="detail-actions">
              <button
                type="button"
                className="icon-btn"
                title="Edit post"
                onClick={() => onEditPost(post)}
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                className="icon-btn danger-text"
                title="Delete post"
                onClick={handleDeleteThisPost}
              >
                <Trash2 size={16} />
              </button>
            </div>
          )}
        </div>

        {post.body && <p className="post-text">{post.body}</p>}
        {post.image && <img className="post-image" src={post.image} alt="Post attachment" />}

        <div className="post-stats">
          <button
            type="button"
            className={isLiked ? "liked-btn" : ""}
            onClick={handleLikeThisPost}
          >
            <Heart
              size={18}
              fill={isLiked ? "#ef476f" : "none"}
              color={isLiked ? "#ef476f" : "currentColor"}
            />
            {post.likesCount ?? post.likes?.length ?? 0} likes
          </button>
          <span>
            <MessageCircle size={18} /> {comments.length} comments
          </span>
          <button
            type="button"
            className={`save ${post.bookmarked ? "bookmarked-btn" : ""}`}
            onClick={handleBookmarkThisPost}
          >
            <Bookmark
              size={18}
              fill={post.bookmarked ? "#5942df" : "none"}
              color={post.bookmarked ? "#5942df" : "currentColor"}
            />
          </button>
        </div>
      </article>

      <section className="comments-section">
        <h3>
          Comments <span>{comments.length}</span>
        </h3>

        {comments.map((comment) => {
          const cid = getEntityId(comment);
          const creator = comment.commentCreator;
          const creatorId = getEntityId(creator);
          const canEdit = isOwner(creator, user);
          const canDelete = canEdit || postMine;
          const isEditing = editingCommentId === cid;
          const commentLiked =
            Array.isArray(comment.likes) && comment.likes.includes(myId);

          return (
            <div className="comment-item" key={cid}>
              <Link to={creatorId ? `/profile/${creatorId}` : "/profile"}>
                <img
                  src={creator?.photo || DEFAULT_AVATAR}
                  alt={creator?.name || "User"}
                />
              </Link>
              <div className="comment-body">
                <div className="comment-meta">
                  <b>{creator?.name || "ZOMA Member"}</b>
                  <small>{formatRelativeTime(comment.createdAt)}</small>
                </div>

                {isEditing ? (
                  <div className="comment-edit-box">
                    <input
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      placeholder="Edit your comment..."
                    />
                    <div className="comment-edit-actions">
                      <label className="image-input">
                        <ImageIcon size={15} />
                        <span>{editImage ? editImage.name : "New image (optional)"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => setEditImage(e.target.files?.[0] || null)}
                        />
                      </label>
                      <div className="edit-btns">
                        <button
                          type="button"
                          className="secondary small-btn"
                          onClick={() => setEditingCommentId("")}
                          disabled={savingEdit}
                        >
                          <X size={14} /> Cancel
                        </button>
                        <button
                          type="button"
                          className="primary small-btn"
                          onClick={() => handleSaveComment(cid)}
                          disabled={savingEdit}
                        >
                          <Check size={14} /> {savingEdit ? "Saving..." : "Save"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    {comment.content && <p>{comment.content}</p>}
                    {comment.image && (
                      <img
                        className="comment-image"
                        src={comment.image}
                        alt="Comment attachment"
                      />
                    )}
                    <button
                      type="button"
                      className={`comment-like-btn ${commentLiked ? "liked-btn" : ""}`}
                      onClick={() => handleLikeComment(cid)}
                    >
                      <Heart
                        size={13}
                        fill={commentLiked ? "#ef476f" : "none"}
                        color={commentLiked ? "#ef476f" : "currentColor"}
                      />
                      {comment.likesCount ?? comment.likes?.length ?? 0}
                    </button>
                  </>
                )}
              </div>

              {!isEditing && (canEdit || canDelete) && (
                <div className="comment-actions">
                  {canEdit && (
                    <button
                      type="button"
                      className="icon-btn"
                      title="Edit comment"
                      onClick={() => startEditComment(comment)}
                    >
                      <Pencil size={15} />
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      className="icon-btn danger-text"
                      title="Delete comment"
                      onClick={() => handleDeleteComment(cid)}
                    >
                      <Trash2 size={15} />
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {!comments.length && <p className="muted">No comments yet. Be the first!</p>}

        <form className="comment-composer" onSubmit={handleCreateComment}>
          <div className="quick-comment detail-comment">
            <input
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Write a comment..."
            />
            <label className="icon-btn attach-inline" title="Attach image">
              <ImageIcon size={17} />
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setNewImage(e.target.files?.[0] || null)}
              />
            </label>
            <button
              type="submit"
              className="send-btn"
              disabled={creating || (!newContent.trim() && !newImage)}
            >
              <Send size={17} />
            </button>
          </div>
          {newImage && (
            <div className="attached-chip">
              <span>{newImage.name}</span>
              <button type="button" onClick={() => setNewImage(null)}>
                <X size={13} />
              </button>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
