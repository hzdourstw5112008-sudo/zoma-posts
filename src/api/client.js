const BASE_URL = "https://route-posts.routemisr.com";
const TOKEN_KEY = "zoma_token";
const USER_KEY = "zoma_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || "";
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession(token, user) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  });

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok || payload?.success === false) {
    const details = Array.isArray(payload?.errors)
      ? payload.errors.join(" · ")
      : typeof payload?.errors === "string"
        ? payload.errors
        : "";
    const message =
      [payload?.message, details].filter(Boolean).join(": ") ||
      `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return payload;
}

export const authApi = {
  signup(data) {
    return request("/users/signup", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  signin(data) {
    return request("/users/signin", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },
  changePassword(data) {
    return request("/users/change-password", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  },
  getMyProfile() {
    return request("/users/profile-data");
  },
  getUserProfile(userId) {
    return request(`/users/${userId}/profile`);
  },
  uploadProfilePhoto(file) {
    const formData = new FormData();
    formData.append("photo", file);
    return request("/users/upload-photo", {
      method: "PUT",
      body: formData,
    });
  },
  getBookmarks() {
    return request("/users/bookmarks");
  },
  followUser(userId) {
    return request(`/users/${userId}/follow`, {
      method: "PUT",
    });
  },
};

export const postsApi = {
  getAll(page = 1, limit = 15) {
    return request(`/posts?page=${page}&limit=${limit}`);
  },
  getUserPosts(userId, page = 1, limit = 20) {
    return request(`/users/${userId}/posts?page=${page}&limit=${limit}`);
  },
  getById(postId) {
    return request(`/posts/${postId}`);
  },
  create({ body, image }) {
    const formData = new FormData();
    if (body?.trim()) formData.append("body", body.trim());
    if (image) formData.append("image", image);
    return request("/posts", {
      method: "POST",
      body: formData,
    });
  },
  update(postId, { body, image }) {
    const formData = new FormData();
    if (body !== undefined) formData.append("body", body.trim());
    if (image instanceof File) formData.append("image", image);
    return request(`/posts/${postId}`, {
      method: "PUT",
      body: formData,
    });
  },
  remove(postId) {
    return request(`/posts/${postId}`, {
      method: "DELETE",
    });
  },
  toggleLike(postId) {
    return request(`/posts/${postId}/like`, {
      method: "PUT",
    });
  },
  toggleBookmark(postId) {
    return request(`/posts/${postId}/bookmark`, {
      method: "PUT",
    });
  },
};

export const commentsApi = {
  getForPost(postId, page = 1, limit = 50) {
    return request(`/posts/${postId}/comments?page=${page}&limit=${limit}`);
  },
  create(postId, { content, image }) {
    const formData = new FormData();
    if (content?.trim()) formData.append("content", content.trim());
    if (image) formData.append("image", image);
    return request(`/posts/${postId}/comments`, {
      method: "POST",
      body: formData,
    });
  },
  update(postId, commentId, { content, image }) {
    const formData = new FormData();
    if (content !== undefined) formData.append("content", content.trim());
    if (image instanceof File) formData.append("image", image);
    return request(`/posts/${postId}/comments/${commentId}`, {
      method: "PUT",
      body: formData,
    });
  },
  remove(postId, commentId) {
    return request(`/posts/${postId}/comments/${commentId}`, {
      method: "DELETE",
    });
  },
  toggleLike(postId, commentId) {
    return request(`/posts/${postId}/comments/${commentId}/like`, {
      method: "PUT",
    });
  },
};
