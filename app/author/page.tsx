"use client";

import Layout from "@/components/layout/Layout";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import styles from "./author.module.css";

type Author = {
  id: number;
  name: string;
  email: string;
  image?: string | null;
  joinedAt: string;
  totalBlogs: number;
  latestBlog?: {
    id: number;
    title: string;
    createdAt: string;
    category?: string | null;
  } | null;
};

function shortDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleDateString();
}

export default function AuthorPage() {
  const [authors, setAuthors] = useState<Author[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAuthors = async (q = "") => {
    setLoading(true);
    setError("");

    try {
      const res = await fetch(`/api/authors?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.success) {
        setError(json?.error || "Failed to load authors");
        setAuthors([]);
        return;
      }

      setAuthors((json?.data?.items || []) as Author[]);
    } catch {
      setError("Failed to load authors");
      setAuthors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuthors();
  }, []);

  const totalBlogs = useMemo(() => authors.reduce((acc, item) => acc + (item.totalBlogs || 0), 0), [authors]);

  const avgBlogsPerAuthor = useMemo(() => {
    if (!authors.length) return 0;
    return Number((totalBlogs / authors.length).toFixed(1));
  }, [authors, totalBlogs]);

  const activeAuthorsCount = useMemo(
    () => authors.filter((item) => Boolean(item.latestBlog)).length,
    [authors],
  );

  const newestAuthor = useMemo(() => {
    if (!authors.length) return null;
    return [...authors].sort((a, b) => new Date(b.joinedAt).getTime() - new Date(a.joinedAt).getTime())[0];
  }, [authors]);

  const topAuthors = useMemo(() => authors.slice(0, 5), [authors]);

  return (
    <Layout headerStyle={1} footerStyle={1}>
      <div className={styles.authorPage}>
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
                    <p className="bold">Authors</p>
                  </div>
                  <h1>All Authors</h1>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="blog1 sp bg1 _relative">
          <div className="container">
            <section className={styles.introWrap}>
              <div className={styles.introHeading}>
                <h3>Author Directory</h3>
                <p>Discover verified writers, explore their latest stories, and follow top publishing voices.</p>
              </div>

              <div className={styles.statsStrip}>
                <div className={styles.statChip}>
                  <strong>{authors.length}</strong>
                  <span>Total Authors</span>
                </div>
                <div className={styles.statChip}>
                  <strong>{totalBlogs}</strong>
                  <span>Published Blogs</span>
                </div>
                <div className={styles.statChip}>
                  <strong>{avgBlogsPerAuthor}</strong>
                  <span>Avg Blogs / Author</span>
                </div>
                <div className={styles.statChip}>
                  <strong>{activeAuthorsCount}</strong>
                  <span>Active Authors</span>
                </div>
              </div>
            </section>

            <div className="row align-items-start g-4">
              <div className="col-lg-8">
                <section className={styles.directoryShell}>
                  <div className={styles.searchPanel}>
                    <div>
                      <h4>Browse Authors</h4>
                      <p>{loading ? "Loading author list..." : `${authors.length} authors available right now.`}</p>
                    </div>
                    <div className={styles.searchBox}>
                      <input
                        className="form-control"
                        placeholder="Search by author name or email"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && loadAuthors(query)}
                      />
                      <button className="theme-btn1" onClick={() => loadAuthors(query)}>
                        Search
                      </button>
                    </div>
                  </div>

                  {loading ? (
                    <div className={styles.loadingGrid}>
                      {[1, 2, 3, 4].map((item) => (
                        <div key={item} className={styles.loadingCard} />
                      ))}
                    </div>
                  ) : null}

                  {error ? <div className={styles.inlineState}>{error}</div> : null}

                  {!loading && !error ? (
                    <div className={styles.authorGrid}>
                      {authors.map((author, idx) => (
                        <article key={author.id} className={styles.authorCard}>
                          <div className={styles.cardInner}>
                            <div className={styles.cardHead}>
                              <span className={styles.rankBadge}>#{idx + 1}</span>
                              <span className={styles.joined}>Joined {shortDate(author.joinedAt)}</span>
                            </div>

                            <div className={styles.cardTop}>
                              <img
                                className={styles.avatar}
                                src={author.image || "/assets/img/blog/blog1-author1.png"}
                                alt={author.name}
                              />
                              <div>
                                <h4 className={styles.name}>{author.name}</h4>
                                <p className={styles.email}>{author.email}</p>
                              </div>
                            </div>

                            <div className={styles.metaRow}>
                              <span className={styles.pill}>{author.totalBlogs} blogs</span>
                              <span className={styles.pillAlt}>{author.latestBlog ? "Publishing" : "New Author"}</span>
                            </div>

                            <div className={styles.latestBox}>
                              <span className={styles.latestLabel}>Latest Post</span>
                              {author.latestBlog ? (
                                <>
                                  <h5 className={styles.latestTitle}>{author.latestBlog.title}</h5>
                                  <p className={styles.latestMeta}>
                                    {author.latestBlog.category || "General"} | {shortDate(author.latestBlog.createdAt)}
                                  </p>
                                </>
                              ) : (
                                <p className={styles.latestMeta}>No published posts yet.</p>
                              )}
                            </div>

                            <div className={styles.cardActions}>
                              {author.latestBlog ? (
                                <Link href={`/blog/${author.latestBlog.id}`} className="theme-btn1">
                                  View Latest Blog
                                </Link>
                              ) : (
                                <Link href="/blog" className="theme-btn1">
                                  Browse Blogs
                                </Link>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : null}

                  {!loading && !error && authors.length === 0 ? (
                    <div className={styles.inlineState}>No authors found for your search.</div>
                  ) : null}
                </section>
              </div>

              <div className="col-lg-4">
                <aside className={styles.sidePanel}>
                  <h4 className={styles.sideTitle}>Author Insights</h4>
                  <p className={styles.sideSub}>Live author stats from published blog data.</p>

                  <div className={styles.summaryGrid}>
                    <div className={styles.summaryBox}>
                      <strong>{authors.length}</strong>
                      <span>Total Authors</span>
                    </div>
                    <div className={styles.summaryBox}>
                      <strong>{totalBlogs}</strong>
                      <span>Total Blogs</span>
                    </div>
                  </div>

                  <div className={styles.sideHighlights}>
                    <div>
                      <span>Most Recent Author</span>
                      <strong>{newestAuthor?.name || "-"}</strong>
                    </div>
                    <div>
                      <span>Active Writers</span>
                      <strong>{activeAuthorsCount}</strong>
                    </div>
                  </div>

                  <div className={styles.topList}>
                    {topAuthors.map((item) => (
                      <div className={styles.topItem} key={item.id}>
                        <Link href={item.latestBlog ? `/blog/${item.latestBlog.id}` : "/blog"}>{item.name}</Link>
                        <p>{item.totalBlogs} published blogs</p>
                      </div>
                    ))}
                  </div>
                </aside>
              </div>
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
    </Layout>
  );
}
