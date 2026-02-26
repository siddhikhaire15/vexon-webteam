"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type User = {
  name: string;
  email: string;
  bio?: string | null;
  avatar?: string | null;
  image?: string | null;
  createdAt?: string | null;
};

function shortDate(input?: string | null) {
  if (!input) return "-";
  return new Date(input).toLocaleDateString();
}

export default function DashboardProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [name, setName] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewImage, setPreviewImage] = useState("");
  const [bio, setBio] = useState("");
  const [profileMsg, setProfileMsg] = useState("");
  const [passwordMsg, setPasswordMsg] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  useEffect(() => {
    fetch("/api/user/profile", { cache: "no-store" })
      .then((res) => res.json())
      .then((json) => {
        const u = json?.data?.user;
        if (!u) return;
        setUser(u);
        setName(u.name || "");
        setProfileImage(u.avatar || u.image || "");
        setBio(u.bio || "");
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedFile) {
      setPreviewImage("");
      return;
    }

    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewImage(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const photoSource = useMemo(
    () => previewImage || profileImage || "/assets/img/blog/blog1-author1.png",
    [previewImage, profileImage],
  );

  const submitProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");

    try {
      let nextProfileImage = profileImage;

      if (selectedFile) {
        const formData = new FormData();
        formData.append("file", selectedFile);

        const uploadRes = await fetch("/api/user/upload-avatar", {
          method: "POST",
          body: formData,
        });

        const uploadJson = await uploadRes.json().catch(() => ({}));
        if (!uploadRes.ok || !uploadJson?.success || !uploadJson?.data?.url) {
          setProfileMsg(uploadJson?.error || "Failed to upload JPG image.");
          return;
        }

        nextProfileImage = uploadJson.data.url;
      }

      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          avatar: nextProfileImage || null,
          image: nextProfileImage || null,
          bio: bio || null,
        }),
      });

      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.success) {
        setUser(json.data.user);
        setProfileImage(nextProfileImage);
        setSelectedFile(null);
        localStorage.setItem("dashboard_profile_updated", String(Date.now()));
        window.dispatchEvent(new Event("dashboard-profile-updated"));
        setProfileMsg("Profile updated successfully.");
      } else {
        setProfileMsg(json?.error || "Failed to update profile.");
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const submitPassword = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordMsg("");

    if (newPassword !== confirmPassword) {
      setPasswordMsg("New password and confirm password do not match.");
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });

      const json = await res.json().catch(() => ({}));
      if (res.ok && json?.success) {
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setPasswordMsg("Password changed successfully.");
      } else {
        setPasswordMsg(json?.error || "Failed to change password.");
      }
    } finally {
      setSavingPassword(false);
    }
  };

  if (loading) {
    return (
      <div className="row">
        <div className="col-lg-12">
          <div className="dash-empty-state">
            <p>Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modern-dashboard-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card dash-page-hero">
            <div>
              <h4>Profile</h4>
              <p>Manage account identity, profile photo, bio, and secure password settings in one place.</p>
            </div>
            <div className="dash-page-mini-stats">
              <article className="mini-stat-card stat-blue">
                <h6>Member Since</h6>
                <h4 className="stat-date">{shortDate(user?.createdAt)}</h4>
              </article>
              <article className="mini-stat-card stat-accent">
                <h6>Profile Name</h6>
                <h4 className="stat-date">{user?.name || "-"}</h4>
              </article>
              <article className="mini-stat-card stat-sky">
                <h6>Photo Status</h6>
                <h4 className="stat-date">{profileImage ? "Uploaded" : "Default"}</h4>
              </article>
            </div>
          </section>
        </div>

        <div className="col-lg-6 d-flex">
          <section className="dash-glass-card dash-page-section profile-premium-card w-100">
            <div className="profile-premium-head">
              <span className="profile-premium-icon">
                <i className="fa-regular fa-user" />
              </span>
              <div>
                <h5>Profile Settings</h5>
                <p>Update your public reader profile details.</p>
              </div>
            </div>

            <form onSubmit={submitProfile}>
              <div className="profile-field">
                <label className="profile-premium-label">Name</label>
                <input className="form-control profile-premium-input" value={name} onChange={(e) => setName(e.target.value)} required />
              </div>

              <div className="profile-field">
                <label className="profile-premium-label">Email (Read Only)</label>
                <input className="form-control profile-premium-input profile-readonly" value={user?.email || ""} readOnly />
              </div>

              <div className="profile-field">
                <label className="profile-premium-label">Upload Profile Photo (JPG)</label>
                <input
                  type="file"
                  accept=".jpg,.jpeg,image/jpeg"
                  className="form-control profile-premium-input"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
                <small className="text-muted">Only JPG files are allowed.</small>
              </div>

              <div className="profile-field">
                <label className="profile-premium-label">Current Profile Photo</label>
                <div className="profile-avatar-wrap">
                  <img className="profile-avatar-preview" src={photoSource} alt={user?.name || "Profile"} />
                </div>
              </div>

              <div className="profile-field">
                <label className="profile-premium-label">Bio</label>
                <textarea
                  className="form-control profile-premium-input"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>

              <button className="theme-btn1 profile-submit-btn" type="submit" disabled={savingProfile}>
                {savingProfile ? "Saving..." : "Save Profile"}
              </button>
              {profileMsg ? <p className="inline-msg mt-3">{profileMsg}</p> : null}
            </form>
          </section>
        </div>

        <div className="col-lg-6 d-flex">
          <section className="dash-glass-card dash-page-section profile-premium-card w-100">
            <div className="profile-premium-head">
              <span className="profile-premium-icon">
                <i className="fa-solid fa-shield-halved" />
              </span>
              <div>
                <h5>Change Password</h5>
                <p>Securely update your login password.</p>
              </div>
            </div>

            <form onSubmit={submitPassword}>
              <div className="profile-field">
                <label className="profile-premium-label">Current Password</label>
                <input
                  type="password"
                  className="form-control profile-premium-input"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div className="profile-field">
                <label className="profile-premium-label">New Password</label>
                <input
                  type="password"
                  className="form-control profile-premium-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div className="profile-field">
                <label className="profile-premium-label">Confirm New Password</label>
                <input
                  type="password"
                  className="form-control profile-premium-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <button className="theme-btn1 profile-submit-btn" type="submit" disabled={savingPassword}>
                {savingPassword ? "Updating..." : "Change Password"}
              </button>
              {passwordMsg ? <p className="inline-msg mt-3">{passwordMsg}</p> : null}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
