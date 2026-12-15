type Props = {
  value: string
  short?: boolean
}

export default function NoticeDate({ value, short }: Props) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return <span>-</span>

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return (
    <time dateTime={value} aria-label={`${year}년 ${month}월 ${day}일`}>
      {short ? `${month}.${day}` : `${year}.${month}.${day}`}
    </time>
  )
}
