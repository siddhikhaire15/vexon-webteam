'use client'
import Link from 'next/link'
import { useState } from 'react'
import AccountMenuLinks from './AccountMenuLinks'
import AuthHomeLink from './AuthHomeLink'

export default function MobileMenu({ isMobileMenu, handleMobileMenu }: any) {
	const [isAccordion, setIsAccordion] = useState(1)

	const handleAccordion = (key: any) => {
		setIsAccordion(prevState => prevState === key ? null : key)
	}
	return (
		<>
			<div className="mobile-header mobile-header-main d-block d-lg-none">
				<div className="container-fluid">
					<div className="col-12">
						<div className="mobile-header-elements">
							<div className="mobile-logo">
								<AuthHomeLink><img src="/assets/img/logo/header-logo1.png" alt="vexon" /></AuthHomeLink>
							</div>
							<div className="mobile-nav-icon" onClick={handleMobileMenu}>
								<i className="fa-duotone fa-bars-staggered" />
							</div>
						</div>
					</div>
				</div>
			</div>
			<div className={`mobile-sidebar d-block d-lg-none ${isMobileMenu ? 'mobile-menu-active' : ''}`}>
				<div className="logo-m">
					<AuthHomeLink><img src="/assets/img/logo/header-logo1.png" alt="vexon" /></AuthHomeLink>
				</div>
				<div className="menu-close" onClick={handleMobileMenu}>
					<i className="fa-solid fa-xmark" />
				</div>
				<div className="mobile-nav">
					<ul>
						<li><AuthHomeLink /></li>
						<li><Link href="/blog">Blog</Link></li>
						<li><Link href="/categories">Categories</Link></li>
						<li><Link href="/author">Authors</Link></li>
						<li className="has-dropdown has-dropdown1">
							<span className={`submenu-button ${isAccordion == 5 ? 'submenu-opened' : ''}`} onClick={() => handleAccordion(5)}><em /></span>
							<Link href="/login" className="main">Account</Link>
							<ul className="sub-menu" style={{ display: `${isAccordion == 5 ? "block" : "none"}` }}>
								<AccountMenuLinks />
							</ul>
						</li>
					</ul>
					<div className="mobile-button">
						<Link className="theme-btn1" href="/author">Explore Author <i className="fa-solid fa-arrow-right" /></Link>
					</div>
					<div className="footer-contact-area1 md:pl-0 pl-20 sm:pl-0 mt-30">
						<h3 className="text-24 leading-26 font-semibold title1 pb-10">Get in touch</h3>
						<div className="contact-box d-flex">
							<div className="icon">
								<img src="/assets/img/icons/footer1-icon1.svg" alt="vexon" />
							</div>
							<div className="text">
								<Link href="/mailto:contact@vexon.com">contact@vexon.com</Link>
							</div>
						</div>
						<div className="contact-box d-flex">
							<div className="icon">
								<img src="/assets/img/icons/footer1-icon2.svg" alt="vexon" />
							</div>
							<div className="text">
								<Link href="/#">123 Innovation Drive,<br />
									Tech City, ST 12345, USA</Link>
							</div>
						</div>
						<div className="contact-box d-flex">
							<div className="icon">
								<img src="/assets/img/icons/footer1-icon3.svg" alt="vexon" />
							</div>
							<div className="text">
								<Link href="/tel:123-456-7890">123-456-7890</Link>
							</div>
						</div>
					</div>
					<div className="contact-infos">
						<h3>Our Social Network</h3>
						<ul className="social-icon">
							<li>
								<Link href="/#"><i className="fa-brands fa-linkedin-in" /></Link>
							</li>
							<li>
								<Link href="/#"><i className="fa-brands fa-x-twitter" /></Link>
							</li>
							<li>
								<Link href="/#"><i className="fa-brands fa-youtube" /></Link>
							</li>
							<li>
								<Link href="/#"><i className="fa-brands fa-instagram" /></Link>
							</li>
						</ul>
					</div>
				</div>
			</div>
		</>
	)
}
