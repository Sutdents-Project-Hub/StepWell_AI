# 專案範圍與驗收

## 專案摘要

StepWell 是給學生與久坐族的 AI 微習慣助手。它整合飲水、飲品、久坐、睡眠與心情紀錄，從近期資料選出一個現在能完成的行動，並依「完成／稍後／降低目標」調整後續體驗。

## 決賽目標

以可重複操作的真實系統展示「紀錄 → 圖片 AI／人工確認 → PostgreSQL → 一個微行動 → 彈性回應 → 七日摘要」閉環。工程部署固定採自己的 VPS／Coolify，AI 使用量界智算；決賽展示以可觀察的部署、資料持久化、AI fallback 與健康檢查證據為準。

## In scope

- Expo Android、iOS、Web 共用前端與響應式操作。
- Email／密碼註冊與登入、跨裝置帳號同步，以及帳號下的飲水目標、容器容量、固定課表、安靜時段、考試週與語氣。
- 飲水、飲品、睡眠、心情、久坐五類低摩擦紀錄；對應類型提供安全上下限內的自訂數值，睡眠歸入前一晚。
- 圖片 AI 的飲品／容器／液面比例、信心值、人工更正與 fallback。
- Fastify API、PostgreSQL migration、規則引擎與七日統計。
- 三種建議回應、本機「10 分鐘後」通知的課表／安靜時段避讓、當日補水目標調整與不扣點的個人能量回饋。
- 本機 Docker Compose、Coolify 獨立 Resource health check、受管 PostgreSQL backup 與部署文件。
- AI 失效、API 離線與 demo reset 的可重複備案。

## Out of scope

- 醫療診斷、疾病／血糖預測、治療建議或醫療替代。
- 精準營養、熱量／糖量辨識、完整食物資料庫與保存原始照片。
- 信箱驗證、忘記／重設密碼、家長同意、資料下載政策、App Store 正式發布。
- 遠端推播、穿戴裝置、朋友排行榜、學校管理後台。
- Redis、queue、Kubernetes、資料湖或與核心閉環無關的服務堆疊。

## 可觀察驗收

- App lint、typecheck、Web build 成功；API test 與 TypeScript build 成功。
- 本機 Docker Compose 能建置並依 `postgres → api → web` health 順序啟動；正式 Coolify 將 PostgreSQL、API、Web 分別作為獨立 Resources 驗證 health。
- `GET /api/health` 確認 PostgreSQL 可用，並顯示 AI configured／fallback。
- 手動飲水紀錄能快速完成，重新整理後仍從 PostgreSQL 讀回。
- 圖片 endpoint 回傳 schema-valid 結果；低信心、要求重拍或 AI 不可用時要求使用者明確人工確認後才能寫入。
- 規則對固定 fixture 選出預期 action，AI 不能替換 action id 或數字。
- 三種 response 均被保存且同一建議只接受一次；native 選稍後可建立並避開課表／安靜時段的本機通知。
- 七日摘要可由 fixture 重算，包含飲水達標／連續天數；樣本不足不創造假關聯。
- 原始圖片不寫資料庫或檔案，server error 不洩漏 secret。

## 已確認限制

- 帳號 MVP 使用 Email／密碼與可撤銷 session；尚未包含信箱驗證、忘記密碼、家長同意與正式資料保存政策。
- 量界智算的正式模型名稱、圖片支援與額度需用使用者帳號驗證。
- repository 已完成可部署產物，但 VPS、Coolify、DNS 與正式 AI 呼叫需外部憑證才能實際完成。
