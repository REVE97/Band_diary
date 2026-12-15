import pdfWorker from 'pdfjs-dist/build/pdf.worker?url'
import { memo, useEffect, useRef, useState } from 'react'
import { Document, Page, pdfjs } from 'react-pdf'
import styles from './PdfPreview.module.css'

pdfjs.GlobalWorkerOptions.workerSrc = pdfWorker

type Props = { url: string | null }

function useNearViewport<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const observer = new IntersectionObserver(
      ([entry]) => setNear(entry.isIntersecting),
      { root: element.closest('[data-page-scroll-container]'), rootMargin: '160px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, near }
}

// 여러 행이 동시에 보이더라도 썸네일용 워커는 하나만 사용합니다.
let thumbnailWorker: pdfjs.PDFWorker | undefined
let activeThumbnails = 0

export const PdfThumbnail = memo(function PdfThumbnail({ url }: Props) {
  const { ref, near } = useNearViewport<HTMLSpanElement>()
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [status, setStatus] = useState<'idle' | 'ready' | 'failed'>('idle')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!near || !url || !canvas || status !== 'idle') return

    thumbnailWorker ??= new pdfjs.PDFWorker()
    const task = pdfjs.getDocument({
      url,
      worker: thumbnailWorker,
      disableAutoFetch: true,
      disableStream: true,
    })
    activeThumbnails++
    let cancelled = false
    const draw = async () => {
      const pdf = await task.promise
      const page = await pdf.getPage(1)
      if (cancelled) return

      const size = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(208 / size.width, 280 / size.height) })
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)
      await page.render({ canvas, viewport }).promise
      if (!cancelled) setStatus('ready')
    }

    draw().catch(() => {
      if (!cancelled) setStatus('failed')
    })
    return () => {
      cancelled = true
      void task.destroy().finally(() => {
        activeThumbnails--
        if (activeThumbnails === 0) {
          thumbnailWorker?.destroy()
          thumbnailWorker = undefined
        }
      })
    }
  }, [near, status, url])

  return (
    <span ref={ref} className={styles.thumbnail} aria-hidden="true">
      {status !== 'ready' && <span>PDF</span>}
      <canvas ref={canvasRef} hidden={status !== 'ready'} />
    </span>
  )
})

function PreviewPage({ number, width }: { number: number; width: number }) {
  const { ref, near } = useNearViewport<HTMLDivElement>()
  const [ratio, setRatio] = useState(1 / Math.SQRT2)

  return (
    <div
      ref={ref}
      className={styles.sheet}
      style={{ aspectRatio: ratio }}
      role="img"
      aria-label={`악보 ${number}쪽`}
    >
      {near && (
        <Page
          pageNumber={number}
          width={width}
          loading={null}
          error="이 페이지를 표시할 수 없습니다."
          onLoadSuccess={(page) => {
            const viewport = page.getViewport({ scale: 1 })
            setRatio(viewport.width / viewport.height)
          }}
          renderTextLayer={false}
          renderAnnotationLayer={false}
        />
      )}
    </div>
  )
}

function PdfPreview({ url }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [numPages, setNumPages] = useState(0)

  useEffect(() => {
    if (!container.current) return
    const observer = new ResizeObserver(([entry]) => {
      setWidth(Math.floor(entry.contentRect.width))
    })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={container} className={styles.viewer}>
      <Document
        file={url}
        onLoadSuccess={(pdf) => setNumPages(pdf.numPages)}
        noData="연결된 PDF 파일이 없습니다."
        loading={<span role="status">악보를 불러오는 중…</span>}
        error={<span role="alert">PDF를 불러오지 못했습니다.</span>}
      >
        {width > 0 && Array.from({ length: numPages }, (_, index) => (
          <PreviewPage key={index} number={index + 1} width={width} />
        ))}
      </Document>
    </div>
  )
}

export default PdfPreview
