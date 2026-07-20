# PostgreSQL 資料模型與保存策略

## Schema

migration 位於 `backend/migrations/`。API container 每次啟動先以資料庫管理角色取得 migration advisory lock、套用尚未執行的版本，再建立／更新最小權限 App role；正式 server 隨後改用 App role 連線。

| Table | 主要欄位 | 用途 |
|---|---|---|
| `profiles` | `user_id`、display name、飲水目標、容器容量、安靜時段、語氣 | 每個匿名 installation 的偏好 |
| `wellness_events` | `id`、`user_id`、`category`、`value`、`metadata`、`source`、`occurred_at` | 飲水、飲品、睡眠、心情與久坐事件 |
| `recommendations` | `id`、`user_id`、`action_id`、title、body、reason、duration、reduced label、provider、status | 每日規則建議與可選 AI 潤飾結果 |
| `recommendation_responses` | recommendation、user、response、`remind_at`、`created_at` | 現在完成、稍後或降低目標的歷次回應 |
| `schema_migrations` | migration name、applied time | 防止重複套用 migration |

`user_id` 不是姓名或信箱；資料以 foreign key 與 cascade delete 隔離。事件有 `(user_id, occurred_at)` index，七日摘要不需要整表掃描。`metadata` 只保存確認後的飲品種類、甜度、液面比例、AI confidence／fallback 等結構化欄位。

## 事件共同欄位

- `id`：server 產生 UUID。
- `user_id`：App 產生的匿名 installation id。
- `category`：`water`、`drink`、`sleep`、`mood`、`activity`。
- `value`：依 category 套用不同整數上下限；單位由 category 決定，不另存任意字串。
- `source`：`manual`、`image-confirmed`、`demo-seed`。
- `occurred_at`：實際行為時間；`created_at`：server 接收時間。

## 圖片生命週期

1. 使用者主動拍照或選圖。
2. App 縮小與壓縮，轉為 data URL。
3. Fastify 驗證 payload、類型與大小，僅在 request 記憶體內轉交量界智算。
4. API 驗證模型 JSON，回傳類別、比例、信心與人工確認旗標。
5. 使用者修改／確認後才把結構化 event 寫入 PostgreSQL。
6. 原始圖片不寫磁碟、PostgreSQL、log 或備份。

## 七日統計

API 查詢使用者最近七天事件，以程式計算飲水、睡眠、心情、久坐與含糖飲品摘要。心情／久坐比較只使用同日配對紀錄，至少 4 天才顯示數值；這是描述性比較，不是因果。AI 只能收到白名單 facts 並潤飾已選定建議，不負責創造數字或醫療判斷。

## Demo seed

`SEED_DEMO_DATA=true` 時，新匿名 user 第一次 bootstrap 會建立合成 profile 與七日事件。seed 與 `POST /api/demo/reset` 都在資料庫 transaction 內鎖定 profile，避免並行請求建立重複或半套資料。設為 `false` 時，API 會拒絕 demo reset，App 也不顯示重建示範資料控制，避免非 demo 環境意外混入合成紀錄。

## 備份與刪除

- PostgreSQL volume 必須有 VPS 外的加密備份與還原演練。
- `DELETE /api/users/:userId` 以 cascade 刪除 profile 及相關事件／建議／回應。
- App 在 server 離線時會立即換發本機 installation id，並把舊 id 放入 AsyncStorage 的待刪除佇列；下次啟動連線時重試 server cascade delete。待刪除佇列只含匿名 id，不含健康事件。
- 正式服務需再定義保存期限、未成年人同意、可攜與稽核流程。
