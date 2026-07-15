# 安全、身份與隱私

## 決賽邊界

- 只使用匿名 installation id，不蒐集姓名、學校、班級、電話、住址或位置。
- 展示使用合成資料與團隊可公開測試圖片。
- 原始圖片只存在於單次 request 記憶體，完成分析後丟棄。
- App 不持有量界智算 key 或 PostgreSQL 密碼。
- 匿名 API 適合競賽 demo，不等同 production authentication。

## 已實作防護

- Fastify rate limit 與 AI route 額外 request 上限。
- Zod 驗證 query、path、body、enum、數值、日期與圖片 data URL。
- PostgreSQL 使用參數化 query；資料庫只在 Docker internal network。
- 外部 AI 有 timeout、JSON／schema 驗證與 deterministic fallback。
- 錯誤 envelope 不包含 stack、provider 原文或 secret；server log 啟用敏感 header redaction。
- 刪除 user 時以 foreign key cascade 清除所有結構化資料。
- 正式 Web 透過 Nginx／Coolify HTTPS，API 和 DB 不直接綁公開網域。

## Secret 管理

- 真值只放被忽略的本機 `.env` 或 Coolify environment。
- `EXPO_PUBLIC_*` 完全公開，永遠不放 key、token、password、connection string。
- `.env.example` 只放 placeholder；不提交 Coolify export、DB dump、私鑰或憑證。
- 發現密鑰曝光時停止使用、從 staging 移除並到 provider 輪替；只刪 Git 文字不足以恢復安全。

## 正式公開前必做

- 加入真正的身份提供者；API 從驗證 token subject 取得 user id，不信任 body／query 自報 userId。
- 完成未成年人／家長同意、隱私告知、資料保存、下載與刪除政策的法規評估。
- 設定集中式 metrics／logs、濫用偵測、AI 成本告警、VPS security updates 與入侵防護。
- 限制 Nginx／API request body、加入全域安全 headers，定期掃描 dependency 與 container image。
- 做 threat model、備份加密、離機備份與還原演練。

## Telemetry 禁止項目

不得記錄：照片、姓名、完整 userId、自由文字健康內容、完整 prompt／completion、access token、API key、資料庫 URL。可以記錄：route、status、duration、AI 是否 fallback、schema 成功／失敗與無法反推個人的 correlation id。

## Dependency audit 基準

- `api`：目前 `npm audit` 無已知項目。
- `app`：Expo 開發工具鏈仍回報 moderate transitive advisories；不使用會破壞 Expo 相容性的 `npm audit fix --force`。發布前追蹤 Expo 相容升級，升級後重跑 lint、typecheck、build 與 native 測試。

## Git 安全

commit／push 前依根目錄 [AGENTS.md](../AGENTS.md) 檢查 staged、unstaged、untracked 與 diff。合約、法務／商業文件、真實 `.env`、資料庫 dump 與個資預設不得提交。
