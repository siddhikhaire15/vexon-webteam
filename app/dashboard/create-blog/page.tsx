"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChangeEvent, useEffect, useMemo, useState } from "react";

type BlogStatus = "draft" | "published";

type CreateBlogPayload = {
  title: string;
  content: string;
  category: string;
  image?: string;
  status: BlogStatus;
};

type CategoryItem = {
  id: number;
  name: string;
  slug: string;
};

type BlogSourceItem = {
  id: number;
  title: string;
  content: string;
  category?: string | null;
  image?: string | null;
  status?: string | null;
};

export default function CreateBlogPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [formData, setFormData] = useState<CreateBlogPayload>({
    title: "",
    content: "",
    category: "",
    status: "draft",
  });

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loadingSource, setLoadingSource] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saveIntent, setSaveIntent] = useState<BlogStatus>("draft");
  const [imageUploading, setImageUploading] = useState(false);
  const [imageUploadError, setImageUploadError] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const sourceId = searchParams.get("source");
  const presetCategory = searchParams.get("category") || "";

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  useEffect(() => {
    async function loadCategories() {
      const res = await fetch("/api/categories", { cache: "no-store" }).catch(() => null);
      const json = await res?.json().catch(() => ({}));
      if (!res?.ok || !json?.success) return;
      setCategories(json?.data?.items || []);
    }
    loadCategories();
  }, []);

  useEffect(() => {
    if (!presetCategory || sourceId) return;

    const normalized = presetCategory.trim().toLowerCase();
    const matchedCategory = categories.find(
      (item) => item.name.toLowerCase() === normalized || item.slug.toLowerCase() === normalized,
    );
    const selectedCategory = matchedCategory?.name || presetCategory;

    setFormData((prev) => ({ ...prev, category: selectedCategory }));
  }, [categories, presetCategory, sourceId]);

  useEffect(() => {
    if (!sourceId) return;

    async function loadSourceBlog(id: string) {
      setLoadingSource(true);
      try {
        const res = await fetch(`/api/blogs/${id}`, { cache: "no-store" });
        const json = await res.json().catch(() => ({}));
        if (!res.ok || !json?.success || !json?.data) return;

        const blog = json.data as BlogSourceItem;
        setFormData({
          title: `${blog.title} (Edited)`,
          content: blog.content || "",
          category: blog.category || presetCategory || "",
          image: blog.image || "",
          status: String(blog.status || "").toLowerCase() === "published" ? "published" : "draft",
        });
      } catch {
        // Non-blocking: author can still create a fresh post.
      } finally {
        setLoadingSource(false);
      }
    }

    loadSourceBlog(sourceId);
  }, [presetCategory, sourceId]);

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageUploadError("");
    setError("");

    setImageUploading(true);
    try {
      const data = new FormData();
      data.append("file", file);

      const res = await fetch("/api/blog/upload-image", {
        method: "POST",
        body: data,
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.success || !json?.data?.url) {
        throw new Error(json?.error || "Image upload failed");
      }

      setFormData((prev) => ({
        ...prev,
        image: String(json.data.url),
      }));
    } catch (err) {
      setImageUploadError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setImageUploading(false);
      e.target.value = "";
    }
  };

  const saveBlog = async (status: BlogStatus) => {
    setError("");
    setSuccess("");
    setSaveIntent(status);
    setFormData((prev) => ({ ...prev, status }));

    const payload = { ...formData, status };

    if (!payload.title.trim()) {
      setError("Blog title is required");
      return;
    }
    if (!payload.content.trim()) {
      setError("Blog content is required");
      return;
    }
    if (!payload.category.trim()) {
      setError("Category is required");
      return;
    }

    if (imageUploading) {
      setError("Please wait for image upload to finish");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/blog/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();

      if (!res.ok || !json?.success) {
        throw new Error(json?.error || "Failed to create blog");
      }

      const successLabel = status === "draft" ? "Draft saved successfully!" : "Blog published successfully!";
      setSuccess(`${successLabel} Redirecting...`);
      setTimeout(() => {
        router.push("/dashboard/manage-blogs");
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create blog");
    } finally {
      setLoading(false);
    }
  };

  const categoryOptions = useMemo(() => {
    const dynamic = categories.map((item) => item.name);
    if (dynamic.length) return dynamic;
    return ["Technology", "Lifestyle", "Business", "Health", "Education", "Travel", "Other"];
  }, [categories]);

  const selectedModeLabel = formData.status === "draft" ? "Draft" : "Published";
  const sourceLabel = sourceId ? `#${sourceId}` : "New";

  return (
    <div className="modern-dashboard-page author-page-wrap author-create-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card author-page-hero">
            <div>
              <span className="dashboard-section-tag">Author Studio</span>
              <h4>{sourceId ? "Refine Existing Blog Copy" : "Create New Blog Post"}</h4>
              <p>Craft premium content in a focused writing workspace with clean controls and faster publishing.</p>
            </div>
            <div className="author-page-actions">
              <Link href="/dashboard/manage-blogs" className="author-secondary-btn">
                Manage Blogs
              </Link>
              <Link href="/dashboard/categories" className="author-secondary-btn">
                Categories
              </Link>
            </div>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-one">
            <h6>Post Mode</h6>
            <h4>{selectedModeLabel}</h4>
            <p>Switch between draft and publish before save.</p>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-two">
            <h6>Categories Ready</h6>
            <h4>{categoryOptions.length}</h4>
            <p>Available categories loaded from your dashboard API.</p>
          </section>
        </div>

        <div className="col-lg-4">
          <section className="dash-glass-card author-metric-card metric-three">
            <h6>Editor Source</h6>
            <h4>{sourceLabel}</h4>
            <p>{sourceId ? "Opened from existing post copy flow." : "Fresh new blog draft flow."}</p>
          </section>
        </div>

        <div className="col-xl-8">
          <section className="dash-glass-card author-premium-section">
            <div className="section-header">
              <div>
                <h4 className="dash-title">Create New Blog Post</h4>
                <p className="section-subtitle">Write and publish premium content to your audience</p>
              </div>
            </div>

            {sourceId ? (
              <div className="dashboard-inline-notice" style={{ marginBottom: "16px" }}>
                {loadingSource ? "Loading source blog..." : `Editing copy from blog #${sourceId}`}
              </div>
            ) : null}

            {error && (
              <div className="dash-empty-state error-state">
                <p>{error}</p>
              </div>
            )}
            {success && (
              <div className="dash-empty-state success-state">
                <p>{success}</p>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                saveBlog("draft");
              }}
              className="author-blog-form"
            >
              <div className="author-form-group">
                <label className="author-form-label">Blog Title</label>
                <input
                  type="text"
                  name="title"
                  className="form-control author-form-control"
                  placeholder="Enter an engaging title for your blog"
                  value={formData.title}
                  onChange={handleChange}
                  disabled={loading}
                />
              </div>

              <div className="author-form-row">
                <div className="author-form-group">
                  <label className="author-form-label">Category</label>
                  <select
                    name="category"
                    className="form-control author-form-control"
                    value={formData.category}
                    onChange={handleChange}
                    disabled={loading}
                  >
                    <option value="">-- Select Category --</option>
                    {categoryOptions.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="author-form-group">
                  <label className="author-form-label">Current Save Mode</label>
                  <input className="form-control author-form-control" value={selectedModeLabel} readOnly />
                </div>
              </div>

              <div className="author-form-group">
                <label className="author-form-label">Featured Image</label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,image/jpeg"
                  className="form-control author-form-control"
                  onChange={handleImageFileChange}
                  disabled={loading || imageUploading}
                />
                <p className="author-upload-hint">
                  Upload JPG only (max 5MB). {imageUploading ? "Uploading..." : "Select a file to attach image."}
                </p>
                {imageUploadError ? <p className="author-upload-error">{imageUploadError}</p> : null}
                {formData.image ? (
                  <div className="author-upload-preview">
                    <img src={formData.image} alt="Featured preview" />
                  </div>
                ) : null}
              </div>

              <div className="author-form-group">
                <label className="author-form-label">Blog Content</label>
                <textarea
                  name="content"
                  className="form-control author-form-control"
                  placeholder="Write your blog content here..."
                  rows={12}
                  value={formData.content}
                  onChange={handleChange}
                  disabled={loading}
                ></textarea>
              </div>

              <div className="author-form-actions neat-actions">
                <button
                  type="button"
                  className="theme-btn1"
                  onClick={() => saveBlog("draft")}
                  disabled={loading || imageUploading}
                >
                  {loading && saveIntent === "draft" ? "Saving..." : "Save Draft"}
                </button>
                <button
                  type="button"
                  className="author-publish-btn"
                  onClick={() => saveBlog("published")}
                  disabled={loading || imageUploading}
                >
                  {loading && saveIntent === "published" ? "Publishing..." : "Publish Blog"}
                </button>
                <Link href="/dashboard/manage-blogs" className="theme-btn2 author-back-btn">
                  Back to Blogs
                </Link>
              </div>
            </form>
          </section>
        </div>

        <div className="col-xl-4">
          <section className="dash-glass-card author-side-panel">
            <h5 className="dash-title">Writing Checklist</h5>
            <div className="tips-list">
              <div className="tip-item">
                <i className="fa-solid fa-lightbulb" />
                <p>Start with a clear headline and one strong opening paragraph.</p>
              </div>
              <div className="tip-item">
                <i className="fa-solid fa-tags" />
                <p>Pick the most relevant category to improve discoverability.</p>
              </div>
              <div className="tip-item">
                <i className="fa-solid fa-image" />
                <p>Upload a clear JPG featured image to improve click-through and readability.</p>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
