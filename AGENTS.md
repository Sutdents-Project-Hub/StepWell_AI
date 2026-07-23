# AGENTS.md

## 預設工作方式

- 除非使用者明確只要求分析、討論或先提供計畫，否則先檢查既有脈絡，做合理假設並直接完成實作、驗證與必要的視覺檢查。
- 不為可逆、低風險或可從專案判斷的細節逐項詢問。只有缺少資訊會明顯改變成果、操作不可逆、涉及外部發布／付費／帳號／敏感資料，或已無法安全繼續時才詢問。
- 規劃留在內部推理或簡短進度訊息。未經要求不建立只供流程審閱的 spec、plan 或 todo 文件。
- 不因通用 skill、plugin 或工作流要求停下等待批准；使用者明確說「可以」、「好」、「直接做」即沿目前方向完成。

## Superpowers 嚴格手動啟用

- 預設不得載入、呼叫或遵循任何 Superpowers skill。
- 只有使用者訊息明確包含 `[@superpowers](plugin://superpowers@openai-curated-remote)` 時，才可在該次工作及直接延續範圍內使用。
- 工作完成、需求切換或新 task 後自動恢復停用。

## 專案事實

- 產品：StepWell AI 生活助手，中學生黑客松決賽用 AI 微習慣健康助手。
- Repository／本機根資料夾：`StepWell_AI`；project slug／Coolify project：`stepwell-ai`。
- 本機 Docker Compose project：`stepwell_ai`；主要 `docker-compose.yml` 必須明確設定頂層 `name: stepwell_ai`。
- Coolify services：`stepwell-ai-web`、`stepwell-ai-api`、`stepwell-ai-postgres`。
- Compose services 使用 `web`、`api`、`postgres`，不設定 `container_name`；容器名稱由 Compose project 與 service role 產生。
- `app/`：Expo SDK 57／React Native／Expo Router，負責 iOS、Android、Web。
- `backend/`：Fastify／Node.js 22／TypeScript／Zod，負責 API、規則引擎、量界智算與 PostgreSQL 存取。
- 專案結構採公司慣例的固定 component roots：`app/` 與 `backend/`。兩者的 `package.json` 直接位於 component root，不得再建立 project-name 或 framework-name wrapper。
- Expo、Fastify、Node.js 22 與 npm 是已實作選型；除非另行核准遷移，不為了套用公司新專案基線而更換 framework、runtime 或 package manager。
- 部署：根目錄 Docker Compose 只供本機整合驗證；正式 Coolify production 使用 `app/Dockerfile` 的 Web Application、`backend/Dockerfile` 的 API Application 與受管 PostgreSQL Database 三個獨立 Resources。Web 與 API 各自使用正式 HTTPS 網域，資料庫維持 private network。
- 資料庫：PostgreSQL 17；schema 由 `backend/migrations/` 管理。
- AI：量界智算 OpenAI-compatible API；模型 ID 由環境變數提供，不寫死、不把金鑰放入 App。
- 系統是生活習慣輔助工具，不提供診斷、治療、疾病預測或專業醫療替代。

## 實作與驗證

- 修改前讀根 README、相關文件、manifest、設定與實際程式碼。
- 保持 App、API、資料庫、AI 與部署責任分離；不把 server secret 放進 `EXPO_PUBLIC_*`。
- 圖片只作單次 AI 輸入，不持久保存；低信心或 AI 失敗時要求人工確認。
- 規則引擎先選安全 action，模型只做結構化分析與支持性表達；外部 AI 必須有 timeout、schema 驗證與 fallback。
- API／資料庫／刪除／部署相關變更需同步更新 README、`.env.example` 與 `docs/`。
- 以可觀察結果驗證：App 執行 lint、typecheck、Web build；API 執行 test、build；部署變更執行 Compose config、image build、health 與核心 API smoke test。
- 不聲稱未實際執行的測試、正式部署、外部 AI 呼叫或人工驗收已完成。

## 變更分類與文件同步

