"use client";

import BlogCard1 from "@/components/blog/BlogCard1";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

type CategoryItem = {
  id: number;
  name: string;
  slug: string;
};

type BlogItem = {
  id: number;
  title: string;
  img?: string;
  image?: string | null;
  category?: string | null;
  author?: string;
  date?: string;
  createdAt?: string;
};

type Props = {
  heading?: string;
  basePath?: string;
};

export default function CategoriesBrowser({ heading = "Categories", basePath = "/categories2" }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const [activeCategoryName, setActiveCategoryName] = useState("");
  const [blogs, setBlogs] = useState<BlogItem[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingBlogs, setLoadingBlogs] = useState(false);

  useEffect(() => {
    fetch("/api/categories", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!json?.success) return;
        const items = (json?.data?.items || []) as CategoryItem[];
        setCategories(items);
      })
      .finally(() => setLoadingCategories(false));
  }, []);

  useEffect(() => {
    if (!categories.length) return;
    const rawId = String(searchParams.get("id") || "").trim();
    const numericId = Number(rawId);
    const preferredById = rawId && !Number.isNaN(numericId) ? categories.find((item) => item.id === numericId) : null;
    const normalized = rawId.toLowerCase();
    const preferredBySlugOrName = rawId
      ? categories.find((item) => item.slug.toLowerCase() === normalized || item.name.toLowerCase() === normalized)
      : null;
    const preferred = preferredById || preferredBySlugOrName;
    const initial = preferred || categories[0] || null;
    if (!initial) return;

    setActiveCategoryId((prev) => (prev === initial.id ? prev : initial.id));
  }, [categories, searchParams]);

  useEffect(() => {
    if (!activeCategoryId) return;

    setLoadingBlogs(true);
    fetch(`/api/blogs/category/${activeCategoryId}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        if (!json?.success) return;
        const nextBlogs = (json?.data?.items || []) as BlogItem[];
        const categoryName = json?.data?.category?.name || "";
        setBlogs(nextBlogs);
        setActiveCategoryName(categoryName);
      })
      .finally(() => setLoadingBlogs(false));
  }, [activeCategoryId]);

  const normalizedBlogs = useMemo(
    () =>
      blogs.map((item) => ({
        ...item,
        img: item.image || item.img || "blog1-image1.png",
        date: item.date || (item.createdAt ? new Date(item.createdAt).toISOString().split("T")[0] : "-"),
      })),
    [blogs],
  );

  const handleCategoryChange = (id: number) => {
    setActiveCategoryId(id);
    router.replace(`${basePath}?id=${id}`);
  };

  return (
    <div>
      <div className="inner-hero bg-cover" style={{ backgroundImage: "url(/assets/img/bg/inner-hero-bg.jpg)" }}>
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="main-heading">
                <div className="page-prog">
                  <Link href="/">Home</Link>
                  <span>
                    <i className="fa-solid fa-angle-right" />
                  </span>
                  <p>Blog</p>
                  <span>
                    <i className="fa-solid fa-angle-right" />
                  </span>
                  <p className="bold">{heading}</p>
                </div>
                <h1>{heading}</h1>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="blog1 sp bg1 _relative">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="categories-buttons mb-4">
                <ul className="nav nav-pills">
                  {loadingCategories ? (
                    <li className="nav-item">
                      <button type="button" className="nav-link active" disabled>
                        Loading...
                      </button>
                    </li>
                  ) : null}

                  {categories.map((category) => (
                    <li className="nav-item" key={category.id}>
                      <button
                        type="button"
                        className={activeCategoryId === category.id ? "nav-link active" : "nav-link"}
                        onClick={() => handleCategoryChange(category.id)}
                      >
                        {category.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-12">
              {activeCategoryName ? (
                <div className="mb-3">
                  <h4>{activeCategoryName}</h4>
                </div>
              ) : null}
            </div>
          </div>

          <div className="row">
            {loadingBlogs ? (
              <div className="col-lg-12">
                <p>Loading blogs...</p>
              </div>
            ) : null}

            {!loadingBlogs && normalizedBlogs.length === 0 ? (
              <div className="col-lg-12">
                <p>No published blogs found in this category.</p>
              </div>
            ) : null}

            {!loadingBlogs
              ? normalizedBlogs.map((item) => <BlogCard1 key={item.id} col="col-md-6 col-lg-4" item={item} />)
              : null}
          </div>
        </div>
      </div>

      <div className="cta1">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-6">
              <div className="heading1-w">
                <h2>Ready to Elevate Your Social Media Game?</h2>
                <p className="mt-16">
                  Unlock the tools and insights you need to thrive on social media with Vexon. Join our community for expert tips,
                  trending strategies, and resources that empower you to stand out and succeed.
                </p>
                <div className="form-area">
                  <form action="#">
                    <input type="email" placeholder="Enter Your Email" />
                    <div className="button">
                      <button className="theme-btn1">Get Started</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
            <div className="col-lg-6">
              <div className="image text-end sm:text-start md:text-start sm:mt-30 md:mt-30">
                <img src="/assets/img/hero/hero1-image.png" alt="vexon" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
