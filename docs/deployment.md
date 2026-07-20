# Coolify 部署、更新與回滾

## 部署前準備

- 一台已安裝 Coolify 的 VPS、可用網域與 DNS 管理權限。
- Git repository 能被 Coolify 讀取。
- 量界智算 API key、文字模型 ID、視覺模型 ID。沒有 AI 設定也可先部署並驗證 fallback。
- 兩組不同、至少 24 字元的隨機 PostgreSQL 密碼：管理角色與 App runtime role 各一組。

## 命名契約

- Repository／本機根資料夾：`StepWell_AI`
- Project slug／Coolify project：`stepwell-ai`
- 本機 Docker Compose project：`stepwell_ai`（`docker-compose.yml` 頂層 `name: stepwell_ai`）
- Coolify services：`stepwell-ai-web`、`stepwell-ai-api`、`stepwell-ai-postgres`
- Compose services：`web`、`api`、`postgres`；不設定 `container_name`

## 1. 建立 Coolify resource

1. 在 Coolify 建立 Project／Environment。
2. 新增 Resource，選擇 Docker Compose 並連接 repository。
3. Compose path 指定 repository 根目錄的 `docker-compose.yml`。
4. Coolify 會建置 `api`、`web`，並拉取 `postgres:17-alpine`。
5. 只為 `web` service 的 port `80` 設定正式網域；不要為 `api` 或 `postgres` 建公開 domain。

## 2. 設定環境變數

依根目錄 `.env.example` 加入：

| 變數 | 正式值 | 注意事項 |
|---|---|---|
| `POSTGRES_DB` | `stepwell` 或自訂 | 建立後不要任意更名 |
| `POSTGRES_USER` | `stepwell_admin` | migration／授權管理角色；既有 volume 不任意更名 |
| `POSTGRES_PASSWORD` | 長隨機密碼 A | 管理角色 secret，不提交 repository |
| `APP_DB_USER` | `stepwell_app` | Fastify runtime 最小權限角色 |
| `APP_DB_PASSWORD` | 長隨機密碼 B | 必須與管理密碼不同且至少 16 字元 |
| `EXPO_PUBLIC_API_BASE_URL` | `/api` | Web build-time 公開值 |
| `CORS_ORIGIN` | `https://stepwell.example.com` | 正式環境不要 `*` |
| `TRUST_PROXY_HOPS` | 通常 `2` | Coolify proxy + Web Nginx；若拓樸不同需依實際可信代理數調整 |
| `SEED_DEMO_DATA` | 決賽 `true`；非 demo `false` | 是否自動建立合成資料；`false` 同時關閉 demo reset API 與 App 控制 |
| `AI_BASE_URL` | `https://liangjiewis.com/v1` | 可依 provider 文件調整 |
| `AI_API_KEY` | 量界智算 key | server-side secret |
| `AI_MODEL` | 帳號可用文字模型 ID | 不要使用 placeholder |
| `AI_VISION_MODEL` | 帳號可用視覺模型 ID | 必須真的支持圖片輸入 |
| `AI_TIMEOUT_MS` | `20000` | 避免請求永久卡住 |
| `AI_MAX_REQUESTS_PER_MINUTE` | `12` | 控制濫用與成本 |

`EXPO_PUBLIC_API_BASE_URL` 改變後必須重新 build `web`，只 restart 不會改已產生的 JavaScript bundle。
Compose 會先把管理角色交給 API entrypoint 執行 migration／授權，隨後在同一容器內把連線改成 App role、清除管理連線值，再啟動 server。密碼以分離的 `DB_*` 變數傳入，可包含 `@`、`:` 等 URL 特殊字元，不需手動 URL encode。不要在 Coolify 額外注入 `DATABASE_URL`，避免覆蓋這個切換流程。

目前資料隔離仍使用匿名 installation id，因此這份部署設定只適用於團隊控制的競賽展示。不要把網址當成可公開註冊、蒐集真實健康資料的服務；在完成正式登入與隱私治理前，非 demo 部署至少要關閉 `SEED_DEMO_DATA` 與 demo reset。

