"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import ActivityGraph from "./components/ActivityGraph";

type DashboardUser = {
  id: number;
  name: string;
  email: string;
  role?: string;
  image?: string | null;
  avatar?: string | null;
  bio?: string | null;
  createdAt: string;
  lastLoginAt?: string | null;
  status: string;
};

type DashboardStats = {
  blogsReadCount?: number;
  likedBlogsCount?: number;
  savedBlogsCount?: number;
  commentsPostedCount?: number;
  activityCount?: number;
  lastVisit?: string | null;
  // Author stats
  totalBlogs?: number;
  publishedBlogs?: number;
  draftBlogs?: number;
  totalCategories?: number;
};

type DashboardPayload = {
  user: DashboardUser | null;
  stats: DashboardStats;
  analytics?: {
    sevenDayReadingActivity?: ActivityPoint[];
  };
};

type BlogItem = {
  id: number;
  title: string;
  category: string | null;
  status: "draft" | "published";
  createdAt: string;
  image?: string | null;
};

type AuthorBlogApiItem = {
  id: number;
  title: string;
  category?: string | null;
  status?: "draft" | "published";
  createdAt?: string;
  image?: string | null;
};

type ActivityPoint = { date: string; count: number };
type AuthMePayload = { user: DashboardUser | null };
type AuthorTopBlog = {
  id: number;
  title: string;
  views: number;
  likes: number;
  comments: number;
} | null;

type AuthorAnalytics = {
  totalBlogs: number;
  totalViews: number;
  totalLikes: number;
  totalComments: number;
  draftBlogs: number;
  publishedBlogs: number;
};

function isAuthorWorkspaceRole(role: unknown) {
  const normalized = String(role || "").toLowerCase();
  return normalized === "author" || normalized === "editor" || normalized === "admin";
}

async function fetchApi<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json?.success) {
    throw new Error(json?.error || "Request failed");
  }
  return json.data as T;
}

function formatDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleString();
}

function shortDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleDateString();
}

async function loadAuthorBlogs(limit = 8): Promise<BlogItem[]> {
  try {
    const result = await fetchApi<{ items: AuthorBlogApiItem[] }>(`/api/dashboard/my-blogs?limit=${limit}`);
    return (result?.items || []).map((item) => ({
      id: item.id,
      title: item.title,
      category: item.category || "General",
      status: item.status === "draft" ? "draft" : "published",
      createdAt: item.createdAt || new Date().toISOString(),
      image: item.image || null,
    }));
  } catch {
    return [];
  }
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [isAuthor, setIsAuthor] = useState(false);
  const [recentBlogs, setRecentBlogs] = useState<BlogItem[]>([]);
  const [topBlog, setTopBlog] = useState<AuthorTopBlog>(null);
  const [authorAnalytics, setAuthorAnalytics] = useState<AuthorAnalytics | null>(null);
  const [authorInsightError, setAuthorInsightError] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [statsRes, meRes] = await Promise.all([
        fetchApi<DashboardPayload>("/api/dashboard/stats"),
        fetchApi<AuthMePayload>("/api/auth/me").catch(() => ({ user: null })),
      ]);

      const mergedUser = meRes?.user ? { ...(statsRes?.user || {}), ...meRes.user } : statsRes?.user || null;
      setData({ ...statsRes, user: mergedUser });

      const userRole = mergedUser?.role || statsRes?.user?.role || "";
      const isAuthorRole = isAuthorWorkspaceRole(userRole);
      setIsAuthor(isAuthorRole);

      if (isAuthorRole) {
        const [blogsResult, topResult, analyticsResult] = await Promise.allSettled([
          loadAuthorBlogs(8),
          fetchApi<{ topBlog: AuthorTopBlog }>("/api/author/top-blogs"),
          fetchApi<AuthorAnalytics>("/api/author/analytics"),
        ]);

        const blogs = blogsResult.status === "fulfilled" ? blogsResult.value : [];
        setRecentBlogs(blogs);
        setTopBlog(topResult.status === "fulfilled" ? topResult.value?.topBlog || null : null);
        setAuthorAnalytics(
          analyticsResult.status === "fulfilled"
            ? analyticsResult.value
            : {
                totalBlogs: statsRes?.stats?.totalBlogs ?? blogs.length,
                totalViews: 0,
                totalLikes: 0,
                totalComments: 0,
                draftBlogs: statsRes?.stats?.draftBlogs ?? 0,
                publishedBlogs: statsRes?.stats?.publishedBlogs ?? 0,
              },
        );

        if (topResult.status === "rejected" || analyticsResult.status === "rejected") {
          setAuthorInsightError("Some author insights are unavailable right now.");
        } else {
          setAuthorInsightError("");
        }
      } else {
        setTopBlog(null);
        setAuthorAnalytics(null);
        setAuthorInsightError("");
      }
    } catch (err) {
      setData(null);
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="modern-dashboard-page">
        <div className="row g-4">
          <div className="col-12">
            <div className="dash-empty-state">
              <p>Loading your dashboard...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="modern-dashboard-page">
        <div className="row g-4">
          <div className="col-12">
            <div className="dash-empty-state dash-error-state">
              <h5>Dashboard failed to load</h5>
              <p>{error}</p>
              <button type="button" className="theme-btn1" onClick={load}>
                Retry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAuthor) {
    return (
      <AuthorDashboardContent
        user={data?.user}
        stats={data?.stats}
        recentBlogs={recentBlogs}
        topBlog={topBlog}
        analytics={authorAnalytics}
        insightError={authorInsightError}
      />
    );
  }

  return <UserDashboardContent user={data?.user} stats={data?.stats} analytics={data?.analytics} globalError={error} />;
}

