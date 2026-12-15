import { getLoginUserId } from '@/entities/session'
import type { NoticeRow } from '@/shared/api/database.types'
import { errorDetails } from '@/shared/lib/error'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchNoticeList } from '../api/queries'

export function useNoticePage() {
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const searchToggleRef = useRef<HTMLButtonElement | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)

  // 유저 데이터 호출
  const userId = getLoginUserId()

  // 관리자 여부 확인
  const isAdmin = userId === 'admin'

  // 공지사항 전체 데이터
  const [notices, setNotices] = useState<NoticeRow[]>([])

  // 데이터 조회 상태
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')

  // 등록 Modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  // 상세 Modal
  const [selectedNotice, setSelectedNotice] = useState<NoticeRow | null>(null)

  // 수정 Modal
  const [editingNotice, setEditingNotice] = useState<NoticeRow | null>(null)

  // 공지 및 메모 유형 필터
  const [selectedType, setSelectedType] = useState('전체')

  // 제목 검색 입력값
  const [searchInput, setSearchInput] = useState('')

  const searchKeyword = searchInput.trim()

  // notice 테이블 전체 조회 -> created_at 최신순으로 조회
  const fetchNotices = useCallback(async () => {
    try {
      setLoading(true)
      setErrorMessage('')

      if (!userId) {
        setNotices([])
        setErrorMessage(
          '로그인 사용자 정보를 찾을 수 없습니다.'
        )
        return
      }

      const { data, error } = await fetchNoticeList(userId, isAdmin)

      if (error) {
        throw error
      }

      setNotices(data ?? [])
    } catch (caught) {
      const error = errorDetails(caught)
      console.error('공지사항 조회 실패:', error)

      setErrorMessage(
        '공지사항을 불러오는 중 문제가 발생했습니다.'
      )
    } finally {
      setLoading(false)
    }
  }, [isAdmin, userId])

  // notice 테이블 api 호출
  useEffect(() => {
    // Supabase의 초기 공지 목록을 페이지 진입 시 한 번만 조회합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchNotices()
  }, [fetchNotices])

  // 중요 공지 important === true 인 데이터만 출력
  const importantNotices = useMemo(() => {
    return notices.filter(
      (notice) => notice.important === true
    )
  }, [notices])

  // 일반 공지 important === false 인 데이터 출력
  const normalNotices = useMemo(() => {
    return notices.filter(
      (notice) => !notice.important
    )
  }, [notices])

  // 공지 및 메모 유형별 개수
  const noticeCounts = useMemo(() => {
    return normalNotices.reduce<Record<string, number>>(
      (counts, notice) => {
        counts.전체 += 1

        if (counts[notice.type] !== undefined) {
          counts[notice.type] += 1
        }

        return counts
      },
      {
        전체: 0,
        공지: 0,
        메모: 0,
      }
    )
  }, [normalNotices])

  // 전체 목록 유형 및 제목 검색 조건 적용
  const filteredNormalNotices = useMemo(() => {
    const normalizedKeyword =
      searchKeyword.toLocaleLowerCase()

    return normalNotices.filter((notice) => {
      const matchesType =
        selectedType === '전체' ||
        notice.type === selectedType

      const normalizedTitle =
        (notice.title ?? '')
          .toLocaleLowerCase()

      const matchesTitle =
        !normalizedKeyword ||
        normalizedTitle.includes(normalizedKeyword)

      return matchesType && matchesTitle
    })
  }, [normalNotices, selectedType, searchKeyword])

  // 일반 공지사항 월별 그룹화
  const groupedNotices = useMemo(() => {
    return filteredNormalNotices.reduce<Record<string, NoticeRow[]>>(
      (groups, notice) => {
        const date = new Date(notice.created_at)

        const key = Number.isNaN(date.getTime())
          ? '기타'
          : `${date.getFullYear()}년 ${date.getMonth() + 1}월`

        if (!groups[key]) {
          groups[key] = []
        }

        groups[key].push(notice)

        return groups
      },
      {}
    )
  }, [filteredNormalNotices])

  useEffect(() => {
    if (!isSearchOpen) return

    const input = searchInputRef.current
    input?.focus({ preventScroll: true })
    input?.scrollIntoView({ block: 'nearest' })
  }, [isSearchOpen])

  const handleCloseSearch = () => {
    setIsSearchOpen(false)
    searchToggleRef.current?.focus({ preventScroll: true })
  }

  // 상세 모달 열기
  const openDetailModal = (notice: NoticeRow) => {
    setSelectedNotice(notice)
  }

  // 상세 모달 닫기
  const closeDetailModal = () => {
    setSelectedNotice(null)
  }

  // 수정 모달 열기
  const openEditModal = (notice: NoticeRow) => {
    setSelectedNotice(null)
    setEditingNotice(notice)
  }

  // 수정 취소 후 상세 모달 열기
  const cancelEditModal = (notice: NoticeRow) => {
    setEditingNotice(null)
    setSelectedNotice(notice)
  }

  return {
    searchInputRef,
    searchToggleRef,
    isSearchOpen,
    userId,
    isAdmin,
    loading,
    errorMessage,
    isAddModalOpen,
    setIsAddModalOpen,
    selectedNotice,
    editingNotice,
    setEditingNotice,
    selectedType,
    searchInput,
    setSearchInput,
    searchKeyword,
    fetchNotices,
    importantNotices,
    noticeCounts,
    filteredNormalNotices,
    groupedNotices,
    setIsSearchOpen,
    setSelectedType,
    handleCloseSearch,
    openDetailModal,
    closeDetailModal,
    openEditModal,
    cancelEditModal,
  }
}
