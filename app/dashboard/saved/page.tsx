"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type SavedItem = {
  id: number;
  savedAt: string;
  blog: {
    id: number;
    title: string;
    image?: string | null;
    category?: string | null;
  };
};

function shortDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleDateString();
}

export default function DashboardSavedPage() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyBlogId, setBusyBlogId] = useState<number | null>(null);

  const load = async () => {
    const json = await fetch("/api/dashboard/saved", { cache: "no-store" }).then((r) => r.json());
    setItems(json?.data?.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const remove = async (blogId: number) => {
    setBusyBlogId(blogId);
    try {
      await fetch("/api/blog/save", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blogId }),
      });
      await load();
    } finally {
      setBusyBlogId(null);
    }
  };

  const totalSaved = items.length;
  const distinctCategories = useMemo(
    () => new Set(items.map((item) => item.blog.category || "General")).size,
    [items],
  );
  const latestSaved = items[0]?.savedAt || null;

  return (
    <div className="modern-dashboard-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card dash-page-hero">
            <div>
              <h4>Saved Blogs</h4>
              <p>Keep important stories in one premium reading queue and return to them anytime.</p>
            </div>
            <div className="dash-page-mini-stats">
              <article className="mini-stat-card stat-blue">
                <h6>Total Saved</h6>
                <h4>{totalSaved}</h4>
              </article>
              <article className="mini-stat-card stat-accent">
                <h6>Categories</h6>
                <h4>{distinctCategories}</h4>
              </article>
              <article className="mini-stat-card stat-sky">
                <h6>Latest Saved</h6>
                <h4 className="stat-date">{shortDate(latestSaved)}</h4>
              </article>
            </div>
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card dash-page-section">
            <div className="dash-page-section-head">
              <h5 className="dash-title">Your Saved Collection</h5>
              <p>Beautifully organized blog cards with quick remove and read actions.</p>
            </div>

            {loading ? (
              <div className="dash-empty-state">
                <p>Loading saved blogs...</p>
              </div>
            ) : null}

            {!loading && !items.length ? (
              <div className="dash-empty-state">
                <p>No saved blogs yet.</p>
              </div>
            ) : null}

            {!loading && items.length ? (
              <div className="dash-premium-blog-grid">
                {items.map((item) => (
                  <article className="dash-premium-blog-card" key={item.id}>
                    <img
                      className="dash-premium-thumb"
                      src={item.blog.image || "/assets/img/blog/blog1-image1.png"}
                      alt={item.blog.title}
                    />

                    <div className="dash-premium-body">
                      <div className="dash-premium-meta">
                        <span>{item.blog.category || "General"}</span>
                        <span>Saved {shortDate(item.savedAt)}</span>
                      </div>

                      <h6>{item.blog.title}</h6>

                      <div className="dash-premium-actions">
                        <Link href={`/blog/${item.blog.id}`} className="theme-btn1 dashboard-action-btn">
                          Read Blog
                        </Link>
                        <button
                          className="dashboard-chip-btn dash-danger-btn"
                          onClick={() => remove(item.blog.id)}
                          disabled={busyBlogId === item.blog.id}
                        >
                          {busyBlogId === item.blog.id ? "Removing..." : "Remove"}
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : null}
          </section>
        </div>
      </div>
    </div>
  );
}
