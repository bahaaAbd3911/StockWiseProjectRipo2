// Minimal fetch wrapper for the Go backend.
// By default the API is on the same address as the shop (/api): the backend
// knows which store this is from the host name. VITE_API_URL can point
// elsewhere (single-store setups with the API on another domain).
const BASE_URL = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");
const TOKEN_KEY = "authToken";

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

// status: HTTP status (0 = server unreachable). fields: per-field messages from
// a validation error, e.g. { email: "is required" }. retryAfter: seconds to wait
// after a 429.
export class ApiError extends Error {
  constructor(status, message, fields = {}, retryAfter = 0) {
    super(message);
    this.status = status;
    this.fields = fields;
    this.retryAfter = retryAfter;
  }
}

let onUnauthorized = null;
// Called when a request that carried a token comes back 401 (expired/invalid/revoked session).
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

const parse = (text) => {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

// The backend answers errors as {"error": "...", "fields": {"email": "is required"}}.
// "validation failed" alone says little, so the first field message is shown with it.
const errorMessage = (data, fallback) => {
  if (typeof data === "string") return data.trim() || fallback;
  const fields = data?.fields ?? {};
  const [field, msg] = Object.entries(fields)[0] ?? [];
  if (field) return `${field.replace(/_/g, " ")}: ${msg}`;
  return data?.error || data?.message || fallback;
};

// Reads in progress (GET requests), so a page can show a loader until the
// data it asked for has arrived (see the admin layout).
let pendingReads = 0;
const pendingListeners = new Set();
const setPendingReads = (delta) => {
  pendingReads += delta;
  pendingListeners.forEach((listener) => listener(pendingReads));
};
// listener(count) is called now and on every change; returns an unsubscribe function.
export function subscribePendingReads(listener) {
  pendingListeners.add(listener);
  listener(pendingReads);
  return () => pendingListeners.delete(listener);
}

async function send(path, options = {}) {
  const isRead = (options.method ?? "GET") === "GET";
  if (isRead) setPendingReads(1);
  try {
    return await request(path, options);
  } finally {
    if (isRead) setPendingReads(-1);
  }
}

// token: send this token instead of the shop login (platform admin calls).
// The "logged out" handler only runs for the shop login.
async function request(
  path,
  { method = "GET", body, form, token: explicitToken } = {},
) {
  const token = explicitToken ?? tokenStore.get();
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers,
      // FormData sets its own multipart Content-Type (with the boundary).
      body: form ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }

  const text = await response.text();
  const data = text ? parse(text) : null;

  if (!response.ok) {
    if (response.status === 401 && token && explicitToken === undefined)
      onUnauthorized?.();
    throw new ApiError(
      response.status,
      errorMessage(data, response.statusText),
      data?.fields ?? {},
      Number(response.headers.get("Retry-After")) || 0,
    );
  }
  return data;
}

export const api = (path, options) => send(path, options);

// Uploads one file as multipart/form-data in the field "image" (plus text fields).
export function upload(path, file, fields = {}, method = "POST") {
  const form = new FormData();
  form.append("image", file);
  Object.entries(fields).forEach(([key, value]) =>
    form.append(key, String(value)),
  );
  return send(path, { method, form });
}

// Downloads a file the API generates (e.g. a CSV export) with the login token,
// and saves it under the name the server gives (Content-Disposition).
export async function download(path, fallbackName = "download") {
  const token = tokenStore.get();
  let response;
  try {
    response = await fetch(BASE_URL + path, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Is the backend running?");
  }
  if (!response.ok) {
    const text = await response.text();
    const data = text ? parse(text) : null;
    if (response.status === 401 && token) onUnauthorized?.();
    throw new ApiError(
      response.status,
      errorMessage(data, response.statusText),
      data?.fields ?? {},
    );
  }
  const name =
    /filename="([^"]+)"/.exec(
      response.headers.get("Content-Disposition") ?? "",
    )?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await response.blob());
  const link = Object.assign(document.createElement("a"), {
    href: url,
    download: name,
  });
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// How many pages of a long list are requested at the same time (browsers open
// at most 6 connections per site; this leaves one free for other requests).
const PARALLEL_PAGES = 5;

// Lists come back one page at a time: {items, total, limit, offset}. This reads
// every page, for screens that work on the whole list (catalog, admin tables).
// The first page tells the total; the rest are then fetched several at a time.
// onFirstPage(items) is called as soon as the first page is here.
export async function fetchAll(path, { pageSize = 100, onFirstPage } = {}) {
  const sep = path.includes("?") ? "&" : "?";
  const readPage = (index) => send(`${path}${sep}limit=${pageSize}&offset=${index * pageSize}`);

  const first = await readPage(0);
  const pages = [first?.items ?? []];
  onFirstPage?.(pages[0]);
  const count = Math.ceil((first?.total ?? 0) / pageSize);
  let next = 1;
  const worker = async () => {
    while (next < count) {
      const index = next++;
      pages[index] = (await readPage(index))?.items ?? [];
    }
  };
  await Promise.all(Array.from({ length: PARALLEL_PAGES }, worker));
  return pages.flat();
}

// Turns a data URL (what FileReader gives) back into a file for upload.
export const dataUrlToFile = async (dataUrl, name = "image") => {
  const blob = await (await fetch(dataUrl)).blob();
  const ext = (blob.type.split("/")[1] || "png").replace("jpeg", "jpg");
  return new File([blob], `${name}.${ext}`, { type: blob.type });
};

export const isDataUrl = (value) =>
  typeof value === "string" && value.startsWith("data:");
