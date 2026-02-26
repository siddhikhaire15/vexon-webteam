"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";

type CategoryItem = {
  id: number;
  name: string;
  slug: string;
};

const BASE_DEFAULT_CATEGORY_COUNT = 10;

export default function CategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [createName, setCreateName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createMessage, setCreateMessage] = useState("");
  const [createError, setCreateError] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/categories", { cache: "no-store" });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to load categories");
      }

      setCategories(json?.data?.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load categories");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreateCategory = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const name = createName.trim();
    if (!name) return;

    setCreating(true);
    setCreateError(false);
    setCreateMessage("");

    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to create category");
      }

      const createdName = String(json?.data?.category?.name || name);
      setCreateMessage(`Category "${createdName}" is ready to use.`);
      setCreateName("");
      await loadCategories();
    } catch (err) {
      setCreateError(true);
      setCreateMessage(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setCreating(false);
    }
  };

  const totalCategories = categories.length;
  const customCategories = Math.max(totalCategories - BASE_DEFAULT_CATEGORY_COUNT, 0);

  return (
    <div className="modern-dashboard-page author-page-wrap author-categories-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card author-page-hero">
            <div>
              <span className="dashboard-section-tag">Category Studio</span>
              <h4>Manage Categories</h4>
              <p>Keep your publishing taxonomy clean and consistent for better content discovery.</p>
            </div>
            <div className="author-page-actions">
              <Link href="/dashboard/create-blog" className="theme-btn1">
                Create Blog
              </Link>
              <Link href="/dashboard/manage-blogs" className="author-secondary-btn">
                Manage Blogs
              </Link>
            </div>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-one">
            <h6>Total Categories</h6>
            <h4>{loading ? "-" : totalCategories}</h4>
            <p>Available across your author workspace.</p>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-two">
            <h6>Base Categories</h6>
            <h4>{BASE_DEFAULT_CATEGORY_COUNT}</h4>
            <p>Core categories available by default.</p>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-three">
            <h6>Custom Categories</h6>
            <h4>{loading ? "-" : customCategories}</h4>
            <p>Added from your current dashboard access.</p>
          </section>
        </div>

        <div className="col-lg-8">
          <section className="dash-glass-card author-premium-section">
            <div className="section-header">
              <div>
                <h4 className="dash-title">Manage Categories</h4>
                <p className="section-subtitle">Organize your blog posts with custom categories</p>
              </div>
              <div className="author-category-pill">
                {loading ? "-" : `${categories.length} categories`}
              </div>
            </div>

            {error && (
              <div className="dash-empty-state error-state" style={{ marginBottom: "20px" }}>
                <p>{error}</p>
              </div>
            )}

            <div className="table-responsive author-table-wrap">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Category Name</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && categories.length === 0 ? (
                    <tr>
                      <td colSpan={2} style={{ textAlign: "center", padding: "40px 20px" }}>
                        <p>No categories available.</p>
                      </td>
                    </tr>
                  ) : null}
                  {categories.map((category) => (
                    <tr key={category.id}>
                      <td>
                        <strong>{category.name}</strong>
                      </td>
                      <td>
                        <div className="admin-table-actions">
                          <Link href={`/dashboard/create-blog?category=${encodeURIComponent(category.name)}`} className="admin-action-btn primary">
                            Use in Blog
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-side-panel" style={{ marginBottom: "24px" }}>
            <h5 className="dash-title">Create Category</h5>
            <p style={{ marginBottom: "12px", color: "#5a6e98", fontWeight: 600 }}>
              Add a new category and use it immediately in the blog editor.
            </p>

            <form className="author-blog-form" onSubmit={handleCreateCategory}>
              <div className="author-form-group">
                <label className="author-form-label" htmlFor="create-category-name">
                  Category Name
                </label>
                <input
                  id="create-category-name"
                  className="form-control author-form-control"
                  value={createName}
                  onChange={(e) => setCreateName(e.target.value)}
                  placeholder="e.g. Product Updates"
                  maxLength={80}
                  required
                />
              </div>

              <div className="author-form-actions">
                <button type="submit" className="theme-btn1" disabled={creating || !createName.trim()}>
                  {creating ? "Creating..." : "Create Category"}
                </button>
              </div>
            </form>

            {createMessage && (
              <div className={`dash-empty-state ${createError ? "error-state" : "success-state"}`} style={{ marginTop: "14px" }}>
                <p>{createMessage}</p>
              </div>
            )}
          </section>

          <section className="dash-glass-card author-side-panel">
            <h5 className="dash-title">Tips</h5>
            <div className="tips-list">
              <div className="tip-item">
                <i className="fa-solid fa-lightbulb"></i>
                <p>Categories help organize and discover your content</p>
              </div>
              <div className="tip-item">
                <i className="fa-solid fa-tags"></i>
                <p>Use descriptive names for better SEO</p>
              </div>
              <div className="tip-item">
                <i className="fa-solid fa-check"></i>
                <p>Use existing categories while creating new posts</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
