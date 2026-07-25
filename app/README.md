# StepWell Universal App

Expo SDK 57、React Native、Expo Router 與 TypeScript 共用 Android、iOS、Web 體驗。Web 靜態輸出會放入 Nginx image，由同一網域反向代理 `/api` 到 Fastify。

## 指令

```bash
npm ci
npm run start
npm run android
npm run ios
npm run web
npm run lint
npm run typecheck
npm run build-web
```

## 公開環境設定

`EXPO_PUBLIC_API_BASE_URL` 是公開 API base URL，不能放金鑰、token 或密碼：

- 本機 Docker Compose Web：`/api`（由本機 Nginx proxy 到 `api:3000`）
- Coolify Web Dockerfile Resource：`https://api.<your-domain>/api`（build-time 公開值；Web 與 API 使用同一個 registrable domain 的 HTTPS 子網域）
- Expo Web 開發：`http://localhost:3000/api`
- Expo Go 真機：`http://<電腦區網 IP>:3000/api`
- 已部署 App：`https://api.<your-domain>/api`

此值在 Web build 時寫入 bundle，修改後需要重新 build／deploy。

## 元件邊界

- App 負責表單、相機／圖片選擇、壓縮、AI 結果確認、本機通知與資料呈現。
- App 只呼叫 `backend/`，不直接連 PostgreSQL，也不持有量界智算密鑰。
- Email／密碼帳號由 API 驗證；健康紀錄與偏好不保存在裝置。Web 使用 HttpOnly cookie，原生 App 只以 `expo-secure-store` 保存不透明 session token。
- AI 估算會顯示信心、容器／飲品類別與可編輯的本次容器容量、液面比例；原始圖片不留在 StepWell server。
- 信心不足或需要重拍的圖片，必須由使用者重新拍攝、調整比例，或明確改用手動數值後才能儲存；飲水、飲品與久坐也支援安全範圍內的自訂數值。
- 睡眠輸入預設代表「昨晚」，App 會以事件時間歸入前一天，避免寫入當下日期而扭曲七日摘要。
- API 不可用時不會把紀錄暫存為已同步；使用者會看到「尚未儲存」並可在恢復連線後重新送出。影像分析仍可回到手動確認。
- Native「10 分鐘後」提醒會避開設定的固定課表與安靜時段；Web 只保存回應，不假裝建立系統通知。考試週由使用者明確開關，建議會切換成低負擔的短伸展／呼吸。
- 首頁的個人能量與徽章只由已確認的飲水紀錄和「現在完成」微行動推導；不建立排行榜、不公開健康資料，也不以扣分懲罰中斷。
- 登出會清除本機安全憑證與記憶體中的帳號資料；刪帳會由 API cascade 刪除帳戶、健康紀錄與所有 session，無法離線偽裝為已刪除。
- Web static export 設定繁體中文 `lang`、產品 title 與 description；導覽切頁會回到內容頂端。

## 視覺系統

- 全 App 採復古印刷／新粗獷主義語言：奶油色網格紙、粗黑描邊、錯位實體陰影與高彩度功能色。
- 桌機使用側欄導覽，行動版使用固定底部導覽；「今天、記錄、趨勢、設定」共用同一套卡片、按鈕、標籤與狀態元件。
- Web 的網格紙底紋由 `src/global.css` 提供；React Native 畫面本身仍以共用色票與元件完成主要視覺，不依賴遠端字型或圖片素材。

畫面與驗收條件見 [產品規格](../docs/product-spec.md)。
