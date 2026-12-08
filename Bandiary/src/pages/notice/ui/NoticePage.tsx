import type { NoticeRow } from '@/shared/api/database.types'
import NoticeAddModal from '@/pages/notice/ui/NoticeAddModal'
import NoticeDetailModal from '@/pages/notice/ui/NoticeDetailModal'
import NoticeFilterTabs from '@/pages/notice/ui/NoticeFilterTabs'
import styles from '@/pages/notice/ui/NoticePage.module.css'
import addIcon from '@/shared/assets/images/add.svg'
import filterIcon from '@/shared/assets/images/filter.svg'
import importantIcon from '@/shared/assets/images/notice-important.svg'
import searchIcon from '@/shared/assets/images/search.svg'
import floatingAddButtonStyles from '@/shared/ui/FloatingAddButton.module.css'
import { useNoticePage } from '../model/useNoticePage'

function NoticePage() {
  const {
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
  } = useNoticePage()

  return (
    <div className={`${styles.page} ${styles.noticePage}`}>
      {/* 로딩중 */}
      {loading && (
        <div className={styles.noticeStateBox}>
          공지사항을 불러오는 중입니다.
        </div>
      )}

      {/* 조회 오류 */}
      {!loading && errorMessage && (
        <div className={styles.noticeStateBox + " " + styles.error}>
          <p>
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={fetchNotices}
          >
            재시도
          </button>
        </div>
      )}

      {/* 조회 완료 */}
      {!loading && !errorMessage && (
        <>

          {/* 유형 및 제목 검색 */}
          <section
            className={styles.noticeControls}
            aria-label="공지 검색"
          >
            {isSearchOpen ? (
              <form className={styles.searchField} onSubmit={handleSearch}>
                <button
                  type="button"
                  className={styles.searchCollapseButton}
                  onClick={handleCloseSearch}
                  aria-label="공지 검색 닫기"
                >
                  <img src={searchIcon} alt="" aria-hidden="true" />
                </button>
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchInput}
                  placeholder="공지 제목 검색"
                  aria-label="공지 제목 검색"
                  onChange={(event) => {
                    setSearchInput(event.target.value)
                    setSearchKeyword(event.target.value)
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') handleCloseSearch()
                  }}
                />
                <button
                  type="button"
                  className={styles.searchCloseButton}
                  onClick={handleCloseSearch}
                >
                  닫기
                </button>
              </form>
            ) : (
              <div className={styles.compactControls}>
                <button
                  ref={searchToggleRef}
                  type="button"
                  className={`${styles.controlIconButton} ${searchKeyword.trim() ? styles.controlIconButtonActive : ''
                    }`}
                  onClick={handleToggleSearch}
                  aria-label={searchKeyword.trim()
                    ? `공지 검색 열기, 현재 검색어 ${searchKeyword}`
                    : '공지 검색 열기'}
                  aria-expanded={false}
                >
                  <img src={searchIcon} alt="" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className={styles.activeFilterButton}
                  onClick={handleToggleFilter}
                  aria-expanded={isFilterOpen}
                  aria-controls="notice-filter-popover"
                >
                  <span>{selectedType}</span>
                </button>
                <button
                  type="button"
                  className={`${styles.controlIconButton} ${isFilterOpen ? styles.filterButtonActive : ''
                    }`}
                  onClick={handleToggleFilter}
                  aria-label="공지 유형 필터"
                  aria-expanded={isFilterOpen}
                  aria-controls="notice-filter-popover"
                >
                  <img src={filterIcon} className={styles.filterIcon} alt="" aria-hidden="true" />
                </button>
                {isFilterOpen && (
                  <NoticeFilterTabs
                    id="notice-filter-popover"
                    activeFilter={selectedType}
                    counts={noticeCounts}
                    onChange={handleNoticeFilterChange}
                  />
                )}
              </div>
            )}
          </section>

          {/* 중요 공지 */}
          {importantNotices.length > 0 && (
            <section className={styles.noticeSection}>

              <div className={styles.noticeSectionHeader}>
                <h3>중요 공지</h3>
              </div>

              <div className={styles.noticeImportantList}>

                {importantNotices.map((notice) => (
                  <button
                    key={notice.id}
                    type="button"
                    className={styles.noticeImportantCard}
                    onClick={() =>
                      openDetailModal(notice)
                    }
                  >

                    {/* 중요 표시 */}
                    <div className={styles.noticeImportantIcon}>
                      <img
                        src={importantIcon}
                        aria-hidden="true"
                      />
                    </div>

                    <div className={styles.noticeCardContent}>
                      <div className={styles.noticeCardTitleRow}>
                        <strong>
                          {notice.title}
                        </strong>
                      </div>

                      <div className={styles.noticeCardMeta}>
                        {/* 작성자 */}
                        <span>
                          {notice.name}
                        </span>

                        {/* 작성일 */}
                        <span>
                          {formatDate(
                            notice.created_at
                          )}
                        </span>

                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 전체 목록 */}
          <section className={styles.noticeSection}>
            <div className={styles.noticeSectionHeader}>
              <h3>전체 목록</h3>
            </div>

            {/* 데이터가 없는 경우 */}
            {filteredNormalNotices.length === 0 ? (
              <div className={styles.noticeEmptyBox}>
                <strong>
                  {selectedType !== '전체' || searchKeyword
                    ? '검색 조건에 맞는 공지나 메모가 없습니다.'
                    : '등록된 공지나 메모가 없습니다.'}
                </strong>
              </div>
            ) : (

              /* 데이터가 있는 경우 */
              <div className={styles.noticeGroupList}>

                {Object.entries(
                  groupedNotices
                ).map(
                  ([month, monthNotices]) => (

                    <div
                      key={month}
                      className={styles.noticeMonthGroup}
                    >

                      {/* 월 */}
                      <p className={styles.noticeMonthTitle}>
                        {month}
                      </p>

                      <div className={styles.noticeList}>

                        {monthNotices.map(
                          (notice: NoticeRow) => (

                            <button
                              key={notice.id}
                              type="button"
                              className={styles.noticeListItem}
                              onClick={() =>
                                openDetailModal(notice)
                              }
                            >

                              {/* 유형 아이콘 */}
                              <div
                                className={styles.noticeListIcon}
                              >
                                <img
                                  src={getNoticeTypeIcon(notice.type)}
                                  aria-hidden="true"
                                />
                              </div>

                              {/* 내용 */}
                              <div className={styles.noticeListContent}>
                                <strong>
                                  {notice.title}
                                </strong>

                                <div className={styles.noticeListMeta}>
                                  {/* 작성자 */}
                                  <span>
                                    {notice.name}
                                  </span>
                                </div>
                              </div>

                              {/* 등록일 */}
                              <time>
                                {formatDate(
                                  notice.created_at
                                )}
                              </time>

                            </button>
                          )
                        )}

                      </div>
                    </div>
                  )
                )}

              </div>
            )}

          </section>
        </>
      )}

      {/* 등록 버튼 */}
      <button
        type="button"
        className={`${styles.noticeAddButton} ${floatingAddButtonStyles.button}`}
        data-floating-add-button
        aria-label="공지 또는 메모 등록"
        onClick={() =>
          setIsAddModalOpen(true)
        }
      >
        <img src={addIcon} alt="" aria-hidden="true" />
      </button>

      {/* 등록 모달 */}
      {isAddModalOpen && (
        <NoticeAddModal
          userId={userId}
          onClose={() =>
            setIsAddModalOpen(false)
          }
          onAdded={handleNoticeChanged}
        />
      )}

      {/* 상세 모달 */}
      {selectedNotice && (
        <NoticeDetailModal
          notice={selectedNotice}
          isAdmin={isAdmin}
          onClose={closeDetailModal}
          onDeleted={handleNoticeChanged}
          onEdit={openEditModal}
        />
      )}

      {/* 수정 모달 */}
      {editingNotice && (
        <NoticeAddModal
          mode="edit"
          notice={editingNotice}
          userId={userId}
          onClose={() =>
            setEditingNotice(null)
          }
          onUpdated={handleNoticeUpdated}
          onCancelEdit={cancelEditModal}
        />
      )}

    </div>
  )
}

export default NoticePage
