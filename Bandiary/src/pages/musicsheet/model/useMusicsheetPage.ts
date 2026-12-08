import { getLoginUserId } from '@/entities/session'
import { clearMusicsheetDraft, readMusicsheetDraft, saveMusicsheetDraft } from '@/pages/musicsheet/model/draft'
import styles from '@/pages/musicsheet/ui/MusicsheetPage.module.css'
import type { MusicsheetRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import bassPdfIcon from '@/shared/assets/images/PdfIcon-bass.svg'
import drumPdfIcon from '@/shared/assets/images/PdfIcon-drum.svg'
import guitarPdfIcon from '@/shared/assets/images/PdfIcon-guitar.svg'
import keyboardPdfIcon from '@/shared/assets/images/PdfIcon-keyboard.svg'
import vocalPdfIcon from '@/shared/assets/images/PdfIcon-vocal.svg'
import { errorDetails } from '@/shared/lib/error'
import type { ResultModalState } from '@/shared/ui/types'
import useToast from '@/shared/ui/useToast'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchMusicsheetList } from '../api/queries'

const initialMusicsheetForm = {
  session: 'Vocal',
  title: '',
  description: '',
}

const getSessionClassName = (session: string) => {
  if (session === 'Vocal') return styles.vocal
  if (session === 'Guitar') return styles.guitar
  if (session === 'Bass') return styles.bass
  if (session === 'Keyboard') return styles.keyboard
  if (session === 'Drum') return styles.drum

  return styles.defaultSession
}

const sessionPdfIcons: Record<string, string> = {
  Vocal: vocalPdfIcon,
  Guitar: guitarPdfIcon,
  Bass: bassPdfIcon,
  Keyboard: keyboardPdfIcon,
  Drum: drumPdfIcon,
}

