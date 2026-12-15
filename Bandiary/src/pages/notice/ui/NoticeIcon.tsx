import close from '@/shared/assets/images/close.svg'
import edit from '@/shared/assets/images/edit.svg'
import announcement from '@/shared/assets/images/notice-announcement.svg'
import memo from '@/shared/assets/images/notice-memo.svg'
import picture from '@/shared/assets/images/picture.svg'
import pin from '@/shared/assets/images/pin.svg'
import search from '@/shared/assets/images/search.svg'
import trash from '@/shared/assets/images/trash.svg'
import styles from './NoticeIcon.module.css'

const icons = { add: close, close, edit, picture, pin, search, trash, 공지: announcement, 메모: memo }

type Props = {
  name: keyof typeof icons
  size?: number
}

export default function NoticeIcon({ name, size = 18 }: Props) {
  return (
    <span
      aria-hidden="true"
      className={styles.icon}
      style={{
        width: size,
        height: size,
        maskImage: `url("${icons[name]}")`,
        transform: name === 'add' ? 'rotate(45deg)' : undefined,
      }}
    />
  )
}
