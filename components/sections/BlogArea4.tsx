"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type BlogItem = {
  id: number;
  title: string;
  img?: string;
  author?: string;
  date?: string;
  views?: number;
};

function resolveImagePath(image?: string) {
  if (!image) return "/assets/img/blog/blog1-image1.png";
  if (image.startsWith("http") || image.startsWith("/")) return image;
  return `/assets/img/blog/${image}`;
}

export default function BlogArea4() {
  const [blogs, setBlogs] = useState<BlogItem[]>([]);

  useEffect(() => {
    fetch("/api/blogs?limit=3&sort=views", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!json?.success) return;
        const items = (json?.data?.items || []) as BlogItem[];
        const unique = Array.from(new Map(items.map((item) => [item.id, item])).values());
        setBlogs(unique.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const trending = useMemo(() => {
    return blogs.slice(0, 3);
  }, [blogs]);

  return (
    <div className="latest-blog2 sp">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto text-center">
            <div className="heading2">
              <span className="sub-titile mb-16">
                <img src="/assets/img/icons/span2.svg" alt="vexon" /> Latest Blog
              </span>
              <h2 className="text-anime-style-3">Our Trending Blog</h2>
            </div>
          </div>
        </div>
        <div className="space30" />
        <div className="row">
          <div className="col-lg-10 m-auto">
            <div className="row">
              {trending.map((blog) => (
                <div className="col-lg-6" key={blog.id}>
                  <div className="latest-blog2-box mt-30">
                    <div className="image-area _relative image-anime">
                      <div className="image">
                        <img src={resolveImagePath(blog.img)} alt={blog.title} />
                      </div>
                      <Link href={`/blog/${blog.id}`} className="arrow">
                        <i className="fa-regular fa-arrow-right" />
                      </Link>
                    </div>
                    <div className="content-area heading2">
                      <div className="author-area2">
                        <Link href="/#">
                          <img src="/assets/img/icons/date1.svg" alt="date" />
                          {blog.date || "-"}
                        </Link>
                        <Link href="/#">
                          Views: {blog.views ?? 0}
                        </Link>
                        <Link href="/author" className="author">
                          <img src="/assets/img/icons/author2.svg" alt="author" /> {blog.author || "Admin"}
                        </Link>
                      </div>
                      <h4>
                        <Link href={`/blog/${blog.id}`}>{blog.title}</Link>
                      </h4>
                    </div>
                  </div>
                </div>
              ))}

              {trending.length === 0 ? (
                <div className="col-lg-12 mt-30">
                  <p>No published blogs found.</p>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
