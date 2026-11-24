# 띠링 구글 플레이 올리기 (대표님용 순서표)

> 계정 만들기·결제·최종 제출은 대표님이 직접 하셔야 해요. 비서실은 글·사진·설정 파일까지 준비해 둡니다.
> 패키지 이름: `com.linkclean.ttiring` (한 번 올리면 바꿀 수 없어요)

## 0. 준비물 (이미 있음 ✅ / 대표님 ⬜)
- ✅ 안드로이드 프로젝트 (`android/` 폴더)
- ✅ 스토어 소개 글: `store/listing-ko.md`
- ✅ 휴대폰 스크린샷 6장: `store/screenshots-android/`
- ✅ 대표 이미지(1024×500)는 `public/og.jpg`를 줄여서 쓰면 됨 → 비서실에 "띠링 대표 이미지 만들어" 하시면 따로 뽑아 드려요
- ✅ 개인정보처리방침 주소: https://ttiring.han0829.workers.dev/privacy.html
- ⬜ 구글 플레이 개발자 계정 (링크클린 구글 계정으로, 1회 25달러) — 빼기·기억지도 올린 계정이 이미 있으면 그 계정 그대로 쓰면 돼요
- ⬜ 서명 열쇠(keystore) — **처음 한 번 만들고 절대 잃어버리면 안 돼요.** 비밀번호는 대표님만 아시고, 비서실에 알려 주지 마세요

## 1. 앱 파일(AAB) 만들기 — 이제 GitHub가 대신 만들어요 (아래 컴퓨터 방법은 예비용)
- 서명 열쇠 2개를 깃허브 비밀 보관함에 한 번 넣으면, 비서실이 `android/RELEASE.txt` 버전을 올릴 때마다 자동으로 만들어져 https://github.com/linkcleaning/ttiring/releases 에 `.aab` 파일로 올라와요.

### (예비) 컴퓨터에서 직접 만들기
```
npm install
npm run build
npx cap sync android
```
그다음 Android Studio로 `android` 폴더 열기 →
메뉴 **Build › Generate Signed App Bundle / APK › Android App Bundle** →
keystore 선택(처음이면 Create new) → **release** → 완료되면 `android/app/release/app-release.aab` 가 생겨요.

버전 숫자를 올릴 때는 `android/gradle.properties` 에 아래 두 줄을 넣으면 돼요 (올릴 때마다 Code를 1씩 올림):
```
appVersionCode=1
appVersionName=1.1.0
```

## 2. 플레이 콘솔에서
1. **앱 만들기** → 이름 `띠링 - 오늘의 운세·2027 신년운세`, 언어 한국어, 앱, 무료
2. linkclean 계정은 **조직 계정**이라 '12명×14일 테스트' 규칙이 없어요 → 바로 **프로덕션(대한민국)** 으로 출시 검토 제출
3. AAB 올리기
4. **앱 콘텐츠** 항목 채우기 — 아래 답 그대로:
   - 광고: 없음
   - 앱 접근 권한: 로그인 없음, 모든 기능 바로 사용 가능
   - 콘텐츠 등급: 설문에서 폭력·도박 등 전부 "아니요" (운세는 재미용 → 전체이용가 예상)
   - 대상 연령: 18세 이상 (운세·궁합 앱이라 아동 대상 아님)
   - 데이터 보안: 생년월일·이름은 **휴대폰 안에만 저장**, 서버로 보내지 않음 / 관상 사진도 휴대폰 안에서만 처리 / 알림을 켜면 알림 주소와 알림 시각만 서버에 저장 / 전송 시 암호화(HTTPS) / 사용자가 알림을 끄면 삭제
   - 권한 설명: 카메라 = 관상 보기, 알림 = 매일 아침 운세 알림
5. **스토어 등록정보**: `listing-ko.md` 글 붙여넣기 + 스크린샷 6장 + 아이콘(`resources/icon-1024.png`를 512로) + 대표 이미지
6. 검토 제출 → 보통 1~7일

## 3. 아이폰 1.1.0도 같이
같은 웹 화면을 불러오는 구조라서, 오늘 고친 내용(아침 알림 권유 카드)은 **이미 깔린 아이폰 1.0에도 바로 보여요.**
1.1.0을 새로 올릴 이유는 "인터넷 끊겼을 때 하얀 화면 대신 안내 화면"(offline.html) 하나예요.
Xcode에서 `npx cap sync ios` → 버전 1.1.0 / 빌드 번호 올리기 → Archive → App Store Connect 업로드 → 제출 (제출 버튼은 대표님).
