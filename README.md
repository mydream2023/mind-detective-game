# 마음탐정단 (Mind Detective) - 순수 정적 웹 버전 (Static Web Version)

**마음탐정단 정적 버전**은 백엔드 서버(Python Flask 등) 없이 **순수 HTML, CSS, JavaScript 및 데이터 파일(CSV, JSON)**만으로 동작하도록 변환된 버전입니다.

이 버전은 서버 자원이 전혀 필요하지 않기 때문에 **GitHub Pages, Vercel, Netlify와 같은 무료 웹 호스팅 환경에 드래그앤드롭으로 바로 배포하여 다른 사람들과 영구적으로 공유**할 수 있습니다.

---

## ⚠️ 중요: 로컬 실행 시 주의 사항 (CORS 보안 정책)
이 버전은 브라우저가 직접 `data/emotions.csv` 및 `data/questions.json` 파일을 가져와(Fetch) 파싱합니다. 
브라우저의 보안 정책상, `.html` 파일을 컴퓨터에서 단순히 더블클릭(`file://` 프로토콜)하여 실행하면 **CORS 에러가 발생하여 데이터를 로드하지 못합니다.**

따라서 로컬(내 컴퓨터)에서 테스트하려면 반드시 **초경량 정적 서버**를 거쳐야 합니다.

---

## ⚙️ 로컬 실행 방법 (Windows)
1. 폴더 내의 **`start_static.bat`** 파일을 더블클릭합니다.
2. 검은색 실행창이 켜지고 로컬 서버가 작동하기 시작합니다.
3. 웹 브라우저를 열고 다음 주소로 접속합니다:
   👉 **[http://127.0.0.1:5000](http://127.0.0.1:5000)**

---

## ☁️ 무료 인터넷 배포 방법 (다른 사람과 공유하기)

정적 버전은 백엔드 코드가 없기 때문에 어떠한 정적 웹 사이트 호스팅 서비스든 무료로 올릴 수 있습니다. 대표적인 3가지 방법을 소개합니다.

### 1. Netlify (가장 쉽고 빠름 - 드래그앤드롭)
1. [Netlify 사이트(netlify.com)](https://www.netlify.com/)에 접속하여 가입 후 로그인합니다.
2. 상단 메뉴에서 **Sites** ➡️ **Add new site** ➡️ **Deploy manually**를 선택합니다.
3. 업로드 영역에 `emotion_detective_game_static` **폴더 전체를 그대로 마우스로 끌어서 놓습니다(Drag & Drop).**
4. 약 10초 후에 배포가 완료되며, 고유한 주소(예: `https://shiny-cookie-12345.netlify.app`)가 생성됩니다. 이 주소를 카카오톡이나 메시지로 다른 사람에게 보내어 바로 사용할 수 있습니다!

### 2. Vercel (드래그앤드롭 방식)
1. [Vercel 프로젝트 업로드 도구(vercel.com/import/play)](https://vercel.com/import/play) 또는 대시보드에 접속합니다.
2. 회원가입 및 로그인 후, `emotion_detective_game_static` 폴더를 드래그하여 업로드합니다.
3. 배포가 끝나면 나만의 전용 링크가 주어집니다.

### 3. GitHub Pages (소프트웨어 개발자들이 많이 쓰는 방식)
1. GitHub 저장소(Repository)를 만들고 이 폴더 안의 모든 파일(subfolders 포함)을 업로드합니다.
2. 저장소의 **Settings** ➡️ **Pages** 메뉴로 들어갑니다.
3. **Build and deployment** 항목의 Source를 `Deploy from a branch`로 설정하고 Branch를 `main` (또는 `master`)의 `/root`로 설정한 후 **Save**를 누릅니다.
4. 잠시 후 `https://[내아이디].github.io/[저장소이름]` 주소로 자동 배포됩니다.

---

## 📝 데이터 수정 및 커스터마이징 방법
기획자가 데이터 파일만 수정하면 게임의 구성이 실시간으로 바뀝니다.

* **감정 종류 변경**: `data/emotions.csv` 파일을 편집합니다.
  - 가로축( Valence: 기분) 수치와 세로축( Arousal: 에너지) 수치는 `1`부터 `5`까지의 숫자로 조절합니다.
  - 아동용 해설, 신체 신호, 올바른 표현 예시를 텍스트로 수정할 수 있습니다.
* **상황극 질문 및 답안 변경**: `data/questions.json` 파일을 편집합니다.
  - 질문 텍스트, 4가지 감정 선택지 ID, 감정 유발 원인, 3가지 표현 연습 선택지와 정답 인덱스(`0`, `1`, `2` 중 정답인 위치)를 직접 지정할 수 있습니다.
