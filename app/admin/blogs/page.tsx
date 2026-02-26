"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type BlogItem = {
  id: number;
  title: string;
  category: string | null;
  status: "draft" | "published";
  author: string;
  tags: string | null;
  createdAt: string;
};

export default function AdminBlogsPage() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);

  const loadBlogs = async (search = "") => {
    setLoading(true);
    const url = `/api/admin/blogs?q=${encodeURIComponent(search)}`;
    const res = await fetch(url, { cache: "no-store" });
    const json = await res.json();
    setBlogs(json?.data?.items || []);
    setLoading(false);
  };

  useEffect(() => {
    loadBlogs();
  }, []);

  const filtered = useMemo(() => blogs, [blogs]);

  const removeBlog = async (id: number) => {
    if (!window.confirm("Delete this blog?")) return;
    const res = await fetch(`/api/blogs/${id}`, { method: "DELETE" });
    if (res.ok) await loadBlogs(query);
  };

  const togglePublish = async (blog: BlogItem) => {
    const nextStatus = blog.status === "published" ? "draft" : "published";
    const res = await fetch(`/api/blogs/${blog.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) await loadBlogs(query);
  };

  return (
    <div className="admin-panel-card">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h4 className="m-0">Blogs</h4>
        <div className="d-flex gap-2">
          <input
            className="form-control"
            placeholder="Search blogs"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && loadBlogs(query)}
          />
          <button className="theme-btn1" onClick={() => loadBlogs(query)}>
            Search
          </button>
          <Link href="/admin/create" className="theme-btn1">
            Create Blog
          </Link>
        </div>
      </div>

      <div className="table-responsive admin-table-wrap">
        <table className="table table-hover align-middle">
          <thead>
              <tr>
                <th>Title</th>
                <th>Author</th>
                <th>Category</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
          </thead>
          <tbody>
            {!loading && filtered.length === 0 ? (
              <tr>
                <td colSpan={6}>No blogs found.</td>
              </tr>
            ) : null}
            {filtered.map((blog) => (
              <tr key={blog.id}>
                <td>{blog.title}</td>
                <td>{blog.author || "Unknown"}</td>
                <td>{blog.category || "-"}</td>
                <td>
                  <span className={`admin-badge ${blog.status}`}>{blog.status}</span>
                </td>
                <td>{new Date(blog.createdAt).toLocaleDateString()}</td>
                <td>
                  <div className="admin-table-actions">
                    <Link href={`/admin/edit/${blog.id}`} className="admin-action-btn primary">
                      Edit
                    </Link>
                    <button className="admin-action-btn warning" onClick={() => togglePublish(blog)}>
                      {blog.status === "published" ? "Unpublish" : "Publish"}
                    </button>
                    <button className="admin-action-btn danger" onClick={() => removeBlog(blog.id)}>
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
