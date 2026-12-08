import { saveMusicsheetDraft } from '@/pages/musicsheet/model/draft'
import MusicsheetAddModal from '@/pages/musicsheet/ui/MusicsheetAddModal'
import MusicsheetFilterTabs from '@/pages/musicsheet/ui/MusicsheetFilterTabs'
import styles from '@/pages/musicsheet/ui/MusicsheetPage.module.css'
import addIcon from '@/shared/assets/images/add.svg'
import downloadIcon from '@/shared/assets/images/download.svg'
import filterIcon from '@/shared/assets/images/filter.svg'
import searchIcon from '@/shared/assets/images/search.svg'
import floatingAddButtonStyles from '@/shared/ui/FloatingAddButton.module.css'
import PdfPreview from '@/shared/ui/PdfPreview'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import { useMusicsheetPage } from '../model/useMusicsheetPage'

function MusicsheetPage() {
  const {
    previewSectionRef,
    searchInputRef,
    searchToggleRef,
    isSearchOpen,
    isFilterOpen,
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
  } = useMusicsheetPage()

  return (
    <div className={styles.page}>
      <section className={styles.libraryControls} aria-label="악보 검색과 필터">
        {isSearchOpen ? (
          <div className={styles.searchField}>
            <button
              type="button"
              className={styles.searchCollapseButton}
              onClick={handleCloseSearch}
              aria-label="악보 검색 닫기"
            >
              <img src={searchIcon} alt="" aria-hidden="true" />
            </button>
            <input
              ref={searchInputRef}
              type="search"
              value={searchKeyword}
              placeholder="곡명 또는 설명 검색"
              aria-label="곡명 또는 설명 검색"
              onChange={(event) => setSearchKeyword(event.target.value)}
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
          </div>
        ) : (
          <div className={styles.compactControls}>
            <button
              ref={searchToggleRef}
              type="button"
              className={`${styles.controlIconButton} ${searchKeyword.trim() ? styles.controlIconButtonActive : ''
                }`}
              onClick={handleToggleSearch}
              aria-label={searchKeyword.trim()
                ? `악보 검색 열기, 현재 검색어 ${searchKeyword}`
                : '악보 검색 열기'}
              aria-expanded={false}
            >
              <img src={searchIcon} alt="" aria-hidden="true" />
            </button>
            <button
              type="button"
              className={styles.activeFilterButton}
              onClick={handleToggleFilter}
              aria-expanded={isFilterOpen}
              aria-controls="musicsheet-filter-popover"
            >
              <span>{activeSessionFilter}</span>
            </button>
            <button
              type="button"
              className={`${styles.controlIconButton} ${isFilterOpen ? styles.filterButtonActive : ''
                }`}
              onClick={handleToggleFilter}
              aria-label="악보 세션 필터"
              aria-expanded={isFilterOpen}
              aria-controls="musicsheet-filter-popover"
            >
              <img src={filterIcon} className={styles.filterIcon} alt="" aria-hidden="true" />
            </button>
            {isFilterOpen && (
              <MusicsheetFilterTabs
                id="musicsheet-filter-popover"
                activeFilter={activeSessionFilter}
                counts={sessionCounts}
                onChange={handleMusicsheetFilterChange}
              />
            )}
          </div>
        )}
      </section>

      <button
        type="button"
        className={`${styles.contentAddButton} ${floatingAddButtonStyles.button}`}
        data-floating-add-button
        onClick={handleOpenMusicsheetModal}
        aria-label="PDF 악보 추가"
      >
        <img src={addIcon} alt="" aria-hidden="true" />
      </button>

      <section className={styles.librarySection}>
        <div className={styles.musicsheetList}>
          {filteredMusicsheetList.map((pdf) => (
            <article
              key={pdf.id}
              className={`${styles.musicsheetCard} ${getSessionClassName(
                pdf.session
              )} ${selectedPdf?.id === pdf.id ? styles.active : ''}`}
            >
              <div className={styles.cardContent}>
                <span className={styles.pdfThumbnail} aria-hidden="true">
                  <img
                    src={getSessionPdfIcon(pdf.session)}
                    alt=""
                    className={styles.pdfIcon}
                  />
                  <span className={styles.pdfLabel}>PDF</span>
                </span>

                <span className={styles.musicsheetInfo}>
                  <span className={styles.sessionBadge}>{pdf.session}</span>
                  <strong>{pdf.title}</strong>
                  <span className={styles.description}>{pdf.description}</span>
                </span>
              </div>

              <div className={styles.cardActions}>
                <button
                  type="button"
                  className={styles.previewButton}
                  onClick={() => handlePdfClick(pdf)}
                  aria-label={`${pdf.title} 악보 미리보기`}
                >
                  <span className={styles.previewIcon} aria-hidden="true" />
                  <span>미리보기</span>
                </button>

                {pdf.pdfUrl && (
                  <a
                    href={pdf.pdfUrl}
                    download={pdf.fileName}
                    className={styles.downloadButton}
                    aria-label={`${pdf.title} 다운로드`}
                  >
                    <img src={downloadIcon} alt="" aria-hidden="true" />
                    <span>다운로드</span>
                  </a>
                )}

                {isAdmin && (
                  <button
                    type="button"
                    className={styles.deleteButton}
                    onClick={(event) =>
                      handleOpenMusicsheetDeleteModal(event, pdf)
                    }
                    aria-label={`${pdf.title} 삭제`}
                  >
                    <span className={styles.deleteIcon} aria-hidden="true" />
                    <span>삭제</span>
                  </button>
                )}
              </div>
            </article>
          ))}

          {filteredMusicsheetList.length === 0 && (
            <div className={styles.emptyState}>
              {searchKeyword.trim()
                ? '검색 조건에 맞는 PDF 악보가 없습니다.'
                : activeSessionFilter === '전체'
                  ? '등록된 PDF 악보가 없습니다.'
                  : `${activeSessionFilter} 세션의 PDF 악보가 없습니다.`}
            </div>
          )}
        </div>
      </section>

      {selectedPdf && (
        <section
          ref={previewSectionRef}
          className={styles.previewSection}
          aria-label="선택한 악보 미리보기"
        >
          <PdfPreview pdf={selectedPdf} />
        </section>
      )}

      {isMusicsheetModalOpen && (
        <MusicsheetAddModal
          currentStep={musicsheetStep}
          onStepChange={setMusicsheetStep}
          onOpenConverter={() => saveMusicsheetDraft(userId, musicsheetForm, musicsheetStep)}
          musicsheetForm={musicsheetForm}
          musicsheetFileName={musicsheetFileName}
          errorMessage={errorMessage}
          onClose={handleCloseMusicsheetModal}
          onSubmit={handleAddMusicsheet}
          onSessionChange={handleMusicsheetSessionChange}
          onInputChange={handleMusicsheetInputChange}
          onFileChange={handleMusicsheetFileChange}
        />
      )}

      {deleteMusicsheetTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message={`${deleteMusicsheetTarget.title} 악보를 삭제하시겠습니까?`}
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseMusicsheetDeleteModal}
          onConfirm={handleDeleteMusicsheet}
        />
      )}

      {resultModal.isOpen && (
        <PlaceResultModal
          type={resultModal.type}
          title={resultModal.title}
          message={resultModal.message}
          onClose={handleCloseResultModal}
        />
      )}
    </div>
  )
}

export default MusicsheetPage
