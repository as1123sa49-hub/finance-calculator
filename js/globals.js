/**
 * 全域狀態與設定 Global state & configuration
 *
 * - STORAGE_KEY: localStorage 使用的主鍵
 * - allTransactions: 目前載入的所有交易（CSV 合併結果）
 * - stockSortOrder: 股票明細排序方式（code / profit / quantity）
 * - currentStockDetails: 當前顯示在表格中的股票明細
 * - currentTab: 目前選擇的分頁（'stock' 或 'option'）
 * - stockHoldings: 依股票代號彙總的持股與交易統計
 * - currentPrices: 使用者輸入或自動抓取的當前價格
 * - depositRecords / withdrawalRecords: 存款與提領記錄
 */
const STORAGE_KEY = 'finance_calculator_data';
let allTransactions = []; // 所有交易記錄
let stockSortOrder = 'code'; // 排序方式：'code', 'profit', 'quantity'
let currentStockDetails = []; // 當前的股票明細數據
let currentTab = 'stock'; // 當前分頁：'stock' 或 'option'

// 計算相關全域資料
let stockHoldings = {}; // 每支股票的持有資訊
let currentPrices = {}; // 用戶輸入的當前價格
let depositRecords = []; // 存款記錄
let withdrawalRecords = []; // 提領出金記錄

