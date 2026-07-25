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

## 1. 建立三個獨立 Coolify Resources

根目錄 `docker-compose.yml` 與 `docker-compose.local.yml` **只供本機三容器整合驗證**；不要把它們選成 Coolify production Resource。

1. 在 Coolify 建立 Project `stepwell-ai` 與實際使用的 Environment。
2. 建立受管 PostgreSQL 17 Database `stepwell-ai-postgres`；不設定 public port 或 domain，先啟用備份並取得 internal connection values。
3. 建立 Dockerfile Application `stepwell-ai-api`：repository branch 使用實際正式 branch；Base Directory=`/backend`、Dockerfile Location=`/Dockerfile`、port=`3000`。目前映像本身以 Node.js 執行 `/api/health` 的 Dockerfile healthcheck；若 runtime 未提供 `curl` 或 `wget`，不要重複設定 Coolify HTTP custom healthcheck。API 只使用 Database Resource 的 internal connection values。
4. 建立 Dockerfile Application `stepwell-ai-web`：同一 repository；Base Directory=`/app`、Dockerfile Location=`/Dockerfile`、port=`80`、healthcheck=`GET localhost:80/`。Web 與 API 各自設定 HTTPS domain，例如 `https://stepwell.<your-domain>` 與 `https://api.stepwell.<your-domain>`；兩者應使用同一 registrable domain，讓 Web 的 HttpOnly session cookie 維持 same-site。
5. 先部署 API 並驗證 health，再用 Web build variable 指向 API 公開 URL 後部署 Web。PostgreSQL 永遠不公開到 Internet。

## 2. 設定環境變數

依根目錄 `.env.example` 加入：

| 變數 | 正式值 | 注意事項 |
|---|---|---|
| `NODE_ENV`、`HOST`、`PORT` | `production`、`0.0.0.0`、`3000` | API Resource runtime values |
| `DB_HOST`、`DB_PORT`、`DB_NAME` | Coolify Database Resource 的 internal host、`5432`、實際 database name | 不要使用公開 port 或 `DATABASE_URL` |
| `DB_USER`、`DB_PASSWORD` | Coolify Database Resource 的管理角色與密碼 | migration／授權管理角色；密碼是 server-side secret，不提交 repository |
| `APP_DB_USER` | `stepwell_app` | Fastify runtime 最小權限角色 |
| `APP_DB_PASSWORD` | 長隨機密碼 B | 必須與管理密碼不同且至少 16 字元 |
| `EXPO_PUBLIC_API_BASE_URL` | `https://api.stepwell.<your-domain>/api` | 只給 Web Resource 的 build-time 公開值；改變後必須重建 Web |
| `CORS_ORIGIN` | `https://stepwell.<your-domain>` | 只給 API Resource 的 runtime value；正式環境不要 `*` |
| `TRUST_PROXY_HOPS` | 通常 `1` | 獨立 API Resource 前通常只有 Coolify proxy；若拓樸不同需依實際可信代理數調整 |
| `SEED_DEMO_DATA` | 決賽 `true`；非 demo `false` | 是否開啟登入後手動重建合成資料；`false` 同時關閉 demo reset API 與 App 控制 |
| `AUTH_SESSION_TTL_HOURS` | `168` | 可撤銷帳號 session 的有效時數；Web 用 HttpOnly cookie、原生 App 用安全儲存 token |
| `AI_BASE_URL` | `https://liangjiewis.com/v1` | 可依 provider 文件調整 |
| `AI_API_KEY` | 量界智算 key | server-side secret |
| `AI_MODEL` | `gpt-4o-mini` | 已依本次部署設定；實際 provider 是否可用仍須以帳號驗證 |
| `AI_VISION_MODEL` | `gpt-4o-mini` | 已依本次部署設定；必須確認 provider 帳號真的支持圖片輸入 |
| `AI_TIMEOUT_MS` | `20000` | 避免請求永久卡住 |
| `AI_MAX_REQUESTS_PER_MINUTE` | `12` | 控制濫用與成本 |

`EXPO_PUBLIC_API_BASE_URL` 只設在 Web Resource 的 build variables，改變後必須重新 build Web，不能只 restart。其餘表格值屬 API Resource runtime variables；`DB_PASSWORD`、`APP_DB_PASSWORD`、`AI_API_KEY` 必須標記為 secret，不能放進 Web 或 Compose build arg。
API container 會先以管理角色執行 migration／授權，隨後在同一容器內把連線改成 App role、清除管理連線值，再啟動 server。密碼以分離的 `DB_*` 變數傳入，可包含 `@`、`:` 等 URL 特殊字元，不需手動 URL encode。不要在 Coolify 額外注入 `DATABASE_URL`，避免覆蓋這個切換流程。

資料 API 現在依登入 session 隔離帳戶，不能由 client 指定 `userId`。不過帳號功能尚未有信箱驗證、忘記密碼、家長同意或正式保存政策；公開蒐集未成年人健康資料前仍需完成這些治理。非 demo 部署至少要關閉 `SEED_DEMO_DATA` 與 demo reset。

## 3. 首次部署驗收

依序檢查：

