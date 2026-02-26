"use client";

import Layout from "@/components/layout/Layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import styles from "./blog-detail.module.css";

type BlogPost = {
  id: number;
  title: string;
  content?: string | null;
  image?: string | null;
  category?: string | null;
  createdAt?: string;
  author?: { name?: string | null } | null;
};

type CommentItem = {
  id: number;
  comment: string;
  createdAt: string;
  userId: number;
  user: {
    id: number;
    name: string;
    image?: string | null;
  };
};

type AuthUser = {
  id: number;
  name: string;
} | null;

function shortDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleDateString();
}

function fullDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleString();
}

export default function BlogDetailsPage() {
  const params = useParams();
  const idParam = params?.id;
  const blogId = Number(Array.isArray(idParam) ? idParam[0] : idParam);

  const [post, setPost] = useState<BlogPost | null>(null);
  const [loadingPost, setLoadingPost] = useState(true);
  const [postError, setPostError] = useState("");

  const [authUser, setAuthUser] = useState<AuthUser>(null);
  const [saved, setSaved] = useState(false);
  const [liked, setLiked] = useState(false);
  const [actionMsg, setActionMsg] = useState("");
  const [actionLoading, setActionLoading] = useState("");

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentValue, setCommentValue] = useState("");
  const [commentMsg, setCommentMsg] = useState("");
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const categoryLink = `/categories2?id=${encodeURIComponent(post?.category || "General")}`;
  const coverImage = post?.image || "/assets/img/blog/blog1-image1.png";
  const authorName = post?.author?.name || "Admin";

  const loadComments = async () => {
    if (!blogId || Number.isNaN(blogId)) return;
    setCommentsLoading(true);
    try {
      const res = await fetch(`/api/blog/comment?blogId=${blogId}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setComments([]);
      } else {
        setComments((json?.data?.items || []) as CommentItem[]);
      }
    } finally {
      setCommentsLoading(false);
    }
  };

  const loadPost = async () => {
    if (!blogId || Number.isNaN(blogId)) {
      setPostError("Invalid blog id");
      setLoadingPost(false);
      return;
    }

    setLoadingPost(true);
    setPostError("");

    try {
      const res = await fetch(`/api/blogs/${blogId}`, { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success || !json?.data) {
        setPost(null);
        setPostError(json?.error || "Blog not found");
        return;
      }
      setPost(json.data as BlogPost);
    } catch {
      setPost(null);
      setPostError("Failed to load blog");
    } finally {
      setLoadingPost(false);
    }
  };

  const loadAuthAndStates = async () => {
    const meRes = await fetch("/api/auth/me", { cache: "no-store" });
    const meJson = await meRes.json().catch(() => ({}));
    const user = meJson?.success ? (meJson?.data?.user || null) : null;
    setAuthUser(user);

    if (!user || !blogId || Number.isNaN(blogId)) return;

    const [savedRes, likedRes] = await Promise.all([
      fetch("/api/dashboard/saved", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
      fetch("/api/dashboard/liked", { cache: "no-store" }).then((r) => r.json()).catch(() => ({})),
    ]);

    const savedItems = savedRes?.success ? savedRes?.data?.items || [] : [];
    const likedItems = likedRes?.success ? likedRes?.data?.items || [] : [];

    setSaved(Boolean(savedItems.find((item: any) => Number(item?.blog?.id) === blogId)));
    setLiked(Boolean(likedItems.find((item: any) => Number(item?.blog?.id) === blogId)));
  };

  useEffect(() => {
    loadPost();
  }, [blogId]);

  useEffect(() => {
    if (!blogId || Number.isNaN(blogId)) return;
    loadAuthAndStates();
    loadComments();
  }, [blogId]);

  useEffect(() => {
    if (!post?.id) return;
    fetch("/api/blog/view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blogId: post.id }),
    }).catch(() => {});
  }, [post?.id]);

  const runAction = async (endpoint: string, method: "POST" | "DELETE", loaderKey: string) => {
    if (!authUser) {
      setActionMsg("Please login to continue.");
      return false;
    }
    setActionLoading(loaderKey);
    setActionMsg("");
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blogId }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setActionMsg(json?.error || "Action failed");
        return false;
      }
      return true;
    } finally {
      setActionLoading("");
    }
  };

  const toggleSave = async () => {
    const ok = await runAction("/api/blog/save", saved ? "DELETE" : "POST", "save");
    if (!ok) return;
    setSaved((prev) => !prev);
  };

  const toggleLike = async () => {
    const ok = await runAction("/api/blog/like", liked ? "DELETE" : "POST", "like");
    if (!ok) return;
    setLiked((prev) => !prev);
  };

  const submitComment = async () => {
    if (!authUser) {
      setCommentMsg("Please login to add a comment.");
      return;
    }
    const next = commentValue.trim();
    if (!next) {
      setCommentMsg("Comment is required.");
      return;
    }

    setCommentSubmitting(true);
    setCommentMsg("");
    try {
      const res = await fetch("/api/blog/comment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ blogId, comment: next }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.success) {
        setCommentMsg(json?.error || "Failed to post comment.");
        return;
      }
      setCommentValue("");
      await loadComments();
    } finally {
      setCommentSubmitting(false);
    }
  };

  const deleteComment = async (commentId: number) => {
    if (!authUser) return;
    const res = await fetch("/api/blog/comment", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.success) {
      setCommentMsg(json?.error || "Failed to delete comment.");
      return;
    }
    await loadComments();
  };

  const paragraphBlocks = useMemo(() => {
    const text = String(post?.content || "").trim();
    if (!text) return [];
    return text.split(/\n{2,}/).filter(Boolean);
  }, [post?.content]);

  return (
    <Layout>
      <div className={styles.detailWrap}>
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
                    <p className="bold">{post?.title || "Details"}</p>
                  </div>
                  <h1>{loadingPost ? "Loading..." : post?.title || "Blog Details"}</h1>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="blog-details1-all sp">
          <div className="container">
            {loadingPost ? <p>Loading blog...</p> : null}
            {postError ? <p>{postError}</p> : null}

            {post ? (
              <div className="row g-4">
                <div className="col-lg-8">
                  <article className={styles.heroCard}>
                    <div className={styles.heroTop}>
                      <div className={styles.metaRow}>
                        <Link href={categoryLink} className={styles.metaPill}>
                          {post.category || "General"}
                        </Link>
                        <span className={styles.metaPill}>Published {shortDate(post.createdAt)}</span>
                      </div>
                      <div className={styles.authorMeta}>
                        <img src="/assets/img/blog/blog1-author1.png" alt={authorName} />
                        <span>{authorName}</span>
                      </div>
                    </div>

                    <img src={coverImage} alt={post.title} className={styles.coverImage} />
                  </article>

                  <section className={`${styles.contentCard} mt-4`}>
                    <h3>{post.title}</h3>
                    {paragraphBlocks.length ? (
                      paragraphBlocks.map((block, idx) => (
                        <p key={idx} className={styles.contentText}>
                          {block}
                        </p>
                      ))
                    ) : (
                      <p className={styles.contentText}>No content available.</p>
                    )}

                    <div className={styles.actionsRow}>
                      <button
                        type="button"
                        className={`${styles.chipButton} ${saved ? styles.active : ""}`}
                        onClick={toggleSave}
                        disabled={actionLoading === "save"}
                      >
                        {actionLoading === "save" ? "Saving..." : saved ? "Saved" : "Save"}
                      </button>
                      <button
                        type="button"
                        className={`${styles.chipButton} ${liked ? styles.active : ""}`}
                        onClick={toggleLike}
                        disabled={actionLoading === "like"}
                      >
                        {actionLoading === "like" ? "Updating..." : liked ? "Liked" : "Like"}
                      </button>
                      <span className={styles.metaPill}>{comments.length} comments</span>
                    </div>
                    {actionMsg ? <p className="inline-msg mt-2">{actionMsg}</p> : null}
                  </section>
                </div>

                <div className="col-lg-4">
                  <aside className={styles.commentsCard}>
                    <h4>Live Comments</h4>
                    <p className="text-muted">Discuss this blog in real time.</p>

                    <div className={styles.formArea}>
                      <textarea
                        placeholder={authUser ? "Write your comment..." : "Login to write a comment..."}
                        value={commentValue}
                        onChange={(e) => setCommentValue(e.target.value)}
                        disabled={!authUser || commentSubmitting}
                      />
                      <div className="d-flex gap-2 mt-2">
                        <button className="theme-btn1" type="button" onClick={submitComment} disabled={commentSubmitting || !authUser}>
                          {commentSubmitting ? "Posting..." : "Post Comment"}
                        </button>
                        {!authUser ? (
                          <Link href="/login" className="theme-btn1">
                            Login
                          </Link>
                        ) : null}
                      </div>
                      {commentMsg ? <p className="inline-msg mt-2">{commentMsg}</p> : null}
                    </div>

                    <div className={`${styles.commentsList} mt-3`}>
                      {commentsLoading ? <p>Loading comments...</p> : null}
                      {!commentsLoading && comments.length === 0 ? <p>No comments yet.</p> : null}
                      {!commentsLoading
                        ? comments.map((item) => (
                            <div className={styles.commentItem} key={item.id}>
                              <div className={styles.commentTop}>
                                <div className={styles.commentAuthor}>
                                  <img src={item.user?.image || "/assets/img/blog/blog1-author1.png"} alt={item.user?.name || "User"} />
                                  <span>{item.user?.name || "User"}</span>
                                </div>
                                <span className={styles.commentDate}>{fullDate(item.createdAt)}</span>
                              </div>
                              <p className={styles.commentBody}>{item.comment}</p>
                              {authUser?.id === item.userId ? (
                                <button className={styles.chipButton} type="button" onClick={() => deleteComment(item.id)}>
                                  Delete
                                </button>
                              ) : null}
                            </div>
                          ))
                        : null}
                    </div>
                  </aside>
                </div>
              </div>
            ) : null}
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
