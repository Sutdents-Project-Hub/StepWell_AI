# 決賽評分與展示策略

本專案決賽部署固定使用自己的 VPS／Coolify：根目錄 Docker Compose 只供本機整合驗證；正式環境將 Expo Web、Fastify API 分別建立為 Dockerfile Application，PostgreSQL 為受管 private Resource。Web 與 API 各自使用 HTTPS 網域，量界智算由後端呼叫。簡報著重可重複驗證的資料流、服務健康狀態、AI fallback 與資料持久化，不把雲端服務名稱當成主角。

## 得分主張

| 項目 | StepWell 應證明的內容 |
|---|---|
| 問題理解 | 學生不是不知道健康，而是紀錄摩擦、建議太大、提醒打擾，導致無法持續 |
| 創新 | AI 不只聊天：看圖片、整理跨日事實、把目標縮成一小步，且會尊重拒絕／稍後 |
| 完整度 | App/Web → API → PostgreSQL → AI → 人工確認 → 回應 → 七日摘要完整閉環 |
| 概念驗證 | Coolify 公開網址、DB 持久化、AI／fallback、health 與可還原部署證據 |
| 簡報 | 先說使用者改變，再以一條真實資料流作證；服務名稱不是主角 |

## 競品定位與得獎角度

- [WaterMinder](https://waterminder.com/)把飲水紀錄與提醒做得專注；StepWell 不應宣稱在單一飲水功能上取代它，而是證明「跨飲水、睡眠、心情、久坐後只選一個行動」。
- [Finch](https://help.finchcare.com/hc/en-us/articles/37935669335309-Our-Approach-to-Self-Care)以遊戲化自我照顧降低壓力；StepWell 的差異是每項建議都要能追溯到近期結構化紀錄，AI 不自行決定健康行動。
- [Samsung Health](https://www.samsung.com/us/apps/samsung-health/)涵蓋更廣的裝置與健康資料；StepWell 的決賽優勢不是功能數量，而是中學生能在數秒完成、能拒絕／延後／降低目標的窄而完整閉環。

2025 年公開得獎報導顯示，評審關注能對應生活問題且可操作的 AI 應用（[國語日報報導](https://www.mdnkids.com/content.asp?Link_String_=237M00000TSUNJN)）。這不是 2026 年保證得獎公式；對 StepWell 最有利的策略仍是把 35% 簡報表達、25% 概念驗證與真實使用者證據連成同一個故事。

## 暫定 5–6 分鐘演練稿

公開資料尚未確認決賽實際簡報與 QA 時間；以下只作團隊演練基準，收到主辦方通知後按正式秒數縮放。

### 0:00–0:45：問題

「學生知道要喝水和休息，但紀錄麻煩、提醒像責備，最後把通知關掉。」可用[國民健康署學生健康行為調查](https://www.hpa.gov.tw/Pages/ashx/GetFile.ashx?lang=c&sid=8ba3bb334441436283f4a26c541bb074&type=1)中的公開數據建立問題規模：高中職生過去一週每天身體活動至少 60 分鐘的比例為 15.9%，平日久坐超過 2 小時為 84.7%。數據證明問題存在，StepWell 的「小步驟是否更容易持續」仍需用團隊自己的使用者測試驗證，不能把官方統計當成產品成效。

### 0:45–1:20：產品一句話

「StepWell 用幾秒記錄生活，AI 找出最值得改善的一件事，讓你一點一點前進。」強調不是醫療診斷、不是排行榜、不是只套聊天機器人。

### 1:20–2:25：快速紀錄與圖片 AI

1. 在今日頁一鍵記錄 300 ml。
2. 進入拍照紀錄，選一張可公開測試圖片。
3. 展示飲品種類、液面比例、信心與人工更正。
4. 確認後保存，回到今日頁看到進度改變。

如果現場外網不穩，直接展示明確的「AI 暫時不可用，請手動確認」流程；不要假裝 fallback 是即時辨識。

### 2:25–3:20：一個微行動

展示系統根據七日 facts 選出一項小任務。點「10 分鐘後提醒」，說明 native 會排程本機通知；再展示「今天降低目標」，證明使用者可以協商而不是被迫服從。

### 3:20–4:05：七日正向摘要

展示七日飲水、睡眠、心情、久坐摘要與由實際配對紀錄計算的描述性比較，並指出關聯不是因果。這一頁證明系統讀的是一段時間的資料，不是只回答單次輸入。

### 4:05–4:50：真實技術證據

用一張架構圖串起：Expo Web/App → 公開 HTTPS API → Fastify → PostgreSQL／量界智算；本機 Compose 的 Nginx `/api` proxy 僅用於整合驗證。只展示必要證據：

- Coolify 三個獨立 Resources healthy。
- `/api/health` 顯示 DB connected 與 AI configured／fallback。
- PostgreSQL 中同一 demo 帳戶的 confirmed event。
- 量界智算真實回應，或在無額度時展示可驗證的 fallback 契約。
- 重新整理後資料仍存在，證明不是前端假畫面。

### 4:50–5:30：結尾

回到問題與改變：「我們不要求你一次變完美，而是讓下一個健康選擇小到現在做得到。」補充原始圖片不保存、AI 需確認、不是醫療工具。

## Demo 防故障

- Coolify 正式網址與本機 Docker 版本都準備好。
- 決賽前建立 demo 帳戶與固定合成資料；演練登入後的 `POST /api/demo/reset`。
- 準備兩張可公開且容易辨識的圖片，以及手動 fallback 流程。
- 瀏覽器預先開啟首頁、紀錄、洞察與 health；避免現場登入管理平台浪費時間。
- VPS／AI 外網失效時，用本機 Docker + 本機 demo 完成相同產品故事。
- 不臨時升級套件、模型或 migration；保留上一個已驗證 revision。
- 準備學生本人能說明的架構、規則與測試紀錄；保留 AI 協作內容、人工決策與原創貢獻的簡短紀錄，以便回答作品形成過程。
- 決賽前用 5–8 位目標年齡同儕做可用性測試，記錄完成時間、卡點與是否理解 AI／fallback；只報告實際取得的結果。
- 以 10–20 張團隊可公開或自行拍攝的水杯／飲品圖片建立小型 benchmark，記錄類別、液面誤差、低信心與重拍率；不要用未測數字宣稱準確率。

## 2026-07-19 本機就緒證據

- API：5 個 test files、20 tests 全部通過，TypeScript build 通過，production dependency audit 為 0。
- App：lint、typecheck、Web static export 通過；Expo SDK 57 patch 已對齊，Expo Doctor 20／20。
- Docker：Compose config、API／Web image build、fresh PostgreSQL 啟動與三服務 health 通過；`SEED_DEMO_DATA=false` 時 demo reset 拒絕且 UI 隱藏控制，`true` 時可重建並展示七日合成資料。
- 資料：App role 為 `NOSUPERUSER` 且無建庫／建角色權限；API runtime 連線實際使用 App role。舊 schema／volume 升級後原資料仍存在。
- API smoke：2026-07-19 匿名 revision 已驗證寫讀、重啟持久化、事件上下限與 metadata、malformed JSON 400、AI fallback、transaction reset、CORS 與 spoof-resistant AI rate limit。2026-07-25 以最新 Docker API + PostgreSQL 實測：未登入 bootstrap 為 401、兩個帳戶可註冊、A 寫入後可由第二個 session 讀回、B 看不到 A 的資料，且刪帳後 A 的舊 session 回 401；測試帳戶與 session 已清除。
- 瀏覽器：1280px 與 390px 實際操作快速記錄、回應狀態、趨勢、表單錯誤、資料刪除與新 profile；無 console error、無水平 overflow，底部導覽不再遮住刪除控制。API 回應不快取，首頁保留更新檢查，帶 hash 的 Expo 靜態檔則使用長期快取。
- UI 審查：原始碼 anti-pattern detector 為 0 findings；URL detector 因本機未安裝 Puppeteer 未執行，改以 Playwright runtime snapshot、互動與截圖驗證。

上述只代表目前本機 revision。Coolify 正式網址、HTTPS、真實量界模型、原生相機／通知、離機備份還原與同儕測試仍屬外部待驗證事項。

## 提交前檢查

- [ ] App lint、typecheck、Web build、API test／build 全部通過。
- [ ] Coolify PostgreSQL、API、Web Resources 均 healthy，HTTPS 無 mixed content。
- [ ] 重新整理後紀錄仍存在，七日數字與 seed 一致。
- [ ] 量界智算模型 ID／額度已用正式帳號 smoke test；失敗備案已演練。
- [ ] 原始圖片、真實 key、DB password、個資未進 Git／簡報截圖。
- [ ] PostgreSQL 已備份並至少做一次還原演練。
- [ ] 依正式時間限制連續演練至少五次並計時。
- [ ] 完成並保存同儕可用性測試、圖片 benchmark 與學生原創／AI 協作說明。