1. Coolify 顯示 `stepwell-ai-postgres`、`stepwell-ai-api`、`stepwell-ai-web` 均 healthy。
2. `GET https://api.stepwell.<your-domain>/api/health` 回 `status: ok`、`database: connected`。
3. AI 有設定時 health 回 `configured`；未設定時應明確回 `fallback`。
4. Web 能載入、重整子流程不出現 Nginx 404，且 browser 對 API 的跨 origin CORS 請求可正常讀寫核心資料流程。
5. 建立一筆飲水事件後重新整理，資料仍存在。
6. 拍攝測試圖片，確認 AI 成功或人工 fallback 都能完成紀錄。
7. App／Expo Go 使用 `https://api.stepwell.<your-domain>/api` 能讀取同一資料流。
8. 瀏覽器開發工具沒有 mixed-content、CORS 或 5xx 錯誤。
9. 以資料庫管理角色查 `pg_roles`，確認 `APP_DB_USER` 為 `NOSUPERUSER`、不可建庫／建角色；API 寫讀仍成功。
10. 未登入 `POST /api/bootstrap` 應為 401；A 帳戶的 session 不可讀寫或刪除 B 帳戶資料；登出或刪帳後舊 session 應為 401。

健康檢查不應依賴量界智算成功，否則外部 AI 短暫異常會讓 Coolify 無限重啟可用的 API。

## 4. PostgreSQL 備份

- `stepwell-ai-postgres` 的 Coolify managed volume 是正式資料，不可在一般 application 更新時刪除。
- 在 Coolify Database Resource 或 VPS 排程每日備份，備份檔加密並存到另一台主機／可信任 object storage，不能只留同一顆磁碟。
- 至少在決賽前做一次還原演練：建立暫時資料庫、匯入備份、檢查 profile 與事件筆數。
- `docker compose down -v` 只會刪除本機驗證資料；它不是 production 管理指令，正式主機禁止把 `-v` 當普通停止指令。

## 5. 更新流程

1. 在本機跑 API test/build、App lint/typecheck/Web build、Compose build 與 smoke test。
2. 先確認 migration 是向後相容的增量變更，不直接刪欄位或不可逆轉換。
3. 建立資料庫備份。
4. 由 Coolify 分別 deploy API 與 Web 的新 revision；先確認 API health，再部署使用相容 API URL 的 Web build。
5. 重新跑 API health、Web 核心資料流程、建立事件、bootstrap、圖片 fallback／真實 AI smoke test。
6. 在決賽前保留上一個可用 image／revision，避免臨場 hotfix。

## 6. 回滾

- App／API 程式問題：在各自的 Coolify Dockerfile Resource 重新部署上一個已驗證 revision。
- AI 問題：先清空／切換模型設定，讓規則 fallback 接手，不需回滾資料庫。
- migration 問題：停止寫入、保留現場、以部署前備份還原；不要直接刪 volume。
- VPS 故障：在另一台 Coolify 主機分別重建 PostgreSQL、API、Web Resources，還原 PostgreSQL 備份，更新 DNS。

## 7. 本機部署驗證

```bash
cp .env.example .env
docker compose -f docker-compose.yml -f docker-compose.local.yml config --quiet
docker compose -f docker-compose.yml -f docker-compose.local.yml up --build -d
curl http://localhost:8080/api/health
curl -c /tmp/stepwell-cookie -H 'content-type: application/json' \
  -d '{"email":"demo@example.com","password":"Stepwell2026"}' \
  http://localhost:8080/api/auth/register
curl -X POST -b /tmp/stepwell-cookie http://localhost:8080/api/bootstrap
docker compose -f docker-compose.yml -f docker-compose.local.yml down
```

本機 override 公開 Web `8080`、API `3001`、PostgreSQL `5433`；production 不使用 Compose host ports。
若 port 已被其他專案占用，可在 `.env` 設 `WEB_HOST_PORT`、`API_HOST_PORT`、`POSTGRES_HOST_PORT`，不需修改 Compose。若改動 `WEB_HOST_PORT`，`CORS_ORIGIN` 也必須精確改為相同的 `http://localhost:<web-port>`，再重啟 API；這是 cookie 寫入請求的必要來源檢查，不能為了本機方便改成 `*`。

2026-07-25 已以最新登入 revision 驗證本機 Docker 三個 service healthy：兩個合成帳戶均可註冊；A 寫入的紀錄可由 A 的第二個 session 重新讀取，B 的摘要不包含該紀錄；刪除 A 後其舊 session 回 `401`。驗證用帳戶與 session 已在測試後刪除。

## 2026-07-25 Coolify 執行紀錄與尚未完成的外部項目

- 已在指定 project／production environment 使用 `Sutdents Project` GitHub App source 的 `StepWell_AI:main` 建立 `stepwell-ai-postgres`、`stepwell-ai-api`、`stepwell-ai-web`；資料庫為私有 PostgreSQL 17，API／Web deployment 已觸發，Web 已通過 Coolify healthcheck。
- 已配置 API domain `https://stepwell-ai-api.beioverworked.com`、Web domain `https://stepwell-ai-web.beioverworked.com`、精確 CORS origin、`gpt-4o-mini` 模型與 Web build API URL；`AI_API_KEY` 依需求未填。
- DNS／TLS、API 最終部署狀態、核心帳戶／資料流程、AI fallback、異機備份與還原仍須由正式環境驗收。Coolify 只會取得 Git repository 的已推送 revision；本機未提交變更不會自動進入這次部署。
