# 自動化測試說明 / Automated Testing Guide

## 📋 測試環境設定

### 1. 安裝依賴套件

```bash
# 安裝 Python 依賴套件
pip install -r requirements.txt

# 安裝 Playwright 瀏覽器
playwright install chromium
```

### 2. 執行測試

```bash
# 執行所有測試
pytest tests/test_file_upload.py

# 執行特定測試案例
pytest tests/test_file_upload.py::TestFileUpload::test_tc001_valid_single_csv

# 執行測試並顯示詳細輸出
pytest tests/test_file_upload.py -v

# 執行測試並顯示 print 輸出
pytest tests/test_file_upload.py -s
```

---

## 🧪 測試案例

### TC-001: 單個檔案上傳測試
- `test_tc001_valid_single_csv` - 符合要求的 CSV 檔案
- `test_tc001_1_non_csv_file` - 非 CSV 檔案
- `test_tc001_2_invalid_columns` - 欄位不正確
- `test_tc001_2_invalid_amount_not_number` - Amount 不是數字
- `test_tc001_2_invalid_amount_with_text` - Amount 包含文字

### TC-002: 多個檔案上傳測試
- `test_tc002_valid_multiple_csv` - 全部符合要求
- `test_tc002_1_one_invalid_in_multiple` - 一個不符合
- `test_tc002_2_multiple_invalid` - 多個不符合

### TC-003: 混合檔案類型測試
- `test_tc003_mixed_file_types` - CSV + 非 CSV 檔案

### 額外測試
- `test_tc001_valid_chinese_headers` - 中文欄位名稱

---

## 🔧 測試設定

### 伺服器設定
- 測試會自動啟動本地 HTTP 伺服器（port 8000）
- 測試結束後自動關閉伺服器

### 瀏覽器設定
- 使用 Chromium 瀏覽器
- `headless=False`：可以看到瀏覽器操作（方便除錯）
- 視窗大小：1920x1080
- 語言設定：繁體中文（zh-TW）

---

## 📝 測試驗證點

### 成功驗證
- `#saveData` 按鈕可見（已移除 `hidden` 類別）
- `#errorMessage` 隱藏（保持 `hidden` 類別）
- `#fileName` 顯示上傳的檔案名稱

### 失敗驗證
- `#errorMessage` 可見（已移除 `hidden` 類別）
- 錯誤訊息內容符合預期
- `#saveData` 按鈕隱藏（保持 `hidden` 類別）

---

## 🐛 除錯技巧

### 1. 查看瀏覽器操作
- 測試執行時會自動開啟瀏覽器（headless=False）
- 可以觀察實際操作過程

### 2. 截圖功能
可以在測試中加入截圖：
```python
page.screenshot(path="screenshot.png")
```

### 3. 暫停測試
可以在測試中加入暫停：
```python
page.pause()  # 暫停測試，可以手動操作瀏覽器
```

### 4. 查看控制台輸出
```python
# 監聽控制台訊息
page.on("console", lambda msg: print(f"Console: {msg.text}"))
```

---

## 📊 測試報告

執行測試後會顯示：
- 測試通過/失敗數量
- 每個測試案例的執行時間
- 失敗的測試案例詳細資訊

---

## ⚠️ 注意事項

1. **確保端口 8000 未被占用**
   - 如果 8000 端口被占用，測試會失敗
   - 可以修改 `conftest.py` 中的端口號

2. **測試資料檔案**
   - 確保 `tests/fixtures/` 目錄中有所有測試檔案
   - 參考 `tests/fixtures/README.md` 了解測試檔案說明

3. **等待時間**
   - 目前設定等待 2 秒讓處理完成
   - 如果處理時間較長，可能需要調整等待時間

4. **中文編碼**
   - 確保所有檔案使用 UTF-8 編碼
   - 確保錯誤訊息中的中文能正確顯示

