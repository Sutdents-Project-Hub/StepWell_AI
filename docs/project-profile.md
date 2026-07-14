# 學生專案 Profile

## 基本資訊

- Project name：StepWell AI 生活助手
- Repository name：`StepWell_AI`
- Project slug：`stepwell-ai`
- Stage：`competition`
- Product type：`hybrid`
- Bootstrap mode：`executable`
- Deployment：`planned`
- Team collaboration：`true`

## 摘要

為學生與久坐族提供跨 App 與 Web 的 AI 微習慣健康助手，整合飲食、飲水、久坐、睡眠與心情紀錄，產生一個可執行的小步驟與可解釋趨勢。

## 元件

- `app`：path=`app`，kind=`app`，framework=`Expo SDK 57 / React Native`，package_manager=`npm`，quality=lint, typecheck, build-web
- `api`：path=`api`，kind=`backend`，framework=`Azure Functions v4 TypeScript`，package_manager=`npm`，quality=build

## 功能領域

- iOS、Android 與 Web 共用的響應式操作介面
- 飲食、飲水、久坐、睡眠與心情的低摩擦紀錄
- 照片輔助的飲品與容器水量辨識，並要求使用者確認
- 以最近行為資料選出一個微行動的 AI 建議引擎
- 依回應時間、忽略次數與課表時段調整提醒
- 週趨勢、行為關聯與正向進度摘要
- Azure 雲端 API、資料儲存、AI 推論與可觀測性概念驗證

## 專案限制

- 115 年 7 月 26 日決賽前優先完成可重複展示的核心閉環
- 作品必須使用主辦單位提供的 Azure 平台資源完成概念驗證
- 系統不得提供診斷、治療、血糖預測或醫療替代建議
- AI 影像辨識與健康建議皆需顯示不確定性並由使用者確認
- 競賽展示只使用合成或團隊自行建立且可公開的測試資料
- 不得提交 Azure 金鑰、真實 env、學生個資、健康紀錄或原始對話
- 新增 Azure 服務必須能直接改善核心流程、決賽證據或可靠性

## 關注事項

- ai
- auth
- database
- external-api
- personal-data
- uploads

## 假設

- 以 Expo universal app 取代兩套獨立 App 與 Web 前端
- 團隊可共同維護 TypeScript，並以 npm 作為兩個元件的套件管理器
- 決賽 MVP 先使用匿名裝置識別與本機通知，帳號同步和遠端推播列入下一階段
- Azure Functions 使用 Node.js 22 與 v4 programming model
- Azure AI 主要採 Microsoft Foundry 中支援圖片輸入與結構化輸出的模型
- 若指定模型或區域不可用，改用手動確認加規則引擎，仍保留真實 Azure Functions 與資料庫流程

## 未決定事項

- 主辦方 Azure subscription 實際可建立的 Microsoft Foundry 模型與區域需登入後驗證
- Cosmos DB 是否可啟用 lifetime free tier，否則採 serverless account
- 正式 App Store 或 TestFlight 散布所需的 Apple Developer 身分尚未確認
- Microsoft Entra External ID 與 Azure Notification Hubs 是否在決賽後納入正式帳號與遠端推播
