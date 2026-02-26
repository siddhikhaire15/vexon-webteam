"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type BlogItem = {
  id: number;
  title: string;
  img?: string;
  author?: string;
  date?: string;
};

function resolveImagePath(image?: string) {
  if (!image) return "/assets/img/blog/blog1-image1.png";
  if (image.startsWith("http") || image.startsWith("/")) return image;
  return `/assets/img/blog/${image}`;
}

function fallbackBlogs(): BlogItem[] {
  return [
    {
      id: 0,
      title: "The Power of Data: Leveraging Analytics for Business Consult Strategic Decisions",
      img: "/assets/img/blog/blog2-image1.png",
      author: "Philips Huge",
      date: "Oct 10, 2026",
    },
    {
      id: 0,
      title: "Effective Communication: The Key to Best Business Consulting Successful",
      img: "/assets/img/blog/blog2-image2.png",
      author: "Philips Huge",
      date: "Oct 10, 2026",
    },
    {
      id: 0,
      title: "Effective Communication: The Key to Best Business Consulting Successful",
      img: "/assets/img/blog/blog2-image3.png",
      author: "Philips Huge",
      date: "Oct 10, 2026",
    },
  ];
}

export default function BlogArea2() {
  const [blogs, setBlogs] = useState<BlogItem[]>(fallbackBlogs());

  useEffect(() => {
    fetch("/api/blogs?limit=6", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!json?.success) return;
        const items = (json?.data?.items || []) as BlogItem[];
        if (!items.length) return;
        setBlogs(items.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  return (
    <div className="blog2-boxs-area">
      <div className="container">
        <div className="row">
          <div className="col-lg-10 m-auto">
            {blogs.map((blog, idx) => {
              const isReverse = idx % 2 === 1;
              const isFirst = idx === 0;
              const imageCol = (
                <div
                  className="col-lg-6"
                  data-aos-offset={isFirst ? -100 : 50}
                  data-aos="fade-up"
                  data-aos-duration={400}
                  data-aos-delay={100}
                >
                  <div className={`image _relative image-anime mr-30${isReverse ? " sm:mr-0 md:mr-0 sm:mt-30 md:mt-30" : ""}`}>
                    <img src={resolveImagePath(blog.img)} alt={blog.title} />
                  </div>
                </div>
              );

              const contentCol = (
                <div
                  className="col-lg-6"
                  data-aos-offset={isFirst ? -100 : 50}
                  data-aos="fade-up"
                  data-aos-duration={400}
                  data-aos-delay={300}
                >
                  <div className={`blog2-box-content${isReverse ? "" : " md:mt-30 sm:mt-30"}`}>
                    <div className="author-area2">
                      <Link href="/#">
                        <img src="/assets/img/icons/date1.svg" alt="date" />
                        {blog.date || "-"}
                      </Link>
                      <Link href="/author" className="author">
                        <img src="/assets/img/icons/author2.svg" alt="author" /> {blog.author || "Admin"}
                      </Link>
                    </div>
                    <div className="heading2">
                      <h4>
                        <Link href={blog.id ? `/blog/${blog.id}` : "/blog"}>{blog.title}</Link>
                      </h4>
                      <p className="mt-16">Freshly published article from our latest blog collection.</p>
                      <Link href={blog.id ? `/blog/${blog.id}` : "/blog"} className="learn">
                        Read More{" "}
                        <span>
                          <i className="fa-regular fa-arrow-right" />
                        </span>
                      </Link>
                    </div>
                  </div>
                </div>
              );

              return (
                <div key={`${blog.id}-${idx}`} className={`blog2-single-box${isFirst ? "" : " mt-40"}`}>
                  <div className="row align-items-center">{isReverse ? <>{contentCol}{imageCol}</> : <>{imageCol}{contentCol}</>}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
