import { saveMusicsheetDraft } from '@/pages/musicsheet/model/draft'
import MusicsheetAddModal from '@/pages/musicsheet/ui/MusicsheetAddModal'
import MusicsheetFilterTabs from '@/pages/musicsheet/ui/MusicsheetFilterTabs'
import styles from '@/pages/musicsheet/ui/MusicsheetPage.module.css'
import PdfPreview, { PdfThumbnail } from '@/shared/ui/PdfPreview'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import { useMusicsheetPage } from '../model/useMusicsheetPage'

function MusicsheetPage() {
  const {
    previewSectionRef,
    searchInputRef,
    selectedRowRef,
    isLoading,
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
    handleReturnToList,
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
  } = useMusicsheetPage()

  const clearSearch = () => {
    setSearchKeyword('')
    searchInputRef.current?.focus()
  }

  const hasSearch = Boolean(searchKeyword.trim())
  const hasFilter = activeSessionFilter !== '전체'

  return (
    <div className={styles.page}>
      <div className={styles.heading}>
        <h1>
          MUSICSHEET
          <span aria-live="polite" aria-atomic="true">
            {!isLoading && <>{filteredMusicsheetList.length}<span className={styles.srOnly}>개</span></>}
          </span>
        </h1>
        <button type="button" className={styles.addButton} onClick={handleOpenMusicsheetModal}>
          <span className={styles.plus} aria-hidden="true" />
          악보 추가
        </button>
      </div>

      <section className={styles.controls} aria-label="악보 검색과 필터">
        <div className={styles.searchField}>
          <span className={styles.searchIcon} aria-hidden="true" />
          <input
            ref={searchInputRef}
            type="search"
            value={searchKeyword}
            placeholder="곡명, 설명, 파일명 검색"
            aria-label="곡명, 설명, 파일명 검색"
            onChange={(event) => setSearchKeyword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.nativeEvent.isComposing) {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
          />
          {searchKeyword && (
            <button type="button" className={styles.iconButton} onClick={clearSearch} aria-label="검색어 지우기">
              <span className={styles.clearIcon} aria-hidden="true" />
            </button>
          )}
        </div>
        <MusicsheetFilterTabs
          activeFilter={activeSessionFilter}
          counts={sessionCounts}
          onChange={handleMusicsheetFilterChange}
        />
      </section>

      <section className={isAdmin ? styles.admin : undefined} aria-label="악보 목록">
        {filteredMusicsheetList.map((pdf) => {
          const selected = selectedPdf?.id === pdf.id
          const label = `${pdf.title} ${pdf.session}`

          return (
            <article key={pdf.id} className={styles.row} data-selected={selected}>
              <button
                type="button"
                ref={selected ? selectedRowRef : undefined}
                className={styles.open}
                onClick={() => handlePdfClick(pdf)}
                aria-label={`${label} 악보 미리보기, ${pdf.description}`}
                aria-current={selected || undefined}
                title="악보 미리보기"
              >
                <PdfThumbnail key={pdf.pdfUrl} url={pdf.pdfUrl} />
                <span className={styles.info}>
                  <span className={styles.session}>
                    {pdf.session}
                    {selected && <span>미리보기 중</span>}
                  </span>
                  <strong>{pdf.title}</strong>
                  <span className={styles.description}>{pdf.description}</span>
                </span>
              </button>
              {pdf.pdfUrl && (
                <a
                  href={pdf.pdfUrl}
                  download={pdf.fileName}
                  className={styles.iconButton}
                  aria-label={`${label} 다운로드`}
                  title="다운로드"
                >
                  <span className={styles.downloadIcon} aria-hidden="true" />
                </a>
              )}
              {isAdmin && (
                <button
                  type="button"
                  className={styles.iconButton}
                  onClick={(event) => handleOpenMusicsheetDeleteModal(event, pdf)}
                  aria-label={`${label} 삭제`}
                  title="삭제"
                >
                  <span className={styles.deleteIcon} aria-hidden="true" />
                </button>
              )}
            </article>
          )
        })}

        {isLoading && (
          <div role="status" className={styles.emptyState}>악보를 불러오는 중…</div>
        )}
        {!isLoading && filteredMusicsheetList.length === 0 && (
          <div className={styles.emptyState}>
            <strong>
              {hasSearch ? '검색 결과가 없어요' : hasFilter
                ? `${activeSessionFilter} 악보가 없어요`
                : '아직 등록한 악보가 없어요'}
            </strong>
            {hasSearch ? '검색어나 세션을 바꿔 보세요' : '상단의 악보 추가에서 PDF를 등록하세요'}
            {(hasSearch || hasFilter) && (
              <button type="button" onClick={() => {
                clearSearch()
                handleMusicsheetFilterChange('전체')
              }}>
                검색 조건 지우기
              </button>
            )}
          </div>
        )}
      </section>

      {selectedPdf && (
        <section
          ref={previewSectionRef}
          className={styles.preview}
          tabIndex={-1}
          aria-label="선택한 악보 미리보기"
        >
          <div className={styles.previewActions}>
            <button type="button" onClick={handleReturnToList}>
              <span className={styles.backIcon} aria-hidden="true" />
              목록으로
            </button>
            {selectedPdf.pdfUrl && (
              <a href={selectedPdf.pdfUrl} download={selectedPdf.fileName}>
                <span className={styles.downloadIcon} aria-hidden="true" />
                다운로드
              </a>
            )}
          </div>
          <h2>{selectedPdf.title}</h2>
          <p>{selectedPdf.session} · {selectedPdf.fileName}</p>
          <PdfPreview key={selectedPdf.pdfUrl} url={selectedPdf.pdfUrl} />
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
