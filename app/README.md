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

- Docker／Coolify Web：`/api`
- Expo Web 開發：`http://localhost:3000/api`
- Expo Go 真機：`http://<電腦區網 IP>:3000/api`
- 已部署 App：`https://<正式網域>/api`

此值在 Web build 時寫入 bundle，修改後需要重新 build／deploy。

## 元件邊界

- App 負責表單、相機／圖片選擇、壓縮、AI 結果確認、本機通知與資料呈現。
- App 只呼叫 `backend/`，不直接連 PostgreSQL，也不持有量界智算密鑰。
- 匿名 installation id 保存在 AsyncStorage。這適合競賽 demo，不是正式登入。
- AI 估算會顯示信心程度並允許人工更正；原始圖片不留在 StepWell server。
- API 不可用時可進入明確標示的本機 demo，不會把 fallback 說成已同步資料。

畫面與驗收條件見 [產品規格](../docs/product-spec.md)。