const getSessionPdfIcon = (session: string) => {
  return sessionPdfIcons[session] || guitarPdfIcon
}
export function useMusicsheetPage() {

  const { showToast } = useToast()
  const previewSectionRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const searchToggleRef = useRef<HTMLButtonElement | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [musicsheetList, setMusicsheetList] = useState<MusicsheetRow[]>([])
  const [selectedPdf, setSelectedPdf] = useState<MusicsheetRow | null>(null)
  const [searchKeyword, setSearchKeyword] = useState('')

  // 세션 필터 상태값
  const [activeSessionFilter, setActiveSessionFilter] = useState('전체')

  const [restoredDraft] = useState(() => readMusicsheetDraft(getLoginUserId()))
  const [isMusicsheetModalOpen, setIsMusicsheetModalOpen] = useState(Boolean(restoredDraft))
  const [musicsheetForm, setMusicsheetForm] = useState(restoredDraft?.form || initialMusicsheetForm)
  const [musicsheetStep, setMusicsheetStep] = useState(restoredDraft?.step || 1)
  const [musicsheetFile, setMusicsheetFile] = useState<File | null>(null)
  const [musicsheetFileName, setMusicsheetFileName] =
    useState('선택된 파일 없음')
  const [errorMessage, setErrorMessage] = useState('')

  // 삭제 대상 악보 상태값
  const [deleteMusicsheetTarget, setDeleteMusicsheetTarget] = useState<MusicsheetRow | null>(null)

  const [resultModal, setResultModal] = useState<ResultModalState>({
    isOpen: false,
    type: '',
    title: '',
    message: '',
  })

  const userId = getLoginUserId()

  useEffect(() => {
    if (isMusicsheetModalOpen) {
      saveMusicsheetDraft(userId, musicsheetForm, musicsheetStep)
    } else {
      clearMusicsheetDraft(userId)
    }
  }, [userId, isMusicsheetModalOpen, musicsheetForm, musicsheetStep])

  // 관리자 여부 확인
  const isAdmin = userId === 'admin'

  const sessionCounts = useMemo(() => {
    return musicsheetList.reduce<Record<string, number>>(
      (counts, musicsheet) => {
        counts.전체 += 1

        if (counts[musicsheet.session] !== undefined) {
          counts[musicsheet.session] += 1
        }

        return counts
      },
      {
        전체: 0,
        Vocal: 0,
        Guitar: 0,
        Bass: 0,
        Keyboard: 0,
        Drum: 0,
      }
    )
  }, [musicsheetList])

  // 세션과 검색어를 함께 적용한 악보 목록
  const filteredMusicsheetList = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLocaleLowerCase()

    return musicsheetList.filter((musicsheet) => {
      const matchesSession =
        activeSessionFilter === '전체' ||
        musicsheet.session === activeSessionFilter

      const searchableText = [
        musicsheet.title,
        musicsheet.description,
        musicsheet.fileName,
      ]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()

      const matchesKeyword =
        !normalizedKeyword || searchableText.includes(normalizedKeyword)

      return matchesSession && matchesKeyword
    })
  }, [activeSessionFilter, musicsheetList, searchKeyword])

  const getMusicsheetList = useCallback(async () => {
    if (!userId) {
      setMusicsheetList([])
      return
    }

    const { data, error } = await fetchMusicsheetList(userId, isAdmin)

    if (error) {
      console.error(error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '조회 실패',
        message: '악보 목록을 불러오지 못했습니다.',
      })

      return
    }

    setMusicsheetList(data || [])
  }, [isAdmin, userId])

  useEffect(() => {
    // Supabase의 초기 악보 목록을 페이지 진입 시 한 번만 조회합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    getMusicsheetList()
  }, [getMusicsheetList])

  const handlePdfClick = (pdf: MusicsheetRow) => {
    if (selectedPdf?.id === pdf.id) {
      previewSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
      return
    }

    setSelectedPdf(pdf)
  }

  useEffect(() => {
    if (!selectedPdf) return undefined

    const frameId = window.requestAnimationFrame(() => {
      previewSectionRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [selectedPdf])

  useEffect(() => {
    if (isSearchOpen) searchInputRef.current?.focus()
  }, [isSearchOpen])

  const handleToggleSearch = () => {
    setIsFilterOpen(false)
    setIsSearchOpen((prev) => !prev)
  }

  const handleCloseSearch = () => {
    setIsSearchOpen(false)
    window.requestAnimationFrame(() => searchToggleRef.current?.focus())
  }

  const handleToggleFilter = () => {
    setIsSearchOpen(false)
    setIsFilterOpen((prev) => !prev)
  }

  const handleMusicsheetFilterChange = (filterValue: string) => {
    setActiveSessionFilter(filterValue)
    setIsFilterOpen(false)
    setSelectedPdf(null)
  }

  const handleOpenMusicsheetModal = () => {
    setMusicsheetStep(1)
    setMusicsheetForm(initialMusicsheetForm)
    setMusicsheetFile(null)
    setMusicsheetFileName('선택된 파일 없음')
    setErrorMessage('')
    setIsMusicsheetModalOpen(true)
  }

  const handleCloseMusicsheetModal = () => {
    clearMusicsheetDraft(userId)
    setMusicsheetStep(1)
    setIsMusicsheetModalOpen(false)
    setMusicsheetForm(initialMusicsheetForm)
    setMusicsheetFile(null)
    setMusicsheetFileName('선택된 파일 없음')
    setErrorMessage('')
  }

  const handleCloseResultModal = () => {
    setResultModal({
      isOpen: false,
      type: '',
      title: '',
      message: '',
    })
  }

  const handleMusicsheetSessionChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const { value } = event.target

    setMusicsheetForm((prev) => ({
      ...prev,
      session: value,
    }))

    setErrorMessage('')
  }

  const handleMusicsheetInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target

    setMusicsheetForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    setErrorMessage('')
  }

  const isPdfFile = (file: File) => {
    const fileName = file.name?.toLowerCase() || ''
    const fileType = file.type || ''

    return fileType === 'application/pdf' || fileName.endsWith('.pdf')
  }

  const createSafeId = () => {
    if (window.crypto?.randomUUID) {
      return window.crypto.randomUUID()
    }

    return `${Date.now()}_${Math.random().toString(36).slice(2)}`
  }

  const handleMusicsheetFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      setMusicsheetFile(null)
      setMusicsheetFileName('선택된 파일 없음')
      return
    }

    if (!isPdfFile(file)) {
      setErrorMessage('PDF 파일만 업로드할 수 있습니다.')
      setMusicsheetFile(null)
      setMusicsheetFileName('선택된 파일 없음')
      event.target.value = ''
      return
    }

    setMusicsheetFile(file)
    setMusicsheetFileName(file.name || '선택한 PDF 파일')
    setErrorMessage('')
  }

  const uploadMusicsheetFile = async (file: File) => {
    if (!file) return null

    const safeUserId = String(userId || 'guest').replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    )

    const fileName = `${Date.now()}_${createSafeId()}.pdf`
    const filePath = `${safeUserId}/${fileName}`

    const { error: uploadError } = await supabase.storage
      .from('musicsheet-files')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: 'application/pdf',
      })

    if (uploadError) {
      throw uploadError
    }

    const { data } = supabase.storage
      .from('musicsheet-files')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  // Storage public URL에서 bucket 내부 path만 추출
  const getStorageFilePathFromUrl = (bucketName: string, fileUrl: string) => {
    if (!fileUrl) return ''

    const marker = `/storage/v1/object/public/${bucketName}/`
    const markerIndex = fileUrl.indexOf(marker)

    if (markerIndex === -1) return ''

    return decodeURIComponent(fileUrl.slice(markerIndex + marker.length))
  }

  // Storage public URL을 기준으로 PDF 파일 삭제
  const deleteStorageFileByUrl = async (bucketName: string, fileUrl: string) => {
    const filePath = getStorageFilePathFromUrl(bucketName, fileUrl)

    if (!filePath) return

    const { error } = await supabase.storage
      .from(bucketName)
      .remove([filePath])

    if (error) {
      throw error
    }
  }

  const validateMusicsheetForm = () => {
    if (!musicsheetForm.session.trim()) {
      return '세션을 선택해주세요.'
    }

    if (!musicsheetForm.title.trim()) {
      return '제목을 입력해주세요.'
    }

    if (!musicsheetForm.description.trim()) {
      return '설명을 입력해주세요.'
    }

    if (!musicsheetFile) {
      return 'PDF 파일을 첨부해주세요.'
    }

    return ''
  }

  const handleAddMusicsheet = async () => {
    const validationMessage = validateMusicsheetForm()

    if (validationMessage || !musicsheetFile) {
      setErrorMessage(validationMessage)
      return
    }

    if (!userId) {
      setErrorMessage('로그인 사용자 정보를 찾을 수 없습니다.')
      return
    }

    try {
      const pdfUrl = await uploadMusicsheetFile(musicsheetFile)

      const payload = {
        session: musicsheetForm.session,
        title: musicsheetForm.title.trim(),
        description: musicsheetForm.description.trim(),
        fileName: musicsheetFile.name,
        pdfUrl,
        user_id: userId,
      }

      const { error } = await supabase.from('musicsheet').insert([payload])

      if (error) {
        throw error
      }

      await getMusicsheetList()
      handleCloseMusicsheetModal()

      showToast('악보가 등록되었습니다.')
    } catch (caught) {
      const error = errorDetails(caught)
      console.error('악보 등록 실패:', {
        message: error.message,
        name: error.name,
        statusCode: error.statusCode,
        error,
        fileName: musicsheetFile?.name,
        fileType: musicsheetFile?.type,
        fileSize: musicsheetFile?.size,
      })

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '등록 실패',
        message:
          '악보 등록 중 오류가 발생했습니다. PDF 파일, 네트워크 상태 또는 Supabase 설정을 확인해주세요.',
      })
    }
  }

  // 악보 삭제 확인 모달 열기
  const handleOpenMusicsheetDeleteModal = (event: React.MouseEvent<HTMLElement>, pdf: MusicsheetRow) => {
    event.stopPropagation()

    if (!isAdmin) {
      return
    }

    setDeleteMusicsheetTarget(pdf)
  }

  // 악보 삭제 확인 모달 닫기
  const handleCloseMusicsheetDeleteModal = () => {
    setDeleteMusicsheetTarget(null)
  }

  // 악보 삭제 API 호출
  const handleDeleteMusicsheet = async () => {
    if (!deleteMusicsheetTarget) return

    if (!isAdmin) {
      setDeleteMusicsheetTarget(null)
      return
    }

    try {
      if (deleteMusicsheetTarget.pdfUrl) {
        await deleteStorageFileByUrl(
          'musicsheet-files',
          deleteMusicsheetTarget.pdfUrl
        )
      }

      const { error } = await supabase
        .from('musicsheet')
        .delete()
        .eq('id', deleteMusicsheetTarget.id)

      if (error) {
        throw error
      }

      await getMusicsheetList()

      if (selectedPdf?.id === deleteMusicsheetTarget.id) {
        setSelectedPdf(null)
      }

      showToast('악보가 삭제되었습니다.')

      setDeleteMusicsheetTarget(null)
    } catch (caught) {
      const error = errorDetails(caught)
      console.error('악보 삭제 실패:', error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '삭제 실패',
        message:
          '악보 삭제 중 오류가 발생했습니다. Supabase 또는 Storage 설정을 확인해주세요.',
      })

      setDeleteMusicsheetTarget(null)
    }
  }
  return {
    previewSectionRef,
    searchInputRef,
    searchToggleRef,
    isSearchOpen,
    isFilterOpen,
    musicsheetList,
    selectedPdf,
    searchKeyword,
    setSearchKeyword,
    activeSessionFilter,
    isMusicsheetModalOpen,
    musicsheetForm,
    musicsheetStep,
    setMusicsheetStep,
    musicsheetFileName,
    errorMessage,
    deleteMusicsheetTarget,
    resultModal,
    userId,
    isAdmin,
    sessionCounts,
    filteredMusicsheetList,
    handlePdfClick,
    handleToggleSearch,
    handleCloseSearch,
    handleToggleFilter,
    handleMusicsheetFilterChange,
    handleOpenMusicsheetModal,
    handleCloseMusicsheetModal,
    handleCloseResultModal,
    handleMusicsheetSessionChange,
    handleMusicsheetInputChange,
    handleMusicsheetFileChange,
    handleAddMusicsheet,
    handleOpenMusicsheetDeleteModal,
    handleCloseMusicsheetDeleteModal,
    handleDeleteMusicsheet,
    getSessionClassName,
    getSessionPdfIcon,
  }
}
