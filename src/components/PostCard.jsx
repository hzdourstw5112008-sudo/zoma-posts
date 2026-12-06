import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  MessageCircle,
  Bookmark,
  MoreHorizontal,
  Send,
  Pencil,
  Trash2,
} from "lucide-react";
import { DEFAULT_AVATAR, formatRelativeTime, getEntityId, isOwner } from "../utils/format";

export default function PostCard({
  post,
  currentUser,
  onOpen,
  onLike,
  onBookmark,
  onEdit,
  onDelete,
  onQuickComment,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submittingComment, setSubmittingComment] = useState(false);

  const postId = getEntityId(post);
  const author = typeof post.user === "object" && post.user ? post.user : null;
  const authorId = getEntityId(post.user);
  const mine = isOwner(post.user, currentUser);
  const myId = getEntityId(currentUser);
  const isLiked = Array.isArray(post.likes) && post.likes.includes(myId);
  const likesCount = post.likesCount ?? post.likes?.length ?? 0;
  const commentsCount = post.commentsCount ?? 0;
  const topComment = post.topComment;

  async function handleQuickComment(e) {
    e.preventDefault();
    if (!commentText.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      await onQuickComment(postId, commentText.trim());
      setCommentText("");
    } finally {
      setSubmittingComment(false);
    }
  }

  return (
    <article className="post-card">
      <div className="post-head">
        <Link to={authorId ? `/profile/${authorId}` : "/profile"} className="author-link">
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

        {mine && (
          <div className="post-menu-wrap">
            <button
              type="button"
              className="icon-btn"
              aria-label="Post options"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <MoreHorizontal size={18} />
            </button>
            {menuOpen && (
              <div className="menu">
                <button
                  type="button"
                  onClick={() => {
                    onEdit(post);
                    setMenuOpen(false);
                  }}
                >
                  <Pencil size={15} /> Edit post
                </button>
                <button
                  type="button"
                  className="danger-text"
                  onClick={() => {
                    onDelete(postId);
                    setMenuOpen(false);
                  }}
                >
                  <Trash2 size={15} /> Delete post
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {post.body && <p className="post-text">{post.body}</p>}
      {post.image && <img className="post-image" src={post.image} alt="Post attachment" />}

      {post.isShare && post.sharedPost && (
        <div className="shared-box" onClick={() => onOpen(getEntityId(post.sharedPost))}>
          <div className="shared-head">
            <img
              src={post.sharedPost.user?.photo || DEFAULT_AVATAR}
              alt={post.sharedPost.user?.name || "User"}
            />
            <div>
              <b>{post.sharedPost.user?.name || "Original Author"}</b>
              <small>{formatRelativeTime(post.sharedPost.createdAt)}</small>
            </div>
          </div>
          {post.sharedPost.body && <p className="shared-body">{post.sharedPost.body}</p>}
          {post.sharedPost.image && (
            <img className="shared-image" src={post.sharedPost.image} alt="Shared post" />
          )}
        </div>
      )}

      <div className="post-stats">
        <button
          type="button"
          className={isLiked ? "liked-btn" : ""}
          onClick={() => onLike(postId)}
        >
          <Heart
            size={18}
            fill={isLiked ? "#ef476f" : "none"}
            color={isLiked ? "#ef476f" : "currentColor"}
          />
          {likesCount}
        </button>

        <button type="button" onClick={() => onOpen(postId)}>
          <MessageCircle size={18} /> {commentsCount}
        </button>

        <button
          type="button"
          className={`save ${post.bookmarked ? "bookmarked-btn" : ""}`}
          aria-label="Bookmark post"
          onClick={() => onBookmark(postId)}
        >
          <Bookmark
            size={18}
            fill={post.bookmarked ? "#5942df" : "none"}
            color={post.bookmarked ? "#5942df" : "currentColor"}
          />
        </button>
      </div>

      <div className="comment-preview">
        {topComment && (
          <div className="comment-line">
            <img
              src={topComment.commentCreator?.photo || DEFAULT_AVATAR}
              alt={topComment.commentCreator?.name || "Commenter"}
            />
            <span>
              <b>{topComment.commentCreator?.name || "User"}</b>
              {topComment.content}
            </span>
          </div>
        )}
        <button type="button" className="view-comments" onClick={() => onOpen(postId)}>
          {commentsCount > 0
            ? `View all ${commentsCount} comment${commentsCount === 1 ? "" : "s"}`
            : "Open post details & comments"}
        </button>
      </div>

      <form className="quick-comment" onSubmit={handleQuickComment}>
        <input
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Add a comment..."
        />
        <button
          type="submit"
          className="send-btn"
          aria-label="Send comment"
          disabled={submittingComment || !commentText.trim()}
        >
          <Send size={17} />
        </button>
      </form>
    </article>
  );
}
