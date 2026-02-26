"use client"

import Layout from "@/components/layout/Layout"
import Link from "next/link"
import { useState } from "react"

export default function Forgot() {

	const [email,setEmail] = useState("")
	const [msg,setMsg] = useState("")
	const [msgType,setMsgType] = useState<"success" | "error" | "">("")
	const [loading,setLoading] = useState(false)

	const handleSubmit = async (e:any)=>{
		e.preventDefault()
		setLoading(true)
		setMsg("")
		setMsgType("")

		try{
			const res = await fetch("/api/auth/forgot",{
				method:"POST",
				headers:{"Content-Type":"application/json"},
				body: JSON.stringify({email})
			})

			const data = await res.json()

			if(res.ok && data.success){
				if(data?.data?.emailExists){
					setMsg("Email found. Reset link sent successfully.")
					setMsgType("success")
					setEmail("")
				}else{
					setMsg("Email not found in database.")
					setMsgType("error")
				}
			}else{
				setMsg(data.error || "Unable to send reset link.")
				setMsgType("error")
			}
		}catch(err){
			setMsg("Something went wrong. Please try again.")
			setMsgType("error")
		}finally{
			setLoading(false)
		}
	}

	return (
		<>

			<Layout headerStyle={1} footerStyle={1} disableEffects>
				<div className="login-page sp bg-cover bg-login-bg">
					<div className="container">
						<div className="row">
							<div className="col-lg-12">
								<div className="inner-main-heading">
									<div className="page-prog">
										<Link href="/#">Home</Link>
										<span><i className="fa-solid fa-angle-right" /></span>
										<p className="bold">Forgot Password</p>
									</div>
									<h1>Forgot Password</h1>
								</div>
							</div>
						</div>
						<div className="row">
							<div className="col-lg-5 m-auto">
								<div className="login-form">
									<div className="text-center">
										<div className="forgot-icon">
											<img src="/assets/img/icons/forgot-icon.svg" alt="vexon" />
										</div>
										<h3 className="mt-20">Forgot Your Password?</h3>
										<p>If you forgot your password, please enter your email below and we will send you a recovery link.</p>
									</div>
									<form onSubmit={handleSubmit}>
										<div className="single-input">
											<label>Email Address</label>
											<input 
												type="email" 
												placeholder="Email Address" 
												value={email}
												onChange={(e)=>setEmail(e.target.value)}
												required
											/>
										</div>
										<div className="button mt-30">
											<button type="submit" className="theme-btn1" disabled={loading}>
												{loading ? "Sending..." : "Send Recovery Link"}
											</button>
										</div>
										{msg && <p className={`inline-msg ${msgType}`}>{msg}</p>}
										<div className="text-center">
											<p className="text"><label> Remember your password </label><Link href="/login">Login</Link></p>
										</div>
									</form>
								</div>
							</div>
						</div>
					</div>
				</div>

			</Layout>
		</>
	)
}
