import type { PlaceForm, PlaceType, SearchPlace } from '@/pages/place/model/types'
import { useEffect, useRef, useState } from 'react'
import ModalPortal from '@/shared/ui/ModalPortal'
import controls from './PlaceControls.module.css'
import styles from './PlaceModal.module.css'

type Props = {
  formType: PlaceType
  placeForm: PlaceForm
  placeSearchResults: SearchPlace[]
  isSearchingPlace: boolean
  errorMessage: string
  onClose: () => void
  onSubmit: () => void
  onFormTypeChange: React.ChangeEventHandler<HTMLInputElement>
  onInputChange: React.ChangeEventHandler<HTMLInputElement>
  onSearchPlace: (keyword: string) => void
  onSelectSearchPlace: (place: SearchPlace) => void
}

const placeTypes = [
  { value: 'studio', label: '합주실' },
  { value: 'restaurant', label: '주변 맛집' },
  { value: 'parking', label: '주차장' },
] as const

function PlaceModal({
  formType,
  placeForm,
  placeSearchResults,
  isSearchingPlace,
  errorMessage,
  onClose,
  onSubmit,
  onFormTypeChange,
  onInputChange,
  onSearchPlace,
  onSelectSearchPlace,
}: Props) {
  const [currentStep, setCurrentStep] = useState(1)
  const [searchKeyword, setSearchKeyword] = useState('')
  const titleRef = useRef<HTMLHeadingElement>(null)
  const hasSelectedPlace = Boolean(
    placeForm.name.trim() &&
    placeForm.address.trim() &&
    placeForm.latitude &&
    placeForm.longitude
  )

  useEffect(() => {
    // 장소 유형이 달라지면 검색 단계부터 다시 시작합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCurrentStep(1)
    setSearchKeyword('')
  }, [formType])

  const changeStep = (step: number) => {
    setCurrentStep(step)
    titleRef.current?.focus()
  }

  const handleSelectPlace = (place: SearchPlace) => {
    onSelectSearchPlace(place)
    setSearchKeyword(place.place_name)
  }

  return (
    <ModalPortal placement="bottom" onEscapeKey={onClose}>
      <div
        className={`${controls.surface} ${styles.sheet}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-add-modal-title"
      >
        <div className={styles.header}>
          <h2 id="place-add-modal-title" ref={titleRef} tabIndex={-1}>
            장소 추가
            <span aria-live="polite">{currentStep} / 2</span>
          </h2>
          <button
            type="button"
            className={controls.close}
            aria-label="닫기"
            onClick={onClose}
          />
        </div>

        <div className={styles.types} role="radiogroup" aria-label="장소 유형">
          {placeTypes.map(({ value, label }) => (
            <label key={value}>
              <input
                type="radio"
                name="formType"
                value={value}
                checked={formType === value}
                onChange={onFormTypeChange}
              />
              {label}
            </label>
          ))}
        </div>

        {currentStep === 1 ? (
          <>
            <form
              className={styles.lookup}
              role="search"
              onSubmit={(event) => {
                event.preventDefault()
                if (!isSearchingPlace) onSearchPlace(searchKeyword)
              }}
            >
              <label className={controls.search}>
                <input
                  type="text"
                  value={searchKeyword}
                  aria-label="카카오 장소명 검색"
                  placeholder={
                    formType === 'studio'
                      ? '합주실 이름 검색'
                      : formType === 'parking'
                        ? '주차장 이름 검색'
                        : '맛집 이름 검색'
                  }
                  onChange={(event) => setSearchKeyword(event.target.value)}
                />
              </label>
              <button
                type="submit"
                className={`${controls.button} ${controls.primary}`}
                disabled={isSearchingPlace}
              >
                {isSearchingPlace ? '검색 중' : '검색'}
              </button>
            </form>

            {placeSearchResults.length > 0 && (
              <div className={styles.results} aria-label="장소 검색 결과" role="group">
                {placeSearchResults.map((result) => (
                  <button
                    key={result.id}
                    type="button"
                    className={controls.info}
                    onClick={() => handleSelectPlace(result)}
                  >
                    <strong>{result.place_name}</strong>
                    <small>{result.road_address_name || result.address_name}</small>
                  </button>
                ))}
              </div>
            )}

            {hasSelectedPlace && (
              <div className={styles.selected} role="status">
                <span className={controls.info}>
                  <strong>{placeForm.name}</strong>
                  <small>{placeForm.address}</small>
                </span>
                <span>선택됨</span>
              </div>
            )}

            <label className={styles.favorite}>
              <input
                type="checkbox"
                name="favorite"
                checked={placeForm.favorite}
                onChange={onInputChange}
              />
              <span className={controls.info}>
                <strong>자주 이용하는 장소</strong>
                <small>장소 목록 상단에 먼저 표시합니다.</small>
              </span>
            </label>
          </>
        ) : (
          <>
            <div className={styles.summary}>
              <span className={controls.glyph} aria-hidden="true">
                <span className={controls.icon} data-type={formType} />
              </span>
              <div className={controls.info}>
                <strong>{placeForm.name}</strong>
                <small>{placeForm.address}</small>
              </div>
            </div>
            {placeForm.favorite && <p className={styles.note}>자주 이용하는 장소로 표시</p>}
          </>
        )}

        {errorMessage && <p className={styles.error} role="alert">{errorMessage}</p>}

        <div className={styles.actions}>
          {currentStep === 1 ? (
            <button
              type="button"
              className={`${controls.button} ${controls.primary}`}
              onClick={() => changeStep(2)}
              disabled={!hasSelectedPlace}
            >
              다음
            </button>
          ) : (
            <>
              <button
                type="button"
                className={`${controls.button} ${styles.previous}`}
                onClick={() => changeStep(1)}
              >
                이전
              </button>
              <button
                type="button"
                className={`${controls.button} ${controls.primary}`}
                onClick={onSubmit}
              >
                등록하기
              </button>
            </>
          )}
        </div>
      </div>
    </ModalPortal>
  )
}

export default PlaceModal
