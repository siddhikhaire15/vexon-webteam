"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import BlogForm from "../../_components/BlogForm";

type EditData = {
  title: string;
  content: string;
  image: string;
  category: string;
  tags: string;
  status: "draft" | "published";
};

export default function EditBlogPage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<EditData | null>(null);

  useEffect(() => {
    if (!params?.id) return;
    fetch(`/api/blogs/${params.id}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        const blog = json?.data;
        if (!blog) return;
        setData({
          title: blog.title || "",
          content: blog.content || "",
          image: blog.image || "",
          category: blog.category || "",
          tags: blog.tags || "",
          status: (blog.status || "draft") as "draft" | "published",
        });
      });
  }, [params?.id]);

  if (!data) return <div className="admin-panel-card">Loading blog...</div>;

  return <BlogForm mode="edit" blogId={Number(params.id)} initialData={data} />;
}