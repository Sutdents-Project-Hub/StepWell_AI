# 技術決策：Flutter 或 React Native

> 決策：Expo SDK 57／React Native + Expo Router，Android、iOS、Web 共用 TypeScript；後端採 Fastify + PostgreSQL。本機以 Docker Compose 整合驗證，Coolify production 以 Web／API Dockerfile Applications 與受管 PostgreSQL 分別部署。

## 評估前提

- 決賽前需要同時交付 App、Web、API、資料庫、圖片 AI 與可重複 demo。
- Web 是產品的響應式操作介面，不是 SEO 內容網站。
- App 需要相機、相簿、本機通知與本機識別。
- 自架 VPS 必須能以簡單容器架構更新、健康檢查與備份。

| 面向 | Expo／React Native Universal | Flutter Universal | React Native + Next.js |
|---|---|---|---|
| Android／iOS／Web 共用 | 高 | 高 | 中，Web 另維護 |
| 團隊主要語言 | 前後端 TypeScript | Dart + TypeScript | TypeScript，但兩套 UI runtime |
| 相機／本機通知 | Expo 套件成熟 | Flutter plugin 成熟 | App 可用，Web 另處理 |
| Web 靜態輸出 | 適合 app-like SPA | 適合 app-like SPA | 最強但本案用不到 SSR／SEO |
| 決賽交付面積 | 最小 | 小 | 最大 |
| 本專案目前適配 | **最高** | 高 | 過度設計 |

## 為何保留 Expo

1. 現有 App、Web 與 API 均能使用 TypeScript，資料契約與除錯方式一致。
2. Expo Router 支援 universal routing，Web 能輸出 static `dist/`，直接放進 Nginx image。
3. 相機、圖片處理、AsyncStorage、通知與觸覺回饋已有 Expo 相容套件。
4. StepWell 不需要 Next.js 的 SSR／SEO，拆兩套前端只會增加決賽風險。
5. 改用 PostgreSQL／Coolify 不影響前端選擇；本機 Compose 可使用同網域 `/api`，production bundle 則以公開 HTTPS API URL 呼叫獨立 API Resource。

Flutter 不是能力不足。如果團隊一開始已非常熟 Dart，Flutter 也能完成 app-centric Web。但現在切換會重寫所有畫面、資料層與裝置能力，沒有產品收益。

官方參考：[React Native](https://reactnative.dev/)、[Expo Router](https://docs.expo.dev/router/introduction/)、[Expo Web deployment](https://docs.expo.dev/guides/publishing-websites/)、[Flutter Web](https://docs.flutter.dev/platform-integration/web)。

## 後端選擇

- Fastify：常駐 container 適合 VPS／Coolify，schema、rate limit 與 health endpoint 清楚。
- PostgreSQL：profile、event、recommendation、response 有明確關聯、索引與 cascade delete；比無必要的 NoSQL 更容易查詢與備份。
- Zod：所有外部輸入與 AI JSON 進入 domain 前二次驗證。
- 量界智算：以相容 API 接入，可由環境切換模型；規則 fallback 避免 provider 成為單點失敗。
- Nginx：提供 Expo 靜態檔；本機 Compose 的 `/api` reverse proxy 只作整合驗證，production 不依賴 Compose service name。

## 固定版本與規則

- App：Expo SDK 57、React Native、Expo Router、TypeScript。
- API：Node.js 22、Fastify、TypeScript、Zod、Vitest。
- DB：PostgreSQL 17 Alpine。
- Package manager：App／API 皆使用 npm 與 lockfile。
- Deployment：Docker Compose 僅供本機；Coolify 使用獨立的 `app/Dockerfile` Web Application、`backend/Dockerfile` API Application 與受管 PostgreSQL Resource。
- 秘密只在 API／Coolify，不進 App bundle。

## 何時才重評估

- 已驗證 Expo 的關鍵 native 功能無可行替代。
- Web 轉為大量 SEO／SSR 公開內容。
- 流量與 background job 的觀測證據顯示需要 queue／worker。
- 正式多使用者服務需要獨立身份、管理後台或多區高可用。

在決賽前不因技術新鮮度切換框架。
