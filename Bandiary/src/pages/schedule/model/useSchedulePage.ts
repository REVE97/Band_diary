import type { EventClickArg } from '@fullcalendar/core'
import { getLoginUserId } from '@/entities/session'
import type { ScheduleRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import { errorDetails } from '@/shared/lib/error'
import type { ResultModalState } from '@/shared/ui/types'
import useToast from '@/shared/ui/useToast'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchScheduleList } from '../api/queries'

const getScheduleTypeColor = (type: string) => {
  if (type === '합주') return '#4dabf7'
  if (type === '공연') return '#9b5de5'
  if (type === '개인연습') return '#38b000'
  if (type === '회의') return '#ff9f1c'

  return '#6b4eff'
}

const getTimeValue = (value: string) => {
  if (!value) return ''
  return String(value).slice(0, 5)
}

const getLocalDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const createInitialScheduleForm = () => ({
  type: '합주',
  title: '',
  scheduleDate: getLocalDateKey(new Date()),
  startTime: '20:00',
  endTime: '22:00',
  location: '',
  description: '',
  color: '#6b4eff',
})

const createLocalDate = (dateValue: string) => {
  if (!dateValue) return null

  const [year, month, day] = String(dateValue).split('-').map(Number)

  if (!year || !month || !day) return null

  return new Date(year, month - 1, day)
}

const getScheduleDateParts = (dateValue: string) => {
  const date = createLocalDate(dateValue)

  if (!date) {
    return {
      month: '-',
      day: '-',
      weekday: '-',
    }
  }

  return {
    month: `${date.getMonth() + 1}월`,
    day: date.getDate(),
    weekday: new Intl.DateTimeFormat('ko-KR', {
      weekday: 'short',
    }).format(date),
  }
}

