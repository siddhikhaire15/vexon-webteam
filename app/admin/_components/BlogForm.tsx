"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

type BlogPayload = {
  title: string;
  content: string;
  image: string;
  category: string;
  tags: string;
  status: "draft" | "published";
};

type Props = {
  mode: "create" | "edit";
  blogId?: number;
  initialData?: BlogPayload;
};

const defaultData: BlogPayload = {
  title: "",
  content: "",
  image: "",
  category: "",
  tags: "",
  status: "draft",
};

export default function BlogForm({ mode, blogId, initialData }: Props) {
  const router = useRouter();
  const [form, setForm] = useState<BlogPayload>(initialData || defaultData);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    const payload = {
      ...form,
      tags: form.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    };

    const url = mode === "create" ? "/api/blogs" : `/api/blogs/${blogId}`;
    const method = mode === "create" ? "POST" : "PUT";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    if (!res.ok || !json?.success) {
      setMessage(json?.error || "Failed to save blog");
      setSaving(false);
      return;
    }

    setMessage(mode === "create" ? "Blog created." : "Blog updated.");
    setSaving(false);
    router.push("/admin/blogs");
    router.refresh();
  };

  return (
    <form onSubmit={onSubmit} className="admin-panel-card">
      <h4 className="mb-3">{mode === "create" ? "Create Blog" : "Edit Blog"}</h4>

      <div className="mb-3">
        <label className="admin-form-label">Title</label>
        <input
          className="form-control"
          required
          value={form.title}
          onChange={(e) => setForm((s) => ({ ...s, title: e.target.value }))}
        />
      </div>

      <div className="mb-3">
        <label className="admin-form-label">Content</label>
        <textarea
          className="form-control"
          rows={8}
          required
          value={form.content}
          onChange={(e) => setForm((s) => ({ ...s, content: e.target.value }))}
        />
      </div>

      <div className="row g-3">
        <div className="col-md-6">
          <label className="admin-form-label">Image URL</label>
          <input
            className="form-control"
            value={form.image}
            onChange={(e) => setForm((s) => ({ ...s, image: e.target.value }))}
          />
        </div>
        <div className="col-md-6">
          <label className="admin-form-label">Category</label>
          <input
            className="form-control"
            value={form.category}
            onChange={(e) => setForm((s) => ({ ...s, category: e.target.value }))}
          />
        </div>
      </div>

      <div className="row g-3 mt-1">
        <div className="col-md-8">
          <label className="admin-form-label">Tags (comma-separated)</label>
          <input
            className="form-control"
            value={form.tags}
            onChange={(e) => setForm((s) => ({ ...s, tags: e.target.value }))}
          />
        </div>
        <div className="col-md-4">
          <label className="admin-form-label">Status</label>
          <select
            className="form-select"
            value={form.status}
            onChange={(e) => setForm((s) => ({ ...s, status: e.target.value as "draft" | "published" }))}
          >
            <option value="draft">Draft</option>
            <option value="published">Publish</option>
          </select>
        </div>
      </div>

      <div className="d-flex gap-2 mt-4">
        <button type="submit" className="theme-btn1" disabled={saving}>
          {saving ? "Saving..." : mode === "create" ? "Create" : "Save Changes"}
        </button>
      </div>

      {message ? <p className="inline-msg mt-3">{message}</p> : null}
    </form>
  );
}