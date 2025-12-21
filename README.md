# Finance Calculator / 財務計算器

A comprehensive investment portfolio tracking and analysis tool that calculates total principal, account assets, realized/unrealized profits, annualized ROI, and annual cash flow from dividend income.

一個完整的投資組合追蹤與分析工具，可計算總本金、帳戶總資產、已實現/未實現損益、年化報酬率，以及來自股息收入的年度現金流。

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

## Technical Highlights / 技術亮點

- **Modular Architecture / 模組化架構**
  - Clean separation of concerns (data loading, price updates, display logic) / 清晰的職責分離（資料載入、價格更新、顯示邏輯）
  - Each module has clear documentation (Chinese-English) / 每個模組都有清楚的文件（中英對照）

- **API Integration / API 整合**
  - Yahoo Finance API integration with CORS proxy / Yahoo Finance API 整合（使用 CORS 代理）
  - Retry mechanism for failed requests / 失敗請求的重試機制

- **Data Visualization / 資料視覺化**
  - Chart.js for price trend charts / 使用 Chart.js 繪製股價走勢圖
  - Custom bar charts for annual cash flow / 自訂長條圖顯示年度現金流

- **Data Persistence / 資料持久化**
  - localStorage for saving/loading transaction data / 使用 localStorage 保存/載入交易資料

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

## Author / 作者

Developed as a portfolio project demonstrating full-stack financial analysis capabilities.
開發作為作品集專案，展示全端財務分析能力。

