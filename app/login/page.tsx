"use client";

import Layout from "@/components/layout/Layout";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function Login() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"success" | "error" | "">("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMsg("");
    setMsgType("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setMsg("Login successful. Redirecting...");
        setMsgType("success");

        const role = String(data?.data?.user?.role || "").toLowerCase();
        const requestedRedirect = searchParams.get("redirect") || "";
        const hasSafeRedirect = requestedRedirect.startsWith("/") && !requestedRedirect.startsWith("//");

        let target = role === "admin" ? "/admin" : "/dashboard";
        if (hasSafeRedirect) target = requestedRedirect;
        if (target.startsWith("/admin") && role !== "admin") target = "/dashboard";

        router.replace(target);
        router.refresh();
      } else {
        setMsg(data.error || "Login failed");
        setMsgType("error");
      }
    } catch {
      setMsg("Something went wrong. Please try again.");
      setMsgType("error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Layout headerStyle={1} footerStyle={1} disableEffects>
      <div className="login-page sp bg-cover bg-login-bg">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="inner-main-heading">
                <div className="page-prog">
                  <Link href="/">Home</Link>
                  <span>
                    <i className="fa-solid fa-angle-right" />
                  </span>
                  <p className="bold">Login</p>
                </div>
                <h1>Login</h1>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-5 m-auto">
              <div className="login-form">
                <h3>Welcome Back</h3>
                <p>Please fill your email and password to sign in.</p>

                <form onSubmit={handleSubmit}>
                  <div className="single-input">
                    <label>Email</label>
                    <input
                      type="email"
                      placeholder="Email address"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="single-input">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                    <div className="mt-2 text-end">
                      <Link href="/forgot">Forgot password?</Link>
                    </div>
                  </div>

                  <div className="button mt-30">
                    <button type="submit" className="theme-btn1" disabled={loading}>
                      {loading ? "Signing In..." : "Sign In"}
                    </button>
                  </div>

                  {msg && <p className={`inline-msg ${msgType}`}>{msg}</p>}

                  <div className="text-center">
                    <p className="text">
                      Do not have an account? <Link href="/sigup">Sign Up Today.</Link>
                    </p>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
