"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type BlogItem = {
  id: number;
  title: string;
  category: string | null;
  status: "draft" | "published";
  createdAt: string;
  image?: string | null;
};

export default function ManageBlogsPage() {
  const searchParams = useSearchParams();
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBlogs = useCallback(async (search = "") => {
    setLoading(true);
    setError("");
    try {
      const url = `/api/dashboard/my-blogs?limit=100&q=${encodeURIComponent(search)}`;
      const res = await fetch(url, { cache: "no-store" });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to load blogs");
      }

      const items: BlogItem[] = (
        (json?.data?.items || []) as Array<{
          id: number;
          title: string;
          category?: string | null;
          status?: "draft" | "published";
          createdAt?: string;
          image?: string | null;
        }>
      ).map((blog): BlogItem => ({
        id: blog.id,
        title: blog.title,
        category: blog.category || "General",
        status: blog.status === "draft" ? "draft" : "published",
        createdAt: blog.createdAt || new Date().toISOString(),
        image: blog.image || null,
      }));
      setBlogs(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load blogs");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  useEffect(() => {
    const requestedDeleteId = searchParams.get("delete");
    if (!requestedDeleteId) return;
    setNotice("Direct delete is currently not available from this workspace. Open the blog and remove from the full editor flow.");
  }, [searchParams]);

  const formatDate = (date?: string) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString();
  };

  const totalBlogs = blogs.length;
  const publishedCount = blogs.filter((blog) => blog.status === "published").length;
  const draftCount = blogs.filter((blog) => blog.status === "draft").length;

  return (
    <div className="modern-dashboard-page author-page-wrap author-manage-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card author-page-hero">
            <div>
              <span className="dashboard-section-tag">Content Library</span>
              <h4>Manage Blog Posts</h4>
              <p>Search, review, and refine your drafts and published posts from one premium control panel.</p>
            </div>
            <div className="author-page-actions">
              <Link href="/dashboard/create-blog" className="theme-btn1">
                Create New Blog
              </Link>
              <Link href="/dashboard/categories" className="author-secondary-btn">
                Categories
              </Link>
            </div>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-one">
            <h6>Total Blogs</h6>
            <h4>{loading ? "-" : totalBlogs}</h4>
            <p>All blogs in your author workspace.</p>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-two">
            <h6>Published</h6>
            <h4>{loading ? "-" : publishedCount}</h4>
            <p>Live posts visible on the platform.</p>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-three">
            <h6>Drafts</h6>
            <h4>{loading ? "-" : draftCount}</h4>
            <p>Continue editing drafts anytime.</p>
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card author-premium-section">
            <div className="section-header">
              <div>
                <h4 className="dash-title">Manage Blog Posts</h4>
                <p className="section-subtitle">Browse drafts and published posts, then open editor quickly</p>
              </div>
              <Link href="/dashboard/create-blog" className="theme-btn1">
                + Create New Blog
              </Link>
            </div>

            {notice && (
              <div className="dashboard-inline-notice" style={{ marginBottom: "16px" }}>
                {notice}
              </div>
            )}

            {error && (
              <div className="dash-empty-state error-state" style={{ marginBottom: "20px" }}>
                <p>{error}</p>
              </div>
            )}

            <div className="author-inline-controls" style={{ marginBottom: "20px" }}>
              <input
                className="form-control"
                placeholder="Search blogs by title"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && loadBlogs(query)}
              />
              <button className="theme-btn1" onClick={() => loadBlogs(query)} disabled={loading}>
                Search
              </button>
            </div>

            <div className="table-responsive author-table-wrap">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Category</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && blogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} style={{ textAlign: "center", padding: "40px 20px" }}>
                        <p>No blogs found. {!query && <Link href="/dashboard/create-blog">Create your first blog</Link>}</p>
                      </td>
                    </tr>
                  ) : null}
                  {blogs.map((blog) => (
                    <tr key={blog.id}>
                      <td className="blog-title-cell">{blog.title}</td>
                      <td>{blog.category || "General"}</td>
                      <td>
                        <span className={`admin-badge ${blog.status}`}>{blog.status}</span>
                      </td>
                      <td>{formatDate(blog.createdAt)}</td>
                      <td>
                        <div className="admin-table-actions">
                          <Link href={`/dashboard/create-blog?source=${blog.id}`} className="admin-action-btn primary">
                            Edit
                          </Link>
                          <Link href={`/blog/${blog.id}`} className="admin-action-btn primary">
                            View
                          </Link>
                          <button type="button" className="admin-action-btn danger" onClick={() => setNotice("Delete is not enabled in this permissions mode.")}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
