"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"

export default function HeroArea2() {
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
			<div className="hero2 bg-cover" style={{ backgroundImage: 'url(/assets/img/bg/hero2-bg.jpg)' }}>
				<div className="container">
					<div className="row align-items-center">
						<div className="col-lg-6">
							<div className="main-heading2">
								<h1 className="text-anime-style-3">Hi, I am SIDDHI KHAIRE</h1>
								<p className="mt-16" data-aos="fade-right" data-aos-duration={400} data-aos-delay={100}>
									Hi, I am Passionate uncovering unique insights and sharing meaningful stories, I am here to bring
									fresh perspectives.
								</p>
								<div className="form-area" data-aos="fade-right" data-aos-duration={400} data-aos-delay={300}>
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
												{loading ? "Checking..." : "Get Started"}
											</button>
										</div>
									</form>
									{msg ? <p className="inline-msg mt-2">{msg}</p> : null}
								</div>
							</div>
						</div>
						<div className="col-lg-6">
							<div className="images-all">
								<div className="image1 image-anime reveal">
									<img src="/assets/img/hero/hero2-image.png" alt="vexon" />
								</div>
								<div className="shape animate2">
									<img src="/assets/img/shapes/hero2-shape.png" alt="vexon" />
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</>
	)
}

