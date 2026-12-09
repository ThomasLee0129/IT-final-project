# Git 分支命名規則 (Branch Naming Conventions)
- 建議使用以下格式來命名您的分支，以保持專案的清晰和一致性。

> 目前專題應該不會很複雜，所以分支名稱就取 feature/<userName>，例如：feature/Thomaslee。
> 以下格式可以參考就好

## 格式範例：<type>/<feature-name>_<ticket-id> 或 <type>/<issue-number>

- type: 描述分支的目的 (e.g., feature, bugfix, chore, docs, refactor)
- feature-name: 描述本次變更的具體功能或修復內容。
- ticket-id/issue-number: 引用相關的追蹤系統中的 Issue 或 Ticket 編號，以方便追蹤。

## 常見類型解釋：
- feature: 用於新增新功能開發的分支。
- bugfix: 用於修復已發現的錯誤或 Bug 的分支。
- chore: 用於維護、建置、配置等非功能性變更的分支。
- docs: 用於修改文件或文檔的分支。
- refactor: 用於重構程式碼，不改變外部行為的分支。

## 範例：
- feature/add-user-login_TICKET-123#
- bugfix/fix-css-alignment_ISSUE-456
- chore/update-readme



# 推送訊息規則 (Push Message Rules)
- 請確保您的推送訊息清晰、簡潔，並遵循以下結構：

> 本次專案不限制此規則，可自由推送訊息(直接用老師教過的 `add <內容>` 也行)。

## 格式範例：<type>(<ticket-id>): <簡短的標題>
- type: 必須使用上述分支命名規則中的類型 (e.g., feat, fix, chore)。
- ticket-id: 引用對應的 Issue 或 Ticket 編號。
- 標題: 用一兩句話清晰描述本次提交做了什麼。

## 常見訊息類型解釋：
- feat：新增功能（Feature）。
- fix：修復錯誤（Bug fix）。
- docs：僅修改文件或註解（Documentation）。
- style：不影響程式碼邏輯的排版、格式修改（空白鍵、分號等，非 CSS 樣式）。
- refactor：重構程式碼（既不是新增功能，也不是修復錯誤）。
- perf：提升效能的程式碼修改（Performance）。
- test：新增或修改測試案例（Testing）。
- chore：建置流程、輔助工具或依賴庫的變動（如修改 .gitignore、更新 npm 套件）。
- ci：CI/CD 流程或腳本的修改（如 GitHub Actions, Travis CI 配置）。

## 範例：
- feat(TICKET-123): Add user login functionality
- fix(ISSUE-456): Correct CSS alignment bug
- chore(update-readme): Update README file with new instructions

## Conventional Commits（約定式提交）：
- 一則標準的 Git 提交訊息通常由三部分組成：Header（標頭）、Body（主體，選填）和 Footer（頁尾，選填）
```
<type>(<scope>): <subject>

<body>

<footer>
```

簡單的 Commit（僅有 Header）
```
feat(auth): add google oauth2 login integration
```

完整的 Commit（包含 Body 與 Footer）
```
fix(api): handle null pointer exception on user profile fetch

The API would crash when a newly registered user accessed their profile
before completing the onboarding wizard. Added a default object fallback.

Closes #402
```