import { getLoginUserId } from '@/entities/session'
import type { NoticeRow } from '@/shared/api/database.types'
import noticeIcon from '@/shared/assets/images/notice-announcement.svg'
import memoIcon from '@/shared/assets/images/notice-memo.svg'
import { errorDetails } from '@/shared/lib/error'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchNoticeList } from '../api/queries'

export function useNoticePage() {

  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const searchToggleRef = useRef<HTMLButtonElement | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)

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

  // 검색 버튼으로 적용된 제목 검색어
  const [searchKeyword, setSearchKeyword] = useState('')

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
      searchKeyword.trim().toLocaleLowerCase()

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

  // 공지, 메모 아이콘 판별
  const getNoticeTypeIcon = (type: string) => {
    if (type === '공지') {
      return noticeIcon
    }

    if (type === '메모') {
      return memoIcon
    }

    return noticeIcon
  }

  // 날짜 표시
  const formatDate = (createdAt: string) => {
    if (!createdAt) {
      return '-'
    }

    const date = new Date(createdAt)

    if (Number.isNaN(date.getTime())) {
      return '-'
    }

    return new Intl.DateTimeFormat(
      'ko-KR',
      {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }
    ).format(date)
  }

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

  // 제목 검색 실행
  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault()

    setSearchKeyword(
      searchInput.trim()
    )
  }

  // 공지 및 메모 유형 필터 변경
  const handleNoticeFilterChange = (filterValue: string) => {
    setSelectedType(filterValue)
    setIsFilterOpen(false)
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

  // 공지 등록 / 삭제 후 notice 테이블 다시 조회
  const handleNoticeChanged = async () => {
    await fetchNotices()
  }

  // 공지 수정 후 notice 테이블 다시 조회
  const handleNoticeUpdated = async () => {
    await fetchNotices()
  }
  return {
    searchInputRef,
    searchToggleRef,
    isSearchOpen,
    isFilterOpen,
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
    setSearchKeyword,
    fetchNotices,
    importantNotices,
    noticeCounts,
    filteredNormalNotices,
    groupedNotices,
    getNoticeTypeIcon,
    formatDate,
    handleToggleSearch,
    handleCloseSearch,
    handleToggleFilter,
    handleSearch,
    handleNoticeFilterChange,
    openDetailModal,
    closeDetailModal,
    openEditModal,
    cancelEditModal,
    handleNoticeChanged,
    handleNoticeUpdated,
  }
}
