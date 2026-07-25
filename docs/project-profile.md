# 學生專案 Profile

## 基本資訊

- Project name：StepWell AI 生活助手
- Repository：`StepWell_AI`
- Slug：`stepwell-ai`
- Local Docker Compose project：`stepwell_ai`
- Coolify project：`stepwell-ai`
- Coolify services：`stepwell-ai-web`、`stepwell-ai-api`、`stepwell-ai-postgres`
- Stage：`competition`
- Product type：`hybrid`
- Bootstrap mode：`executable`
- Deployment target：own VPS／Coolify Dockerfile Applications + managed PostgreSQL；根目錄 Compose 僅供本機整合驗證
- Deployment status：2026-07-25 已在指定 Coolify environment 建立私有 PostgreSQL 17、API 與 Web 三個 Resources 並觸發 `main` branch 部署，Web 已通過 healthcheck；待 DNS／TLS、API 最終狀態、核心資料流程與備份還原驗收

## 結構與技術決策

- `structure_exception`：無。採固定 component roots：`app/` 與 `backend/`。
- Framework root 證據：`app/package.json` 與 `backend/package.json` 直接位於各 component 根目錄，沒有 project-name／framework-name wrapper，也沒有巢狀 `.git/`。
- `technology_source`：`existing-project`。Expo SDK 57、Fastify、Node.js 22 與 npm 是已實作且通過專案品質流程的選型；公司基線只作未指定技術之新專案預設，不自動觸發遷移。

## 元件

- `app`：Expo SDK 57／React Native／Expo Router，npm；品質指令為 lint、typecheck、build-web。
- `api`：Fastify／Node.js 22／TypeScript／Zod，npm；品質指令為 test、build、check。
- `postgres`：PostgreSQL 17；migration 位於 `backend/migrations/`。
- `web`：Nginx 提供 Expo static export；production bundle 以公開 HTTPS API URL 呼叫獨立的 Fastify Resource，本機 Compose 才保留 `/api` reverse proxy。
- `ai`：量界智算 OpenAI-compatible API；所有模型與秘密由 server environment 設定。

## 功能領域

- iOS、Android 與 Web 共用操作介面。
- 飲水、飲品、久坐、睡眠、心情低摩擦紀錄與 category 上下限內的自訂數值。
- 圖片輔助飲品／容器水量估算與使用者確認。
- 規則先行、AI 潤飾的一個微行動。
- 完成、稍後、降低目標三種彈性回應。
- 使用者設定的課表／安靜時段、明確考試週模式與本機稍後提醒避讓。
- 七日趨勢、飲水達標／連續天數、紀錄覆蓋率、可稽核的個人能量／徽章、正向進步與資料不足聲明。
- Coolify、PostgreSQL、AI fallback 的可重複 demo 部署。

## 產品限制

- 不提供診斷、治療、精準營養或醫療替代。
- AI 結果需顯示信心／fallback 並由使用者確認。
- 競賽只使用合成或可公開測試資料，不保存原始照片。
- Email／密碼帳號使用 Argon2id hash 與可撤銷 server session；尚未包含信箱驗證、忘記密碼與未成年人治理。
- 真實 `.env`、AI key、DB password、個資、健康紀錄與商業文件不得提交。

## 正式部署仍需的外部值與驗收

- `stepwell-ai-web.beioverworked.com` 與 `stepwell-ai-api.beioverworked.com` 的 DNS／TLS 驗證。
- 量界智算 API key；目前 API 已設定 `gpt-4o-mini` 為文字與視覺模型，但 key 依需求未填。
- Coolify PostgreSQL 的異機／object storage 備份與還原演練。
- 是否維持 `SEED_DEMO_DATA=true` 的決賽 demo 決策（目前正式 Resource 設為 `false`）。
