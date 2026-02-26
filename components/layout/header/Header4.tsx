import Link from 'next/link'
import AccountMenuLinks from '../AccountMenuLinks'
import AuthHomeLink from '../AuthHomeLink'

export default function Header4({ scroll, isMobileMenu, handleMobileMenu, isSearch, handleSearch }: any) {
	return (
		<>
			<header>
				<div className={`header-area header-area4 d-none d-lg-block ${scroll ? 'sticky' : ''}`} id="header">
					<div className="container">
						<div className="row">
							<div className="col-12">
								<div className="header-elements">
									<div className="site-logo">
										<AuthHomeLink>
											<img src="/assets/img/logo/white-logo.png" alt="vexon" />
										</AuthHomeLink>
									</div>
									<div className="main-menu-ex main-menu-ex1">
										<ul>
											<li>
												<AuthHomeLink />
											</li>
											<li><Link href="/blog" className="main1">Blog</Link></li>
											<li><Link href="/categories" className="main1">Categories</Link></li>
											<li>
												<Link href="/author" className="main1">Authors</Link>
											</li>
											<li className="dropdown-menu-parrent">
												<Link href="/#" className="main1">Account <i className="fa-solid fa-angle-down" /></Link>
												<ul>
													<AccountMenuLinks />
												</ul>
											</li>
										</ul>
									</div>
									<div className="header1-buttons">
										<div className="vl-search-top">
											<button className="search-open-btn"><i className="fa-regular fa-magnifying-glass" onClick={handleSearch} /></button>
										</div>
										<Link href="/author" className="theme-btn5"><span className="text">Explore Author</span><span className="arrow-all"><span className="arrow1"><i className="fa-regular fa-arrow-right" /></span><span className="arrow2"><i className="fa-regular fa-arrow-right" /></span></span></Link>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</header>

		</>
	)
}
