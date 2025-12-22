# 測試檔案說明 / Test Files Description

## 有效檔案（Valid Files）

### valid_simple.csv
- **用途**：測試正常 CSV 檔案上傳
- **內容**：包含所有必要欄位，資料格式正確
- **預期結果**：成功讀取

### valid_with_comma_amount.csv
- **用途**：測試 Amount 欄位包含千分位逗號
- **內容**：Amount 欄位有逗號（如 2,000.00）
- **預期結果**：成功讀取，逗號會被自動去除

### valid_chinese_headers.csv
- **用途**：測試中文欄位名稱
- **內容**：使用中文欄位名稱（代號、交易類別、日期、金額）
- **預期結果**：成功讀取，系統會自動對應到英文欄位

---

## 無效檔案（Invalid Files）

### invalid_not_csv.txt
- **用途**：測試非 CSV 檔案上傳
- **內容**：純文字檔案
- **預期結果**：拒絕上傳，顯示「不是 CSV 檔案，請上傳 CSV 檔案」

### invalid_missing_columns.csv
- **用途**：測試缺少必要欄位（Action, TradeDate, Amount）
- **內容**：缺少 Action, TradeDate, Amount 欄位
- **預期結果**：拒絕上傳，顯示「欄位不正確，缺少必要欄位：Action, TradeDate, Amount」

### invalid_missing_action.csv
- **用途**：測試缺少 Action 欄位
- **內容**：缺少 Action 欄位
- **預期結果**：拒絕上傳，顯示「欄位不正確，缺少必要欄位：Action」

### invalid_missing_tradedate.csv
- **用途**：測試缺少 TradeDate 欄位
- **內容**：缺少 TradeDate 欄位（但有 SettledDate）
- **預期結果**：拒絕上傳，顯示「欄位不正確，缺少必要欄位：TradeDate」

### invalid_missing_amount.csv
- **用途**：測試缺少 Amount 欄位
- **內容**：缺少 Amount 欄位
- **預期結果**：拒絕上傳，顯示「欄位不正確，缺少必要欄位：Amount」

### invalid_wrong_headers.csv
- **用途**：測試欄位名稱完全不符合
- **內容**：使用中文欄位名稱，但不符合系統支援的格式
- **預期結果**：拒絕上傳，顯示「欄位不正確，缺少必要欄位：Action, TradeDate, Amount」

### invalid_amount_not_number.csv
- **用途**：測試 Amount 欄位不是數字
- **內容**：Amount 欄位為「不是數字」
- **預期結果**：拒絕上傳，顯示「欄位不正確，Amount 欄位必須是數字（可含小數）」

### invalid_amount_with_text.csv
- **用途**：測試 Amount 欄位包含文字
- **內容**：Amount 欄位為「1500.00元」（包含文字）
- **預期結果**：拒絕上傳，顯示「欄位不正確，Amount 欄位必須是數字（可含小數）」

### invalid_empty_amount.csv
- **用途**：測試 Amount 欄位為空
- **內容**：Amount 欄位為空字串
- **預期結果**：可能成功（空值會被跳過）或失敗（視驗證邏輯而定）

---

## 測試場景

### 單個檔案測試
- `valid_simple.csv` → 應該成功
- `invalid_not_csv.txt` → 應該失敗
- `invalid_missing_columns.csv` → 應該失敗
- `invalid_amount_not_number.csv` → 應該失敗

### 多個檔案測試
- `valid_simple.csv` + `valid_with_comma_amount.csv` → 應該成功（全部符合）
- `valid_simple.csv` + `invalid_not_csv.txt` → 應該失敗（有非 CSV 檔案）
- `valid_simple.csv` + `invalid_missing_columns.csv` → 應該失敗（有欄位錯誤）
- `invalid_missing_action.csv` + `invalid_missing_tradedate.csv` → 應該失敗（多個檔案都有問題）

---

## 使用方式

1. 在應用程式中選擇這些檔案進行上傳
2. 觀察錯誤訊息是否符合預期
3. 確認驗證邏輯是否正確運作

