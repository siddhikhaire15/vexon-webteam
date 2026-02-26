"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type LikedItem = {
  id: number;
  likedAt: string;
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

export default function DashboardLikedPage() {
  const [items, setItems] = useState<LikedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyBlogId, setBusyBlogId] = useState<number | null>(null);

  const load = async () => {
    const json = await fetch("/api/dashboard/liked", { cache: "no-store" }).then((r) => r.json());
    setItems(json?.data?.items || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const removeLike = async (blogId: number) => {
    setBusyBlogId(blogId);
    try {
      await fetch("/api/blog/like", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blogId }),
      });
      await load();
    } finally {
      setBusyBlogId(null);
    }
  };

  const totalLiked = items.length;
  const distinctCategories = useMemo(
    () => new Set(items.map((item) => item.blog.category || "General")).size,
    [items],
  );
  const latestLiked = items[0]?.likedAt || null;

  return (
    <div className="modern-dashboard-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card dash-page-hero">
            <div>
              <h4>Liked Blogs</h4>
              <p>Track stories that matched your taste and keep your best reads instantly accessible.</p>
            </div>
            <div className="dash-page-mini-stats">
              <article className="mini-stat-card stat-purple">
                <h6>Total Liked</h6>
                <h4>{totalLiked}</h4>
              </article>
              <article className="mini-stat-card stat-blue">
                <h6>Categories</h6>
                <h4>{distinctCategories}</h4>
              </article>
              <article className="mini-stat-card stat-sky">
                <h6>Latest Liked</h6>
                <h4 className="stat-date">{shortDate(latestLiked)}</h4>
              </article>
            </div>
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card dash-page-section">
            <div className="dash-page-section-head">
              <h5 className="dash-title">Your Liked Stories</h5>
              <p>Premium card layout with quick actions for read and unlike.</p>
            </div>

            {loading ? (
              <div className="dash-empty-state">
                <p>Loading liked blogs...</p>
              </div>
            ) : null}

            {!loading && !items.length ? (
              <div className="dash-empty-state">
                <p>No liked blogs yet.</p>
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
                        <span>Liked {shortDate(item.likedAt)}</span>
                      </div>

                      <h6>{item.blog.title}</h6>

                      <div className="dash-premium-actions">
                        <Link href={`/blog/${item.blog.id}`} className="theme-btn1 dashboard-action-btn">
                          Read Blog
                        </Link>
                        <button
                          className="dashboard-chip-btn dash-danger-btn"
                          onClick={() => removeLike(item.blog.id)}
                          disabled={busyBlogId === item.blog.id}
                        >
                          {busyBlogId === item.blog.id ? "Updating..." : "Unlike"}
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