// ========== AUTHOR DASHBOARD ==========
function AuthorDashboardContent({
  user,
  stats,
  recentBlogs,
  topBlog,
  analytics,
  insightError,
}: {
  user?: DashboardUser | null;
  stats?: DashboardStats;
  recentBlogs: BlogItem[];
  topBlog: AuthorTopBlog;
  analytics: AuthorAnalytics | null;
  insightError?: string;
}) {
  const authorImage = user?.avatar || user?.image || "/assets/img/blog/blog1-author1.png";
  const totalBlogs = stats?.totalBlogs ?? recentBlogs.length;
  const publishedBlogs = stats?.publishedBlogs ?? recentBlogs.filter((blog) => blog.status === "published").length;
  const draftBlogs = stats?.draftBlogs ?? Math.max(totalBlogs - publishedBlogs, 0);
  const totalCategories =
    stats?.totalCategories ?? new Set(recentBlogs.map((blog) => blog.category || "General")).size;
  const latestBlog = recentBlogs[0] || null;
  const summary = analytics || {
    totalBlogs: totalBlogs,
    totalViews: 0,
    totalLikes: 0,
    totalComments: 0,
    draftBlogs,
    publishedBlogs,
  };

  const insightGraph = [
    { label: "Views", value: summary.totalViews, tone: "views" },
    { label: "Likes", value: summary.totalLikes, tone: "likes" },
    { label: "Comments", value: summary.totalComments, tone: "comments" },
    { label: "Published", value: summary.publishedBlogs, tone: "published" },
    { label: "Drafts", value: summary.draftBlogs, tone: "drafts" },
  ];
  const maxInsightValue = Math.max(1, ...insightGraph.map((item) => item.value));

  const kpis = useMemo(
    () => [
      { label: "Total Blogs", value: totalBlogs, icon: "fa-solid fa-newspaper", tone: "total" },
      { label: "Published Blogs", value: publishedBlogs, icon: "fa-solid fa-check-circle", tone: "published" },
      { label: "Draft Blogs", value: draftBlogs, icon: "fa-solid fa-file-lines", tone: "draft" },
      { label: "Categories", value: totalCategories, icon: "fa-solid fa-layer-group", tone: "category" },
    ],
    [draftBlogs, publishedBlogs, totalBlogs, totalCategories]
  );

  return (
    <div className="modern-dashboard-page author-dashboard-premium">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card dash-hero-card dash-hero-card-xl author-hero-shell">
            <div className="hero-left">
              <img className="dashboard-profile-image author-profile-image" src={authorImage} alt={user?.name || "Author"} />
              <div className="hero-content">
                <h3>Welcome back, {user?.name || "Author"}</h3>
                <p className="hero-email">{user?.email || "-"}</p>
                <div className="hero-meta-pills">
                  <span className="hero-pill author-pill">AUTHOR CONTROL CENTER</span>
                  <span className="hero-pill">Member since {shortDate(user?.createdAt)}</span>
                </div>
                <p className="hero-bio">{user?.bio?.trim() || "Add your bio in Profile to personalize your author workspace."}</p>
              </div>
            </div>
            <div className="dashboard-hero-right">
              <p>Publish premium articles, organize categories, and control your content performance from one workspace.</p>
              <div className="dashboard-hero-actions">
                <Link href="/dashboard/create-blog" className="hero-logout-btn">
                  Create Blog
                </Link>
                <Link href="/dashboard/manage-blogs" className="hero-logout-btn hero-ghost-btn">
                  Manage Blogs
                </Link>
                <Link href="/dashboard/categories" className="hero-logout-btn hero-ghost-btn">
                  Categories
                </Link>
              </div>
            </div>
          </section>
        </div>

        {kpis.map((item) => (
          <div key={item.label} className="col-md-6 col-xl-3">
            <section className={`author-kpi-card author-kpi-${item.tone}`}>
              <div className="author-kpi-head">
                <h6>{item.label}</h6>
                <span className="author-kpi-icon">
                  <i className={item.icon} />
                </span>
              </div>
              <h4>{item.value}</h4>
            </section>
          </div>
        ))}

        <div className="col-12">
          <section className="dash-glass-card author-quick-action-card">
            <div className="author-quick-copy">
              <span className="dashboard-section-tag">Quick Action</span>
              <h5 className="dash-title">Create New Blog</h5>
              <p>
                {latestBlog
                  ? `Latest published: "${latestBlog.title}". Keep your audience engaged with a fresh story today.`
                  : "Start publishing premium articles and build your author brand."}
              </p>
            </div>
            <div className="author-quick-actions">
              <Link href="/dashboard/create-blog" className="theme-btn1">
                Start Writing
              </Link>
              <Link href="/dashboard/manage-blogs" className="author-quick-secondary-btn">
                Open Library
              </Link>
            </div>
          </section>
        </div>

        {insightError ? (
          <div className="col-12">
            <div className="dashboard-inline-notice warning">
              <strong>Notice:</strong> {insightError}
            </div>
          </div>
        ) : null}

        <div className="col-12 col-xl-5">
          <section className="dash-glass-card author-insight-card author-top-performing-card">
            <div className="author-insight-head">
              <span className="dashboard-section-tag">Performance</span>
              <h5 className="dash-title">Top Performing Post</h5>
            </div>

            {topBlog ? (
              <div className="author-top-body">
                <h6>{topBlog.title}</h6>
                <div className="author-top-metrics">
                  <div className="author-top-metric">
                    <span>Views</span>
                    <strong>{topBlog.views}</strong>
                  </div>
                  <div className="author-top-metric">
                    <span>Likes</span>
                    <strong>{topBlog.likes}</strong>
                  </div>
                  <div className="author-top-metric">
                    <span>Comments</span>
                    <strong>{topBlog.comments}</strong>
                  </div>
                </div>
                <Link href={`/blog/${topBlog.id}`} className="theme-btn1">
                  Open Post
                </Link>
              </div>
            ) : (
              <div className="dash-empty-state">
                <p>No top-performing post yet. Publish a few stories to unlock this insight.</p>
              </div>
            )}
          </section>
        </div>

        <div className="col-12 col-xl-7">
          <section className="dash-glass-card author-insight-card author-analytics-panel">
            <div className="author-insight-head">
              <span className="dashboard-section-tag">Author Intelligence</span>
              <h5 className="dash-title">Author Analytics</h5>
            </div>

            <div className="author-analytics-summary-grid">
              <article className="author-analytics-tile tile-a">
                <span>Total Blogs</span>
                <strong>{summary.totalBlogs}</strong>
              </article>
              <article className="author-analytics-tile tile-b">
                <span>Total Views</span>
                <strong>{summary.totalViews}</strong>
              </article>
              <article className="author-analytics-tile tile-c">
                <span>Total Likes</span>
                <strong>{summary.totalLikes}</strong>
              </article>
              <article className="author-analytics-tile tile-d">
                <span>Comments</span>
                <strong>{summary.totalComments}</strong>
              </article>
            </div>

            <div className="author-insight-graph">
              {insightGraph.map((point) => {
                const barHeight = Math.max(18, Math.round((point.value / maxInsightValue) * 140));
                return (
                  <div key={point.label} className="author-insight-bar-wrap">
                    <div className={`author-insight-bar tone-${point.tone}`} style={{ height: `${barHeight}px` }} />
                    <strong>{point.value}</strong>
                    <span>{point.label}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card author-section author-recent-table">
            <div className="section-header">
              <div>
                <span className="dashboard-section-tag">Publishing</span>
                <h5 className="dash-title">Recent Blog Posts</h5>
                <p className="section-subtitle">Your latest published and draft content</p>
              </div>
              <Link href="/dashboard/manage-blogs" className="theme-btn1">
                View All
              </Link>
            </div>

            {recentBlogs.length ? (
              <div className="table-responsive author-table-wrap">
                <table className="table table-hover align-middle">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Edit</th>
                      <th>Delete</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBlogs.map((blog) => (
                      <tr key={blog.id}>
                        <td className="blog-title-cell">{blog.title}</td>
                        <td>{blog.category || "General"}</td>
                        <td>
                          <span className={`admin-badge ${blog.status}`}>{blog.status}</span>
                        </td>
                        <td>{shortDate(blog.createdAt)}</td>
                        <td>
                          <Link href={`/dashboard/create-blog?source=${blog.id}`} className="admin-action-btn primary">
                            Edit
                          </Link>
                        </td>
                        <td>
                          <Link href={`/dashboard/manage-blogs?delete=${blog.id}`} className="admin-action-btn danger">
                            Delete
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="dash-empty-state">
                <p>No blogs yet. Start creating your first post!</p>
                <Link href="/dashboard/create-blog" className="theme-btn1">
                  Create Blog
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

// ========== USER DASHBOARD ==========

// user-specific types used for extra sections

type RecentViewItem = {
  blog: {
    id: number;
    title: string;
    image?: string | null;
    slug: string;
    category?: string | null;
    createdAt: string;
    author?: { name?: string } | null;
  } | null;
};

type SavedBlogItem = {
  blog: {
    id: number;
    title: string;
    image?: string | null;
    slug: string;
    category?: string | null;
    createdAt: string;
    author?: { name?: string } | null;
  } | null;
};

type FeaturedAuthor = {
  id: number;
  name: string;
  email: string;
  image?: string | null;
  joinedAt: string;
  totalBlogs: number;
  latestBlog?: {
    id: number;
    title: string;
  } | null;
};

function UserDashboardContent({
  user,
  stats,
  analytics,
  globalError,
}: {
  user?: DashboardUser | null;
  stats?: DashboardStats;
  analytics?: { sevenDayReadingActivity?: ActivityPoint[] } | null;
  globalError?: string;
}) {
  const profileImage = user?.avatar || user?.image || "/assets/img/blog/blog1-author1.png";

  const [recentViews, setRecentViews] = useState<RecentViewItem[]>([]);
  const [savedItems, setSavedItems] = useState<SavedBlogItem[]>([]);
  const [featuredAuthors, setFeaturedAuthors] = useState<FeaturedAuthor[]>([]);
  const [loadingExtras, setLoadingExtras] = useState(true);
  const [extrasError, setExtrasError] = useState("");

  useEffect(() => {
    async function loadExtras() {
      try {
        setExtrasError("");
        const [recentViewsResult, savedItemsResult, featuredAuthorsResult] = await Promise.allSettled([
          fetchApi<{ items: RecentViewItem[] }>("/api/dashboard/recent-views"),
          fetchApi<{ items: SavedBlogItem[] }>("/api/dashboard/saved"),
          fetchApi<{ items: FeaturedAuthor[] }>("/api/dashboard/authors"),
        ]);

        setRecentViews(recentViewsResult.status === "fulfilled" ? recentViewsResult.value?.items || [] : []);
        setSavedItems(savedItemsResult.status === "fulfilled" ? savedItemsResult.value?.items || [] : []);
        setFeaturedAuthors(featuredAuthorsResult.status === "fulfilled" ? featuredAuthorsResult.value?.items || [] : []);

        if (
          recentViewsResult.status === "rejected" ||
          savedItemsResult.status === "rejected" ||
          featuredAuthorsResult.status === "rejected"
        ) {
          setExtrasError("Some dashboard widgets could not be loaded right now.");
        }
      } finally {
        setLoadingExtras(false);
      }
    }
    loadExtras();
  }, []);

  const userKpis = useMemo(
    () => [
      {
        label: "Blogs Read",
        value: stats?.blogsReadCount ?? 0,
        icon: "fa-solid fa-book-open-reader",
        href: "/dashboard/activity",
        tone: "sunset",
      },
      {
        label: "Blogs Liked",
        value: stats?.likedBlogsCount ?? 0,
        icon: "fa-solid fa-heart",
        href: "/dashboard/liked",
        tone: "ocean",
      },
      {
        label: "Blogs Saved",
        value: stats?.savedBlogsCount ?? 0,
        icon: "fa-solid fa-bookmark",
        href: "/dashboard/saved",
        tone: "emerald",
      },
      {
        label: "Comments Posted",
        value: stats?.commentsPostedCount ?? 0,
        icon: "fa-regular fa-comment-dots",
        href: "/dashboard/activity",
        tone: "aqua",
      },
    ],
    [stats?.blogsReadCount, stats?.commentsPostedCount, stats?.likedBlogsCount, stats?.savedBlogsCount]
  );

  return (
    <div className="modern-dashboard-page user-dashboard-premium">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card dash-hero-card dash-hero-card-xl">
            <div className="hero-left">
              <img className="dashboard-profile-image" src={profileImage} alt={user?.name || "User"} />
              <div className="hero-content">
                <h3>Welcome back, {user?.name || "Reader"}</h3>
                <p className="hero-email">{user?.email || "-"}</p>
                <div className="hero-meta-pills">
                  <span className="hero-pill">Member since {shortDate(user?.createdAt)}</span>
                  <span className="hero-pill">Last login {formatDate(user?.lastLoginAt)}</span>
                </div>
                <div className="dashboard-hero-labels">
                  <span className="dashboard-chip-label">Premium Reader Space</span>
                  <span className="dashboard-chip-label neutral">Live Activity</span>
                </div>
                <p className="hero-bio">{user?.bio?.trim() || "Add your bio from Profile to personalize this space."}</p>
              </div>
            </div>
            <div className="dashboard-hero-right">
              <p>Track weekly progress, manage your saved and liked stories, and discover featured authors from your blog platform.</p>
              <div className="dashboard-hero-actions">
                <Link href="/dashboard/profile" className="hero-logout-btn">
                  Edit Profile
                </Link>
                <Link href="/dashboard/activity" className="hero-logout-btn hero-ghost-btn">
                  View Activity
                </Link>
              </div>
            </div>
          </section>
        </div>

        {globalError ? (
          <div className="col-12">
            <div className="dashboard-inline-notice">
              <strong>Notice:</strong> {globalError}
            </div>
          </div>
        ) : null}

        {extrasError ? (
          <div className="col-12">
            <div className="dashboard-inline-notice warning">
              <strong>Notice:</strong> {extrasError}
            </div>
          </div>
        ) : null}

        {/* premium KPI panels for user */}
        {userKpis.map((item) => (
          <div key={item.label} className="col-md-6 col-xl-3">
            <Link href={item.href} className="dashboard-stat-link premium-kpi-link">
              <section className={`premium-kpi-card premium-kpi-${item.tone}`}>
                <div className="premium-kpi-head">
                  <h6>{item.label}</h6>
                  <span className="premium-kpi-icon">
                    <i className={item.icon} />
                  </span>
                </div>
                <h4>{item.value}</h4>
              </section>
            </Link>
          </div>
        ))}

        {/* detailed sections below */}
        <div className="col-12">
          <section className="dash-glass-card recent-section-card">
            <div className="section-header">
              <div>
                <span className="dashboard-section-tag">History</span>
                <h5 className="dash-title">Recently Viewed</h5>
                <p className="section-subtitle">Your last visited stories</p>
              </div>
              <Link href="/dashboard/activity" className="theme-btn1">
                View All
              </Link>
            </div>
            {loadingExtras ? (
              <div className="dash-empty-state">
                <p>Loading...</p>
              </div>
            ) : recentViews.length ? (
              <div className="recent-scroll-row">
                {recentViews.map((item, idx) => {
                  const b = item.blog;
                  if (!b) return null;
                  return (
                    <Link href={`/blog/${b.id}`} key={`${b.id}-${idx}`} className="recent-blog-card">
                      <img src={b.image || "/assets/img/blog/blog2.jpg"} alt={b.title} />
                      <div className="recent-blog-body">
                        <strong>{b.title}</strong>
                        <p>{b.author?.name || ""}</p>
                        <span>{shortDate(b.createdAt)}</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="dash-empty-state">
                <p>No recently viewed blogs.</p>
              </div>
            )}
          </section>
        </div>

        <div className="col-12">
          <section className="dash-glass-card saved-section-card">
            <div className="section-header">
              <div>
                <span className="dashboard-section-tag">Bookmarks</span>
                <h5 className="dash-title">Saved Blogs</h5>
                <p className="section-subtitle">Your bookmark collection</p>
              </div>
              <Link href="/dashboard/saved" className="theme-btn1">
                View All
              </Link>
            </div>
            {loadingExtras ? (
              <div className="dash-empty-state">
                <p>Loading...</p>
              </div>
            ) : savedItems.length ? (
              <div className="saved-blog-grid">
                {savedItems.slice(0, 8).map((item, idx) => {
                  const b = item.blog;
                  if (!b) return null;
                  return (
                    <article key={`${b.id}-${idx}`} className="saved-blog-card">
                      <Link href={`/blog/${b.id}`} className="saved-blog-link">
                        <img src={b.image || "/assets/img/blog/blog2.jpg"} alt={b.title} />
                        <div className="saved-blog-body">
                          <strong>{b.title}</strong>
                          <p className="saved-blog-meta">{b.author?.name || "Unknown author"}</p>
                        </div>
                      </Link>
                      <div className="saved-actions saved-actions-inline">
                        <Link href={`/blog/${b.id}`} className="open-btn">
                          Open Story
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="dash-empty-state">
                <p>No saved blogs yet.</p>
              </div>
            )}
          </section>
        </div>

        <div className="col-12 col-xl-6">
          <section className="dash-glass-card graph-section-card dashboard-duo-card">
            <div className="section-header">
              <div>
                <span className="dashboard-section-tag">Insights</span>
                <h5 className="dash-title">Weekly Review</h5>
                <p className="section-subtitle">Your reading activity for the past 7 days</p>
              </div>
              <Link href="/dashboard/activity" className="theme-btn1">
                View Details
              </Link>
            </div>
            {analytics?.sevenDayReadingActivity ? (
              <ActivityGraph data={analytics.sevenDayReadingActivity} />
            ) : (
              <div className="dash-empty-state">
                <p>No activity yet.</p>
              </div>
            )}
          </section>
        </div>

        <div className="col-12 col-xl-6">
          <section className="dash-glass-card dash-page-section dashboard-duo-card">
            <div className="dash-page-section-head">
              <span className="dashboard-section-tag">Creators</span>
              <h5 className="dash-title">Featured Authors</h5>
              <p>Explore active contributors and their latest posts.</p>
            </div>

            {loadingExtras ? (
              <div className="dash-empty-state">
                <p>Loading authors...</p>
              </div>
            ) : !featuredAuthors.length ? (
              <div className="dash-empty-state">
                <p>No authors available right now.</p>
              </div>
            ) : (
              <div className="dash-premium-authors-grid">
                {featuredAuthors.slice(0, 6).map((author, index: number) => (
                  <article className="dash-premium-author-card" key={author.id}>
                    <div className="dash-author-top">
                      <div className="dash-author-rank">#{index + 1}</div>
                      <span className="dash-author-joined">Joined {shortDate(author.joinedAt)}</span>
                    </div>

                    <div className="dashboard-author-top">
                      <img src={author.image || "/assets/img/blog/blog1-author1.png"} alt={author.name} />
                      <div>
                        <h5>{author.name}</h5>
                        <p>{author.email}</p>
                      </div>
                    </div>

                    <div className="dashboard-author-meta">
                      <span>Blogs: {author.totalBlogs}</span>
                      <span>{author.latestBlog ? "Latest Ready" : "No post yet"}</span>
                    </div>

                    {author.latestBlog ? (
                      <Link href={`/blog/${author.latestBlog.id}`} className="theme-btn1 dashboard-action-btn">
                        Read Latest
                      </Link>
                    ) : (
                      <Link href="/blog" className="theme-btn1 dashboard-action-btn">
                        Browse Blogs
                      </Link>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
