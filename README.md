# StepWell AI 生活助手

> 中學生黑客松決賽作品｜Expo Universal App + Fastify + PostgreSQL + 量界智算 + Coolify

StepWell 是給學生與久坐族的 AI 微習慣助手。使用者能在幾秒內記錄飲水、飲品、久坐、睡眠與心情；系統整理最近七天資料，只提出一個現在做得到的小行動，並提供「現在完成、10 分鐘後提醒、今天降低目標」三種選擇。

本 repository 已包含可運行的 App／Web、API、資料庫 migration、AI fallback、Docker Compose 與 Coolify 部署設定。系統是生活習慣輔助工具，不提供診斷、治療或疾病預測。

## 命名對照

| 用途 | 名稱 |
|---|---|
| GitHub repository／本機根資料夾 | `StepWell_AI` |
| Project slug／Coolify project | `stepwell-ai` |
| 本機 Docker Compose project | `stepwell_ai` |
| Coolify services | `stepwell-ai-web`、`stepwell-ai-api`、`stepwell-ai-postgres` |

主要 `docker-compose.yml` 明確設定 `name: stepwell_ai`；Compose services 使用 `web`、`api`、`postgres` 且不設定 `container_name`。

## 已完成的核心流程

- Android、iOS、Web 共用的響應式介面與匿名裝置識別。
- 飲水、飲品、睡眠、心情、久坐快速紀錄；飲水、飲品與久坐可輸入安全範圍內的自訂數值。
- 相機／相簿圖片壓縮後送至後端，由量界智算相容 API 估算飲品種類、液面比例與信心值；結果必須由使用者確認。
- PostgreSQL 保存 profile、事件、建議、單次回應與當日飲水目標調整；原始圖片不落地。
- 規則引擎先選安全且可解釋的微行動，AI 只潤飾文字；AI 無設定或失敗時仍有固定模板可用。
- 七日飲水趨勢、各類紀錄覆蓋率、達標／連續天數、四項生活摘要、以配對資料計算的描述性比較與非因果聲明。
- 課表／安靜時段避讓、考試週的輕量任務、可稽核的個人能量與徽章、demo 資料重建與資料刪除。

## 架構

| 元件 | 技術 | 部署責任 |
|---|---|---|
| `app/` | Expo SDK 57、React Native、Expo Router、TypeScript | 同一程式輸出 iOS、Android 與 Web；Web 由 Nginx 提供 |
| `backend/` | Fastify、Node.js 22、TypeScript、Zod、Vitest | REST API、規則建議、AI 編排與資料存取 |
| `postgres` | PostgreSQL 17 | 結構化使用者偏好、事件、建議與回應 |
| `web` | Expo static export + Nginx | 靜態網站與 `/api` reverse proxy |
| AI | 量界智算 OpenAI-compatible API | 影像結構化分析與支持性文案；模型 ID 由帳號設定 |
| 部署 | Docker Compose + Coolify | VPS 上的建置、健康檢查、HTTPS、環境變數與備份 |

完整資料流見 [自架架構](docs/self-hosted-architecture.md)，框架比較見 [技術決策](docs/technology-decision.md)。

本專案採固定 component roots：Expo 直接位於 `app/`，Fastify 直接位於 `backend/`。兩者的 `package.json` 都直接位於 component 根目錄，不增加 project-name、framework-name 或其他分類包層。

## 最快啟動：Docker

需求：Docker Engine 與 Docker Compose。

```bash
cp .env.example .env
# 編輯 .env，至少設定不同的 POSTGRES_PASSWORD、APP_DB_PASSWORD；AI 可先留空測試 fallback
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

1. 將 repository 接到 Coolify，建立 Docker Compose resource，指定根目錄 `docker-compose.yml`。
2. 只把公開網域綁到 `web` service 的 port `80`；`api` 與 `postgres` 保持私有。
3. 將根目錄 `.env.example` 的變數加入 Coolify。設定彼此不同的管理／App DB 強密碼、`CORS_ORIGIN=https://你的網域`、正確的 `TRUST_PROXY_HOPS`，並填入量界智算金鑰與實際模型 ID；決賽展示用 `SEED_DEMO_DATA=true`，非 demo 環境應設為 `false`。
4. 部署後檢查 `https://你的網域/api/health`，再測試建立紀錄與七日摘要。
5. 為 PostgreSQL volume 設定定期備份並實際演練還原。

完整步驟、更新與回滾見 [部署手冊](docs/deployment.md)。

## 環境與秘密

- `AI_API_KEY`、資料庫密碼只放在 API／Coolify server-side environment，絕不寫入 App。
- 所有 `EXPO_PUBLIC_*` 都會進入公開 bundle，只能放公開 URL。
- 不提交真實 `.env`、憑證、學生個資、健康紀錄、原始照片、合約或商業文件。
- 未設定 AI 時，系統會明確使用規則與手動輸入 fallback，不會把假結果冒充即時 AI。
- `SEED_DEMO_DATA=true` 時才顯示／啟用示範資料重建；設為 `false` 會同時關閉 App 控制與 API endpoint。
- 目前採匿名 installation id，適合受限的競賽 demo，不可當作公開服務的登入機制；正式公開前仍需加入真正的身分驗證與未成年人資料治理。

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

本機 Docker Compose 已可建置與啟動；尚未代替使用者登入 VPS、Coolify、DNS 或量界智算帳號，也未建立正式網域與正式秘密。部署時只需補上 VPS／Coolify 的實際環境變數與網域。
