import { useRef } from 'react'
import type { Place } from '@/pages/place/model/types'
import { usePlacePage } from '../model/usePlacePage'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import KakaoMap from '@/pages/place/ui/KakaoMap'
import PlaceFilterTabs from '@/pages/place/ui/PlaceFilterTabs'
import PlaceModal from '@/pages/place/ui/PlaceModal'
import controls from './PlaceControls.module.css'
import styles from './PlacePage.module.css'

function PlacePage() {
  const detailRef = useRef<HTMLElement>(null)
  const listTriggerRef = useRef<HTMLButtonElement | null>(null)
  const {
    isAdmin,
    activeFilter,
    searchKeyword,
    selectedPlace,
    mapExplorerRef,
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
  } = usePlacePage()

  const renderPlaceList = (title: string, places: Place[], emptyMessage: string) => (
    <section className={styles.group} aria-label={title}>
      <h2>{title}<span>{places.length}</span></h2>
      {places.length === 0 && <p className={styles.status}>{emptyMessage}</p>}
      {places.map((place) => {
        const selected = selectedPlace && getPlaceKey(selectedPlace) === getPlaceKey(place)

        return (
          <article className={styles.row} key={getPlaceKey(place)}>
            <button
              type="button"
              className={styles.select}
              aria-label={`${place.name}, ${placeLabels[place.type]}, ${place.address} 지도에서 보기`}
              aria-current={selected || undefined}
              onClick={(event) => {
                listTriggerRef.current = event.detail === 0 ? event.currentTarget : null
                handlePlaceCardClick(place)
                if (event.detail === 0) {
                  requestAnimationFrame(() => detailRef.current?.focus())
                }
              }}
            >
              <span className={controls.glyph} aria-hidden="true">
                <span className={controls.icon} data-type={place.type} />
              </span>
              <span className={controls.info}>
                <strong>{place.name}</strong>
                <small>{place.address}</small>
              </span>
            </button>
            {isAdmin && (
              <button
                type="button"
                className={styles.deleteButton}
                onClick={(event) => handleOpenDeleteModal(event, place)}
                aria-label={`${place.name} 삭제`}
              >
                삭제
              </button>
            )}
          </article>
        )
      })}
    </section>
  )

  return (
    <div className={`${controls.surface} ${styles.page}`}>
      <section ref={mapExplorerRef} aria-label="장소 지도 탐색">
        <div className={styles.tools}>
          <label className={controls.search}>
            <input
              type="search"
              value={searchKeyword}
              placeholder="장소명 또는 주소 검색"
              aria-label="장소명 또는 주소 검색"
              onChange={handleSearchKeywordChange}
            />
          </label>
          <button type="button" className={styles.add} onClick={handleOpenModal}>
            장소 추가
          </button>
        </div>
        <PlaceFilterTabs
          activeFilter={activeFilter}
          counts={placeCounts}
          onChange={handleFilterChange}
        />

        <div
          className={styles.mapBox}
          data-selected={!!selectedPlace}
          data-nearby={isNearbyRestaurantsOpen}
        >
          <KakaoMap
            places={filteredPlaces}
            selectedPlace={selectedPlace}
            onSelectPlace={handlePlaceClick}
            onClearSelection={handleClearSelectedPlace}
          />
        </div>

        {selectedPlace && (
          <aside
            ref={detailRef}
            className={styles.detail}
            tabIndex={-1}
            aria-label="선택한 장소"
            aria-describedby="selected-place-info"
          >
            <div className={styles.summary}>
              <span className={controls.glyph} aria-hidden="true">
                <span className={controls.icon} data-type={selectedPlace.type} />
              </span>
              <div id="selected-place-info" className={controls.info} aria-live="polite">
                <strong>{selectedPlace.name}</strong>
                <small>{selectedPlace.address}</small>
              </div>
              <button
                type="button"
                className={controls.close}
                onClick={(event) => {
                  handleClearSelectedPlace()
                  if (event.detail === 0 && listTriggerRef.current?.ariaCurrent === 'true') {
                    listTriggerRef.current.focus()
                  }
                  listTriggerRef.current = null
                }}
                aria-label="선택한 장소 닫기"
              />
            </div>

            <div className={styles.actions}>
              <button
                type="button"
                className={`${controls.button} ${controls.primary} ${controls.route}`}
                onClick={(event) => handleOpenKakaoRoute(event, selectedPlace)}
              >
                길찾기
              </button>
              <button
                type="button"
                className={`${controls.button} ${styles.recommend}`}
                onClick={handleToggleNearbyRestaurants}
                aria-expanded={isNearbyRestaurantsOpen}
                aria-controls={isNearbyRestaurantsOpen ? 'nearby-restaurant-recommendations' : undefined}
              >
                <span className={controls.icon} data-type="restaurant" aria-hidden="true" />
                {isNearbyRestaurantsOpen ? '추천 닫기' : '주변 맛집'}
              </button>
            </div>

            {isNearbyRestaurantsOpen && (
              <section
                id="nearby-restaurant-recommendations"
                className={styles.nearby}
                aria-label="주변 맛집 추천"
                aria-live="polite"
                aria-busy={isLoadingNearbyRestaurants}
              >
                <h2>주변 맛집<span>반경 1km · 거리순</span></h2>
                {isLoadingNearbyRestaurants && (
                  <p role="status" className={styles.status}>주변 맛집을 찾고 있습니다.</p>
                )}
                {nearbyRestaurantError && (
                  <p className={styles.error} role="alert">{nearbyRestaurantError}</p>
                )}
                {!isLoadingNearbyRestaurants && !nearbyRestaurantError && nearbyRestaurantList.length === 0 && (
                  <p className={styles.status}>반경 1km 안에 추천할 맛집이 없습니다.</p>
                )}
                {nearbyRestaurantList.map((restaurant) => (
                  <article className={styles.restaurant} key={restaurant.id}>
                    <div className={styles.restaurantTitle}>
                      <strong>{restaurant.place_name}</strong>
                      <span>
                        {[getNearbyRestaurantCategory(restaurant), getNearbyRestaurantDistance(restaurant)]
                          .filter(Boolean).join(' · ')}
                      </span>
                    </div>
                    <address>{restaurant.road_address_name || restaurant.address_name}</address>
                    <div className={styles.options}>
                      <button
                        type="button"
                        className={controls.external}
                        onClick={(event) => handleOpenNearbyRestaurant(event, restaurant)}
                        disabled={!restaurant.place_url}
                        aria-label={`${restaurant.place_name} 상세보기 (새 창)`}
                      >
                        상세보기
                      </button>
                      <button
                        type="button"
                        className={controls.route}
                        aria-label={`${restaurant.place_name} 길찾기`}
                        onClick={(event) => handleOpenKakaoRoute(event, {
                          name: restaurant.place_name,
                          latitude: restaurant.y,
                          longitude: restaurant.x,
                        })}
                      >
                        길찾기
                      </button>
                    </div>
                  </article>
                ))}
              </section>
            )}
          </aside>
        )}
      </section>

      <section aria-label="장소 목록">
        {renderPlaceList('자주 이용하는 장소', favoritePlaces, '현재 조건에 맞는 자주 이용하는 장소가 없습니다.')}
        {renderPlaceList(listTitle, filteredPlaces, '검색 조건에 맞는 장소가 없습니다.')}
      </section>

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
