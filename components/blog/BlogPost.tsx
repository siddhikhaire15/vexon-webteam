'use client'

import React, { useEffect, useState } from "react"
import { useSearchParams } from "next/navigation";
import BlogCard1 from "./BlogCard1"
import BlogCard2 from "./BlogCard2"
import BlogCard3 from "./BlogCard3"
import BlogCard4 from "./BlogCard4"
import Pagination from "./Pagination"

interface BlogItem {
  id: number
  title: string
  img?: string
  category?: string
  author?: string
  date?: string
}

interface BlogPostProps {
  style?: number
  showPagination?: boolean
  desc?: boolean
  col?: string
  showItem?: number
  video?: boolean
  formatIcon?: boolean
  latest?: boolean
  showStart?: number
  showEnd?: number
}

export default function BlogPost({
  style,
  showPagination,
  desc,
  col,
  showItem,
  video,
  formatIcon,
  latest,
  showStart = 0,
  showEnd = 100
}: BlogPostProps) {

  const searchParams = useSearchParams();
  const q = String(searchParams.get("q") || "").trim();
  const [blogs, setBlogs] = useState<BlogItem[]>([])
  const [currentPage, setCurrentPage] = useState(1)
  const [pagination, setPagination] = useState<number[]>([])
  const [limit] = useState(showItem || 6)

  useEffect(() => {
    const url = `/api/blogs?limit=100${q ? `&q=${encodeURIComponent(q)}` : ""}`;
    fetch(url, { cache: "no-store" })
      .then(res => res.json())
      .then(json => {
        // Support both legacy array response and wrapped { success, data }
        if (Array.isArray(json)) {
          setBlogs(json as BlogItem[])
        } else if (json?.data?.items) {
          setBlogs(json.data.items as BlogItem[])
        } else if (json?.data) {
          setBlogs(json.data as BlogItem[])
        }
      })
      .catch(err => console.error(err))
  }, [q])

  useEffect(() => {
    setCurrentPage(1);
  }, [q]);

  const sliced = blogs.slice(showStart, showEnd)

  const pages = Math.ceil(sliced.length / limit) || 1

  useEffect(() => {
    const arr = new Array(pages).fill(null).map((_, idx) => idx + 1)
    setPagination(arr)
  }, [pages])

  const startIndex = (currentPage - 1) * limit
  const endIndex = startIndex + limit
  const visibleBlogs = sliced.slice(startIndex, endIndex)

  const next = () => {
    setCurrentPage((page) => Math.min(page + 1, pages))
  }

  const prev = () => {
    setCurrentPage((page) => Math.max(page - 1, 1))
  }

  const handleActive = (item: number) => {
    setCurrentPage(item)
  }

  return (
    <>
      {visibleBlogs.length === 0 && <h3>No Blogs Found</h3>}

      {visibleBlogs.map((item) => (
        <React.Fragment key={item.id}>
          {!style && <BlogCard1 item={item} desc={desc} col={col} />}
          {style === 1 && <BlogCard1 item={item} desc={desc} col={col} />}
          {style === 2 && <BlogCard2 item={item} desc={desc} col={col} />}
          {style === 3 && <BlogCard3 item={item} desc={desc} col={col} />}
          {style === 4 && <BlogCard4 item={item} desc={desc} col={col} />}
        </React.Fragment>
      ))}

      {showPagination && pages > 1 && (
        <>
          <div className="space60" />
          <Pagination
            getPaginationGroup={pagination}
            currentPage={currentPage}
            pages={pages}
            next={next}
            prev={prev}
            handleActive={handleActive}
          />
        </>
      )}
    </>
  )
}

