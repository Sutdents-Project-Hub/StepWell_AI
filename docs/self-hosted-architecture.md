# StepWell 自架架構

## 目標

在自己的 VPS 以 Coolify 管理一套可重複部署的 StepWell：同一個公開 HTTPS 網域同時提供 Web 與 `/api`，PostgreSQL 和 Fastify 只存在內部 Docker network，量界智算金鑰只在後端。

`app/` 與 `backend/` 分別是 Expo 與 Fastify 的固定 component root。兩者 manifest 直接位於 component 根目錄，不增加 project-name、framework-name 或其他分類包層。

```mermaid
flowchart LR
    U["iOS／Android／Web 使用者"] -->|"HTTPS"| W["Nginx + Expo Web\n公開 service: web:80"]
    W -->|"靜態檔"| U
    W -->|"/api reverse proxy"| A["Fastify API\n內部 service: api:3000"]
    A -->|"參數化 SQL"| P["PostgreSQL 17\n私有 volume"]
    A -->|"OpenAI-compatible HTTPS\n圖片不落地"| L["量界智算"]
    A -->|"timeout／schema 失敗"| F["規則與手動 fallback"]
    M["Expo App"] -->|"https://domain/api"| W
```

## Docker services

| Service | Image／來源 | 公開性 | 持久資料 | 健康檢查 |
|---|---|---|---|---|
| `web` | `app/Dockerfile`，Expo static export + Nginx | 唯一綁網域，port 80 | 無 | `GET /` |
| `api` | `backend/Dockerfile`，Node.js 22 | 僅 Compose network | 無 | `GET /api/health`，包含 DB 狀態 |
| `postgres` | `postgres:17-alpine` | 不綁公開網域／port | `stepwell-postgres` volume | `pg_isready` |

`api` 等待資料庫 healthy。entrypoint 先以 `POSTGRES_USER` 管理角色執行 migration、建立／更新 `APP_DB_USER` 並授與既有／未來資料表所需 CRUD 權限，接著清除管理連線設定並以 App role 啟動 Fastify；`web` 等待 API healthy。若量界智算未設定，API health 仍可為 healthy，但會清楚回報 `fallback`。

## 為何採單一網域

- Web 用相對路徑 `/api`，沒有跨網域 cookie／CORS 與環境漂移。
- Coolify 只需替 `web` 設定 TLS 和網域。
- Fastify 與 PostgreSQL 不直接暴露到 Internet，縮小攻擊面。
- 行動 App 也能使用同一個 `https://domain/api`，不需第二個 API 網域。

## PostgreSQL

關聯表包含 `profiles`、`wellness_events`、`recommendations`、`recommendation_responses` 與 `daily_goal_adjustments`。所有使用者資料以匿名 `user_id` 關聯並設 cascade delete；匿名 id 不是 authentication，正式公開前仍需 token subject。事件時間另有索引供七日查詢。migration 位於 `backend/migrations/`，以 PostgreSQL advisory lock 防止同時啟動時重複套用。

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

Coolify 可直接從 repository 的 Docker Compose 建置 application；服務 health check 會影響部署是否成功。PostgreSQL 資料使用 persistent volume，正式環境另需 Coolify／VPS 層定期備份。

參考：[Coolify Applications](https://www.coolify.io/docs/resources/applications/index)、[Coolify Health Checks](https://coolify.io/docs/knowledge-base/health-checks)、[Coolify Destinations](https://coolify.io/docs/knowledge-base/destinations/index)。

## 目前安全邊界

- 匿名 installation id 是競賽 demo 方案，不是身份驗證。知道他人 userId 理論上可存取資料，因此不應直接當正式公眾健康服務。
- API 有 body schema、圖片 data URL 大小界線、rate limit、timeout、CORS 與安全錯誤 envelope。
- 正式對外服務前需加入登入／token subject、同意與保留政策、集中式 log／metrics、濫用告警與還原演練。
- 正式環境必須指定 HTTPS `CORS_ORIGIN`；production 使用 `*` 會拒絕啟動。`TRUST_PROXY_HOPS` 必須等於 API 前的可信代理層數（預設 Coolify + Nginx 為 2，本機 Nginx 為 1）。