- 工作中新增或發現功能、需求、流程、既有行為變更、缺陷、測試結果或實作事實時，先分類為釐清、缺陷修正、已核准範圍調整、範圍變更或新能力。
- 使用者當次明確要求即代表目前敘述方向已獲核准；一般範圍內實作與文件同步不需額外等待批准。只有結果會實質改變架構、權限／安全、保存資料、破壞性行為、外部服務／成本／授權、production／部署、醫療安全邊界或競賽驗收時才停止確認。
- 實作前辨識受影響的權威文件，完成前在同一任務同步；文件同步是完成條件，不是之後再補的工作。
- 產品定位、核心流程、範圍與驗收更新 `docs/product-spec.md`、`docs/project-overview.md`；專案分類、元件或部署狀態改變時同步 `docs/project-profile.md`。
- 技術選型、元件／Docker 邊界、資料、安全或 AI 整合更新 `docs/technology-decision.md`、`docs/self-hosted-architecture.md`、`docs/data-and-storage.md`、`docs/security-and-privacy.md`、`docs/integrations.md` 及受影響的 `app/README.md`／`backend/README.md`。
- 啟動、品質指令、環境變數、Compose、Coolify、備份或 rollback 改變時，更新根 `README.md`、元件 README、`.env.example` 與 `docs/deployment.md` 中實際受影響的文件。
- Demo、競賽主張、證據或限制改變時同步 `docs/competition.md`；不把規劃、假設或未執行結果寫成已實作或已驗證。
- 優先更新既有權威文件，不為了形式新增空 Markdown。
- 完成回報列出變更分類與同步文件；若沒有文件需要變更，說明文件仍與實作一致的具體理由。

## 資料與秘密

- 真實 API key、token、password、private key、cookie、憑證、Webhook URL、production `.env`、個資與未公開資料不得寫入程式、文件、log、commit 或範例。
- `.env.example` 只保留變數名稱與安全 placeholder；真值放在被忽略的本機 `.env` 或 Coolify environment。
- 合約、協議、報價、法務／商業文件、客戶或學生個資預設不提交。
- 競賽展示只使用合成資料與團隊可公開的測試圖片。

## Git 提交與推送安全

- 只有使用者明確要求時才可 commit、push、建立 PR、merge、release 或部署；各項授權彼此獨立。
- commit message 預設使用繁體中文，簡潔描述本次變更；只有使用者明確指定其他語言時才改用其他語言。
- 在 commit／push 前檢查 staged、unstaged、untracked 與 diff，排除 API key、token、secret、password、private key、`.env`、憑證、個資、客戶資料、內部文件、合約、協議、報價與法務／商業文件。
- 發現敏感內容時不得提交或推送：先從 staging 移除、更新 `.gitignore`，改用 `.env.example` 或 placeholder；已暴露金鑰需提醒輪替。
- 不確定檔案性質時先詢問使用者。
- 不使用 `git add .`；只 stage 明確路徑。不得自行建立 remote 或直接 push `main`。

## 部署與交接

- 外部正式部署需要使用者的 VPS／Coolify／DNS 權限與量界智算實際金鑰／模型 ID；未取得時只完成可部署產物與本機驗證。
- 部署以 `docs/deployment.md` 為準。Web `:80` 與 API `:3000` 各自使用正式 HTTPS 網域，PostgreSQL 不公開；API 的正式 `CORS_ORIGIN` 不使用 `*`。
- `docker-compose.yml`／`docker-compose.local.yml` 不得作為 Coolify production entrypoint。每個獨立 Resource 都必須記錄 component base directory、Dockerfile、port、healthcheck、公開／私有路由、build／runtime variables、backup 與 rollback；production Compose 只有明確核准的例外才能使用。
- 每次正式部署後檢查 `/api/health`、核心資料寫讀、AI fallback、備份與回滾方式。

## 完成回報

- 回報變更分類、行為差異、關鍵檔案、實際驗證結果、同步文件、未驗證的外部事項、剩餘風險與需要使用者提供的正式環境資料；若沒有文件變更，說明理由。
