# 럭키 그랩 (LUCKY GRAB)

큰 화면의 3D 뽑기 기계를 참가자가 자기 폰으로 조종하는 행사용 게임이에요.

- `index.html` 큰 화면 (`#solo` 1인 세로 · `#duo` 2인 가로)
- `play.html` 참가자 폰 조종기 (QR로 들어옴, 줄 서기 → 조종 → 결과)
- `admin.html` 진행자 페이지 (비밀번호 1111: 선물 등급 · 남은 제비 · 당첨자 · 대기 줄)
- `core.js` 공통 코드 (Firebase 설정은 여기)
- `database.rules.json` Firebase 실시간 데이터베이스 규칙

주소 끝에 `?local=1`을 붙이면 Firebase 없이 한 브라우저 안에서만 연습할 수 있어요.
`?room=이름`을 붙이면 기록이 따로 저장돼요.

큰 화면 단축키: F 전체 화면 · N 효과음 · M 대기 음악 · R 공 다시 채우기 · ←→ Space 진행자 시연(1P) · A D S (2P)

© FlowDX · ai@flowdx.kr
