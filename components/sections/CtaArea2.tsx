"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function CtaArea2() {
	const router = useRouter()
	const [email, setEmail] = useState("")
	const [loading, setLoading] = useState(false)
	const [msg, setMsg] = useState("")

	const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
		e.preventDefault()
		setLoading(true)
		setMsg("")

		try {
			const res = await fetch("/api/auth/check-email", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ email }),
			})
			const json = await res.json()

			if (!res.ok || !json?.success) {
				setMsg(json?.error || "Please enter a valid email.")
				return
			}

			const target = json?.data?.exists ? "/login" : "/sigup"
			router.push(`${target}?email=${encodeURIComponent(email)}`)
		} catch {
			setMsg("Something went wrong. Please try again.")
		} finally {
			setLoading(false)
		}
	}

	return (
		<>
			<div className="cta2 bg-cover _relative" style={{ backgroundImage: 'url(/assets/img/bg/cta2-bg.jpg)' }}>
				<div className="container">
					<div className="row">
						<div className="col-lg-6">
							<div className="cta2-form-area">
								<div className="heading2-w">
									<h2>Join Our Vexon Community</h2>
									<p className="mt-16">
										Hi, I am ! Passionate uncovering unique insights and sharing meaningful stories, I am here to bring fresh perspectives.
									</p>
									<div className="form-area">
										<form onSubmit={handleSubmit}>
											<input
												type="email"
												placeholder="Enter Your Email"
												value={email}
												onChange={(e) => setEmail(e.target.value)}
												required
											/>
											<div className="button">
												<button className="theme-btn2" type="submit" disabled={loading}>
													{loading ? "Checking..." : "Subscribe Now"}
												</button>
											</div>
										</form>
										{msg ? <p className="inline-msg mt-2">{msg}</p> : null}
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
				<img src="/assets/img/shapes/cta2-shape.png" alt="vexon" className="shape" />
			</div>
		</>
	)
}

