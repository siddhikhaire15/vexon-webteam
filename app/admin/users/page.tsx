"use client";

import { useEffect, useState } from "react";

type UserItem = {
  id: number;
  name: string;
  email: string;
  role: string;
  blocked: boolean;
  createdAt: string;
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserItem[]>([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const loadUsers = async (nextPage = page, search = query) => {
    setLoading(true);
    const url = `/api/admin/users?page=${nextPage}&limit=10&q=${encodeURIComponent(search)}`;
    const res = await fetch(url, { cache: "no-store" });
    const json = await res.json();
    setUsers(json?.data?.items || []);
    setPages(json?.data?.pages || 1);
    setPage(nextPage);
    setLoading(false);
  };

  useEffect(() => {
    loadUsers(1, "");
  }, []);

  const toggleBlock = async (user: UserItem) => {
    const res = await fetch(`/api/admin/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blocked: !user.blocked }),
    });
    if (res.ok) loadUsers(page, query);
  };

  const deleteUser = async (id: number) => {
    if (!window.confirm("Delete this user?")) return;
    const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
    if (res.ok) loadUsers(page, query);
  };

  return (
    <div className="modern-dashboard-page">
      <div className="row g-4">
        <div className="col-12">
          <section className="dash-glass-card admin-premium-section">
            <div className="admin-section-head">
              <h4>Manage All Users</h4>
              <div className="admin-inline-controls">
                <input
                  className="form-control"
                  placeholder="Search users"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && loadUsers(1, query)}
                />
                <button className="theme-btn1" onClick={() => loadUsers(1, query)}>
                  Search
                </button>
              </div>
            </div>

            <div className="table-responsive admin-table-wrap">
              <table className="table table-hover align-middle">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Created</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {!loading && users.length === 0 ? (
                    <tr>
                      <td colSpan={6}>No users found.</td>
                    </tr>
                  ) : null}
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{user.role}</td>
                      <td>{user.blocked ? "Blocked" : "Active"}</td>
                      <td>{new Date(user.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="admin-table-actions">
                          <button className="admin-action-btn warning" onClick={() => toggleBlock(user)}>
                            {user.blocked ? "Unblock" : "Block"}
                          </button>
                          <button className="admin-action-btn danger" onClick={() => deleteUser(user.id)}>
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="admin-pagination-controls">
              <button
                className="admin-action-btn"
                disabled={page <= 1}
                onClick={() => loadUsers(page - 1, query)}
              >
                Prev
              </button>
              <span className="pagination-info">
                Page {page} / {pages}
              </span>
              <button
                className="admin-action-btn"
                disabled={page >= pages}
                onClick={() => loadUsers(page + 1, query)}
              >
                Next
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}