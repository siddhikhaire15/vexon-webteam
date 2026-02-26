"use client";

import { useEffect } from "react";
import Layout from "@/components/layout/Layout";

export default function Logout() {
  useEffect(() => {
    fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
      cache: "no-store",
    }).finally(() => {
      window.location.replace("/");
    });
  }, []);

  return (
    <Layout headerStyle={1} footerStyle={1} disableEffects>
      <div className="login-page sp bg-cover" style={{ backgroundImage: 'url(/assets/img/bg/login-page-bg.jpg)' }}>
        <div className="container">
          <div className="row">
            <div className="col-lg-5 m-auto">
              <div className="login-form">
                <h3>Signing you out...</h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

