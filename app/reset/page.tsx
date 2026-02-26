"use client";

import Layout from "@/components/layout/Layout";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

export default function Reset() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState<"success" | "error" | "">("");
  const [loading, setLoading] = useState(false);
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    if (!token) {
      setMsg("Invalid or missing reset token. Redirecting to login...");
      setMsgType("error");
      setRedirecting(true);
      setTimeout(() => {
        router.replace("/login");
      }, 1200);
    }
  }, [token, router]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!token) {
      setMsg("Invalid or missing reset token.");
      setMsgType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMsg("Passwords do not match.");
      setMsgType("error");
      return;
    }

    setLoading(true);
    setMsg("");
    setMsgType("");

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setMsg("Password reset successful. You can now log in.");
        setMsgType("success");
        setPassword("");
        setConfirmPassword("");
        setTimeout(() => {
          router.replace("/login");
        }, 1500);
      } else {
        setMsg(data.error || "Unable to reset password.");
        setMsgType("error");

        if ((data.error || "").toLowerCase().includes("invalid or expired token")) {
          setRedirecting(true);
          setTimeout(() => {
            router.replace("/login");
          }, 1500);
        }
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
                  <p className="bold">Reset Password</p>
                </div>
                <h1>Reset Password</h1>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-5 m-auto">
              <div className="login-form">
                <div className="text-center">
                  <div className="forgot-icon">
                    <img src="/assets/img/icons/reset.svg" alt="Reset password" />
                  </div>
                  <h3 className="mt-20">Reset Password</h3>
                  <p>If you want to reset your password, please enter your new password below.</p>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="single-input">
                    <label>New Password</label>
                    <input
                      type="password"
                      placeholder="New Password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="single-input">
                    <label>Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Confirm Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="button mt-30">
                    <button type="submit" className="theme-btn1" disabled={loading || !token || redirecting}>
                      {loading ? "Changing..." : "Change Password"}
                    </button>
                  </div>

                  {msg && <p className={`inline-msg ${msgType}`}>{msg}</p>}

                  <div className="text-center">
                    <p className="text">If you didn't request a password recovery link, please ignore this.</p>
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
