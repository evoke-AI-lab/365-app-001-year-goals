# 001　年度目標設定 / A Year of Goals

**2027-01-01　07:00　香港時間 / Hong Kong time**　·　[教師備課 / Teach](http://localhost:3651/?prepare=20#G01) · [自行練習 / Explore](http://localhost:3651/#G01)

「001」是公開日序。網址、儲存庫及舊作品沿用原有識別碼。調整日期時，只改 [日序資料](lesson/release.json)，並更新檢查和說明。正式時間由入口網站管理。

Day 001 is the public number. Keep the registered URL, repository and file identity stable. Edit the [release data](lesson/release.json), documentation and test together when rescheduling. Only the portal controls when the app opens.

選擇十款畫紙和十二個生活目標，也可自己寫。每個目標提供三個可改寫的第一步。在「2027 印章冊」選每日、每週或每月，把目標和蓋章格印在同一張 A4 紙上。七天後再回顧。

Choose from ten designs and twelve goals, or write your own. Each goal offers three editable first steps. In the 2027 Stamp book, print the card and a daily, weekly or monthly chart on one A4 sheet. Review what helped after seven days.

## 使用方法

使用 Node.js 24 及 pnpm 10.33.0。獨立模式毋須登入，課堂操作在瀏覽器內完成。個人裝置可選擇加密儲存，共用裝置請在離開前另存作品。請先以合成資料試用。

```sh
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm start
```

本機試用 <http://localhost:3651/#G01>。開發時可使用 `pnpm dev`。修改 `lesson/` 後執行 `pnpm lesson` 並重新載入。`public/work` 是建置結果。

## 每日使用及儲存

在個人裝置選擇「我的裝置」，設定 6 至 12 位數字的解鎖碼，再完成目標卡。將該頁加入書籤，下次在同一個網站、瀏覽器及使用者設定檔解鎖，便可直接查看今天的第一步。每個設定檔有一本個人記錄。2027 年按本機日期蓋章，每天只計一次，亦可撤回。全年開始前可試蓋，不會記入元旦。印章冊、七日回顧和卡片共用同一份記錄。按「鎖定」才把裝置交給別人。

- [共用課堂](http://localhost:3651/?shared=1)只使用作品檔，不讀寫個人記錄。舊版作品檔可直接開啟。下載後須確認收到檔案，取消下載不會清除離開提示。
- [個人入口](http://localhost:3651/?mine=1)只在有獨立來源的 HTTPS 網站或本機回環網址啟用。待顯示「已儲存在此裝置」才離開。若儲存失敗，請保留分頁、重試或另存備份。另一分頁已修改時，請先下載這份副本，再重新開啟。
- 在「今日目標」的「儲存與備份」下載備份、還原最多兩個較早版本或移除本機記錄。下載的 JSON 作品檔沒有加密，可能包含相片、錄音、隱藏圖層和回顧，請自行妥善保管。如只需分享目標，請匯出卡片圖片。
- 這是本機自動儲存，不提供跨裝置同步、雲端復原或忘記解鎖碼後代為解密。瀏覽器可能清除網站資料，私密分頁亦可能在關閉後失去記錄。請定期備份。作品留在本機，開啟網頁仍需連線到主機。

獨立版在 IndexedDB 以應用程式識別碼分隔記錄。PBKDF2-SHA-256 配合每本獨有的隨機鹽值產生不可匯出的 AES-GCM 金鑰，每份記錄使用新的隨機初始向量。本機只保留加密內容、版本資料及時間。短數字碼可減少他人誤開的機會，無法保證能抵禦取得瀏覽器資料副本或控制網站的人。個人網站必須使用 001 專用的來源。

## 365 入口

建置和執行時設定同一個 `PORTAL_URL`。入口路徑是 `/year-goals`，健康檢查是 `/year-goals/api/health`。每次請求由入口簽發身分憑證。請勿把憑證、密鑰或學生資料放入前端。

```sh
PORTAL_URL=https://example.invalid pnpm build
PORTAL_URL=https://example.invalid pnpm start
```

校園入口由多個應用程式共用來源。保留原有 `PORTAL_URL` 和 `/year-goals`。如要在入口提供「我的裝置」，請以同一份程式在只供 001 使用的另一個 HTTPS 來源的根目錄獨立建置和執行，該處不設 `PORTAL_URL`。只在入口版設定 `GOALS_PERSONAL_URL` 為該來源，例如 `https://goals.example.org`。請使用穩定網址，不要附加路徑、查詢或憑證。網址留空或無效時，入口維持作品檔模式。跳轉不會把身分憑證或作品送往個人網站。驗收可使用兩個本機回環網址和不同連接埠。

本專案的 [GitHub 原始碼](https://github.com/evoke-AI-lab/365-app-001-year-goals) 與 `365.json` 的 `repoUrl` 相同。私人儲存庫只供獲授權成員使用。正式上架前須另行核對公開存取、素材授權、試教結果及入口設定。登記後保留原有 slug。詳見 [原始範本說明](TEMPLATE.md)。

## Development

Use Node.js 24 and pnpm 10.33.0. The first command block builds a standalone app with no login. Open the localhost link above. The second builds a portal app. Replace the example host at both build and run time. The portal signs each request. Identity credentials never belong in the browser. Health checks are on the app path followed by `/api/health`.

The language of the portal navigation follows the signed-in user or browser. The classroom activities use written Traditional Chinese and retain their original language examples. Use synthetic data for testing. Check that the device has saved the latest edit, or confirm that your backup has downloaded before leaving.

The learning activities are source modules, mounted directly on this Next.js page. Edit the entries below, run `pnpm lesson` and reload during development. Do not edit `public/work`. Keep the registered slug fixed. Check public access to `repoUrl` before portal registration. Clear media separately before redistribution.

- `main` → `lesson/room/main-boot.mjs` → `lesson/week-one/entry.js`

## Daily use and storage

On a personal device choose **My own device**, set a 6–12 digit code, make the card and bookmark that page. Unlock it in the same browser profile on the same site to return to today's step. Each profile has one personal notebook. The daily action adds at most one stamp per local calendar date in 2027. A practice stamp before 2027 never fills January 1. Lock the notebook before passing the device to anyone else.

- `?shared=1` opens the file-only classroom. No personal notebook is read or written. Existing project files still work. A download request alone never removes the reminder.
- `?mine=1` opens the device notebook on a dedicated HTTPS origin, or loopback during local development. The card, stamps and seven-day review are encrypted together. The status changes only after the write commits. If storage fails, keep the tab open and retry or download a backup. If another tab changed the record, back up this copy and reopen.
- Under the daily goal use storage and backups to download a copy, restore up to two prior revisions or remove the local notebook. The JSON project file is **unencrypted** and can include photos, recordings, hidden layers and reflections. Keep it private. Share a card image instead.
- The notebook offers no cloud recovery, code recovery or cross-device sync. Avoid private tabs and back up regularly. Browser storage can be cleared. Opening the site still requires a connection to its host.

## Portal configuration for personal use

Keep `PORTAL_URL` and `/year-goals` on the portal. Host the standalone build at the root of a separate, stable HTTPS origin for 001 alone, with `PORTAL_URL` unset there at build and runtime. Set `GOALS_PERSONAL_URL` on the portal build's server to the standalone origin, such as `https://goals.example.org`. It accepts no path, query, credentials or fragment. A missing, invalid or same-origin setting leaves the portal file-only. The link opens a separate page without transferring identity, project contents or referrer. Different ports on loopback are supported for development.

The standalone client uses one slug-prefixed IndexedDB record. PBKDF2-SHA-256 with a per-notebook salt derives a non-exportable AES-GCM key. A fresh IV protects each revision. The browser stores ciphertext, version information and timestamps. A short numeric code deters casual viewing, but cannot guarantee protection against someone with a copy of the browser profile or control over the website. Never host other applications on the notebook origin.

## Source

[https://github.com/evoke-AI-lab/365-app-template](https://github.com/evoke-AI-lab/365-app-template/tree/1ac2d7291f291a170032b360b342a7d3626c49c7) · 1ac2d7291f291a170032b360b342a7d3626c49c7

MIT 適用於程式碼。第三方程式、標誌、示例錄音、圖像和教材各有授權範圍。 / Code is MIT. Separate rights apply to third-party code, logos, sample recordings, artwork and classroom materials.

## 操作教學

按工具列的「操作教學」，便可在目前畫面跟著提示操作。按「定位」移至提示所指的控制項，可用「上一步」和「下一步」翻閱，也可隨時收起或退出。實際操作會照常更改作品。翻閱提示本身不會切換範本或儲存檔案。

## Guided tutorial

Choose Tutorial on the toolbar for a walkthrough of the current activity. Locate brings the indicated control into view. Use Back and Next or the left and right arrows while the guide has focus. Collapse it for more room or press Escape to exit. Actions you take on the activity still count as edits. Moving through hints never changes a template or saves a file.

## 在課堂試用

<img src="lesson/resources/app-icon.svg" width="48" height="48" alt="">  [課堂畫面 / Activity preview](catalogue/preview.webp)

1. 選擇「電車漫遊」作為卡面背景。從作品名稱的「作品資料」開啟「教案與示範」，選擇時間及提問，投影一條問題。結束投影後檢查剛才的操作是否保留。
2. 每人用自己的裝置選擇活動和嘗試。教學視窗和投影都在同一部電腦運作，各部裝置的進度互相獨立。
3. 個人裝置請檢查儲存狀態，再鎖定和重開。共用裝置請在「檔案」儲存作品，確認取得最新檔案後才離開。若取消下載，請重新儲存。

「飛向新一年的願望紙機」是本作圖示。`lesson/mark.svg` 用於分頁，`catalogue/icon.png` 供目錄裁切。合併並公開後才可測試 `365.json` 的圖片網址。已登記作品須在入口另行核對圖示設定。修改提問請編輯 `lib/i18n.ts`，學科按鈕對應見 `lesson/room/routes.mjs`。

## Classroom check

1. Turn your goal into one thing you can do this week. Draw your first step. Open the activity title, choose Lesson plan and demonstration, pick a duration and project a prompt. Return to the activity and check that the last change is still there.
2. Everyone chooses and explores on their own device. The lesson plan and projection windows run on the presenter's computer. Each device keeps its own progress.
3. On a personal device check the saved state, lock and reopen. On shared devices save the project under Files and find the latest file before leaving. If you cancel the download, save again.

The compact tab icon is `lesson/mark.svg`. The directory crops `catalogue/icon.png`. Check the image URLs in `365.json` after the reviewed branch is merged and public. For existing listings, verify the portal's own image fields too. Edit prompts in `lib/i18n.ts` and subject bindings in `lesson/room/routes.mjs`. The language control applies to the shared tools and supported lesson screens.

## 365 範本與私隱 / Template and privacy

本版沿用個人裝置的加密記錄與作品檔格式。入口的共用儲存不會收到目標卡、相片或錄音。教師可從目錄的課堂用法及常見問題查閱一月的列印教材。課堂沒有啟用 AI。

The personal edition keeps its encrypted notebook and the same project files. Goal cards, photos and recordings stay out of the shared template stores. The catalogue guide links to the January print materials. This activity does not use AI.
