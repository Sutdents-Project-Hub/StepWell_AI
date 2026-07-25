# AI 與裝置整合

## 量界智算

StepWell 後端以 OpenAI-compatible chat completions 格式介接量界智算，預設 base URL 為 `https://liangjiewis.com/v1`。Provider 的可用模型與名稱可能依帳號方案變動，因此以環境變數設定：

- `AI_API_KEY`：只存在 Fastify／Coolify server environment。
- `AI_MODEL`：支持性建議文字模型。
- `AI_VISION_MODEL`：支持圖片輸入的模型。
- `AI_TIMEOUT_MS`：外部呼叫 timeout。
- `AI_MAX_REQUESTS_PER_MINUTE`：AI route 額外速率限制。

官方入口：[量界智算](https://liangjiewis.com/)、[API 文件](https://liangjiewis.com/cfg/doc.html)。正式部署前必須在自己的帳號實際確認模型 ID、圖片支援、計價與速率限制。

## AI 邊界

- 圖片 AI 只估算可見飲品類別、容器類型與液面比例，不宣稱精準容量、糖量或營養。
- 容量換算由程式以「容器容量 × 使用者確認比例」計算。
- 統計數字由 PostgreSQL 資料與程式產生；AI 只收到白名單 facts。
- 建議 action 由規則引擎選定，AI 只能潤飾 title／body，不能診斷、開藥或替換 action id。
- 所有模型回應再經本地 schema 驗證；文字潤飾若含醫療詞或新增原 action 沒有的數字會直接丟棄，provider 原始錯誤不回傳前端。
- 圖片 confidence 低於 0.6、provider 主動要求重拍或外部呼叫失敗時，畫面維持人工確認，並停用儲存直到使用者重新拍攝、調整比例或明確改用手動數值；只有量界結果經使用者確認才標成 `image-confirmed`，manual fallback 一律保存為 `manual`。

## 裝置能力

- 相機／相簿：只在主動操作時要求權限；拒絕仍可手動輸入。
- 圖片：App 先縮小與壓縮；原圖不持久保存。
- 本機通知：使用者選「10 分鐘後提醒」時在 native 裝置排程；若落在固定課表或安靜時段，會延到可提醒的時間。Web 保存選擇但不假裝已建立系統通知。沒有背景感測器、HealthKit／Health Connect／Google Fit 或遠端推播。
- `expo-secure-store`：原生 App 只保存不透明登入 session token；Web 使用 server 管理的 HttpOnly cookie。健康事件、profile、圖片與 AI key 都不保存在裝置。

## 故障契約

| 整合 | 失敗時 | 使用者看到 |
|---|---|---|
| 量界圖片 | timeout／429／schema error 後不保存結果 | 可手動輸入與確認 |
| 量界文案 | 保留規則 action 與固定支持性模板 | 核心建議仍可完成 |
| PostgreSQL | API 回傳安全錯誤，不顯示假同步 | 顯示無法讀取雲端資料；健康紀錄不會暫存到裝置 |
| 網路 | timeout 後停止等待 | 顯示尚未儲存，恢復連線後由使用者重新送出 |
| 通知權限 | 不建立通知 | App 內仍保存回應狀態 |

## 不得發生

- App bundle 出現 `AI_API_KEY` 或 PostgreSQL connection string。
- 模型格式不合法仍寫入事件。
- 原始圖片、完整 prompt／completion 或健康內容進入 log。
- 外部服務失效時將規則／demo 結果冒充為即時 AI。
