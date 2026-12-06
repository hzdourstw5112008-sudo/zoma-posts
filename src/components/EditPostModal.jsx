import React, { useEffect, useState } from "react";
import { Image as ImageIcon, X } from "lucide-react";

export default function EditPostModal({ post, onClose, onSave, saving }) {
  const [body, setBody] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (post) {
      setBody(post.body || "");
      setImageFile(null);
      setPreview(post.image || "");
      setError("");
    }
  }, [post]);

  useEffect(() => {
    if (!imageFile) return undefined;
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  if (!post) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!body.trim() && !preview) {
      setError("Please add text or an image.");
      return;
    }
    setError("");
    try {
      await onSave(post._id || post.id, { body, image: imageFile });
      onClose();
    } catch (err) {
      setError(err.message || "Failed to update post.");
    }
  }

  return (
    <div className="overlay" onMouseDown={onClose}>
      <form
        className="modal"
        onSubmit={handleSubmit}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="modal-head">
          <h3>Edit Post</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="What's on your mind?"
        />

        {preview && (
          <div className="image-preview-wrap">
            <img src={preview} alt="Post preview" className="image-preview" />
          </div>
        )}

        <label className="file-picker">
          <ImageIcon size={16} />
          <span>{imageFile ? imageFile.name : "Choose a new image (optional)"}</span>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => setImageFile(e.target.files?.[0] || null)}
          />
        </label>

        {error && <p className="form-error">{error}</p>}

        <div className="modal-actions">
          <button type="button" className="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="primary" disabled={saving}>
            {saving ? "Updating..." : "Update Post"}
          </button>
        </div>
      </form>
    </div>
  );
}
