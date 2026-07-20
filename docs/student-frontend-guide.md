# StepWell AI 學生前端協作教學

> 適用對象：第一次使用 Git、GitHub、VS Code、Node.js 或 Expo 的前端組員。
> 你的工作範圍是 StepWell AI 的前端畫面、文案、樣式、圖片與互動體驗；後端、資料庫、Docker、部署與 AI 金鑰由帶隊老師負責。

本文件的目標是讓你能獨立完成這一整段流程：

1. 安裝需要的軟體。
2. 從 GitHub 取得專案並用 VS Code 開啟。
3. 在瀏覽器啟動 StepWell AI 的前端畫面。
4. 在自己的分支修改前端、檢查結果。
5. 把修改推到 GitHub、開 Pull Request（PR），等待老師審查與合併。

請照順序做。遇到看不懂的錯誤時，先到本文的「常見問題」找答案，再把完整錯誤畫面或文字傳給老師；不要自行刪除檔案、重裝專案、修改後端或改動 main 分支。

## 1. 先認識這個專案與你的範圍

StepWell AI 是給學生與久坐族使用的微習慣生活助手。前端是一套同時能在 Web、Android、iOS 顯示的介面，技術如下：

| 項目 | 這個專案實際使用的內容 | 你需要知道的事 |
|---|---|---|
| 前端框架 | Expo SDK 57、React Native、Expo Router、TypeScript | 主要在 app/src/ 內修改畫面。 |
| 開發工具 | Visual Studio Code（以下簡稱 VS Code） | 用來開啟、編輯與管理 Git 變更。 |
| 執行環境 | Node.js 22.x 與 npm | npm 已隨 Node.js 一起安裝。 |
| 前端預覽 | Expo Web | 用瀏覽器即可預覽，不必裝 Android Studio、Xcode 或 Docker。 |
| 版本協作 | Git + GitHub | 每人使用自己的 branch，透過 PR 讓老師審查。 |

### 你的責任

- 修改畫面文案、排版、顏色、間距、前端元件、圖片與前端互動。
- 在自己的 branch 工作，完成後開 PR。
- 在瀏覽器檢查桌機寬度與手機窄寬度的畫面。
- 在 PR 清楚說明改了什麼、怎麼測試、附上截圖。

### 不在你的責任範圍

- 不啟動或修改 backend/、postgres-init/、Docker Compose、Dockerfile、Nginx、資料庫 migration。
- 不建立或修改資料庫，不安裝 Docker。
- 不修改 API 路徑、後端資料格式、AI 設定、帳密、金鑰或部署設定。
- 不直接合併、推送或強制更新 main。

如果設計需求需要新的資料欄位、按鈕真的要呼叫新功能、或現有資料不夠顯示，請在 PR 或群組告訴老師「需要的資料／互動是什麼」。老師會負責判斷與實作後端部分。

## 2. Git、GitHub、branch、commit、PR 是什麼？

先理解這五個詞，後面的操作會容易很多。

| 名稱 | 白話意思 | 在這個專案怎麼用 |
|---|---|---|
| Git | 電腦裡的版本紀錄工具。它記得檔案何時被誰改過。 | 你用它把一小段完成的修改存成 commit。 |
| GitHub | 放在網路上的 Git 專案協作網站。 | 團隊在這裡看程式、交換修改、開 PR。 |
| repository（repo） | 一個專案的 Git 資料夾與歷史紀錄。 | StepWell_AI 就是一個 repo。 |
| branch（分支） | 從共同版本分出自己的安全工作線。 | 每個任務都在自己的 branch，不直接改 main。 |
| commit | 一個有說明的版本存檔點。 | 例如「調整今天頁飲水卡片間距」。 |
| push | 把本機 branch 的 commits 上傳到 GitHub。 | push 後其他人才能看到你的修改。 |
| Pull Request（PR） | 請求把你的 branch 修改納入 main 的討論與審查頁面。 | 你開 PR，老師審查、要求調整並最後合併。 |
| main | 團隊共同、較穩定的主線版本。 | 只從 main 取得最新內容；學生不直接推送或合併它。 |

可以把流程想成：

~~~text
main（團隊穩定版本）
  └─ 你的 branch（你在這裡修改）
       └─ commit → push → GitHub PR → 老師審查／合併到 main
~~~

## 3. 一次性準備：GitHub 帳號與專案權限

### 3.1 建立或確認 GitHub 帳號

