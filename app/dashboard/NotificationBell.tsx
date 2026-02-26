"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
};

type Props = {
  userName?: string;
  userImage?: string | null;
};

function iconClassForType(type: string) {
  const normalized = String(type || "").toLowerCase();
  if (normalized === "comment") return "fa-regular fa-comment-dots";
  if (normalized === "like") return "fa-solid fa-heart";
  if (normalized === "publish") return "fa-solid fa-bullhorn";
  if (normalized === "account") return "fa-regular fa-user";
  return "fa-regular fa-bell";
}

function formatTimeAgo(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const diffMs = Date.now() - date.getTime();
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < minute) return "just now";
  if (diffMs < hour) return `${Math.floor(diffMs / minute)}m ago`;
  if (diffMs < day) return `${Math.floor(diffMs / hour)}h ago`;
  return `${Math.floor(diffMs / day)}d ago`;
}

export default function NotificationBell({ userName, userImage }: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const avatarLabel = useMemo(() => String(userName || "U").trim().charAt(0).toUpperCase() || "U", [userName]);

  const loadUnreadCount = useCallback(async () => {
    const res = await fetch("/api/notifications/unread-count", { cache: "no-store" }).catch(() => null);
    const json = await res?.json().catch(() => ({}));
    if (!res?.ok || !json?.success) return;
    setUnreadCount(Number(json?.data?.count || 0));
  }, []);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/notifications?limit=12", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to load notifications");
      }

      setItems(json?.data?.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  const markAsRead = useCallback(
    async (notificationId: number) => {
      try {
        const res = await fetch(`/api/notifications/read/${notificationId}`, { method: "PUT" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.success) return;

        setItems((prev) =>
          prev.map((item) => (item.id === notificationId ? { ...item, isRead: true } : item)),
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch {
        // best effort
      }
    },
    [],
  );

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  useEffect(() => {
    if (!open) return;
    loadNotifications();
  }, [loadNotifications, open]);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (!wrapRef.current) return;
      const target = event.target as Node;
      if (!wrapRef.current.contains(target)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  return (
    <div className="dashboard-top-actions" ref={wrapRef}>
      <div className={`dashboard-notification-wrap${open ? " open" : ""}`}>
        <button
          type="button"
          className="dashboard-notification-btn"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Notifications"
        >
          <i className="fa-regular fa-bell" />
          {unreadCount > 0 ? <span className="dashboard-notification-badge">{unreadCount > 99 ? "99+" : unreadCount}</span> : null}
        </button>

        {open ? (
          <div className="dashboard-notification-dropdown">
            <div className="dashboard-notification-head">
              <h6>Notifications</h6>
            </div>

            {loading ? <p className="dashboard-notification-empty">Loading notifications...</p> : null}
            {error ? <p className="dashboard-notification-empty error">{error}</p> : null}

            {!loading && !error && !items.length ? (
              <p className="dashboard-notification-empty">No notifications yet.</p>
            ) : null}

            {!loading && !error && items.length ? (
              <div className="dashboard-notification-list">
                {items.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`dashboard-notification-item${item.isRead ? "" : " unread"}`}
                    onClick={() => !item.isRead && markAsRead(item.id)}
                  >
                    <span className="dashboard-notification-icon">
                      <i className={iconClassForType(item.type)} />
                    </span>
                    <span className="dashboard-notification-content">
                      <strong>{item.title}</strong>
                      <span>{item.message}</span>
                      <em>{formatTimeAgo(item.createdAt)}</em>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}

            <div className="dashboard-notification-foot">
              <Link href="/dashboard/notifications" onClick={() => setOpen(false)}>
                View all notifications
              </Link>
            </div>
          </div>
        ) : null}
      </div>

      <Link href="/dashboard/profile" className="dashboard-top-profile" aria-label="Profile">
        {userImage ? <img src={userImage} alt={userName || "User"} /> : <span>{avatarLabel}</span>}
      </Link>
    </div>
  );
}
