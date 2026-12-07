# 타워 레이스 스튜디오 v8

공개 중인 버전 8을 GitHub Pages에 올려서 실행할 수 있는 게임 파일입니다. GitHub Pages에는 학생이 접속하고, Google AI Studio에서는 선생님이 제미나이에게 코드 수정을 요청합니다.

| 들어 있는 파일 | 용도 |
|---|---|
| `docs/` | 학생이 플레이할 게임. 시작 파일은 `docs/index.html`입니다. |
| `docs/assets/` | 게임에 필요한 그림과 한글 글꼴입니다. |
| `gemini-start.txt` | 처음 연결할 때 AI Studio에 붙여 넣는 지시문입니다. |
| `package.json`, `tools/`, `tests/` | 제미나이가 게임을 미리 실행하고 기존 기능을 시험하는 데 쓰는 파일입니다. |

## 1. GitHub에 게임 올리기

1. Windows 탐색기에서 ZIP 파일을 우클릭하고 **모두 압축 풀기**를 누릅니다. 안에 들어 있는 `tower-race-studio-v8-github` 폴더를 엽니다. 그 안에 `docs`, `tools`, `tests`, `README.md`, `package.json`, `gemini-start.txt`가 보이면 맞습니다.
2. GitHub에 로그인합니다. 화면 오른쪽 위 **+ → New repository**를 눌러 새 저장소를 만듭니다. **Repository name**에 `tower-race-studio`를 입력하고 **Public**을 선택합니다. **Add README**를 켠 뒤 **Create repository**를 누르면 파일을 올릴 화면이 열립니다. 공개 저장소는 누구나 코드를 볼 수 있습니다. [저장소 만들기 안내](https://docs.github.com/en/get-started/start-your-journey/creating-a-repository-for-your-project-on-github)
3. 방금 만든 저장소의 **Code → Add file → Upload files**를 엽니다. 탐색기에서 `tower-race-studio-v8-github` **폴더 안의 항목을 모두 선택**해 업로드 칸에 끌어 놓습니다. **Commit changes**를 누릅니다. 저장소 첫 화면에서 `docs`를 눌렀을 때 `index.html`과 `assets`가 보이면 성공입니다. [파일 올리기 안내](https://docs.github.com/en/repositories/working-with-files/managing-files/adding-a-file-to-a-repository)

## 2. 학생용 사이트 주소 만들기

1. 같은 저장소의 **Settings → Pages**를 엽니다. **Build and deployment → Source**를 **Deploy from a branch**로 고릅니다.
2. **Branch**의 첫 칸을 `main`, 두 번째 칸을 **`/docs`**로 고른 뒤 **Save**를 누릅니다.
3. 배포가 끝나면 **Settings → Pages → Visit site**를 눌러 게임을 엽니다. 처음에는 최대 10분 정도 걸릴 수 있습니다. 저장소 이름이 `tower-race-studio`라면 주소는 `https://내-GitHub-이름.github.io/tower-race-studio/` 형태입니다. 주소창에서 실제 링크를 복사해 학생에게 전달하거나 QR로 만들면 됩니다. [페이지 배포 설정](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) · [배포된 주소 확인](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site#viewing-your-published-site)

## 3. 제미나이에서 기존 게임 이어서 고치기

1. [Google AI Studio](https://aistudio.google.com/apps)에서 로그인하고 **Build** 화면을 엽니다.
2. 프롬프트 입력 칸의 **+ (Add files) → Import from GitHub**를 누릅니다. GitHub 연결 화면이 나오면 방금 만든 `tower-race-studio` 저장소를 선택합니다.
3. `gemini-start.txt`를 열어 내용을 복사해 붙여 넣습니다. 먼저 기존 게임이 열리는지 확인하고, 다음 메시지에 수정할 항목을 구체적으로 적습니다.
4. **Preview**에서 수정한 게임을 확인합니다. 앱의 **Settings → GitHub**에서 연결된 저장소 이름을 확인하고 **Push**로 수정 내용을 보냅니다. 학급 사이트는 `main` 브랜치의 `/docs`에 저장된 변경을 다시 배포합니다. 배포가 끝나면 학생은 앞에서 만든 `github.io` 주소로 새 버전을 열 수 있습니다. [AI Studio에서 GitHub로 가져오기와 보내기](https://aistudio.google.com/docs/aistudio-build-mode#github-integration)

## 기존 코스 가져오기

기존 사이트에 저장한 코스는 **콘텐츠 편집 → 파일 저장**으로 JSON을 받습니다. 새 사이트를 열고 **코스 불러오기 → JSON 선택 → 바로 타워 오르기**를 누릅니다. 학급용 코스 링크는 새 사이트의 **콘텐츠 편집 → 공유 링크 만들기**에서 만듭니다. 브라우저의 기존 최고 기록과 조이스틱 설정은 예전 사이트 주소에 저장되어 있으므로 새 주소에서는 다시 기록하거나 설정합니다.

## 막혔을 때

| 화면 | 먼저 확인할 것 |
|---|---|
| GitHub Pages에서 404가 보여요. | Pages 설정이 `main`과 `/docs`인지, 저장소의 `docs` 안에 `index.html`이 있는지 확인합니다. **Actions**에서 최신 `pages build and deployment`가 끝났는지도 확인합니다. |
| 파일이 하나의 큰 폴더 안에 들어갔어요. | 저장소 첫 화면에서 `docs`가 바로 보이도록 압축을 푼 폴더를 열어 그 안의 항목을 업로드합니다. |
| AI Studio의 미리보기가 열리지 않아요. | 제미나이에게 `npm run dev -- --host 0.0.0.0 --port 3000`으로 `docs/index.html`을 띄워 달라고 요청합니다. 게임 자체는 GitHub의 **Visit site**에서도 확인할 수 있습니다. |
| 제미나이에서 수정했는데 수업용 화면이 그대로예요. | AI Studio에서 연결한 저장소에 변경을 보냈는지 확인합니다. GitHub에서 `main`의 최신 변경과 **Actions**의 배포 상태를 확인합니다. |

PC에 Node.js가 설치되어 있다면 이 폴더에서 `npm run dev`를 실행해 `http://127.0.0.1:3000/`에서 미리 볼 수 있습니다. `npm test`는 게임의 코스·조작·물리 테스트를 실행합니다.

## 내장 올스타 캐릭터 퀴즈 (난이도별 40문제)
- 별도 문제 파일 업로드 없이 모든 기기에서 동일한 **티니핑·브롤스타즈·치이카와** 도트 이미지 퀴즈 40문제를 바로 플레이할 수 있습니다.
- 첫 화면의 난이도 버튼으로 층수를 선택합니다: **이지(7층 · 1~7번)** / **노말(13층 · 8~20번)** / **하드(20층 · 21~40번)**.
- 40개 캐릭터 도트 이미지는 `docs/assets/characters/q01.png`~`q40.png`에 내장되어 있어 학교 와이파이에서도 외부 차단 없이 빠르게 로드됩니다.
- 배경음악(BGM): 이지(`docs/assets/audio/bgm-easy.mp3`), 노말(`docs/assets/audio/bgm-normal.mp3`), 하드(`docs/assets/audio/bgm-hard.mp3`) 난이도별로 각각 전용 BGM이 자동 재생됩니다.
