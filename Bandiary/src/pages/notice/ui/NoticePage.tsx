import type { NoticeRow } from '@/shared/api/database.types'
import { useNoticePage } from '../model/useNoticePage'
import NoticeAddModal from './NoticeAddModal'
import NoticeDate from './NoticeDate'
import NoticeDetailModal from './NoticeDetailModal'
import NoticeFilterTabs from './NoticeFilterTabs'
import NoticeIcon from './NoticeIcon'
import styles from './NoticePage.module.css'

function NoticePage() {
  const {
    searchInputRef, searchToggleRef, isSearchOpen, setIsSearchOpen, handleCloseSearch,
    userId, isAdmin, loading, errorMessage, fetchNotices,
    isAddModalOpen, setIsAddModalOpen, selectedNotice, editingNotice, setEditingNotice,
    selectedType, setSelectedType, searchInput, setSearchInput, searchKeyword,
    importantNotices, noticeCounts, filteredNormalNotices, groupedNotices,
    openDetailModal, closeDetailModal, openEditModal, cancelEditModal,
  } = useNoticePage()

  const hasFilter = selectedType !== '전체' || Boolean(searchKeyword)

  const clearSearch = () => {
    setSearchInput('')
    const target = isSearchOpen ? searchInputRef : searchToggleRef
    target.current?.focus({ preventScroll: true })
  }

  const renderRow = (notice: NoticeRow) => (
    <button
      key={notice.id}
      type="button"
      className={styles.row}
      onClick={() => openDetailModal(notice)}
    >
      <strong>{notice.title}</strong>
      {notice.important && (
        <span className={styles.excerpt}>{notice.content.split('\n', 1)[0]}</span>
      )}
      <span className={styles.meta}>
        <span className={styles.kind}>
          <NoticeIcon name={notice.type === '메모' ? '메모' : '공지'} size={16} />
          {notice.type}
        </span>
        <span aria-hidden="true">·</span>
        <span className={styles.author}>{notice.name || '-'}</span>
        {notice.imageUrl && <NoticeIcon name="picture" size={16} />}
        <NoticeDate value={notice.created_at} short={!notice.important} />
      </span>
    </button>
  )

  return (
    <div className={styles.page} lang="ko">
      <div className={styles.heading}>
        <h1>공지와 메모</h1>
        <button type="button" className={styles.add} onClick={() => setIsAddModalOpen(true)}>
          <NoticeIcon name="add" size={20} />
          글쓰기
        </button>
      </div>

      {loading && <p className={styles.state} role="status">글을 불러오는 중입니다.</p>}
      {!loading && errorMessage && (
        <div className={styles.state} role="alert">
          {errorMessage}
          <button type="button" onClick={fetchNotices}>재시도</button>
        </div>
      )}

      {!loading && !errorMessage && (
        <>
          {importantNotices.length > 0 && (
            <section className={styles.pinned} aria-labelledby="important-title">
              <h2 id="important-title">
                <NoticeIcon name="pin" size={20} />
                중요 글 <span>{importantNotices.length}</span>
              </h2>
              {importantNotices.map(renderRow)}
            </section>
          )}

          <section aria-label="일반 글">
            <div className={styles.sticky}>
              <div className={styles.toolbar}>
                <NoticeFilterTabs
                  activeFilter={selectedType}
                  counts={noticeCounts}
                  onChange={setSelectedType}
                />
                <button
                  ref={searchToggleRef}
                  type="button"
                  className={styles.searchToggle}
                  aria-label={isSearchOpen ? '검색 닫기' : '일반 글 제목 검색'}
                  aria-expanded={isSearchOpen}
                  aria-controls={isSearchOpen ? 'notice-search' : undefined}
                  onClick={() => isSearchOpen ? handleCloseSearch() : setIsSearchOpen(true)}
                >
                  <NoticeIcon name="search" size={22} />
                </button>
              </div>

              {isSearchOpen && (
                <form
                  className={styles.search}
                  role="search"
                  id="notice-search"
                  onSubmit={(event) => event.preventDefault()}
                >
                  <NoticeIcon name="search" size={20} />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchInput}
                    placeholder="일반 글 제목 검색"
                    aria-label="일반 글 제목 검색"
                    onChange={(event) => setSearchInput(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        handleCloseSearch()
                      }
                    }}
                  />
                  {searchInput && (
                    <button type="button" aria-label="검색어 지우기" onClick={clearSearch}>
                      <NoticeIcon name="close" size={20} />
                    </button>
                  )}
                  <button type="button" onClick={handleCloseSearch}>닫기</button>
                </form>
              )}
            </div>

            {searchKeyword && !isSearchOpen && (
              <button type="button" className={styles.reset} onClick={clearSearch}>
                <span>{searchKeyword}</span> 검색 해제 <NoticeIcon name="close" />
              </button>
            )}

            <span role="status" className={styles.resultCount}>
              {hasFilter && filteredNormalNotices.length > 0 && `일반 글 ${filteredNormalNotices.length}건`}
            </span>
            {!filteredNormalNotices.length ? (
              <div className={styles.state} role="status">
                {hasFilter ? '조건에 맞는 글이 없습니다.' : '등록된 일반 글이 없습니다.'}
                {hasFilter && (
                  <button type="button" onClick={() => {
                    setSelectedType('전체')
                    clearSearch()
                  }}>
                    전체 글 보기
                  </button>
                )}
              </div>
            ) : (
              Object.entries(groupedNotices).map(([month, notices]) => (
                <section key={month} className={styles.month}>
                  <h2>{month}</h2>
                  {notices.map(renderRow)}
                </section>
              ))
            )}
          </section>
        </>
      )}

      {isAddModalOpen && (
        <NoticeAddModal
          userId={userId}
          onClose={() => setIsAddModalOpen(false)}
          onAdded={fetchNotices}
        />
      )}
      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          isAdmin={isAdmin}
          onClose={closeDetailModal}
          onDeleted={fetchNotices}
          onEdit={openEditModal}
        />
      )}
      {editingNotice && (
        <NoticeAddModal
          mode="edit"
          notice={editingNotice}
          userId={userId}
          onClose={() => setEditingNotice(null)}
          onUpdated={fetchNotices}
          onCancelEdit={cancelEditModal}
        />
      )}
    </div>
  )
}

export default NoticePage
