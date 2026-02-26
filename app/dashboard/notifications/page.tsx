"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type NotificationItem = {
  id: number;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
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

function formatDateTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleString();
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const [markingId, setMarkingId] = useState<number | null>(null);

  const unreadCount = useMemo(() => items.filter((item) => !item.isRead).length, [items]);
  const readCount = items.length - unreadCount;

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/notifications?limit=100", { cache: "no-store" });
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

  const markAsRead = useCallback(async (id: number) => {
    setMarkingId(id);
    try {
      const res = await fetch(`/api/notifications/read/${id}`, { method: "PUT" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        return;
      }

      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, isRead: true } : item)));
    } finally {
      setMarkingId(null);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    const unreadIds = items.filter((item) => !item.isRead).map((item) => item.id);
    if (!unreadIds.length) return;

    setMarkingAll(true);
    try {
      await Promise.all(
        unreadIds.map(async (id) => {
          await fetch(`/api/notifications/read/${id}`, { method: "PUT" }).catch(() => null);
        }),
      );
      setItems((prev) => prev.map((item) => ({ ...item, isRead: true })));
    } finally {
      setMarkingAll(false);
    }
  }, [items]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  return (
    <div className="modern-dashboard-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card notifications-page-shell">
            <div className="notifications-hero">
              <div>
                <span className="dashboard-section-tag">Notifications</span>
                <h4>All Notifications</h4>
                <p>Track likes, comments, publishing events, and system messages from one place.</p>
              </div>
              <div className="notifications-actions">
                <button type="button" className="author-quick-secondary-btn" onClick={loadNotifications} disabled={loading}>
                  {loading ? "Refreshing..." : "Refresh"}
                </button>
                <button type="button" className="theme-btn1" onClick={markAllAsRead} disabled={!unreadCount || markingAll}>
                  {markingAll ? "Updating..." : "Mark All Read"}
                </button>
              </div>
            </div>

            <div className="notifications-summary-grid">
              <article className="notifications-summary-card">
                <span>Total</span>
                <strong>{items.length}</strong>
              </article>
              <article className="notifications-summary-card card-unread">
                <span>Unread</span>
                <strong>{unreadCount}</strong>
              </article>
              <article className="notifications-summary-card card-read">
                <span>Read</span>
                <strong>{readCount}</strong>
              </article>
            </div>
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card notifications-list-card">
            <div className="section-header">
              <div>
                <span className="dashboard-section-tag">Activity Feed</span>
                <h5 className="dash-title">Latest Updates</h5>
                <p className="section-subtitle">Click an unread item to mark it as read.</p>
              </div>
              <Link href="/dashboard" className="author-quick-secondary-btn">
                Back to Dashboard
              </Link>
            </div>

            {loading ? <p className="dashboard-notification-empty">Loading notifications...</p> : null}
            {error ? <p className="dashboard-notification-empty error">{error}</p> : null}

            {!loading && !error && !items.length ? (
              <div className="dash-empty-state">
                <p>No notifications yet.</p>
              </div>
            ) : null}

            {!loading && !error && items.length ? (
              <div className="dashboard-notification-list">
                {items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`dashboard-notification-item${item.isRead ? "" : " unread"}`}
                    onClick={() => !item.isRead && markAsRead(item.id)}
                    disabled={markingId === item.id}
                  >
                    <span className="dashboard-notification-icon">
                      <i className={iconClassForType(item.type)} />
                    </span>
                    <span className="dashboard-notification-content">
                      <strong>{item.title}</strong>
                      <span>{item.message}</span>
                      <em>{formatTimeAgo(item.createdAt)} - {formatDateTime(item.createdAt)}</em>
                    </span>
                  </button>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
