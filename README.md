# StepWell AI 生活助手

> 中學生黑客松決賽作品｜Expo Universal App + Fastify + PostgreSQL + 量界智算 + Coolify

StepWell 是給學生與久坐族的 AI 微習慣助手。使用者能在幾秒內記錄飲水、飲品、久坐、睡眠與心情；系統整理最近七天資料，只提出一個現在做得到的小行動，並提供「現在完成、10 分鐘後提醒、今天降低目標」三種選擇。

本 repository 已包含可運行的 App／Web、API、資料庫 migration、AI fallback、本機 Docker Compose 與 Coolify Dockerfile Resource 部署設定。系統是生活習慣輔助工具，不提供診斷、治療或疾病預測。

## 命名對照

| 用途 | 名稱 |
|---|---|
| GitHub repository／本機根資料夾 | `StepWell_AI` |
| Project slug／Coolify project | `stepwell-ai` |
| 本機 Docker Compose project | `stepwell_ai` |
| Coolify services | `stepwell-ai-web`、`stepwell-ai-api`、`stepwell-ai-postgres` |

根目錄 `docker-compose.yml` 明確設定 `name: stepwell_ai`，只供本機整合驗證；services 使用 `web`、`api`、`postgres` 且不設定 `container_name`。正式 Coolify production 使用三個獨立 Resources：`stepwell-ai-web`（`app/Dockerfile`）、`stepwell-ai-api`（`backend/Dockerfile`）與 `stepwell-ai-postgres`（受管 PostgreSQL）。

## 已完成的核心流程

- Android、iOS、Web 共用的響應式介面，以及 Email／密碼註冊、登入與跨裝置同步。
- 飲水、飲品、睡眠、心情、久坐快速紀錄；飲水、飲品與久坐可輸入安全範圍內的自訂數值。
- 相機／相簿圖片壓縮後送至後端，由量界智算相容 API 估算飲品種類、液面比例與信心值；結果必須由使用者確認。
- PostgreSQL 保存帳戶、可撤銷登入工作階段、profile、事件、建議、單次回應與當日飲水目標調整；原始圖片不落地。
- 規則引擎先選安全且可解釋的微行動，AI 只潤飾文字；AI 無設定或失敗時仍有固定模板可用。
- 七日飲水趨勢、各類紀錄覆蓋率、達標／連續天數、四項生活摘要、以配對資料計算的描述性比較與非因果聲明。
- 課表／安靜時段避讓、考試週的輕量任務、可稽核的個人能量與徽章、demo 資料重建與資料刪除。

## 架構

| 元件 | 技術 | 部署責任 |
|---|---|---|
| `app/` | Expo SDK 57、React Native、Expo Router、TypeScript | 同一程式輸出 iOS、Android 與 Web；Web 由 Nginx 提供 |
| `backend/` | Fastify、Node.js 22、TypeScript、Zod、Vitest | REST API、規則建議、AI 編排與資料存取 |
| `postgres` | PostgreSQL 17 | 結構化使用者偏好、事件、建議與回應 |
| `web` | Expo static export + Nginx | 靜態網站；`/api` reverse proxy 僅供本機 Compose 整合驗證 |
| AI | 量界智算 OpenAI-compatible API | 影像結構化分析與支持性文案；模型 ID 由帳號設定 |
| 部署 | 本機 Compose + Coolify Dockerfile Resources | VPS 上每個元件各自建置、健康檢查、HTTPS、環境變數與備份 |

完整資料流見 [自架架構](docs/self-hosted-architecture.md)，框架比較見 [技術決策](docs/technology-decision.md)。

本專案採固定 component roots：Expo 直接位於 `app/`，Fastify 直接位於 `backend/`。兩者的 `package.json` 都直接位於 component 根目錄，不增加 project-name、framework-name 或其他分類包層。

## 最快啟動：Docker

需求：Docker Engine 與 Docker Compose。

```bash
cp .env.example .env
# 編輯 .env，至少設定不同的 POSTGRES_PASSWORD、APP_DB_PASSWORD；AI 可先留空測試 fallback
# 若改用 WEB_HOST_PORT，CORS_ORIGIN 也必須改成相同的 http://localhost:<web-port>。
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build
```

開啟 `http://localhost:8080`，健康檢查為 `http://localhost:8080/api/health`。本機 PostgreSQL 若需直接連線，使用 port `5433`。

停止容器：

```bash
docker compose -f docker-compose.yml -f docker-compose.local.yml down
```

## 分開開發

API 需要可用的 PostgreSQL。可只用 Docker 啟動資料庫，再分別啟動兩個 Node 專案；本機第一次先用管理角色執行 provision，之後把 `backend/.env` 的 `DATABASE_URL` 改成 App role 再啟動 server。

