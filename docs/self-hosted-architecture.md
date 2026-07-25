# StepWell 自架架構

## 目標

在自己的 VPS 以 Coolify 管理一套可重複部署的 StepWell：Web 與 API 各自為 Dockerfile Application，PostgreSQL 是受管私有 Resource，量界智算金鑰只在後端。根目錄 Compose 僅用於本機三容器整合驗證，不能作為 Coolify production entrypoint。

`app/` 與 `backend/` 分別是 Expo 與 Fastify 的固定 component root。兩者 manifest 直接位於 component 根目錄，不增加 project-name、framework-name 或其他分類包層。

```mermaid
flowchart LR
    U["iOS／Android／Web 使用者"] -->|"HTTPS"| W["Nginx + Expo Web\nCoolify Web Resource: :80"]
    W -->|"靜態檔"| U
    U -->|"HTTPS /api"| A["Fastify API\nCoolify API Resource: :3000"]
    A -->|"參數化 SQL"| P["PostgreSQL 17\n私有 volume"]
    A -->|"OpenAI-compatible HTTPS\n圖片不落地"| L["量界智算"]
    A -->|"timeout／schema 失敗"| F["規則與手動 fallback"]
    M["Expo App"] -->|"https://api.<your-domain>/api"| A
```

## Coolify Resources 與本機 Compose

| Service | Image／來源 | 公開性 | 持久資料 | 健康檢查 |
|---|---|---|---|---|
| `stepwell-ai-web` | `app/Dockerfile`，Expo static export + Nginx | 獨立 HTTPS 網域，port 80 | 無 | `GET /` |
| `stepwell-ai-api` | `backend/Dockerfile`，Node.js 22 | 獨立 HTTPS API 網域，port 3000 | 無 | Dockerfile Node.js `GET /api/health`，包含 DB 狀態 |
| `stepwell-ai-postgres` | Coolify PostgreSQL 17 Database | 不綁公開網域／port | Coolify managed volume／backup | Coolify database readiness |

API 連受管資料庫後，entrypoint 先以 `DB_HOST`、`DB_PORT`、`DB_NAME`、`DB_USER`、`DB_PASSWORD` 所指的管理角色執行 migration、建立／更新 `APP_DB_USER` 並授與既有／未來資料表所需 CRUD 權限，接著清除管理連線設定並以 App role 啟動 Fastify。Web build 時把公開 API URL 編入 bundle；若量界智算未設定，API health 仍可為 healthy，但會清楚回報 `fallback`。本機 Compose 仍可把 `/api` proxy 到 `api:3000`，但該 service name 不存在於 production。

## 為何 production 採獨立 Resources

- Web、API、資料庫可各自建置、health check、回滾與調整資源，不會把本機 Compose 拓樸耦合成正式服務。
- PostgreSQL 永遠不公開；API 的公開 HTTPS URL 是 Web 與原生 App 的明確、非秘密呼叫端點，API 以精確 CORS origin 限制 Web。
- Web build variable 與 API runtime secret 分離；前端 bundle 不可取得資料庫或 AI credentials。
- 本機 Compose 保留相同 Dockerfile 供整合測試，但其 `api`／`postgres` service names 與 volumes 不可被當作 production contract。

## PostgreSQL

關聯表包含 `accounts`、`auth_sessions`、`profiles`、`wellness_events`、`recommendations`、`recommendation_responses` 與 `daily_goal_adjustments`。帳戶 Email 唯一且密碼只存 Argon2id hash；session 只存 token hash、有效期限與撤銷狀態。所有健康資料以 server 從 session subject 取得的 `user_id` 關聯並設 cascade delete。事件時間另有索引供七日查詢。migration 位於 `backend/migrations/`，以 PostgreSQL advisory lock 防止同時啟動時重複套用。

不用在本階段加入 Redis、queue、object storage 或 Kubernetes：目前流量與同步工作不需要，會增加故障點。原始圖片不保存，因此也不需要圖片 bucket。

## 量界智算

後端將 provider 視為 OpenAI-compatible chat completions service：

- Base URL：預設 `https://liangjiewis.com/v1`，可由 `AI_BASE_URL` 覆寫。
- Endpoint：`POST /chat/completions`。
- `AI_MODEL`：支持性建議文案。
- `AI_VISION_MODEL`：飲品／容器圖片結構化分析。
- Provider 的模型 ID 可能依帳號與當期方案不同，必須以量界智算控制台提供的實際名稱設定。

API 對外部回應再做 Zod 驗證，不直接信任模型 JSON。圖片不寫磁碟或 PostgreSQL；timeout、429、非 JSON、schema 錯誤時回到手動輸入。官方入口：[量界智算](https://liangjiewis.com/)；設定文件入口：[API 文件](https://liangjiewis.com/cfg/doc.html)。

## Coolify 對應

在同一個 Coolify project／environment 建立 PostgreSQL Database `stepwell-ai-postgres`、API Dockerfile Application `stepwell-ai-api`（Base Directory `/backend`、Dockerfile `/Dockerfile`、port 3000、使用 Dockerfile 內建 Node.js `/api/health` healthcheck）及 Web Dockerfile Application `stepwell-ai-web`（Base Directory `/app`、Dockerfile `/Dockerfile`、port 80、Coolify `GET localhost:80/` healthcheck）。目前部署對應的公開 origin 是 `https://stepwell-ai-web.beioverworked.com` 與 `https://stepwell-ai-api.beioverworked.com`；Web build variable 為 `EXPO_PUBLIC_API_BASE_URL=https://stepwell-ai-api.beioverworked.com/api`，API 的 `CORS_ORIGIN` 為 Web origin，資料庫只使用 internal connection values。根目錄 Compose 不上傳或選作 Coolify Application。

參考：[Coolify Applications](https://www.coolify.io/docs/resources/applications/index)、[Coolify Health Checks](https://coolify.io/docs/knowledge-base/health-checks)、[Coolify Destinations](https://coolify.io/docs/knowledge-base/destinations/index)。

## 目前安全邊界

- Web 與 API 使用不同 origin、但同一個 registrable HTTPS domain 的子網域時，Web 可帶 API domain 的 HttpOnly session cookie；Expo 原生 App 用 Authorization header 傳送系統安全儲存的 session token。API 不信任 client 自報 user id。部署時必須確認 cookie `SameSite`、`Secure`、CORS credentials 與實際兩個 HTTPS domain 相容。
- API 有 body schema、圖片 data URL 大小界線、登入／AI route rate limit、cookie Origin 檢查、timeout、CORS 與安全錯誤 envelope。
- 正式對外服務前仍需完成信箱驗證、忘記密碼、未成年人同意與保留政策、集中式 log／metrics、濫用告警與還原演練。
- 正式環境必須指定 HTTPS `CORS_ORIGIN`；production 使用 `*` 會拒絕啟動。`TRUST_PROXY_HOPS` 必須等於 API 前的可信代理層數（獨立 Coolify API Resource 通常為 1，本機 Nginx 為 1），以實際 proxy 拓樸驗證為準。
