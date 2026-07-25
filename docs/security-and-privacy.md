# 安全、身份與隱私

## 帳號與資料邊界

- 帳號僅蒐集 Email 與密碼雜湊；不蒐集姓名、學校、班級、電話、住址或位置。
- 展示使用合成資料與團隊可公開測試圖片。
- 原始圖片只存在於單次 request 記憶體，完成分析後丟棄。
- App 不持有量界智算 key 或 PostgreSQL 密碼。
- 帳號功能仍是 MVP：未提供信箱驗證、忘記密碼、家長同意或資料保存期限；正式公開前需完成這些治理。

## 已實作防護

- Fastify rate limit 與 AI route 額外 request 上限。
- Zod 依事件類型驗證 query、path、body、enum、數值上下限、允許的 metadata、日期與圖片 data URL；客戶端不能寫入 `demo-seed` source 或任意健康文字。
- PostgreSQL 使用參數化 query；資料庫只在 Docker internal network。容器啟動以管理角色 migration／授權，正式 server 改用 `NOSUPERUSER`、無建庫／建角色權限的 App role。
- 外部 AI 有 timeout、JSON／schema 驗證與 deterministic fallback。
- AI 潤飾另以固定規則拒絕診斷／治療詞與原建議沒有的新數字；低於 0.6 信心的圖片結果強制要求人工確認。
- 密碼以 Argon2id 雜湊保存；session token 由 server 隨機產生，資料庫只保存 SHA-256 hash，並有有效期限與撤銷時間。
- Web session 是 `HttpOnly`、`SameSite=Lax` cookie（production 強制 `Secure`）；原生 App 只在 `expo-secure-store` 保存不透明 token。健康紀錄、profile 與事件不落地到裝置。
- 除 health、登入與註冊外，API 從 session subject 取得 user id，不接受 body、query 或 path 自報；登入／註冊有更嚴格 rate limit，cookie 寫入請求檢查 `Origin`。
- `X-Stepwell-Client: native` 只決定登入回應以 cookie 或 native token 傳送，不能當作原生 App attestation；正式高風險公開服務仍需加入平台 attestation／裝置風險控管。
- Zod、401、403、404、409、413、429 等 client error 保留正確 HTTP 狀態；500 envelope 不包含 stack、provider 原文、帳戶 id、token 或 secret，server log 會遮罩 authorization、cookie、password 與圖片資料。
- 建議回應在 transaction 中驗證 recommendation 屬於已驗證 session 的帳戶，鎖定該 recommendation 並拒絕重複回應；推薦 id 使用帳戶 id 雜湊片段，不含原始 id。
- 刪除帳戶時以 foreign key cascade 清除所有結構化資料與 session。
- 正式 Web 與 API 各自透過 Coolify HTTPS 網域提供服務；API 公開端點只供 Web／原生 App 呼叫，PostgreSQL 不綁公開網域。API 回應一律 `no-store`，並帶 `nosniff`、禁止嵌入與不傳遞 referrer 的安全 headers。
- `TRUST_PROXY_HOPS` 依代理層數限制可信任的 `X-Forwarded-For`；Nginx 保留代理鏈，避免任意 header 輕易繞過 AI rate limit。正式 `CORS_ORIGIN=*` 會讓 API 拒絕啟動。

## Secret 管理

- 真值只放被忽略的本機 `.env` 或 Coolify environment。
- `EXPO_PUBLIC_*` 完全公開，永遠不放 key、token、password、connection string。
- `.env.example` 只放 placeholder；不提交 Coolify export、DB dump、私鑰或憑證。
- 發現密鑰曝光時停止使用、從 staging 移除並到 provider 輪替；只刪 Git 文字不足以恢復安全。

## 正式公開前必做

- 加入信箱驗證、忘記／重設密碼、帳號復原，以及未成年人適用的同意流程。
- 完成未成年人／家長同意、隱私告知、資料保存、下載與刪除政策的法規評估。
- 設定集中式 metrics／logs、濫用偵測、AI 成本告警、VPS security updates 與入侵防護。
- 定期掃描 dependency 與 container image；目前 Nginx／API 已限制 request body 並加入基本安全 headers。
- 做 threat model、備份加密、離機備份與還原演練。

## Telemetry 禁止項目

不得記錄：照片、姓名、Email、完整帳戶 id、密碼、自由文字健康內容、完整 prompt／completion、access token、API key、資料庫 URL。可以記錄：route、status、duration、AI 是否 fallback、schema 成功／失敗與無法反推個人的 correlation id。

## Dependency audit 基準

- `api`：2026-07-16 的 production dependency audit 無已知項目。
- `app`：已用 `expo install --fix` 對齊 SDK 57 建議 patch 並通過 Expo Doctor；npm 仍回報 11 個 moderate transitive advisories。它們需要破壞 Expo 相容性的強制修復，因此不執行 `npm audit fix --force`，應追蹤 Expo 後續相容更新並重跑 native 測試。

## Git 安全

commit／push 前依根目錄 [AGENTS.md](../AGENTS.md) 檢查 staged、unstaged、untracked 與 diff。合約、法務／商業文件、真實 `.env`、資料庫 dump 與個資預設不得提交。
