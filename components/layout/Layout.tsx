
'use client'
import AOS from 'aos'
import 'aos/dist/aos.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'


import { useEffect, useState } from "react"
import BackToTop from '../elements/BackToTop'
import Footer1 from './footer/Footer1'
import Footer2 from './footer/Footer2'
import Header1 from "./header/Header1"
import Header2 from './header/Header2'
import Header3 from './header/Header3'
import Header4 from './header/Header4'
import MobileMenu from './MobileMenu'
import Search from './Search'

interface LayoutProps {
	headerStyle?: Number
	footerStyle?: Number
	children?: React.ReactNode
	breadcrumbTitle?: string
	disableEffects?: boolean
}


export default function Layout({ headerStyle, footerStyle, breadcrumbTitle, children, disableEffects = false }: LayoutProps) {
	const [scroll, setScroll] = useState<boolean>(false)
	// Mobile Menu
	const [isMobileMenu, setMobileMenu] = useState<boolean>(false)
	const handleMobileMenu = (): void => setMobileMenu(!isMobileMenu)
	// Search
	const [isSearch, setSearch] = useState<boolean>(false)
	const handleSearch = (): void => setSearch(!isSearch)

	useEffect(() => {
		if (disableEffects) return

		AOS.init({ once: true, duration: 700 })

		const handleScroll = (): void => {
			const next = window.scrollY > 100
			setScroll((prev) => (prev === next ? prev : next))
		}

		document.addEventListener("scroll", handleScroll, { passive: true })
		handleScroll()

		return () => {
			document.removeEventListener("scroll", handleScroll)
		}
	}, [disableEffects])

	useEffect(() => {
		if (disableEffects) return
		gsap.registerPlugin(ScrollTrigger)

		const revealContainers = document.querySelectorAll('.reveal')

		revealContainers.forEach((container) => {
			const image = container.querySelector('img')
			const tl = gsap.timeline({
				scrollTrigger: {
					trigger: container,
					toggleActions: 'play none none none',
				},
			})

			tl.set(container, { autoAlpha: 1 })
			tl.from(container, 1.5, { xPx: -100, ease: 'power2.out' })
			tl.from(image, 1.5, { xPx: 100, scale: 1.3, delay: -1.5, ease: 'power2.out' })
		})

		return () => {
			ScrollTrigger.getAll().forEach((trigger) => trigger.kill())
		}
	}, [disableEffects])
	return (
		<>
			<div id="top" />
			<Search isSearch={isSearch} handleSearch={handleSearch} />
			{!headerStyle && <Header1 scroll={scroll} isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} isSearch={isSearch} handleSearch={handleSearch} />}
			{headerStyle == 1 ? <Header1 scroll={scroll} isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} isSearch={isSearch} handleSearch={handleSearch} /> : null}
			{headerStyle == 2 ? <Header2 scroll={scroll} isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} isSearch={isSearch} handleSearch={handleSearch} /> : null}
			{headerStyle == 3 ? <Header3 scroll={scroll} isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} isSearch={isSearch} handleSearch={handleSearch} /> : null}
			{headerStyle == 4 ? <Header4 scroll={scroll} isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} isSearch={isSearch} handleSearch={handleSearch} /> : null}
			{!disableEffects ? <MobileMenu isMobileMenu={isMobileMenu} handleMobileMenu={handleMobileMenu} /> : null}



			{children}

			{!footerStyle && < Footer1 />}
			{footerStyle == 1 ? < Footer1 /> : null}
			{footerStyle == 2 ? < Footer2 /> : null}

			<BackToTop target="#top" />
		</>
	)
}