```bash
cd backend
cp .env.example .env
npm ci
npm run db:provision
# 將 DATABASE_URL 改為 stepwell_app 連線後：
npm run dev
```

```bash
cd app
cp .env.example .env
npm ci
npm run start
```

Expo Go 必須把 `EXPO_PUBLIC_API_BASE_URL` 改成電腦區網位址，例如 `http://192.168.1.100:3000/api`；手機不能用電腦的 `localhost`。

## 品質檢查

```bash
cd backend
npm run check

cd ../app
npm run lint
npm run typecheck
npm run build-web
```

## Coolify 部署

1. 在同一個 Coolify project／environment 建立受管 PostgreSQL 17 Database `stepwell-ai-postgres`；不公開 port，先設定備份與還原演練。
2. 建立 Dockerfile Application `stepwell-ai-api`：Base Directory=`/backend`、Dockerfile Location=`/Dockerfile`、port=`3000`。映像使用 Dockerfile 內建 Node.js `/api/health` healthcheck；若 runtime 沒有 `curl`／`wget`，不要額外設定 Coolify HTTP custom healthcheck。API 使用 Database Resource 的 internal connection values、runtime secrets 與 `CORS_ORIGIN=https://<web-domain>`；`TRUST_PROXY_HOPS` 以實際 Coolify proxy 層數為準，通常是 `1`。
3. 建立 Dockerfile Application `stepwell-ai-web`：Base Directory=`/app`、Dockerfile Location=`/Dockerfile`、port=`80`、healthcheck=`/`。Web build variable `EXPO_PUBLIC_API_BASE_URL=https://<api-domain>/api` 是公開值；不得把 API key、資料庫密碼或 internal hostname 放進 bundle。
4. 先部署 API 並驗證 `https://<api-domain>/api/health`，再部署 Web；測試核心資料流程、七日摘要、CORS 與原生 App 對公開 API 的存取。
5. `docker-compose.yml` 與 `docker-compose.local.yml` 只供本機驗證，絕不新增為 Coolify production Compose Resource。

完整步驟、更新與回滾見 [部署手冊](docs/deployment.md)。

## 環境與秘密

- `AI_API_KEY`、資料庫密碼只放在 API／Coolify server-side environment，絕不寫入 App。
- 所有 `EXPO_PUBLIC_*` 都會進入公開 bundle，只能放公開 URL。
- 不提交真實 `.env`、憑證、學生個資、健康紀錄、原始照片、合約或商業文件。
- 未設定 AI 時，系統會明確使用規則與手動輸入 fallback，不會把假結果冒充即時 AI。
- `SEED_DEMO_DATA=true` 時才顯示／啟用示範資料重建；設為 `false` 會同時關閉 App 控制與 API endpoint。
- 密碼僅以 Argon2id 雜湊保存在資料庫；Web session 使用 HttpOnly cookie，原生 App 只以系統安全儲存保留不透明 session token，不保存健康紀錄。
- 帳號 MVP 尚未包含信箱驗證、忘記密碼、家長同意與資料保存政策；正式公開給未成年人前仍需完成治理與法規評估。

## 文件索引

- [學生前端開發與 GitHub 協作教學](docs/student-frontend-guide.md)：學生只負責前端時的軟體安裝、Expo Web 預覽、VS Code、Git branch／PR 與每日操作流程。
- [完整產品規格](docs/product-spec.md)
- [專案範圍與驗收](docs/project-overview.md)
- [技術決策：Flutter vs React Native](docs/technology-decision.md)
- [Coolify／PostgreSQL／量界智算架構](docs/self-hosted-architecture.md)
- [部署與回滾](docs/deployment.md)
- [資料模型與保存策略](docs/data-and-storage.md)
- [AI 與外部整合](docs/integrations.md)
- [安全與隱私](docs/security-and-privacy.md)
- [決賽評分與展示腳本](docs/competition.md)

## 授權

本專案採用 MIT License，詳見 [LICENSE](LICENSE)。

## 目前部署狀態

本機 Docker Compose 已可建置與啟動；它只驗證本機三容器拓樸。2026-07-25 已在指定 Coolify environment 建立 `stepwell-ai-postgres`（私有 PostgreSQL 17）、`stepwell-ai-api` 與 `stepwell-ai-web` 三個獨立 Resources，並觸發 API／Web 的 `main` branch 部署；Web 已通過 Coolify healthcheck。API 使用 Dockerfile 內建的 Node.js `/api/health` healthcheck；AI key 依部署需求刻意未填，模型預設為 `gpt-4o-mini`。DNS／TLS 傳播、API 最終部署狀態、核心資料流程與備份還原仍須在正式環境逐項驗收。
