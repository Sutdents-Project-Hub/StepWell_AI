# PostgreSQL 資料模型與保存策略

## Schema

migration 位於 `backend/migrations/001_initial.sql`，由 API container 每次啟動時檢查並套用。

| Table | 主要欄位 | 用途 |
|---|---|---|
| `profiles` | `user_id`、display name、飲水目標、容器容量、安靜時段、語氣 | 每個匿名 installation 的偏好 |
| `wellness_events` | `id`、`user_id`、`kind`、`value`、`unit`、`metadata`、`occurred_at` | 飲水、飲品、睡眠、心情與久坐事件 |
| `recommendations` | action、title、body、reason codes、facts、日期 | 每日規則建議與 AI 潤飾結果 |
| `recommendation_responses` | response、responded_at | 現在完成、稍後或降低目標的回應 |
| `schema_migrations` | migration name、applied time | 防止重複套用 migration |

`user_id` 不是姓名或信箱；資料以 foreign key 與 cascade delete 隔離。事件有 `(user_id, occurred_at)` index，七日摘要不需要整表掃描。`metadata` 只保存確認後的飲品種類、甜度、液面比例、AI confidence／fallback 等結構化欄位。

## 事件共同欄位

- `id`：server 產生 UUID。
- `user_id`：App 產生的匿名 installation id。
- `kind`：`water`、`drink`、`sleep`、`mood`、`sedentary`。
- `value`、`unit`：受 schema 限制的數值與單位。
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

API 查詢使用者最近七天事件，以程式計算每日飲水量、目標達成天數、事件數、接受／忽略狀態與正向進步。AI 只能收到白名單 facts 並改寫文案，不負責創造數字或判斷醫療因果。樣本不足時顯示資料不足，不製造關聯。

## Demo seed

`SEED_DEMO_DATA=true` 時，新匿名 user 第一次 bootstrap 會建立合成 profile 與七日事件，確保決賽能重複演示。`POST /api/demo/reset` 可重建該 user 的 demo 資料。正式公開若不希望自動 seed，設為 `false`。

## 備份與刪除

- PostgreSQL volume 必須有 VPS 外的加密備份與還原演練。
- `DELETE /api/users/:userId` 以 cascade 刪除 profile 及相關事件／建議／回應。
- App 在 server 離線時只能重設本機 installation id，會明確提醒雲端資料尚未成功刪除。
- 正式服務需再定義保存期限、未成年人同意、可攜與稽核流程。
