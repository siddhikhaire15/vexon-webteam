"use client";

import { FormEvent, useEffect, useState } from "react";

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  image?: string | null;
};

type Props = {
  className?: string;
};

export default function ProfileForms({ className }: Props) {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [image, setImage] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/user/profile", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        const u = json?.data?.user;
        if (!u) return;
        setUser(u);
        setName(u.name || "");
        setImage(u.image || "");
      });
  }, []);

  const updateProfile = async (e: FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/user/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, image: image || null }),
    });
    const json = await res.json();
    if (res.ok && json?.success) {
      setUser(json.data.user);
      setMsg("Profile updated successfully.");
    } else {
      setMsg(json?.error || "Failed to update profile.");
    }
  };

  const updatePassword = async (e: FormEvent) => {
    e.preventDefault();
    setMsg("");

    const res = await fetch("/api/user/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });

    const json = await res.json();
    if (res.ok && json?.success) {
      setCurrentPassword("");
      setNewPassword("");
      setMsg("Password changed successfully.");
    } else {
      setMsg(json?.error || "Failed to change password.");
    }
  };

  return (
    <div className={className || ""}>
      <div className="admin-panel-card mb-3">
        <h4 className="mb-3">Profile</h4>
        <p className="mb-2">
          <strong>Email:</strong> {user?.email || "-"}
        </p>
        <p className="mb-3">
          <strong>Role:</strong> {user?.role || "-"}
        </p>

        <form onSubmit={updateProfile}>
          <div className="mb-3">
            <label className="admin-form-label">Name</label>
            <input className="form-control" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="mb-3">
            <label className="admin-form-label">Image URL</label>
            <input className="form-control" value={image} onChange={(e) => setImage(e.target.value)} />
          </div>
          <button className="theme-btn1" type="submit">
            Update Profile
          </button>
        </form>
      </div>

      <div className="admin-panel-card">
        <h4 className="mb-3">Change Password</h4>
        <form onSubmit={updatePassword}>
          <div className="mb-3">
            <label className="admin-form-label">Current Password</label>
            <input
              type="password"
              className="form-control"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label className="admin-form-label">New Password</label>
            <input
              type="password"
              className="form-control"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
          </div>
          <button className="theme-btn1" type="submit">
            Change Password
          </button>
        </form>
      </div>

      {msg ? <p className="inline-msg mt-3">{msg}</p> : null}
    </div>
  );
}