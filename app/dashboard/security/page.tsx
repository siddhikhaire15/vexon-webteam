"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type AuthorItem = {
  id: number;
  name: string;
  email: string;
  image?: string | null;
  joinedAt: string;
  totalBlogs: number;
  latestBlog?: {
    id: number;
    title: string;
  } | null;
};

function shortDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleDateString();
}

export default function DashboardSecurityPage() {
  const [authors, setAuthors] = useState<AuthorItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/authors", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => setAuthors(json?.data?.items || []))
      .finally(() => setLoading(false));
  }, []);

  const totalAuthors = authors.length;
  const publishedBlogs = useMemo(
    () => authors.reduce((acc, author) => acc + (author.totalBlogs || 0), 0),
    [authors],
  );
  const latestJoined = authors[0]?.joinedAt || null;

  return (
    <div className="modern-dashboard-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card dash-page-hero">
            <div>
              <h4>Authors</h4>
              <p>Explore active authors, discover their profile activity, and jump to their newest blogs.</p>
            </div>
            <div className="dash-page-mini-stats">
              <article className="mini-stat-card stat-blue">
                <h6>Total Authors</h6>
                <h4>{totalAuthors}</h4>
              </article>
              <article className="mini-stat-card stat-accent">
                <h6>Published Blogs</h6>
                <h4>{publishedBlogs}</h4>
              </article>
              <article className="mini-stat-card stat-sky">
                <h6>Latest Joined</h6>
                <h4 className="stat-date">{shortDate(latestJoined)}</h4>
              </article>
            </div>
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card dash-page-section">
            <div className="dash-page-section-head">
              <h5 className="dash-title">Featured Authors</h5>
              <p>Professional list view designed for faster browsing and direct blog access.</p>
            </div>

            {loading ? (
              <div className="dash-empty-state">
                <p>Loading authors...</p>
              </div>
            ) : null}

            {!loading && !authors.length ? (
              <div className="dash-empty-state">
                <p>No authors available right now.</p>
              </div>
            ) : null}

            {!loading && authors.length ? (
              <div className="dash-premium-authors-grid">
                {authors.map((author, index) => (
                  <article className="dash-premium-author-card" key={author.id}>
                    <div className="dash-author-top">
                      <div className="dash-author-rank">#{index + 1}</div>
                      <span className="dash-author-joined">Joined {shortDate(author.joinedAt)}</span>
                    </div>

                    <div className="dashboard-author-top">
                      <img src={author.image || "/assets/img/blog/blog1-author1.png"} alt={author.name} />
                      <div>
                        <h5>{author.name}</h5>
                        <p>{author.email}</p>
                      </div>
                    </div>

                    <div className="dashboard-author-meta">
                      <span>Blogs: {author.totalBlogs}</span>
                      <span>{author.latestBlog ? "Latest Ready" : "No post yet"}</span>
                    </div>

                    {author.latestBlog ? (
                      <Link href={`/blog/${author.latestBlog.id}`} className="theme-btn1 dashboard-action-btn">
                        Read Latest
                      </Link>
                    ) : (
                      <Link href="/blog" className="theme-btn1 dashboard-action-btn">
                        Browse Blogs
                      </Link>
                    )}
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