## 3. 首次部署驗收

依序檢查：

1. Coolify 顯示 `postgres`、`api`、`web` 均 healthy。
2. `GET https://你的網域/api/health` 回 `status: ok`、`database: connected`。
3. AI 有設定時 health 回 `configured`；未設定時應明確回 `fallback`。
4. Web 能載入、重整子流程不出現 Nginx 404。
5. 建立一筆飲水事件後重新整理，資料仍存在。
6. 拍攝測試圖片，確認 AI 成功或人工 fallback 都能完成紀錄。
7. App／Expo Go 使用 `https://你的網域/api` 能讀取同一資料流。
8. 瀏覽器開發工具沒有 mixed-content、CORS 或 5xx 錯誤。
9. 以資料庫管理角色查 `pg_roles`，確認 `APP_DB_USER` 為 `NOSUPERUSER`、不可建庫／建角色；API 寫讀仍成功。
10. 以不同 `userId` 回應別人的 recommendation 應為 404；無 body 的 DELETE 應為 204。

健康檢查不應依賴量界智算成功，否則外部 AI 短暫異常會讓 Coolify 無限重啟可用的 API。

## 4. PostgreSQL 備份

- `stepwell-postgres` volume 是正式資料，不可在一般更新時刪除。
- 在 Coolify 或 VPS 排程每日備份，備份檔加密並存到另一台主機／可信任 object storage，不能只留同一顆磁碟。
- 至少在決賽前做一次還原演練：建立暫時資料庫、匯入備份、檢查 profile 與事件筆數。
- 執行 `docker compose down -v` 會刪除 volume；正式主機禁止把 `-v` 當普通停止指令。

## 5. 更新流程

1. 在本機跑 API test/build、App lint/typecheck/Web build、Compose build 與 smoke test。
2. 先確認 migration 是向後相容的增量變更，不直接刪欄位或不可逆轉換。
3. 建立資料庫備份。
4. 由 Coolify deploy 新 revision。
5. 重新跑 health、建立事件、bootstrap、圖片 fallback／真實 AI smoke test。
6. 在決賽前保留上一個可用 image／revision，避免臨場 hotfix。

## 6. 回滾

- App／API 程式問題：在 Coolify 重新部署上一個已驗證 revision。
- AI 問題：先清空／切換模型設定，讓規則 fallback 接手，不需回滾資料庫。
- migration 問題：停止寫入、保留現場、以部署前備份還原；不要直接刪 volume。
- VPS 故障：在另一台 Coolify 主機重建 Compose，還原 PostgreSQL 備份，更新 DNS。

## 7. 本機部署驗證

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.local.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build -d
curl http://localhost:8080/api/health
curl "http://localhost:8080/api/bootstrap?userId=demo_student_001"
docker compose -f docker-compose.yml -f docker-compose.local.yml down
```

本機 override 公開 Web `8080`、API `3001`、PostgreSQL `5433`；正式 Compose 不公開這些 host ports。
若 port 已被其他專案占用，可在 `.env` 設 `WEB_HOST_PORT`、`API_HOST_PORT`、`POSTGRES_HOST_PORT`，不需修改 Compose。

2026-07-19 已以隔離的 Docker project 完成兩種本機驗證：`SEED_DEMO_DATA=false` 時三個 service healthy、bootstrap 不建立合成資料且 demo reset 回 `404`；`true` 時三個 service healthy、Web 可寫入飲水資料並立即更新摘要。兩種模式均確認 API `no-store`／基本安全 headers 與首頁 `no-cache` 生效。

## 尚未自動完成的外部項目

repository 無法代替使用者決定或提供 VPS IP、Coolify 登入、Git 來源、正式網域、DNS、量界智算密鑰與模型 ID。這些真值只填在 Coolify，不要回寫 Git。
