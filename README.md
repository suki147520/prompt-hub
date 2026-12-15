# 千錘百練 · AI 提示詞庫

[公開網站](https://suki147520.github.io/prompt-hub/)

## 在 Windows 使用後台

1. 安裝 Git 和 Node.js，使用 Git 複製此儲存庫（main 分支），保留 origin。
2. 雙擊 admin.cmd，保持命令視窗開啟，再到 http://127.0.0.1:48731/ 管理提示詞。
3. 儲存到本機後，先預覽，再按「發布到 GitHub」。發布需要原儲存庫的寫入權限，會公開已儲存的 prompts.js 內容。
4. 完成後關閉命令視窗以停止服務。

後台沒有另設帳密，能存取這台電腦本機服務的人也能操作後台。請只在可信任的電腦上執行。GitHub Pages 只提供公開前台。

## 線上後台

開啟 [管理頁](https://suki147520.github.io/prompt-hub/admin/)，使用 suki147520 的 GitHub 細粒度權杖登入。僅選 prompt-hub，授予 Contents 讀寫權限。權杖可修改整個儲存庫內容，請設定短效期限並妥善保管。不要貼到聊天、提示詞或儲存庫。

本頁直接呼叫 GitHub API，儲存即公開提交至 main。版本衝突時請備份未存文字後重整。若切換回本機管理，請先在乾淨的工作目錄執行 git pull --ff-only 更新資料。
