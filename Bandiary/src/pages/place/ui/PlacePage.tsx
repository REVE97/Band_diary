import type { Place } from '@/pages/place/model/types'
import KakaoMap from '@/pages/place/ui/KakaoMap'
import PlaceFilterTabs from '@/pages/place/ui/PlaceFilterTabs'
import PlaceModal from '@/pages/place/ui/PlaceModal'
import styles from '@/pages/place/ui/PlacePage.module.css'
import addIcon from '@/shared/assets/images/add.svg'
import filterIcon from '@/shared/assets/images/filter.svg'
import searchIcon from '@/shared/assets/images/search.svg'
import floatingAddButtonStyles from '@/shared/ui/FloatingAddButton.module.css'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import { usePlacePage } from '../model/usePlacePage'

function PlacePage() {
  const {
    isAdmin,
    activeFilter,
    searchKeyword,
    isSearchOpen,
    isFilterOpen,
    selectedPlace,
    mapExplorerRef,
    searchInputRef,
    isNearbyRestaurantsOpen,
    nearbyRestaurantList,
    isLoadingNearbyRestaurants,
    nearbyRestaurantError,
    isModalOpen,
    formType,
    placeForm,
    errorMessage,
    placeSearchResults,
    isSearchingPlace,
    resultModal,
    deleteTarget,
    placeCounts,
    filteredPlaces,
    favoritePlaces,
    listTitle,
    handleFilterChange,
    handleSearchKeywordChange,
    handleToggleSearch,
    handleToggleFilter,
    handleSearchKeyDown,
    handlePlaceClick,
    handlePlaceCardClick,
    handleClearSelectedPlace,
    handleOpenKakaoRoute,
    handleToggleNearbyRestaurants,
    getNearbyRestaurantCategory,
    getNearbyRestaurantDistance,
    handleOpenNearbyRestaurant,
    handleOpenModal,
    handleCloseModal,
    handleCloseResultModal,
    handleFormTypeChange,
    handleInputChange,
    handleSearchPlaceKeyword,
    handleSelectSearchPlace,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleAddPlace,
    handleDeletePlace,
    getPlaceKey,
    placeLabels,
    getPlaceIcon,
  } = usePlacePage()

  const renderPlaceCard = (place: Place, isFavoriteSection = false) => {
    const isSelected =
      selectedPlace && getPlaceKey(selectedPlace) === getPlaceKey(place)

    return (
      <article
        key={`${isFavoriteSection ? 'favorite' : 'place'}-${getPlaceKey(
          place
        )}`}
        className={`${styles.placeCard} ${isSelected ? styles.active : ''
          } ${isFavoriteSection ? styles.favoriteCard : ''} ${isAdmin ? styles.placeCardWithActions : ''
          }`}
      >
        <button
          type="button"
          className={styles.cardSelectButton}
          onClick={() => handlePlaceCardClick(place)}
          aria-label={`${place.name} 지도에서 보기`}
        >
          <span
            className={`${styles.placeIcon} ${place.type === 'restaurant'
                ? styles.restaurantIcon
                : place.type === 'parking'
                  ? styles.parkingIcon
                  : ''
              }`}
            aria-hidden="true"
          >
            <img
              src={getPlaceIcon(place.type)}
              alt=""
              aria-hidden="true"
            />
          </span>

          <span className={styles.placeInfo}>
            <strong>{place.name}</strong>
            <span className={styles.address}>{place.address}</span>
          </span>
        </button>

        {isAdmin && (
          <div className={styles.cardActions}>
            <button
              type="button"
              className={styles.deleteButton}
              onClick={(event) => handleOpenDeleteModal(event, place)}
              aria-label={`${place.name} 삭제`}
            >
              삭제
            </button>
          </div>
        )}
      </article>
    )
  }

  return (
    <div className={styles.page}>
      <section
        ref={mapExplorerRef}
        className={`${styles.mapExplorer} ${isNearbyRestaurantsOpen
            ? styles.mapExplorerRecommendationsOpen
            : ''
          }`}
        aria-label="장소 지도 탐색"
      >
        <div className={styles.mapControls}>
          {isSearchOpen ? (
            <div className={styles.searchField}>
              <button
                type="button"
                className={styles.searchCollapseButton}
                onClick={handleToggleSearch}
                aria-label="장소 검색 닫기"
              >
                <img src={searchIcon} alt="" aria-hidden="true" />
              </button>

              <input
                ref={searchInputRef}
                type="search"
                value={searchKeyword}
                placeholder="장소명 또는 주소 검색"
                aria-label="장소명 또는 주소 검색"
                onChange={handleSearchKeywordChange}
                onKeyDown={handleSearchKeyDown}
              />

              <button
                type="button"
                className={styles.searchCloseButton}
                onClick={handleToggleSearch}
              >
                닫기
              </button>
            </div>
          ) : (
            <div
              className={styles.compactMapControls}
              aria-label="장소 검색 및 필터"
            >
              <button
                type="button"
                className={`${styles.mapControlIconButton} ${searchKeyword.trim()
                    ? styles.mapControlIconButtonActive
                    : ''
                  }`}
                onClick={handleToggleSearch}
                aria-label={
                  searchKeyword.trim()
                    ? `장소 검색 열기, 현재 검색어 ${searchKeyword}`
                    : '장소 검색 열기'
                }
                aria-expanded={false}
              >
                <img src={searchIcon} alt="" aria-hidden="true" />
              </button>

              <button
                type="button"
                className={styles.activeFilterButton}
                onClick={handleToggleFilter}
                aria-expanded={isFilterOpen}
                aria-controls="place-filter-popover"
              >
                <span>{placeLabels[activeFilter]}</span>
              </button>

              <button
                type="button"
                className={`${styles.mapControlIconButton} ${isFilterOpen ? styles.filterButtonActive : ''
                  }`}
                onClick={handleToggleFilter}
                aria-label="장소 유형 필터"
                aria-expanded={isFilterOpen}
                aria-controls="place-filter-popover"
              >
                <img
                  src={filterIcon}
                  className={styles.filterIcon}
                  alt=""
                  aria-hidden="true"
                />
              </button>

              {isFilterOpen && (
                <PlaceFilterTabs
                  id="place-filter-popover"
                  activeFilter={activeFilter}
                  counts={placeCounts}
                  onChange={handleFilterChange}
                />
              )}
            </div>
          )}
        </div>

        <div className={styles.mapBox}>
          <KakaoMap
            places={filteredPlaces}
            selectedPlace={selectedPlace}
            onSelectPlace={handlePlaceClick}
            onClearSelection={handleClearSelectedPlace}
          />
        </div>

        {selectedPlace && (
          <aside
            className={styles.selectedMapCard}
            aria-label="선택한 장소"
            aria-live="polite"
          >
            <div className={styles.selectedMapTopRow}>
              <div className={styles.selectedMapSummary}>
                <span
                  className={`${styles.selectedMapIcon} ${selectedPlace.type === 'restaurant'
                      ? styles.restaurantIcon
                      : selectedPlace.type === 'parking'
                        ? styles.parkingIcon
                        : ''
                    }`}
                  aria-hidden="true"
                >
                  <img
                    src={getPlaceIcon(selectedPlace.type)}
                    alt=""
                    aria-hidden="true"
                  />
                </span>

                <div className={styles.selectedMapInfo}>
                  <strong>{selectedPlace.name}</strong>
                  <small>{selectedPlace.address}</small>
                </div>
              </div>

              <div className={styles.selectedMapActions}>
                <button
                  type="button"
                  className={styles.selectedMapRouteButton}
                  onClick={(event) =>
                    handleOpenKakaoRoute(event, selectedPlace)
                  }
                >
                  길찾기
                </button>

                <button
                  type="button"
                  className={styles.selectedMapRecommendButton}
                  onClick={handleToggleNearbyRestaurants}
                  aria-expanded={isNearbyRestaurantsOpen}
                  aria-controls="nearby-restaurant-recommendations"
                >
                  {isNearbyRestaurantsOpen ? '추천 닫기' : '주변 맛집'}
                </button>
              </div>

              <button
                type="button"
                className={styles.selectedMapCloseButton}
                onClick={handleClearSelectedPlace}
                aria-label="선택한 장소 닫기"
              >
                <span className={styles.closeIcon} aria-hidden="true" />
              </button>
            </div>

            {isNearbyRestaurantsOpen && (
              <section
                id="nearby-restaurant-recommendations"
                className={styles.nearbyRecommendations}
                aria-label="주변 맛집 추천"
                aria-live="polite"
              >
                <div className={styles.nearbyRecommendationsHeader}>
                  <strong>주변 맛집</strong>
                  <span>반경 1km · 거리순</span>
                </div>

                {isLoadingNearbyRestaurants && (
                  <div className={styles.nearbyRecommendationStatus}>
                    주변 맛집을 찾고 있습니다.
                  </div>
                )}

                {!isLoadingNearbyRestaurants && nearbyRestaurantError && (
                  <div
                    className={`${styles.nearbyRecommendationStatus} ${styles.nearbyRecommendationError}`}
                  >
                    {nearbyRestaurantError}
                  </div>
                )}

                {!isLoadingNearbyRestaurants &&
                  !nearbyRestaurantError &&
                  nearbyRestaurantList.length === 0 && (
                    <div className={styles.nearbyRecommendationStatus}>
                      반경 1km 안에 추천할 맛집이 없습니다.
                    </div>
                  )}

                {nearbyRestaurantList.length > 0 && (
                  <div className={styles.nearbyRecommendationList}>
                    {nearbyRestaurantList.map((restaurant, index) => (
                      <article
                        key={restaurant.id}
                        className={styles.nearbyRecommendationCard}
                      >
                        <div className={styles.nearbyRecommendationInfo}>
                          <div className={styles.nearbyRecommendationTitleRow}>
                            <span
                              className={styles.nearbyRecommendationNumber}
                              aria-hidden="true"
                            >
                              {index + 1}
                            </span>
                            <strong>{restaurant.place_name}</strong>
                          </div>

                          <div className={styles.nearbyRecommendationMeta}>
                            <span>
                              {getNearbyRestaurantCategory(restaurant)}
                            </span>
                            {getNearbyRestaurantDistance(restaurant) && (
                              <span>
                                {getNearbyRestaurantDistance(restaurant)}
                              </span>
                            )}
                          </div>

                          <address>
                            {restaurant.road_address_name ||
                              restaurant.address_name}
                          </address>
                        </div>

                        <div className={styles.nearbyRecommendationActions}>
                          <button
                            type="button"
                            onClick={(event) =>
                              handleOpenNearbyRestaurant(event, restaurant)
                            }
                            disabled={!restaurant.place_url}
                          >
                            상세보기
                          </button>
                          <button
                            type="button"
                            onClick={(event) =>
                              handleOpenKakaoRoute(event, {
                                name: restaurant.place_name,
                                latitude: restaurant.y,
                                longitude: restaurant.x,
                              })
                            }
                          >
                            길찾기
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            )}
          </aside>
        )}
      </section>

      <section className={styles.placeSheet} aria-label="장소 목록">
        <div className={styles.sheetHandle} aria-hidden="true" />

        <section className={styles.placeSection}>
          <div className={styles.sectionHeader}>
            <h2>자주 이용하는 장소</h2>
          </div>

          {favoritePlaces.length > 0 ? (
            <div className={styles.favoriteList}>
              {favoritePlaces.map((place) => renderPlaceCard(place, true))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              현재 조건에 맞는 자주 이용하는 장소가 없습니다.
            </div>
          )}
        </section>

        <section className={styles.placeSection}>
          <div className={styles.sectionHeader}>
            <h2>{listTitle}</h2>
          </div>

          {filteredPlaces.length > 0 ? (
            <div className={styles.placeList}>
              {filteredPlaces.map((place) => renderPlaceCard(place))}
            </div>
          ) : (
            <div className={styles.emptyState}>
              검색 조건에 맞는 장소가 없습니다.
            </div>
          )}
        </section>
      </section>

      <button
        type="button"
        className={`${styles.placeAddButton} ${floatingAddButtonStyles.button}`}
        data-floating-add-button
        onClick={handleOpenModal}
        aria-label="장소 추가"
      >
        <img src={addIcon} alt="" aria-hidden="true" />
      </button>

      {/* 합주실, 주변 맛집, 주차장 추가 Modal */}
      {isModalOpen && (
        <PlaceModal
          formType={formType}
          placeForm={placeForm}
          placeSearchResults={placeSearchResults}
          isSearchingPlace={isSearchingPlace}
          errorMessage={errorMessage}
          onClose={handleCloseModal}
          onSubmit={handleAddPlace}
          onFormTypeChange={handleFormTypeChange}
          onInputChange={handleInputChange}
          onSearchPlace={handleSearchPlaceKeyword}
          onSelectSearchPlace={handleSelectSearchPlace}
        />
      )}

      {/* 추가/삭제 결과 Modal */}
      {resultModal.isOpen && (
        <PlaceResultModal
          type={resultModal.type}
          title={resultModal.title}
          message={resultModal.message}
          onClose={handleCloseResultModal}
        />
      )}

      {/* 삭제 확인 Modal */}
      {isAdmin && deleteTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message={`${deleteTarget.name} 데이터를 삭제하시겠습니까?`}
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeletePlace}
        />
      )}
    </div>
  )
}

export default PlacePage
