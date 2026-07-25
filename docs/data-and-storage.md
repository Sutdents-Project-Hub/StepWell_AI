# PostgreSQL 資料模型與保存策略

## Schema

migration 位於 `backend/migrations/`。API container 每次啟動先以資料庫管理角色取得 migration advisory lock、套用尚未執行的版本，再建立／更新最小權限 App role；正式 server 隨後改用 App role 連線。

| Table | 主要欄位 | 用途 |
|---|---|---|
| `accounts` | server 產生的 id、正規化 Email、Argon2id password hash、建立／更新時間 | 登入身分；不保存明文密碼 |
| `auth_sessions` | 帳戶、session token 的 SHA-256 hash、有效期限、撤銷／最後使用時間 | 可撤銷的登入工作階段；不保存原始 token |
| `profiles` | `user_id`、display name、飲水目標、容器容量、固定課表、安靜時段、考試週、語氣 | 每個已登入帳戶的偏好 |
| `wellness_events` | `id`、`user_id`、`category`、`value`、`metadata`、`source`、`occurred_at` | 飲水、飲品、睡眠、心情與久坐事件 |
| `recommendations` | `id`、`user_id`、`action_id`、title、body、reason、duration、reduced label、provider、status | 每日規則建議與可選 AI 潤飾結果 |
| `recommendation_responses` | recommendation、user、response、`remind_at`、`created_at` | 每項建議的單次完成、稍後或降低目標回應；推薦列鎖避免重複寫入 |
| `daily_goal_adjustments` | user、日期、調整後飲水目標 | 僅在補水建議選擇降低目標時保存當日可追溯目標 |
| `schema_migrations` | migration name、applied time | 防止重複套用 migration |

`user_id` 不是姓名或信箱；資料以 foreign key 與 cascade delete 隔離。事件有 `(user_id, occurred_at)` index，七日摘要不需要整表掃描。`metadata` 只保存確認後的飲品種類、甜度、液面比例、AI confidence／fallback 等結構化欄位。

## 事件共同欄位

- `id`：server 產生 UUID。
- `user_id`：server 建立帳戶時產生的 UUID；API 一律由 session subject 取得，不接受 client 指定。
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

API 查詢使用者最近七天事件，以程式計算飲水、睡眠、心情、久坐與含糖飲品摘要、五類紀錄覆蓋率，以及依每日有效飲水目標計算的今日差距、達標天數、目前連續與最佳連續天數。日界線固定使用產品目前服務對象的 `Asia/Taipei`，避免台灣午夜附近的 ISO UTC event 歸到錯誤日期。若使用者在某天選擇降低補水目標，該日期會使用 `daily_goal_adjustments` 中保存的目標；修改 profile 的一般目標不會覆寫已保存日期的完成狀態。未記錄日期不會被當成達標。睡眠在 App 以「昨晚」填寫時會帶有前一晚的事件時間，避免以送出當刻歸類。心情／久坐比較只使用同日配對紀錄，至少 4 天才顯示數值；這是描述性比較，不是因果。AI 只能收到白名單 facts 並潤飾已選定建議，不負責創造數字或醫療判斷。

## 個人能量

能量不是獨立可兌換貨幣，而是由資料即時計算的個人回饋：每次至少 300 ml 的飲水在相隔至少 30 分鐘後才計 5 點，每日最多 4 次；已回應「現在完成」的微行動每日最多計 6 次；達成每日飲水目標加 10 點；單日總分最多 80 點。七日內達成飲水目標 5 天再加 30 點。未使用排行、班級或商家資料，也不會因中斷扣點。

## Demo seed

`SEED_DEMO_DATA` 預設為 `false`。只有明確設為 `true` 的競賽 demo 環境，已登入帳戶才能手動呼叫 `POST /api/demo/reset` 建立合成 profile 與七日事件；它在 transaction 內鎖定 profile，避免並行請求建立重複或半套資料。一般帳戶的 bootstrap 不會自動混入合成紀錄。

## 備份與刪除

- PostgreSQL volume 必須有 VPS 外的加密備份與還原演練。
- `DELETE /api/account` 以 cascade 刪除帳戶、profile、session 與相關事件／建議／回應。
- App 不保存健康紀錄或待刪除 id；網路離線時不會把尚未寫入 PostgreSQL 的資料誤示為已同步。
- 本次 migration 對既有匿名 profile 加上 `NOT VALID` 帳戶外鍵，避免未經驗證的「認領」造成資料外洩。舊匿名資料會保留為不可登入的 legacy 資料；正式上線前需先備份並由資料擁有者決定安全清理期限，不能自動移入新帳戶。
- 正式服務需再定義保存期限、未成年人同意、可攜與稽核流程。
