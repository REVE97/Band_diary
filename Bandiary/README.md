# Bandiary

React + Vite 기반 밴드 다이어리입니다. 애플리케이션 코드는 TypeScript의 `strict` 모드로 검사합니다.

## 실행과 검사

Node.js 22.18 이상 또는 24 LTS와 npm을 사용합니다.

```sh
npm ci
npm run dev
npm run lint
npm test
npm run build
```

`build`는 FSD 구조 검사 → TypeScript 검사 → Vite/PWA 빌드 순서로 실행합니다. 개별 검사에는 `npm run check:architecture`, `npm run typecheck`를 사용합니다.

로컬 `.env`에는 다음 개발 환경 설정이 필요합니다. 실제 값과 테스트 계정 비밀번호를 저장소에 커밋하지 않습니다.

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON=
VITE_KAKAO_API=
```

## FSD 구조

```text
src/
├── app/                    # 라우팅, Provider, 전체 레이아웃, 전역 CSS
├── pages/
│   ├── home/
│   ├── login/
│   ├── musicsheet/
│   ├── notice/
│   ├── place/
│   └── schedule/
│       ├── api/            # 페이지 전용 조회
│       ├── model/          # 타입, 상태, 이벤트, 화면용 훅
│       ├── ui/             # 화면, 전용 모달, 기존 CSS
│       └── index.ts        # 외부에 공개하는 진입점
├── entities/session/       # 여러 페이지가 공유하는 사용자 조회·세션
├── shared/
│   ├── api/                # Supabase 클라이언트, API 데이터 계약
│   ├── assets/             # 기존 이미지·PDF
│   ├── lib/                # SDK 로더, 날짜·URL·오류 유틸
│   ├── types/              # 공통 타입 확장
│   └── ui/                 # 공통 모달, 토스트, PDF 미리보기
├── main.tsx
└── vite-env.d.ts
```

레이어는 `app → pages → widgets → features → entities → shared` 방향으로만 참조합니다. 같은 레이어의 다른 슬라이스는 직접 참조하지 않습니다. 다른 슬라이스를 사용할 때는 해당 `index.ts`를 통해 가져옵니다. `@/`는 `src/`의 별칭입니다.

현재 한 페이지에서 사용하는 동작은 해당 페이지에 유지합니다. 여러 화면이 공유하는 사용자 동작이나 큰 화면 블록이 생기면 `features` 또는 `widgets`를 추가합니다. 사용하지 않는 레이어를 빈 폴더로 만들지 않습니다. `scripts/check-architecture.mjs`가 레이어 경계, 공개 API, 순환 참조를 검사합니다.

## CSS 보존

기존 CSS 36개 파일은 내용 변경 없이 이동했습니다. CSS 안의 상대 이미지 경로는 `vite.config.ts`의 자산 별칭으로 해결합니다. 이 별칭은 기존 CSS를 편집하지 않고 이동 후 아이콘을 유지하기 위해 필요합니다.

## API 타입과 검증 범위

`shared/api/database.types.ts`는 기존 코드의 조회·저장 필드를 바탕으로 작성한 **애플리케이션 API 계약**입니다. 실제 DB에서 자동 생성한 스키마는 아닙니다. Supabase 클라이언트에 적용하여 테이블명, 필드명, 필수 저장값과 응답 타입을 검사합니다. DB 접근이 복구되면 실제 스키마에서 타입을 생성하고 null 허용 여부·기본값·관계를 대조해야 합니다.

검증 초기에 사용자 조회가 CORS 오류로 실패했지만 최종 재검증에서는 개발 서버에서 테스트 계정 로그인과 12개 Supabase 테이블 조회가 HTTP 200으로 성공했습니다. 실제 DB 저장·Storage 업로드는 수행하지 않았습니다. 스키마 조회 엔드포인트는 service_role 권한을 요구하여 HTTP 401을 반환하므로 DB 자동 생성 타입으로 검증하지 못했습니다. service_role 키를 클라이언트 환경변수에 넣으면 안 됩니다.

고정된 테스트 데이터로는 프로덕션 미리보기의 사진·오디오 상세, 오디오 재생, PDF 렌더링, 모달, 검색·필터, 로그아웃 등 12개 상호작용을 검증했습니다. 모바일 6개 화면과 데스크톱 홈의 원본 대비 스크린샷 비교에서 픽셀 차이가 없었습니다. 실제 로컬 환경의 카카오 지도 SDK 로딩 실패는 원본 앱에서도 동일하게 재현됐습니다. 지도 도메인·키 설정 점검은 별도 작업입니다.

`npm test`는 잘못된 세션 데이터, 저장소 접근 실패, 사용자별 악보 임시저장과 파일 선택 단계 복원을 검증합니다. 브라우저 스크립트와 스크린샷은 저장소 밖에서 관리합니다.
