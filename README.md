# Finance Calculator / 財務計算器

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-yellow.svg)
![Chart.js](https://img.shields.io/badge/Chart.js-4.x-green.svg)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live-success.svg)

**Live Demo**: [https://as1123sa49-hub.github.io/finance-calculator/](https://as1123sa49-hub.github.io/finance-calculator/)

A comprehensive investment portfolio tracking and analysis tool that calculates total principal, account assets, realized/unrealized profits, annualized ROI, and annual cash flow from dividend income.

一個完整的投資組合追蹤與分析工具，可計算總本金、帳戶總資產、已實現/未實現損益、年化報酬率，以及來自股息收入的年度現金流。

## 🎯 QA Testing Project Highlights / QA 測試專案亮點

本專案作為 **QA 測試作品集**，展示了完整的測試流程、測試文檔撰寫能力，以及問題發現與追蹤能力。

### 📋 Testing Documentation / 測試文檔
- **Test Plan** ([TEST_PLAN.md](./TEST_PLAN.md)) - 完整的測試計劃，涵蓋測試範圍、策略、環境
- **Test Cases** ([TEST_CASES.md](./TEST_CASES.md)) - 21+ 詳細測試案例，涵蓋功能、邊界、異常測試
- **Bug Reports** ([BUG_REPORTS.md](./BUG_REPORTS.md)) - 7 個 Bug 報告，包含問題描述、重現步驟、解決方案
- **Test Report** ([TEST_REPORT.md](./TEST_REPORT.md)) - 完整的測試執行報告與統計分析

### 🔍 Testing Coverage / 測試覆蓋率
- **功能測試**：CSV 匯入、價格更新、財務計算、資料視覺化、資料持久化
- **邊界測試**：極大/極小數值、負數處理、空值處理
- **異常測試**：網路失敗、格式錯誤、API 錯誤處理
- **使用者體驗測試**：介面易用性、錯誤訊息、載入提示
- **相容性測試**：跨瀏覽器測試（Chrome、Firefox、Edge）

### 🐛 Bug Discovery & Tracking / 問題發現與追蹤
- **發現問題數**：7 個（2 個高優先級、3 個中優先級、2 個低優先級）
- **問題分類**：計算邏輯、資料顯示、使用者體驗、資料處理
- **修復追蹤**：所有問題都有詳細記錄與修復狀態追蹤
- **測試通過率**：100%（21/21 測試案例通過）

### 📊 Key Testing Achievements / 測試成果
- **系統化測試**：設計並執行完整的測試計劃
- **問題發現能力**：發現多個隱藏 Bug，包含計算邏輯、資料驗證、UI 顯示等問題
- **測試文檔撰寫**：撰寫詳細的測試計劃、測試案例、Bug 報告與測試報告
- **資料驗證**：驗證複雜財務計算邏輯的正確性（加權平均成本、年化報酬率等）
- **使用者體驗測試**：從使用者角度發現並改善多個 UX 問題

---

## Features / 功能特色

### Core Features / 核心功能

- **CSV Data Import / CSV 資料匯入**
  - Supports multiple CSV file formats / 支援多種 CSV 檔案格式
  - Automatic transaction parsing (buy, sell, dividend, dividend reinvestment, options) / 自動解析交易類型（買進、賣出、股息、股息再投資、選擇權）
  - Data persistence via localStorage / 透過 localStorage 保存資料

- **Real-time Price Updates / 即時價格更新**
  - Automatic price fetching from Yahoo Finance API / 自動從 Yahoo Finance API 抓取最新價格
  - Manual price input support / 支援手動輸入價格
  - Batch price updates with retry mechanism / 批次價格更新，帶重試機制

- **Comprehensive Financial Metrics / 完整財務指標**
  - Total Principal (wire deposits - withdrawals) / 總本金（電匯存款 - 提領出金）
  - Account Total Assets (securities market value + cash balance) / 帳戶總資產（證券市值 + 現金餘額）
  - Total Profit (unrealized + realized + dividend/interest income) / 總收益（未實現 + 已實現 + 股息/利息收入）
  - Annualized ROI calculation / 年化報酬率計算

- **Stock Details / 股票明細**
  - Individual stock holdings with market value and percentage / 個股持股明細（市值與佔比）
  - Profit breakdown (unrealized vs realized) / 損益分解（未實現 vs 已實現）
  - Annual ROI by year / 年度報酬率明細
  - Price trend charts with buy/sell markers / 股價走勢圖（含買賣標記）

- **Options Trading / 選擇權交易**
  - Options statistics (buy/sell contracts, premiums, total profit) / 選擇權統計（買賣張數、權利金、總收益）
  - Options transaction timeline / 選擇權交易時間軸

- **Annual Cash Flow / 年度現金流**
  - Dividend income by year (tax-adjusted) / 年度股息收入（稅後）
  - Per-stock contribution breakdown / 個股貢獻分解
  - Visual bar chart with dynamic labels / 視覺化長條圖（動態標籤）

---

## Project Structure / 專案結構

```
finance-calculator/
├── index.html              # Main HTML file / 主 HTML 檔
├── js/
│   ├── globals.js          # Global state & variables / 全域狀態與變數
│   ├── data-loader.js      # CSV parsing & file upload / CSV 解析與檔案上傳
│   ├── price-updater.js    # Price fetching & manual input / 價格抓取與手動輸入
│   ├── stock-details.js    # Stock table, profit details, charts / 股票表格、收益明細、圖表
│   ├── options.js          # Options statistics & timeline / 選擇權統計與時間軸
│   ├── summary.js          # Summary cards & cash flow chart / 總結卡片與現金流圖表
│   └── storage.js          # localStorage & formatting utilities / localStorage 與格式化工具
├── example.csv             # Sample CSV file / 範例 CSV 檔
└── README.md               # This file / 本檔案
```

---

## Usage / 使用方式

### 1. Open the Application / 開啟應用程式
Simply open `index.html` in a modern web browser (Chrome, Firefox, Edge, etc.) / 在現代瀏覽器（Chrome、Firefox、Edge 等）中開啟 `index.html`

### 2. Upload CSV Files / 上傳 CSV 檔案
- Click "選擇 CSV 檔案" button / 點擊「選擇 CSV 檔案」按鈕
- Select one or multiple CSV files containing your transaction history / 選擇一個或多個包含交易記錄的 CSV 檔案
- The application will automatically parse and calculate financial metrics / 應用程式會自動解析並計算財務指標

### 3. Price Updates / 價格更新
- **Automatic / 自動**：After CSV import, prices are automatically fetched / CSV 匯入後會自動抓取價格
- **Manual / 手動**：Enter current prices in the input fields and click "更新價格" / 在輸入欄位輸入當前價格，點擊「更新價格」

### 4. View Results / 查看結果
- **Summary Cards / 總結卡片**：Total principal, account assets, total profit, annualized ROI / 總本金、帳戶總資產、總收益、年化報酬率
- **Stock Details / 股票明細**：Switch between "股票" and "選擇權" tabs / 在「股票」與「選擇權」分頁間切換
- **Annual Cash Flow / 年度現金流**：View dividend income breakdown by year / 查看年度股息收入分解

---

## CSV Format / CSV 格式

The application supports multiple CSV formats. Key required fields include:
應用程式支援多種 CSV 格式。主要必要欄位包括：

- **Date / 日期**：Transaction date (YYYY-MM-DD or YYYY/MM/DD) / 交易日期
- **Symbol / 代號**：Stock symbol (e.g., SPY, AAPL) / 股票代號
- **Action / 交易類型**：Buy, Sell, Dividend, etc. / 買進、賣出、股息等
- **Quantity / 數量**：Number of shares / 股數
- **Price / 價格**：Transaction price / 交易價格
- **Amount / 金額**：Total transaction amount / 總交易金額
- **Description / 說明**：Transaction description (used for identifying options, dividends, etc.) / 交易說明（用於識別選擇權、股息等）

See `example.csv` for a sample format / 參考 `example.csv` 查看範例格式

---

## 🧪 QA Testing Approach / QA 測試方法

### Test Strategy / 測試策略
- **功能測試**：驗證所有核心功能正常運作
- **資料驗證測試**：驗證財務計算邏輯的正確性
- **邊界測試**：測試極值、空值、負數等邊界條件
- **異常處理測試**：驗證錯誤處理與異常情況
- **使用者體驗測試**：從使用者角度測試易用性與介面設計

### Testing Process / 測試流程
1. **測試計劃制定**：定義測試範圍、策略、環境與工具
2. **測試案例設計**：設計涵蓋各種場景的測試案例
3. **測試執行**：系統化執行所有測試案例
4. **問題追蹤**：記錄發現的問題，包含重現步驟與解決方案
5. **測試報告**：總結測試結果、統計分析與改進建議

### Key Testing Skills Demonstrated / 展示的測試技能
- ✅ **測試計劃撰寫**：完整的測試計劃文檔
- ✅ **測試案例設計**：系統化的測試案例設計能力
- ✅ **問題發現能力**：發現多個隱藏 Bug
- ✅ **Bug 追蹤**：詳細的 Bug 報告與狀態追蹤
- ✅ **測試報告撰寫**：完整的測試執行報告
- ✅ **資料驗證**：驗證複雜計算邏輯的正確性
- ✅ **使用者體驗測試**：從使用者角度發現 UX 問題

### Testing Tools & Methods / 測試工具與方法
- **手動測試**：功能測試、邊界測試、異常測試
- **資料驗證**：手動計算驗證財務計算邏輯
- **跨瀏覽器測試**：Chrome、Firefox、Edge 相容性測試
- **測試文檔**：Markdown 格式的測試文檔（易於閱讀與維護）

---

## Browser Compatibility / 瀏覽器相容性

- Chrome (recommended) / Chrome（推薦）
- Firefox
- Edge
- Safari

Requires modern JavaScript features (ES6+) / 需要現代 JavaScript 功能（ES6+）

---

## License / 授權

This project is for personal/portfolio use. / 本專案供個人/作品集使用。

---

## 📚 Testing Documentation / 測試文檔

本專案包含完整的測試文檔，展示 QA 測試能力：

- **[測試計劃](./TEST_PLAN.md)** - 完整的測試計劃，定義測試範圍、策略與環境
- **[測試案例](./TEST_CASES.md)** - 21+ 詳細測試案例，涵蓋各種測試場景
- **[Bug 報告](./BUG_REPORTS.md)** - 7 個 Bug 報告，展示問題發現與追蹤能力
- **[測試報告](./TEST_REPORT.md)** - 完整的測試執行報告與統計分析

## 👤 Author / 作者

This project serves as a **QA testing portfolio**, demonstrating comprehensive testing capabilities including test planning, test case design, bug tracking, and test reporting.

本專案作為 **QA 測試作品集**，展示完整的測試能力，包括測試計劃制定、測試案例設計、Bug 追蹤與測試報告撰寫。

