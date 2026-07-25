# StepWell Fastify API

Node.js 22、Fastify、TypeScript、PostgreSQL 與 Zod 後端，負責輸入驗證、事件保存、七日統計、規則建議、量界智算編排與安全 fallback。

## 指令

```bash
npm ci
npm run db:migrate
npm run db:provision
npm run dev
npm run test
npm run build
npm run check
npm run start
```

`npm run check` 會依序執行測試與 TypeScript build。開發伺服器預設為 `http://localhost:3000`。

## API

| Method | Path | 用途 |
|---|---|---|
| `GET` | `/api/health` | PostgreSQL 連線、AI 設定與 fallback 狀態 |
| `POST` | `/api/auth/register` | 以 Email／密碼建立帳號並建立登入 session |
| `POST` | `/api/auth/login` | 登入並建立新的 session |
| `POST` | `/api/auth/logout` | 撤銷目前 session 並清除 Web cookie |
| `GET` | `/api/auth/me` | 讀取目前登入帳戶 |
| `POST` | `/api/bootstrap` | 依目前帳戶生成並讀取 profile、今日紀錄、七日摘要、個人能量與目前建議 |
| `POST` | `/api/events` | 新增確認後的飲水、飲品、睡眠、心情或久坐事件 |
| `PATCH` | `/api/profile` | 更新顯示名稱、目標、容器、固定課表、安靜時段、考試週與語氣 |
| `POST` | `/api/analyze-image` | 單次影像分析；圖片不持久保存 |
| `POST` | `/api/recommendations/respond` | 保存一次完成、稍後或降低目標的選擇；補水建議降低時建立當日調整目標 |
| `POST` | `/api/demo/reset` | 為目前登入帳戶重建合成 demo 資料 |
| `DELETE` | `/api/account` | 刪除目前帳戶、所有健康資料與所有 session |

除 health、登入與註冊外，所有 API 都依 server session 取得帳戶 id，不信任 body 或 query 的 user id。密碼只存 Argon2id 雜湊；Web 使用 HttpOnly cookie，原生 App 以 Bearer session token 呼叫 API。所有 body 經 Zod 驗證；錯誤回應不包含 stack、provider 原文、token 或 secret。

## 環境設定

將 `.env.example` 複製為 `.env`。本機第一次以管理角色的 `DATABASE_URL`、`APP_DB_USER`、`APP_DB_PASSWORD` 執行 `npm run db:provision`，再把 `DATABASE_URL` 改成 App role 後執行 `npm run dev`。`AUTH_SESSION_TTL_HOURS` 預設 168 小時並控制可撤銷 session 的有效期限。量界智算使用 `AI_BASE_URL`、`AI_API_KEY`、`AI_MODEL`、`AI_VISION_MODEL`；模型名稱依帳號實際提供內容設定，程式不寫死。

若 AI 未設定、timeout、格式錯誤或 provider 失敗：

- 圖片 endpoint 回傳需人工輸入的 fallback 與原因。
- 建議保留規則引擎選出的 action，使用固定支持性文案。
- PostgreSQL 與非 AI 核心流程仍可正常運作。

Docker image 啟動時會先以管理角色跑 migration、建立／更新最小權限 App role，再清除管理連線值並以 App role 啟動 `dist/src/server.js`。production 的 `CORS_ORIGIN=*` 會拒絕啟動；`TRUST_PROXY_HOPS` 必須符合實際代理層數。詳見 [部署手冊](../docs/deployment.md)。
