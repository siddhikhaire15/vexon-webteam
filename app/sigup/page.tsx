'use client'

import Layout from "@/components/layout/Layout"
import Link from "next/link"
import { useEffect, useRef, useState } from "react"

export default function Signup() {
  const redirectTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [msg, setMsg] = useState("")
  const [msgType, setMsgType] = useState<"success" | "error" | "">("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: any) => {
    e.preventDefault()
    setLoading(true)
    setMsg("")
    setMsgType("")

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password })
      })

      const data = await res.json()

      if (res.ok && data.success) {
        setMsg("Account created successfully. Redirecting to login...")
        setMsgType("success")
        setName("")
        setEmail("")
        setPassword("")

        redirectTimeoutRef.current = setTimeout(() => {
          window.location.assign("/login")
        }, 1200)
      } else {
        setMsg(data.error || "Registration failed")
        setMsgType("error")
      }
    } catch (err) {
      setMsg("Something went wrong. Please try again.")
      setMsgType("error")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) clearTimeout(redirectTimeoutRef.current)
    }
  }, [])

  return (
    <Layout headerStyle={1} footerStyle={1} disableEffects>
      <div className="login-page sp bg-cover bg-login-bg">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="inner-main-heading">
                <div className="page-prog">
                  <Link href="/">Home</Link>
                  <span><i className="fa-solid fa-angle-right" /></span>
                  <p className="bold">Sign Up</p>
                </div>
                <h1>Sign Up</h1>
              </div>
            </div>
          </div>

          <div className="row">
            <div className="col-lg-5 m-auto">
              <div className="login-form">
                <h3>Create Your Account</h3>
                <p>Create an account today</p>

                <form onSubmit={handleSubmit}>

                  <div className="single-input">
                    <label>Name</label>
                    <input
                      type="text"
                      placeholder="Your name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>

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
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                    />
                  </div>

                  <div className="button mt-30">
                    <button type="submit" className="theme-btn1" disabled={loading}>
                      {loading ? "Creating..." : "Create Account"}
                    </button>
                  </div>

                  {msg && <p className={`inline-msg ${msgType}`}>{msg}</p>}

                </form>

              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  )
}
