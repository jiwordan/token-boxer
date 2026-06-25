# Token Boxer

Claude Code와 Codex의 사용량을 복서와 샌드백으로 시각화하는 VS Code 확장 프로그램입니다.

남은 사용량은 샌드백의 체력 게이지로 표시되며, 토큰 사용량이 증가하면 복서가 사용량 변화에 맞는 공격을 실행합니다.

## 주요 기능

- VS Code 탐색기 하단에서 바로 확인할 수 있는 Webview
- `Combined`, `Claude`, `Codex` 사용량 모드
- 5시간 사용량과 리셋 시간 표시
- VS Code 상태 표시줄에 남은 사용량 표시
- 사용량 변화에 따른 복싱 애니메이션
  - 사용량 변화 없음: 호흡하며 대기
  - 소량 사용: 잽
  - 중간 사용: 원투
  - 높은 사용: 훅
  - 위험 수준 또는 큰 사용량 증가: 어퍼컷
- 복싱 체육관 배경과 픽셀 아트 캐릭터
- JSON 사용량 파일 연동
- 데이터가 없을 때 UI 확인을 위한 mock 데이터 제공

## 현재 개발 상태

현재 버전은 UI, 게이지, 공격 애니메이션, JSON 파일 기반 사용량 입력까지 구현되어 있습니다.

Claude Code와 Codex의 실제 사용량을 자동으로 수집하는 기능은 아직 연결 전입니다. 사용량 파일을 설정하지 않으면 mock 데이터가 표시됩니다.

## 개발 환경

- Node.js LTS
- npm
- Visual Studio Code 1.90 이상

## 설치 및 실행

저장소를 받은 뒤 프로젝트 폴더에서 의존성을 설치하고 컴파일합니다.

```powershell
cd TokenBoxer
npm.cmd install
npm.cmd run compile
```

일반 터미널에서 `npm` 명령이 정상적으로 동작하면 다음과 같이 실행해도 됩니다.

```bash
npm install
npm run compile
```

컴파일이 완료되면 VS Code에서 프로젝트 폴더를 열고 `F5`를 누릅니다.

새로 열린 **Extension Development Host** 창의 탐색기 하단에서 `Token Boxer`를 확인할 수 있습니다.

코드를 수정한 뒤에는 Extension Development Host 창에서 `Ctrl+R`을 눌러 새로고침합니다.

## 공격 모션 미리보기

1. Extension Development Host에서 `Ctrl+Shift+P`를 누릅니다.
2. 다음 명령 중 하나를 실행합니다.

```text
Token Boxer: Preview Jab
Token Boxer: Preview One-Two
Token Boxer: Preview Hook
Token Boxer: Preview Uppercut
```

## 사용량 파일 연결

VS Code 설정의 `settings.json`에 Claude Code와 Codex 사용량 파일 경로를 지정할 수 있습니다.

```json
{
  "tokenBoxer.claudeUsageFile": ".token-boxer/claude.json",
  "tokenBoxer.codexUsageFile": ".token-boxer/codex.json"
}
```

상대 경로는 현재 VS Code 워크스페이스 루트를 기준으로 처리됩니다. 절대 경로도 사용할 수 있습니다.

사용량 JSON 예시:

```json
{
  "usedPercent": 63,
  "remainingPercent": 37,
  "window": "5h",
  "resetAt": "2026-06-25T14:00:00.000Z",
  "inputTokens": 120000,
  "outputTokens": 28000,
  "totalTokens": 148000,
  "costUsd": 1.42,
  "burnRatePerMinute": 0.21,
  "confidence": "actual",
  "source": "local usage exporter"
}
```

지원하는 `confidence` 값:

- `actual`: 실제 수집 데이터
- `estimated`: 추정 데이터
- `mock`: 테스트용 데이터

## 확장 설정

| 설정 | 기본값 | 설명 |
| --- | --- | --- |
| `tokenBoxer.refreshIntervalSeconds` | `10` | 사용량을 다시 읽는 간격 |
| `tokenBoxer.defaultMode` | `combined` | 처음 표시할 모드 |
| `tokenBoxer.claudeUsageFile` | 빈 값 | Claude Code 사용량 JSON 경로 |
| `tokenBoxer.codexUsageFile` | 빈 값 | Codex 사용량 JSON 경로 |

`Combined` 모드는 Claude Code와 Codex 중 남은 사용량이 더 적은 provider를 기준으로 샌드백 게이지를 표시합니다.

## 프로젝트 구조

```text
TokenBoxer/
├─ media/                    # 배경, 캐릭터, 샌드백, Webview CSS/JS
├─ src/
│  ├─ extension.ts           # 확장 활성화, 상태 표시줄, 명령 등록
│  ├─ providers/
│  │  ├─ fileUsageProvider.ts
│  │  ├─ mockUsageProvider.ts
│  │  ├─ types.ts
│  │  └─ usageService.ts
│  └─ webview/
│     └─ tokenBoxerView.ts   # 탐색기 Webview 구성
├─ package.json
└─ tsconfig.json
```

## 빌드

```bash
npm run compile
```

VSIX 패키지 생성:

```bash
npm run package
```

생성된 `.vsix` 파일은 VS Code의 **Extensions: Install from VSIX...** 명령으로 설치할 수 있습니다.

## 향후 계획

- Claude Code 실제 사용량 자동 수집
- Codex 실제 사용량 자동 수집
- 5시간 사용량 창과 리셋 시점 자동 동기화
- provider별 비용 및 토큰 통계
- 공격 애니메이션과 타격 효과 개선
- VS Code Marketplace 배포

## 참고

Token Boxer는 현재 초기 개발 버전입니다. Claude Code와 Codex의 계정 종류, 구독 정책, 공개 API 제공 여부에 따라 실제 사용량 연동 방식은 변경될 수 있습니다.
