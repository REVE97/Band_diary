import AudioDetailModal from '@/pages/home/ui/AudioDetailModal'
import ContentAddModal from '@/pages/home/ui/ContentAddModal'
import ContentCard from '@/pages/home/ui/ContentCard'
import ContentFilterTabs from '@/pages/home/ui/ContentFilterTabs'
import styles from '@/pages/home/ui/HomePage.module.css'
import PictureDetailModal from '@/pages/home/ui/PictureDetailModal'
import ProfileEditModal from '@/pages/home/ui/ProfileEditModal'
import VideoDetailModal from '@/pages/home/ui/VideoDetailModal'
import YoutubeDetailModal from '@/pages/home/ui/YoutubeDetailModal'
import addIcon from '@/shared/assets/images/add.svg'
import profile from '@/shared/assets/images/default_profile.svg'
import discordIcon from '@/shared/assets/images/discord.svg'
import editIcon from '@/shared/assets/images/edit.svg'
import instagramIcon from '@/shared/assets/images/instagram.svg'
import usersIcon from '@/shared/assets/images/users.svg'
import floatingAddButtonStyles from '@/shared/ui/FloatingAddButton.module.css'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import { useHomePage } from '../model/useHomePage'

function HomePage() {
  const {
    selectedContent,
    profileInfo,
    profileForm,
    isMembersTooltipOpen,
    setIsMembersTooltipOpen,
    membersTooltipRef,
    profileImagePreview,
    activeContentFilter,
    contentListSectionRef,
    isContentModalOpen,
    contentType,
    contentForm,
    contentFileName,
    contentAudioFiles,
    contentPreview,
    isContentUploading,
    convertMessage,
    detailContent,
    deleteContentTarget,
    isProfileModalOpen,
    errorMessage,
    resultModal,
    isAdmin,
    members,
    contentCounts,
    filteredContent,
    totalContentPages,
    safeContentPage,
    paginatedContent,
    contentPageNumbers,
    handleOpenProfileModal,
    handleCloseProfileModal,
    handleCloseResultModal,
    handleProfileInputChange,
    handleProfileMembersChange,
    handleProfileImageChange,
    handleUpdateProfile,
    handleOpenContentModal,
    handleCloseContentModal,
    handleContentTypeChange,
    handleContentInputChange,
    handleContentFileChange,
    handleContentAudioTitleChange,
    handleRemoveContentAudioFile,
    handleAddContent,
    handleContentFilterChange,
    handleContentPageChange,
    handleContentCardClick,
    handleCloseDetailModal,
    handleOpenContentDeleteModal,
    handleCloseContentDeleteModal,
    handleDeleteContent,
  } = useHomePage()

  return (
    <div className={styles.page}>
      {/* 프로필 정보 */}
      <section className={styles.userGreeting}>

        {/* 프로필 이미지 */}
        <div className={styles.profileAvatarWrap}>
          <div className={styles.profileAvatar}>
            <img
              src={profileInfo[0]?.profileImageUrl || profile}
              alt={`${profileInfo[0]?.userId || 'Guest'} 프로필`}
            />
          </div>

          {/* 프로필 수정 */}
          <button
            type="button"
            className={styles.profileEditButton}
            aria-label="프로필 수정"
            title="프로필 수정"
            onClick={handleOpenProfileModal}
          >
            <img
              src={editIcon}
              alt=""
              aria-hidden="true"
            />
          </button>
        </div>

        {/* 프로필 상세 정보 */}
        <div className={styles.profileSummary}>
          <div className={styles.profileMetadata}>
            <h2>
              {profileInfo[0]?.bandName || '밴드를 설정해주세요'}
            </h2>

            <div className={styles.memberInfo} ref={membersTooltipRef}>
              <button
                type="button"
                className={styles.membersButton}
                aria-label={`밴드 멤버 ${members.length}명 보기`}
                aria-expanded={isMembersTooltipOpen}
                aria-controls="profile-members-tooltip"
                onClick={() =>
                  setIsMembersTooltipOpen((isOpen) => !isOpen)
                }
              >
                <img src={usersIcon} alt="" aria-hidden="true" />
              </button>

              <span>{members.length}명</span>

              {isMembersTooltipOpen && (
                <div
                  id="profile-members-tooltip"
                  className={styles.membersTooltip}
                  role="tooltip"
                >
                  <strong>밴드 멤버</strong>

                  {members.length > 0 ? (
                    <ul>
                      {members.map((member, index) => (
                        <li key={`${member}-${index}`}>{member}</li>
                      ))}
                    </ul>
                  ) : (
                    <span>등록된 멤버가 없습니다.</span>
                  )}
                </div>
              )}
            </div>
          </div>

          <p>
            {profileInfo[0]?.description || '밴드 소개를 작성해주세요'}
          </p>

          {/* SNS */}
          <section className={styles.snsList}>
            <a
              href="https://www.instagram.com/11f_band"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram으로 이동"
            >
              <img src={instagramIcon} alt="Instagram" />
            </a>

            <a
              href="https://discord.gg/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Discord로 이동"
            >
              <img src={discordIcon} alt="Discord" />
            </a>
          </section>
        </div>
      </section>

      <ContentFilterTabs
        activeFilter={activeContentFilter}
        counts={contentCounts}
        onChange={handleContentFilterChange}
      />

      <button
        type="button"
        className={`${styles.contentAddButton} ${floatingAddButtonStyles.button}`}
        data-floating-add-button
        onClick={handleOpenContentModal}
        aria-label="사진, 비디오, 오디오 또는 유튜브 추가"
      >
        <img src={addIcon} alt="" aria-hidden="true" />
      </button>

      {/* 콘텐츠 목록 */}
      <section
        className={styles.contentListSection}
        ref={contentListSectionRef}
      >
        <div className={styles.homeCardGrid}>
          {paginatedContent.map((item) => (
            <ContentCard
              key={item.id}
              item={item}
              isActive={selectedContent?.id === item.id}
              isAdmin={isAdmin}
              onClick={handleContentCardClick}
              onDeleteClick={handleOpenContentDeleteModal}
            />
          ))}
        </div>

        {filteredContent.length === 0 && (
          <div className={styles.contentEmptyBox}>
            {activeContentFilter === '전체'
              ? '등록된 콘텐츠가 없습니다.'
              : `${activeContentFilter} 콘텐츠가 없습니다.`}
          </div>
        )}

        {totalContentPages > 1 && (
          <nav className={styles.pagination} aria-label="콘텐츠 페이지">
            <button
              type="button"
              className={styles.paginationArrow}
              onClick={() => handleContentPageChange(safeContentPage - 1)}
              disabled={safeContentPage === 1}
              aria-label="이전 페이지"
            >
              ‹
            </button>

            <div className={styles.paginationNumbers}>
              {contentPageNumbers.map((pageNumber) => (
                <button
                  key={pageNumber}
                  type="button"
                  className={`${styles.paginationButton} ${safeContentPage === pageNumber
                      ? styles.paginationActive
                      : ''
                    }`}
                  onClick={() => handleContentPageChange(pageNumber)}
                  aria-label={`${pageNumber}페이지`}
                  aria-current={
                    safeContentPage === pageNumber ? 'page' : undefined
                  }
                >
                  {pageNumber}
                </button>
              ))}
            </div>

            <button
              type="button"
              className={styles.paginationArrow}
              onClick={() => handleContentPageChange(safeContentPage + 1)}
              disabled={safeContentPage === totalContentPages}
              aria-label="다음 페이지"
            >
              ›
            </button>
          </nav>
        )}
      </section>

      {isProfileModalOpen && (
        <ProfileEditModal
          profileForm={profileForm}
          profileImagePreview={profileImagePreview}
          errorMessage={errorMessage}
          onClose={handleCloseProfileModal}
          onSubmit={handleUpdateProfile}
          onInputChange={handleProfileInputChange}
          onMembersChange={handleProfileMembersChange}
          onImageChange={handleProfileImageChange}
        />
      )}

      {isContentModalOpen && (
        <ContentAddModal
          contentType={contentType}
          contentForm={contentForm}
          contentFileName={contentFileName}
          contentAudioFiles={contentAudioFiles}
          contentPreview={contentPreview}
          errorMessage={errorMessage}
          convertMessage={convertMessage}
          isContentUploading={isContentUploading}
          onClose={handleCloseContentModal}
          onSubmit={handleAddContent}
          onContentTypeChange={handleContentTypeChange}
          onInputChange={handleContentInputChange}
          onFileChange={handleContentFileChange}
          onAudioTitleChange={handleContentAudioTitleChange}
          onAudioFileRemove={handleRemoveContentAudioFile}
        />
      )}

      {detailContent?.type === '오디오' && (
        <AudioDetailModal
          content={detailContent}
          onClose={handleCloseDetailModal}
        />
      )}

      {detailContent?.type === '사진' && (
        <PictureDetailModal
          content={detailContent}
          members={members}
          onClose={handleCloseDetailModal}
        />
      )}

      {detailContent?.type === '비디오' && (
        <VideoDetailModal
          content={detailContent}
          onClose={handleCloseDetailModal}
        />
      )}

      {detailContent?.type === '유튜브' && (
        <YoutubeDetailModal
          content={detailContent}
          onClose={handleCloseDetailModal}
        />
      )}

      {deleteContentTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message={`${deleteContentTarget.title} 콘텐츠를 삭제하시겠습니까?`}
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseContentDeleteModal}
          onConfirm={handleDeleteContent}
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

export default HomePage