1. 開啟瀏覽器前往 [GitHub](https://github.com/)。
2. 已有帳號請按 Sign in 登入；沒有帳號請按 Sign up 註冊。
3. 建議使用你能長期收信的 email，並完成 GitHub 要求的驗證。
4. 設定一個老師與隊友容易辨識的 GitHub 顯示名稱與頭像。不要使用真實住址、電話、身分證號等個資。
5. 把你的 GitHub 帳號名稱（例如 @your-name）交給老師，讓老師邀請你加入專案。

### 3.2 接受老師的 repository 邀請

老師會邀請你加入此專案：[Sutdents-Project-Hub/StepWell_AI](https://github.com/Sutdents-Project-Hub/StepWell_AI)。

1. 收到 GitHub email 或網站通知後，開啟通知。
2. 按 Accept invitation。
3. 回到上面的專案網址；能看到檔案與綠色 Code 按鈕，代表已可存取。
4. 本專案會保護 main 分支：這是正常且必要的設定。你可以建立自己的 branch、推送 branch、開 PR，但不需要也不應該直接合併 main。

如果網頁顯示 404、You do not have permission、找不到 repository，先確認登入的是正確 GitHub 帳號，再告訴老師重新確認邀請與權限。

## 4. 一次性準備：安裝軟體

這個專案的前端需要三個軟體：

1. VS Code：寫程式與看 Git 變更。
2. Git：下載專案、建立 branch、提交與上傳修改。
3. Node.js 22.x：執行前端所需的 npm 指令與 Expo。

Expo 的指令已由專案內的套件提供，**不需要另外全域安裝 Expo CLI**。手機預覽才需要選擇性安裝 Expo Go。

### 4.1 macOS 安裝步驟

#### A. 安裝 VS Code

1. 開啟 [VS Code 官方下載頁](https://code.visualstudio.com/download)。
2. 在 macOS 區塊下載適合你的版本：
   - Apple 晶片（M1、M2、M3、M4 等）選 Apple Silicon。
   - Intel Mac 選 Intel。
   - 不確定時，按螢幕左上角 Apple 圖示 → 關於這台 Mac 查看「晶片」。
3. 開啟下載的壓縮檔，將 Visual Studio Code 拖到 Applications（應用程式）資料夾。
4. 從 Applications 開啟 VS Code。若 macOS 詢問是否要開啟從網路下載的 App，確認來源是 Microsoft 後選擇開啟。
5. 在 VS Code 按 Shift + Command + P，輸入 Shell Command，選擇 **Shell Command: Install 'code' command in PATH**。這一步讓你日後可在終端機輸入 code . 開啟目前資料夾。

#### B. 安裝 Git

1. 開啟 [Git 官方下載頁](https://git-scm.com/download/mac)。
2. 依網站指示下載並安裝 Git。
3. 安裝完成後，開啟 macOS 的 Terminal（終端機）：
   - 按 Command + Space。
   - 輸入 Terminal，按 Enter。
4. 輸入下列指令並按 Enter：

~~~bash
git --version
~~~

若看到 git version 後面有版本號，代表 Git 已可用。第一次輸入時若 macOS 提示要安裝 Command Line Tools，請按安裝並等待完成，之後再輸入一次。

#### C. 安裝 Node.js 22.x

此 repository 的 Node.js 基準是 22.x；請使用 Node.js 官方提供的 **22.x LTS** 安裝程式，不要因為網站上的「Current」版本較新就改裝 Current。

1. 開啟 [Node.js 22 官方下載目錄](https://nodejs.org/dist/latest-v22.x/)。
2. 下載檔名為 node-v22.x.x.pkg 的 macOS 安裝程式；其中 x.x 會隨 22.x 的最新修補版本改變。這個 .pkg 安裝程式可同時處理 Apple 晶片與 Intel Mac。
3. 連按兩下 .pkg，依安裝精靈完成安裝。Node.js 會一併安裝 npm。
4. 關掉舊的 Terminal 視窗，重新開啟一個 Terminal，輸入：

~~~bash
node --version
npm --version
~~~

node 的結果應以 v22 開頭；npm 會顯示一串版本號。

### 4.2 Windows 10／11 安裝步驟

#### A. 安裝 VS Code

1. 開啟 [VS Code 官方下載頁](https://code.visualstudio.com/download)。
2. 在 Windows 區塊下載 User Installer（大多數學生電腦適用）。
3. 開啟安裝檔，依畫面繼續。
4. 安裝選項頁面建議勾選：
   - Add to PATH（將 VS Code 加入命令列）。
   - Add “Open with Code” action to Windows Explorer（可在資料夾上按右鍵用 VS Code 開啟）。
5. 完成後開啟 VS Code。

#### B. 安裝 Git

1. 開啟 [Git for Windows 官方下載頁](https://git-scm.com/download/win)。
2. 下載並開啟安裝檔。
3. 不確定選項時可保留預設值；安裝過程中建議確認：
   - 預設編輯器可選 Visual Studio Code。
   - PATH 選項保留「Git from the command line and also from 3rd-party software」。
   - HTTPS／SSL 選項保留預設的 OpenSSL。
4. 安裝完成後，從開始功能表開啟 PowerShell 或 Windows Terminal。
5. 輸入：

~~~powershell
git --version
~~~

看到 git version 與版本號即完成。

#### C. 安裝 Node.js 22.x

1. 開啟 [Node.js 22 官方下載目錄](https://nodejs.org/dist/latest-v22.x/)。
2. 下載檔名含 x64.msi 的安裝程式；一般 64 位元 Windows 使用此版本。
3. 開啟安裝檔，一路依指示完成；npm 會一併安裝。
4. 關掉舊的 PowerShell／Windows Terminal，再新開一個視窗。
5. 輸入：

~~~powershell
node --version
npm --version
~~~

node 的結果應以 v22 開頭。

### 4.3 選擇性：在手機上預覽 Expo App

平時以電腦瀏覽器預覽即可，**不用安裝 Android Studio 或 Xcode**。若老師安排在實體手機測試：

1. iPhone 在 App Store、Android 在 Google Play 搜尋並安裝 **Expo Go**。
2. 手機與電腦先連到同一個 Wi-Fi。
3. 之後啟動 Expo 後，依終端機顯示的 QR code，用 Expo Go 掃描。

只有在老師已提供可連線的測試 API 時，才設定手機使用的 EXPO_PUBLIC_API_BASE_URL。學生不啟動後端時，手機可用來檢查畫面，但資料連線與 AI 結果會進入前端的離線／手動 fallback，這是預期行為。

## 5. 第一次設定 Git 身分

Git commit 會記錄作者名稱與 email。請在 Terminal（macOS）或 PowerShell／Windows Terminal（Windows）輸入以下兩行；引號內改成你的資料。

~~~bash
git config --global user.name "你的名字或 GitHub 名稱"
git config --global user.email "你 GitHub 帳號使用的 email"
~~~

接著確認：

~~~bash
git config --global --list
~~~

請確認畫面中有 user.name 和 user.email。這兩個值會出現在團隊的版本紀錄，所以請使用能讓老師辨識的名字；不要輸入密碼、token、電話或其他不必要的個資。

## 6. 第一次取得專案並以 VS Code 開啟

以下以 Terminal 指令示範；Windows 的 PowerShell 指令除了複製 .env 的方式外，大多相同。

### 6.1 選一個放專案的位置

建議在自己的 Documents（文件）底下建立例如 GitHub 或 Projects 資料夾。不要把專案放在下載資料夾、USB、雲端同步中的暫存位置，避免同步衝突或不小心刪除。

在 Terminal／PowerShell 進入你想放專案的資料夾。例如：

~~~bash
cd ~/Documents
mkdir GitHub
cd GitHub
~~~

Windows 若使用 PowerShell，可先用：

~~~powershell
cd $HOME\Documents
mkdir GitHub
cd GitHub
~~~

如果 GitHub 資料夾已存在，mkdir 可能顯示已存在；這不是問題，直接繼續 cd GitHub。

### 6.2 Clone（下載）repository

確認你已接受 GitHub 邀請後，輸入：

~~~bash
git clone https://github.com/Sutdents-Project-Hub/StepWell_AI.git
cd StepWell_AI
~~~

第一次 clone 時可能跳出 GitHub 登入視窗，請使用自己的 GitHub 帳號授權 Git Credential Manager。GitHub 不接受用帳號密碼直接做 HTTPS Git 操作時，請依登入視窗走瀏覽器授權；**不要把 GitHub password 或 personal access token 貼進程式檔、.env、聊天室或 commit 訊息。**

接著確認你正在正確資料夾：

~~~bash
git remote -v
git status
~~~

remote 應指向 Sutdents-Project-Hub/StepWell_AI，git status 則應顯示 working tree clean 或沒有待處理變更。

### 6.3 用 VS Code 開啟「StepWell_AI」資料夾

仍在 StepWell_AI 資料夾時輸入：

~~~bash
code .
~~~

句點代表「目前資料夾」。如果畫面跳出是否信任這個資料夾，確認資料夾是你剛 clone 的 StepWell_AI 後，選擇 Trust the authors。

若顯示 code: command not found，請改用圖形介面：

1. 開啟 VS Code。
2. 按 File → Open Folder…。
3. 選擇剛 clone 的 StepWell_AI 資料夾，不是裡面的 app 資料夾。
4. 按 Open／選取資料夾。

後續所有 Git 操作都在 StepWell_AI 根資料夾進行；所有 npm 前端指令都在 StepWell_AI/app 資料夾進行。這個差異很重要。

## 7. 第一次安裝並啟動「前端」畫面

### 7.1 在 VS Code 開啟內建終端機

在 VS Code 上方選單按 Terminal → New Terminal。

畫面下方會出現終端機。提示字元最後應該在 StepWell_AI；若不是，輸入：

~~~bash
cd app
~~~

之後提示字元最後應該是 StepWell_AI/app。可用下列指令再次確認目前位置：

~~~bash
pwd
~~~

Windows PowerShell 可以用：

~~~powershell
Get-Location
~~~

### 7.2 建立前端本機設定檔

app/.env.example 是可公開的前端設定範例，目前只含 API base URL，沒有金鑰。請複製成自己電腦用的 app/.env。

macOS Terminal：

~~~bash
cp .env.example .env
~~~

Windows PowerShell：

~~~powershell
Copy-Item .env.example .env
~~~

開啟 app/.env 後，你會看到：

~~~text
EXPO_PUBLIC_API_BASE_URL=/api
~~~

學生只做前端時請維持這個值。它不含秘密，而且在未啟動後端時前端會自動顯示清楚標示的離線示範資料。

特別提醒：

- EXPO_PUBLIC_ 開頭的值會被放進使用者可下載的前端程式，任何人都可能看見。
- 因此 **絕不能** 放 API key、token、密碼、資料庫網址或私人網址。
- app/.env 只在你自己的電腦使用，不能加入 commit 或 PR。
- 若老師要你串接測試 API，會另外給你可公開的 URL 與明確指示；不要自己猜網址或改成資料庫連線字串。

### 7.3 安裝前端套件

仍在 app 資料夾，輸入：

~~~bash
npm ci
~~~

這會依 app/package-lock.json 安裝團隊鎖定的完全相同版本。第一次通常需要一些時間，完成前不要關閉 VS Code 或終端機。

完成後會出現 node_modules 資料夾；這是自動產生的依賴，不可手動編輯，也不應加入 Git。

請不要把 npm ci 改成 npm install，也不要自行升級 Expo、React Native、TypeScript 或新增套件。這類調整會影響整個團隊，需先請老師確認。

### 7.4 在瀏覽器啟動前端

仍在 app 資料夾，輸入：

~~~bash
npm run web
~~~

這會執行專案定義的 Expo Web 指令。通常會自動開啟瀏覽器；沒有自動開啟時，請看終端機輸出的網址，按住 Command（Mac）或 Ctrl（Windows）點網址，或複製到瀏覽器。

啟動成功後請做這些基本檢查：

1. 看到 StepWell AI 生活助手首頁。
2. 點選底部或桌機左側的「今天、記錄、趨勢、設定」四個頁面。
3. 把瀏覽器視窗拉窄到手機寬度，再拉回桌機寬度，確認導覽列與卡片沒有跑版。
4. 在「記錄」頁切換飲水、飲品、睡眠、心情、久坐，確認按鈕能選取。

學生未啟動 API 時，首頁出現「目前使用離線示範資料」或「離線示範」是正確的。這表示前端仍可以用合成資料測試畫面與互動；它**不代表**真實資料已寫入資料庫，也不代表 AI 已連線。不要為了消除這個提示去啟動 Docker、backend 或資料庫。

要停止開發伺服器時，回到正在執行 npm run web 的終端機，按 Ctrl + C 一次。

### 7.5 預覽時怎麼看修改結果

1. 在 VS Code 儲存檔案：
   - Mac：Command + S。
   - Windows：Ctrl + S。
2. Expo Web 通常會自動重新整理；若沒有更新，回到 Expo 終端機按 r，或在瀏覽器重新整理。
3. 打開瀏覽器開發者工具：
   - Mac Chrome／Edge：Option + Command + I。
   - Windows Chrome／Edge：F12 或 Ctrl + Shift + I。
4. 點裝置切換圖示（Toggle device toolbar），檢查窄螢幕。

不要直接編輯瀏覽器顯示的內容；真正需要儲存的修改必須在 VS Code 的專案檔案中完成。

## 8. 前端目錄導覽：應從哪裡改？

以下路徑都相對於 StepWell_AI/app。

~~~text
app/
├── src/
│   ├── app/             Expo Router 入口、HTML 與全域 layout
│   ├── screens/         四個主要頁面的畫面內容與各頁樣式
│   ├── components/      可重複使用的介面元件與整體外框
│   ├── constants/       全站色票、間距、字型與尺寸常數
│   ├── context/         前端共用狀態、讀寫 API 與離線 fallback
│   ├── lib/             API client、型別、通知、fallback 資料等邏輯
│   └── global.css       Web 專用的全域背景、字型與焦點樣式
├── assets/images/       App 圖示與可用圖片素材
├── .env.example         可公開的前端環境變數範例
├── app.json             Expo App 設定
├── package.json         前端套件與 npm 指令
└── tsconfig.json        TypeScript 設定
~~~

### 8.1 最常修改的畫面檔

| 想調整的內容 | 優先查看的檔案 | 說明 |
|---|---|---|
| 「今天」首頁的問候、飲水卡、快速紀錄、建議卡 | src/screens/today-screen.tsx | 適合調整首頁文案、卡片順序、畫面細節。 |
| 「記錄」頁的分類、數值按鈕、照片區、確認區 | src/screens/record-screen.tsx | 可調整前端呈現；不要自行改 API 資料格式。 |
| 「趨勢」頁的摘要卡、七日飲水圖、說明文字 | src/screens/insights-screen.tsx | 可調整圖表樣式與呈現文案。 |
| 「設定」頁的表單、隱私卡、示範資料與刪除提示 | src/screens/settings-screen.tsx | 可改 UI 與文字，敏感或資料行為要先問老師。 |
| 四個頁面的導覽、桌機側欄與手機底部導覽 | src/components/app-shell.tsx | 會影響整個 App；修改後要完整測四頁與兩種螢幕寬度。 |
| 共用卡片、按鈕、標籤、選項按鈕 | src/components/ui.tsx | 修改一次會影響多個畫面，PR 要清楚標示影響範圍。 |
| 飲水量視覺元件 | src/components/bottle-gauge.tsx | 只影響首頁的飲水量顯示。 |
| 品牌色、間距、字型、最大內容寬度 | src/constants/theme.ts | 優先用這裡既有的 Brand、Spacing 等常數，不要在多個地方複製色碼。 |
| Web 網格背景、全域字型、焦點樣式 | src/global.css | 僅 Web 的共同 CSS。 |
| 新增或替換圖片素材 | assets/images/ | 請使用團隊可公開使用的圖片，檔名清楚且先確認授權。 |

### 8.2 新手修改畫面的安全方式

1. 先找到與任務最接近的 screen 檔案。
2. 先只改一個可見的小地方，例如一段文案、一個間距或一個顏色。
3. 儲存後立刻回瀏覽器確認。
4. 正常後再做下一個小改動。
5. 修改共用元件或 theme 時，逐一檢查「今天、記錄、趨勢、設定」。

這個 App 使用 React Native 的 StyleSheet。常見的畫面程式長得像：

~~~tsx
<Text style={styles.title}>文字內容</Text>

const styles = StyleSheet.create({
  title: {
    color: Brand.ink,
    fontSize: 42,
    fontWeight: '900',
  },
});
~~~

通常文字內容在 JSX 的 Text 元件中，外觀在同一檔案底部的 styles 物件。請優先沿用 Brand.ink、Brand.green、Brand.sun 等既有色票，而不是隨意新增不一致的色碼。

### 8.3 除非老師明確交辦，請不要修改

- StepWell_AI/backend/ 及其中所有檔案。
- StepWell_AI/docker-compose.yml、docker-compose.local.yml、postgres-init/。
- app/src/lib/api.ts、app/src/lib/types.ts、app/src/context/stepwell-context.tsx：這些與 API 資料和離線行為相連。
- app/app.json、app/package.json、app/package-lock.json、app/tsconfig.json、app/Dockerfile、app/nginx.conf。
- .env、.env.example 以外的秘密或部署設定。
- node_modules/、.expo/、dist/、web-build/、ios/、android/：這些是產生物或非學生前端工作範圍。

需要修改上述任一項時，先把需求寫在 PR 或群組，例如：「畫面需要一個新的睡眠欄位，現有 bootstrap 資料沒有，請老師確認 API 介面。」不要直接嘗試改後端來讓畫面通過。

## 9. 每一個前端任務的標準工作流程

每個任務都應該是一個清楚的小主題，例如「調整首頁飲水卡的手機版間距」，不要把不相干的重構、圖片替換、文案大改全部混進同一個 PR。

### 9.1 開工前：先同步 main，再建立 branch

在 VS Code 終端機確認你位於 StepWell_AI 根資料夾（不是 app）：

~~~bash
cd ..
git status
git switch main
git pull --ff-only origin main
~~~

這三步的意思：

1. git status：先確認你沒有未處理的修改。
2. git switch main：切到團隊主線。
3. git pull --ff-only origin main：只在可以安全直線更新時取回最新 main，不自動產生不容易理解的 merge commit。

接著建立自己的新分支。分支名稱使用小寫英文字、數字與連字號，建議格式：

~~~bash
git switch -c feat/你的英文名字-簡短任務
~~~

例如：

~~~bash
git switch -c feat/lin-today-card-spacing
~~~

修正錯誤也可用 fix 開頭：

~~~bash
git switch -c fix/lin-mobile-nav-overlap
~~~

確認現在不是 main：

~~~bash
git branch --show-current
~~~

輸出應該是 feat/ 或 fix/ 開頭的名稱。若看到 main，先停止並建立 branch，絕對不要在 main 寫程式。

### 9.2 修改與驗證

1. 進入 app 資料夾：

~~~bash
cd app
~~~

2. 啟動前端：

~~~bash
npm run web
~~~

3. 在 VS Code 修改指定的 src/ 檔案並儲存。
4. 在瀏覽器檢查你改的畫面、四個導覽頁，以及窄／寬兩種螢幕。
5. 關閉開發伺服器前，在另一個終端機或停止後執行：

~~~bash
npm run lint
npm run typecheck
npm run build-web
~~~

三個指令都成功才準備提交：

- npm run lint：檢查常見程式風格與問題。
- npm run typecheck：檢查 TypeScript 型別是否不一致。
- npm run build-web：實際輸出 Web 靜態檔，確認前端能建置。

build-web 會產生 app/dist/，這是忽略的產物，不要提交。若任一指令失敗，先看錯誤中提到的檔名與行號，只修正和你這次修改有關的問題；不確定時把完整錯誤貼給老師。

## 10. 用 VS Code Source Control 操作 Git（圖形介面）

這一節適合剛開始不熟指令的同學。VS Code 左側有一個分支圖示，名稱為 Source Control（來源控制）。

### 10.1 建立分支

1. 先依「9.1」在終端機同步 main，或確認左下角狀態列目前是 main 且沒有變更。
2. 點 VS Code 左下角顯示 branch 名稱的位置。
3. 選 Create new branch…。
4. 輸入例如 feat/lin-today-card-spacing。
5. 確認左下角已改成你的 feat/ 或 fix/ branch，而不是 main。

### 10.2 查看與暫存修改

1. 點左側 Source Control 圖示。
2. 在 Changes 區塊查看本次改動的檔案。
3. 逐一點檔案名稱檢查 diff：
   - 綠色通常是新增。
   - 紅色通常是刪除或舊內容。
4. 只對這次任務相關的檔案按旁邊的加號（Stage Changes）。
5. 檢查 Staged Changes 區塊，確認沒有 .env、node_modules、dist、backend 或無關檔案。

不要按所有檔案旁的加號來偷快；一次 PR 只暫存你能解釋的檔案。

### 10.3 Commit 與推送

1. 在 Source Control 上方的訊息框輸入簡短、具體的 commit 訊息。例如：
   - feat: 調整今天頁飲水卡片間距
   - fix: 修正手機版底部導覽遮住內容
   - docs: 補充記錄頁的操作說明
2. 按 Commit。
3. 第一次推送新 branch 時，VS Code 可能顯示 Publish Branch，按下去。
4. 若跳出 GitHub 登入，使用自己的 GitHub 帳號完成授權。
5. 之後每次 commit 後，可按 Sync Changes 或 Push；推送前先確認左下角 branch 仍是你的 branch。

若 VS Code 問你是否要 Stage All Changes，請選擇能讓你逐一檢查檔案的方式；不要在不確定時全選。

### 10.4 從 VS Code 開 PR

push 成功後，Source Control 或右下角通常會顯示 Create Pull Request。按下後：

1. 確認 base branch 是 main。
2. 確認 compare branch 是你自己的 feat/ 或 fix/ branch。
3. 填寫「12. PR 範本」的內容。
4. 按 Create。

若沒有出現按鈕，直接在瀏覽器開啟 GitHub 專案，通常會有 Compare & pull request 按鈕；或進入 Pull requests 分頁後按 New pull request。

## 11. 用終端機指令操作 Git（推薦你逐步學會）

下列是一個完整、可重複的前端任務範例。每一行在 StepWell_AI 根資料夾執行，除非有 cd app。

### 11.1 建 branch、修改前同步

~~~bash
git status
git switch main
git pull --ff-only origin main
git switch -c feat/lin-today-card-spacing
git branch --show-current
~~~

### 11.2 開發與檢查

~~~bash
cd app
npm run web
~~~

開發伺服器保持執行時，另開一個 VS Code Terminal；第二個終端機在 app 資料夾執行：

~~~bash
npm run lint
npm run typecheck
npm run build-web
~~~

### 11.3 檢查、commit、push

回到 StepWell_AI 根資料夾：

~~~bash
cd ..
git status
git diff -- app/src/screens/today-screen.tsx
git add app/src/screens/today-screen.tsx
git diff --staged
git commit -m "feat: 調整今天頁飲水卡片間距"
git push -u origin feat/lin-today-card-spacing
~~~

請依實際修改的檔案替換 today-screen.tsx 和 branch 名稱。重點如下：

- git diff：看尚未暫存的實際修改。
- git add 加「明確路徑」：只放你檢查過的檔案，不使用 git add .。
- git diff --staged：commit 前最後一次檢查。
- git commit：建立本機版本。
- git push -u origin …：第一次上傳 branch 並建立追蹤關係。

之後同一支 branch 有新修改時：

~~~bash
git status
git add app/src/screens/today-screen.tsx
git commit -m "fix: 修正窄螢幕卡片換行"
git push
~~~

PR 會自動出現新的 commit，不用重開另一張 PR。

## 12. 開 Pull Request（PR）與範本

完成 push 後，到 GitHub 的 [StepWell_AI Pull requests](https://github.com/Sutdents-Project-Hub/StepWell_AI/pulls)。

1. 按 Compare & pull request，或 New pull request。
2. 再次確認方向是：base = main，compare = 你的 feat/ 或 fix/ branch。
3. PR 標題要能一眼看懂，例如「feat: 調整今天頁飲水卡片的手機版間距」。
4. 將下列範本貼到 PR 說明後，依實際內容填寫。
5. 附上至少一張修改後畫面截圖；若改響應式版面，附桌機與手機寬度各一張。
6. 建立 PR，並依團隊規則請老師或指定同學 review。

~~~markdown
## 這次做了什麼

- （填寫本次完成的前端修改）

## 修改範圍

- [ ] 只修改 app/src/ 前端檔案
- [ ] 未修改 backend、Docker、資料庫、部署設定
- [ ] 未加入 .env、金鑰、個資或不相關檔案

## 我怎麼檢查

- [ ] 在瀏覽器檢查目標畫面
- [ ] 在窄螢幕與寬螢幕檢查版面
- [ ] npm run lint
- [ ] npm run typecheck
- [ ] npm run build-web

## 截圖或錄影

- 請拖曳圖片到這裡，或貼上圖片連結。

## API／資料影響

沒有；本次僅為前端呈現調整。

## 想請 reviewer 特別確認

- （填寫需要確認的畫面、文案或風險；沒有則寫「無」）
~~~

如果這次需要老師補 API 或資料欄位，最後一節應改成清楚的需求，例如「前端需要顯示每筆飲水紀錄的時間；目前 API 回傳資料沒有此欄位，請協助確認介面。」不要在 PR 中假裝後端已經完成。

## 13. 收到 review 意見後怎麼做

PR 被 review 不代表失敗；這是團隊一起讓作品變好的正常過程。

1. 在 GitHub PR 的 Files changed 或 Conversation 看意見。
2. 先讀完整句子，確認 reviewer 要求的是文案、排版、可用性還是程式邏輯。
3. 回到同一個 branch 修改，不要另開新 branch 或新 PR。
4. 重新執行與修改有關的檢查。
5. commit、push 到相同 branch。
6. 回到 PR 的留言下方簡短回覆你做了什麼，例如「已將手機版底部 padding 加大，並以窄螢幕重新檢查。」。

如果你不同意或不理解建議，先禮貌提問並附畫面或理由；不要直接忽略留言。

在 GitHub 上只有確定已完成修改後，才將 conversation 標示為 resolved。老師仍可能要求進一步調整。學生不按 Merge；等老師確認並合併到受保護的 main。

## 14. PR 還沒合併時，如何更新最新 main？

當 PR 開很久、main 已被其他 PR 更新，GitHub 可能顯示 This branch is out-of-date 或有衝突。先確認你本機沒有未 commit 的修改，然後在 StepWell_AI 根資料夾執行：

~~~bash
git status
git fetch origin
git switch feat/lin-today-card-spacing
git rebase origin/main
~~~

請把 branch 名稱換成自己的。rebase 的意思是：把你的 commits 重新接在最新 main 後面，讓 PR 歷史乾淨。

### 14.1 若 rebase 沒有衝突

因為 rebase 改寫了你自己的 branch 歷史，需安全地重新推送：

~~~bash
git push --force-with-lease
~~~

只允許在**你自己的 feature branch**使用 --force-with-lease。絕不對 main 使用 force push，也不要使用較危險的 git push --force。

### 14.2 若發生衝突

Git 會列出衝突檔案；VS Code 也會在檔案中顯示 Accept Current Change、Accept Incoming Change、Accept Both Changes 等選項。

1. 先讀衝突兩邊的內容，確認哪一段是 main 的新內容、哪一段是你的修改。
2. 保留正確結果，並確定檔案內沒有「三個小於號」、「三個等號」或「三個大於號」開頭的 Git 衝突標記。

3. 儲存檔案後，逐一加入已解決的檔案：

~~~bash
git add app/實際有衝突的檔案.tsx
git rebase --continue
~~~

4. 若又出現下一個衝突，重複處理。
5. rebase 完成後，重新跑 lint、typecheck、build-web，再執行：

~~~bash
git push --force-with-lease
~~~

如果不確定該選哪一邊，立刻停止並問老師。要回到 rebase 前的狀態可以用：

~~~bash
git rebase --abort
~~~

不要用 git reset --hard、不要刪資料夾、不要直接把衝突標記留在檔案中。

## 15. 常見問題與排除

### Q1：輸入 git --version 或 node --version 顯示找不到指令

通常是尚未安裝、安裝後沒有重開終端機，或 PATH 尚未更新。

1. 關掉所有 Terminal／PowerShell 視窗。
2. 重開一個新的視窗後再試。
3. 仍失敗時回到「4. 安裝軟體」，確認 Git 和 Node.js 22.x 都已正確完成安裝。
4. 不要用 sudo、不要下載來路不明的「一鍵修復」工具。

### Q2：npm ci 顯示找不到 package.json 或 package-lock.json

你多半不在 app 資料夾。輸入：

~~~bash
pwd
~~~

或 Windows：

~~~powershell
Get-Location
~~~

路徑最後應是 StepWell_AI/app。若目前是 StepWell_AI，先輸入 cd app 再執行 npm ci。

### Q3：npm ci 安裝失敗、網路中斷或權限錯誤

1. 確認網路正常，關閉會攔截下載的校園／公司 VPN 後再試（若學校規定必須使用 VPN，請先問老師）。
2. 確認 node --version 是 v22 開頭。
3. 在 app 資料夾再次執行 npm ci。
4. 不要用 sudo npm、不要刪 package-lock.json、不要改成 npm audit fix --force。
5. 仍失敗時截圖完整錯誤最前面與最後面，告訴老師你的作業系統與 node --version。

### Q4：npm run web 後瀏覽器沒有開啟

看 Expo 終端機輸出的網址，複製到 Chrome、Edge 或 Safari 開啟。若終端機問是否改用其他可用的連接埠，先確認沒有另一個同專案的 Expo 指令正在執行；不確定時按 Ctrl + C 停掉你自己的舊 Expo 終端機後重開 npm run web。

### Q5：畫面有「目前使用離線示範資料」或按鈕後沒有寫進真實資料

這是學生只啟動前端、沒有啟動 API 時的預期結果。前端會顯示清楚的 fallback，讓你仍能檢查畫面。不要嘗試跑 backend、Docker 或資料庫；若任務需要真實串接測試，請請老師提供測試環境。

### Q6：儲存檔案後畫面沒有更新

1. 確認檔案已存檔。
2. 回 Expo 終端機按 r，或重新整理瀏覽器。
3. 看終端機或瀏覽器 Console 是否有紅色錯誤。
4. 若紅字提到某個 .tsx 檔案與行號，先取消剛剛的小改動或逐字檢查括號、引號、逗號與 JSX 標籤是否成對。

### Q7：npm run lint、npm run typecheck 或 npm run build-web 失敗

不要忽略失敗，也不要把紅字刪掉。

1. 先讀第一個提到你所修改檔案的錯誤。
2. 依檔名與行號回 VS Code 修正。
3. 再跑同一個檢查。
4. 若錯誤明顯在你完全沒改的檔案，或不明白錯誤含義，將完整終端機輸出連同你的 branch 名稱交給老師。

### Q8：git status 出現我不認識的檔案

先不要 commit。先檢查你是否真的需要它：

~~~bash
git status
git diff -- 看到的檔案路徑
~~~

.env、node_modules、dist、.expo、backend、下載檔與個人筆記都不該放進前端 PR。請先在 VS Code Source Control 取消暫存，或請老師協助判斷。

### Q9：git push 被拒絕，顯示 non-fast-forward

可能是你或其他裝置已經更新同一 branch。先確認工作都已 commit，再依「14. 更新最新 main」執行 fetch、rebase，最後使用 git push --force-with-lease。若這不是你自己的 branch，停止並問老師。

### Q10：切換 branch 時 Git 說有未儲存的變更

先執行 git status。你有兩種安全選擇：

1. 這些修改是有意義且已完成的小步驟：先檢查、git add 明確檔案、commit。
2. 這些修改是不小心造成的：先在 VS Code diff 確認，再請老師或較熟悉 Git 的隊友協助還原。

新手不確定時不要用 git reset --hard、git clean、強制切換或刪除專案資料夾。

### Q11：Expo Go 掃 QR code 後手機連不上

先確認手機與電腦在同一 Wi-Fi；校園網路或防火牆有時會阻擋裝置互連。也要理解學生本機沒有 API 時，手機即使開啟前端也只會進入離線 fallback。把 Expo 終端機畫面、手機錯誤和你所在網路情況交給老師，不要自行設定隧道服務或把私人網路位址提交到 Git。

## 16. 每日開工與收工清單

### 每天開工前

- [ ] 確認登入正確的 GitHub 帳號。
- [ ] 在 StepWell_AI 根資料夾執行 git status，確認沒有不明修改。
- [ ] 切到 main，執行 git pull --ff-only origin main。
- [ ] 建立新的 feat/ 或 fix/ branch；或切回自己尚未合併的 branch。
- [ ] 確認左下角不是 main。
- [ ] 進 app 後執行 npm run web，先看目前畫面是否正常。
- [ ] 明確知道這次只要完成哪一個前端任務。

### 每天收工前

- [ ] 儲存所有檔案，確認瀏覽器畫面符合預期。
- [ ] 執行 npm run lint、npm run typecheck、npm run build-web。
- [ ] 用 git status 和 git diff 檢查沒有 .env、node_modules、dist、backend 或無關檔案。
- [ ] 只 git add 明確的前端檔案，commit 訊息清楚。
- [ ] git push 到自己的 branch。
- [ ] 若任務可 review，開／更新 PR，附上測試結果與截圖。
- [ ] 在群組或 GitHub 說明目前進度、卡住的地方、需要老師決定的 API／功能問題。
- [ ] 停止 Expo 終端機（Ctrl + C），不要讓電腦休眠前的開發伺服器被誤認為正式服務。

## 17. 最重要的安全與協作原則

1. 永遠在自己的 feat/ 或 fix/ branch 工作，main 只拿來同步最新版本。
2. 一次 PR 做一件清楚的事，讓 reviewer 容易看懂與測試。
3. 先在瀏覽器看結果，再 commit；先看 diff，再 push。
4. 不提交 .env、帳密、token、API key、個資、真實健康紀錄、私人照片、合約或商業資料。
5. EXPO_PUBLIC_ 不代表安全，它代表「會公開在前端」。
6. 不需要也不應安裝 Docker、啟動 backend、碰資料庫或修改部署。
7. 離線示範資料是前端開發的正常狀態；不要把 fallback 說成真實 API 或 AI 已成功。
8. 不確定時先停下來問。保留完整錯誤、git status、分支名稱與畫面截圖，會比「我弄壞了」更容易讓隊友幫你。

完成本文件後，你應該能安全地完成一個純前端修改，並透過 GitHub PR 交給老師審查。