const getDDayLabel = (dateValue: string) => {
  const scheduleDate = createLocalDate(dateValue)

  if (!scheduleDate) return ''

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const difference = Math.round(
    (scheduleDate.getTime() - today.getTime()) / 86400000
  )

  if (difference === 0) return '오늘'
  if (difference > 0) return `D-${difference}`

  return `D+${Math.abs(difference)}`
}
export function useSchedulePage() {

  const { showToast } = useToast()
  const userId = getLoginUserId()
  const isAdmin = userId === 'admin'
  const [scheduleList, setScheduleList] = useState<ScheduleRow[]>([])
  const [selectedSchedule, setSelectedSchedule] = useState<ScheduleRow | null>(null)

  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false)
  const [scheduleForm, setScheduleForm] = useState(createInitialScheduleForm)
  const [errorMessage, setErrorMessage] = useState('')

  const [deleteScheduleTarget, setDeleteScheduleTarget] = useState<ScheduleRow | null>(null)

  const [resultModal, setResultModal] = useState<ResultModalState>({
    isOpen: false,
    type: '',
    title: '',
    message: '',
  })

  const getScheduleList = useCallback(async () => {
    if (!userId) {
      setScheduleList([])
      return
    }

    const { data, error } = await fetchScheduleList(userId, isAdmin)

    if (error) {
      console.error(error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '조회 실패',
        message: '일정 목록을 불러오지 못했습니다.',
      })

      return
    }

    setScheduleList(data || [])
  }, [isAdmin, userId])

  useEffect(() => {
    // Supabase의 초기 일정 목록을 페이지 진입 시 한 번만 조회합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    getScheduleList()
  }, [getScheduleList])

  const upcomingSchedules = useMemo(() => {
    const todayKey = getLocalDateKey(new Date())

    return scheduleList
      .filter((schedule) => schedule.schedule_date >= todayKey)
      .slice(0, 2)
  }, [scheduleList])

  const calendarEvents = useMemo(() => {
    return scheduleList.map((schedule) => {
      const startTime = getTimeValue(schedule.start_time)
      const endTime = getTimeValue(schedule.end_time)
      const eventColor =
        schedule.color || getScheduleTypeColor(schedule.type)

      return {
        id: String(schedule.id),
        title: schedule.title,
        start: `${schedule.schedule_date}T${startTime}`,
        end: `${schedule.schedule_date}T${endTime}`,
        backgroundColor: 'transparent',
        borderColor: 'transparent',
        textColor: '#19181f',
        extendedProps: {
          schedule,
          eventColor,
        },
      }
    })
  }, [scheduleList])

  const handleOpenScheduleModal = () => {
    setScheduleForm(createInitialScheduleForm())
    setErrorMessage('')
    setIsScheduleModalOpen(true)
  }

  const handleCloseScheduleModal = () => {
    setIsScheduleModalOpen(false)
    setScheduleForm(createInitialScheduleForm())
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

  const handleScheduleInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target

    setScheduleForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    setErrorMessage('')
  }

  const validateScheduleForm = () => {
    if (!scheduleForm.title.trim()) {
      return '일정 제목을 입력해주세요.'
    }

    if (!scheduleForm.type.trim()) {
      return '일정 타입을 선택해주세요.'
    }

    if (!scheduleForm.scheduleDate) {
      return '일정 날짜를 선택해주세요.'
    }

    if (!scheduleForm.startTime) {
      return '시작 시간을 선택해주세요.'
    }

    if (!scheduleForm.endTime) {
      return '종료 시간을 선택해주세요.'
    }

    if (scheduleForm.startTime >= scheduleForm.endTime) {
      return '종료 시간은 시작 시간보다 늦어야 합니다.'
    }

    return ''
  }

  const handleAddSchedule = async () => {
    const validationMessage = validateScheduleForm()

    if (validationMessage) {
      setErrorMessage(validationMessage)
      return
    }

    if (!userId) {
      setErrorMessage('로그인 사용자 정보를 찾을 수 없습니다.')
      return
    }

    try {
      const payload = {
        title: scheduleForm.title.trim(),
        type: scheduleForm.type,
        schedule_date: scheduleForm.scheduleDate,
        start_time: scheduleForm.startTime,
        end_time: scheduleForm.endTime,
        location: scheduleForm.location.trim() || null,
        description: scheduleForm.description.trim() || null,
        color:
          scheduleForm.color || getScheduleTypeColor(scheduleForm.type),
        user_id: userId,
      }

      const { error } = await supabase.from('schedule').insert([payload])

      if (error) {
        throw error
      }

      await getScheduleList()
      handleCloseScheduleModal()

      showToast('일정이 등록되었습니다.')
    } catch (caught) {
      const error = errorDetails(caught)
      console.error('일정 등록 실패:', error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '등록 실패',
        message:
          '일정 등록 중 오류가 발생했습니다. Supabase 설정을 확인해주세요.',
      })
    }
  }

  const handleEventClick = (info: EventClickArg) => {
    setSelectedSchedule(scheduleList.find(schedule => String(schedule.id) === info.event.id) ?? null)
  }

  const handleCloseDetailModal = () => {
    setSelectedSchedule(null)
  }

  const handleOpenDeleteModal = (schedule: ScheduleRow) => {
    setDeleteScheduleTarget(schedule)
  }

  const handleCloseDeleteModal = () => {
    setDeleteScheduleTarget(null)
  }

  const handleDeleteSchedule = async () => {
    if (!deleteScheduleTarget) return

    try {
      let deleteQuery = supabase
        .from('schedule')
        .delete()
        .eq('id', deleteScheduleTarget.id)

      if (!isAdmin) {
        deleteQuery = deleteQuery.eq('user_id', userId)
      }

      const { error } = await deleteQuery

      if (error) {
        throw error
      }

      await getScheduleList()

      if (selectedSchedule?.id === deleteScheduleTarget.id) {
        setSelectedSchedule(null)
      }

      showToast('일정이 삭제되었습니다.')

      setDeleteScheduleTarget(null)
    } catch (caught) {
      const error = errorDetails(caught)
      console.error('일정 삭제 실패:', error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '삭제 실패',
        message:
          '일정 삭제 중 오류가 발생했습니다. Supabase 설정을 확인해주세요.',
      })

      setDeleteScheduleTarget(null)
    }
  }
  return {
    scheduleList,
    selectedSchedule,
    setSelectedSchedule,
    isScheduleModalOpen,
    scheduleForm,
    errorMessage,
    deleteScheduleTarget,
    resultModal,
    upcomingSchedules,
    calendarEvents,
    handleOpenScheduleModal,
    handleCloseScheduleModal,
    handleCloseResultModal,
    handleScheduleInputChange,
    handleAddSchedule,
    handleEventClick,
    handleCloseDetailModal,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleDeleteSchedule,
    getScheduleTypeColor,
    getTimeValue,
    getScheduleDateParts,
    getDDayLabel,
  }
}
