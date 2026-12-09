# Git 指令與 GitHub 上傳指南

## 常用 Git 命令

### 初始化專案
- `git init`: 在當前目錄初始化一個新的 Git 倉庫。
- `git clone <repository_url>`: 從遠端倉庫複製專案。

### 版本控制流程
1. **新增檔案**: 使用 `touch` 或直接在編輯器中建立新檔案。
2. **追蹤變更**: `git add <file>`：將檔案加入暫存區 (Staging Area)。
3. **提交變更**: `git commit -m "<commit_message>"`：將暫存區的變更記錄為一個提交。
4. **查看歷史**: `git log`：查看提交歷史記錄。

### 分支管理
- `git branch`: 列出所有本地分支。
- `git branch <branch_name>`: 建立一個新的本地分支。
- `git checkout -b <new_branch_name>`: 建立並切換到一個新分支。
- `git switch <branch_name>`: 切換到一個已存在的本地分支 (較新的指令)。
- `git branch`: 列出所有本地分支。
- `git branch <branch_name>`: 建立一個新的本地分支。
- `git checkout -b <new_branch_name>`: 建立並切換到一個新分支。
- `git switch <branch_name>`: 切換到一個已存在的本地分支 (較新的指令)。

1. **建立遠端倉庫 (GitHub)**: 在 GitHub 上建立一個新的空倉庫。
2. **設定遠端 (Remote)**: 將您的本地倉庫連結到 GitHub 上的遠端倉庫。
   ```bash
   git remote add origin <GitHub_Repository_URL>
   ```
3. **上傳程式碼**: 將本地的提交推送到遠端倉庫。
   ```bash
   git push -u origin main  # 或 master，取決於您的分支名稱
   ```

## 最佳實踐建議
- **提交訊息 (Commit Messages)**: 提交訊息應清晰、簡潔地描述本次變更的目的。
- **分支管理 (Branching)**: 建議使用特性分支進行開發，避免直接在 `main` 分支上進行修改。
- **定期同步**: 定期執行 `git pull` 以獲取最新的遠端變更。

## 遠端同步與刪除指令

### 獲取變更 (Retrieval)
- `git fetch`: 從遠端獲取最新的物件，但不合併。
- `git pull`: 從遠端獲取變更並自動合併到當前分支。

### 刪除指令 (Deletion)
- `git branch -d <branch_name>`: 安全地刪除一個本地分支（需要該分支已合併）。
- `git push origin --delete <branch_name>`: 從遠端刪除一個分支。

## 版本回溯與重置 (Rollback and Reset)

### 回溯提交 (Reverting Commits)
- `git log`: 查看提交歷史記錄，獲取您需要的提交 ID (Commit Hash)。
- `git revert <commit_hash>`: 撤銷一個或多個提交的變更，並創建新的提交來撤銷它們。這會保留歷史記錄，是安全的回溯方式。

### 重置分支 (Resetting Branches)
- `git reset --hard <commit_hash>`: 將當前分支的 HEAD 直接移動到指定的提交，**會丟失未提交的變更**。請謹慎使用此命令。
- `git reset --soft <commit_hash>`: 將 HEAD 移動到指定的提交，保留所有變更在暫存區 (Staging Area)。
- `git reset --mixed <commit_hash>`: (預設行為) 將 HEAD 移動到指定的提交，並將變更放入工作目錄。

### GitHub 遠端版本回溯 (GitHub Remote Rollback)
- `git fetch origin`: 確保本地的遠端參考是最新的。
- `git reset --hard origin/<branch_name>`: **警告：此操作會強制修改遠端分支，丟失所有未推送的變更。請在執行前確認！**
- `git push origin -f <branch_name>`: 強制推送到遠端，用於覆蓋本地歷史（極度危險，僅在完全了解風險時使用）。