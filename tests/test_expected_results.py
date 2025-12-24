"""
財務計算器數值驗證測試
Expected Results Validation Tests

驗證 example.csv 處理後的計算結果是否符合預期
"""
import pytest
from playwright.sync_api import Page, expect
import os
import re
from typing import Dict, Any

# 基礎 URL
BASE_URL = "http://localhost:8000"


def parse_expected_results(md_file_path: str) -> Dict[str, Any]:
    """
    解析 EXPECTED_RESULTS.md 並提取預期值
    
    Args:
        md_file_path: EXPECTED_RESULTS.md 的檔案路徑
    
    Returns:
        包含預期值的字典
    """
    with open(md_file_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    expected = {
        "core_metrics": {},
        "stock_holdings": {}
    }
    
    # 解析總本金
    principal_match = re.search(r'\*\*總本金\*\*：\*\*\$([\d,]+\.?\d*)\*\*', content)
    if principal_match:
        expected["core_metrics"]["total_principal"] = float(principal_match.group(1).replace(',', ''))
    
    # 解析總買進成本
    buy_cost_match = re.search(r'\*\*總買進成本\*\*：\*\*\$([\d,]+\.?\d*)\*\*', content)
    if buy_cost_match:
        expected["core_metrics"]["total_buy_cost"] = float(buy_cost_match.group(1).replace(',', ''))
    
    # 解析總賣出金額
    sell_amount_match = re.search(r'\*\*總賣出金額\*\*：\*\*\$([\d,]+\.?\d*)\*\*', content)
    if sell_amount_match:
        expected["core_metrics"]["total_sell_amount"] = float(sell_amount_match.group(1).replace(',', ''))
    
    # 解析選擇權總收益
    option_profit_match = re.search(r'\*\*選擇權總收益\*\*：\$([\d,]+\.?\d*) - \$([\d,]+\.?\d*) = \*\*\$([\d,]+\.?\d*)\*\*', content)
    if option_profit_match:
        expected["core_metrics"]["total_option_profit"] = float(option_profit_match.group(3).replace(',', ''))
    
    # 解析持股統計
    stock_section = re.search(r'## 📈 持股統計（預期值）(.*?)(?=---|$)', content, re.DOTALL)
    if stock_section:
        stock_content = stock_section.group(1)
        
        # 解析各股票的最終持股
        # 格式範例：`- **最終持股**：**3.393580 股**`
        stock_patterns = {
            "AAPL": r'### AAPL.*?最終持股\*\*：\*\*([\d.]+)',
            "GOOGL": r'### GOOGL.*?最終持股\*\*：\*\*([\d.]+)',
            "SPY": r'### SPY.*?最終持股\*\*：\*\*([\d.]+)',
            "MSFT": r'### MSFT.*?最終持股\*\*：\*\*([\d.]+)',
            "TSLA": r'### TSLA.*?最終持股\*\*：\*\*([\d.]+)',
            "NVDA": r'### NVDA.*?最終持股\*\*：\*\*([\d.]+)'
        }
        
        for symbol, pattern in stock_patterns.items():
            match = re.search(pattern, stock_content, re.DOTALL)
            if match:
                try:
                    expected["stock_holdings"][symbol] = float(match.group(1))
                except ValueError:
                    print(f"警告：無法解析 {symbol} 的持股數量")
    
    return expected


def wait_for_calculation_complete(page: Page, timeout: int = 30000):
    """
    等待 CSV 處理和計算完成
    
    Args:
        page: Playwright Page 物件
        timeout: 超時時間（毫秒）
    """
    try:
        # 1. 等待 #saveData 按鈕可見（表示 CSV 已成功載入）
        page.wait_for_selector("#saveData:not(.hidden)", timeout=timeout)
        
        # 2. 等待 #totalPrincipal 不為 "$ 0"（表示計算已完成）
        def check_principal():
            principal_text = page.locator("#totalPrincipal").inner_text()
            return principal_text and principal_text.strip() != "$ 0" and principal_text.strip() != "$0"
        
        page.wait_for_function(check_principal, timeout=timeout)
        
        # 3. 額外等待確保所有計算完成
        page.wait_for_timeout(2000)
        
    except Exception as e:
        print(f"等待計算完成時發生錯誤: {e}")
        # 即使超時也繼續，可能只是計算較慢


def extract_page_values(page: Page) -> Dict[str, Any]:
    """
    從頁面提取實際計算值
    
    優先使用方法 1：執行 JavaScript 從全域變數取得
    備用方法 2：從 DOM 讀取
    
    Args:
        page: Playwright Page 物件
    
    Returns:
        包含實際值的字典
    """
    values = {}
    
    try:
        # 方法 1：執行 JavaScript 從全域變數提取（優先）
        js_result = page.evaluate("""
            () => {
                const result = {};
                
                try {
                    // 計算總本金：depositRecords 總和 - withdrawalRecords 總和
                    const totalDeposits = typeof depositRecords !== 'undefined' && depositRecords 
                        ? depositRecords.reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0) 
                        : 0;
                    const totalWithdrawals = typeof withdrawalRecords !== 'undefined' && withdrawalRecords 
                        ? withdrawalRecords.reduce((sum, w) => sum + (parseFloat(w.amount) || 0), 0) 
                        : 0;
                    result.total_principal = totalDeposits - totalWithdrawals;
                    
                    // 計算總買進成本：遍歷 stockHoldings，累加所有 BUY 交易
                    let totalBuyCost = 0;
                    if (typeof stockHoldings !== 'undefined' && stockHoldings) {
                        Object.keys(stockHoldings).forEach(code => {
                            const stock = stockHoldings[code];
                            if (stock.transactionStats && stock.transactionStats['買進']) {
                                const buyStats = stock.transactionStats['買進'];
                                // 根據頁面邏輯，totalCost 直接累加，可能是負數需要取絕對值
                                const buyCost = parseFloat(buyStats.totalCost) || 0;
                                // 如果 buyCost 是負數（支出），取絕對值；如果是正數，直接使用
                                totalBuyCost += Math.abs(buyCost);
                            }
                        });
                    }
                    result.total_buy_cost = totalBuyCost;
                    
                    // 計算總賣出金額：遍歷 stockHoldings，累加所有 SELL 交易
                    // 根據頁面邏輯，應該從 transactions 中累加 amount（賣出時 amount 是正數）
                    let totalSellAmount = 0;
                    if (typeof stockHoldings !== 'undefined' && stockHoldings) {
                        Object.keys(stockHoldings).forEach(code => {
                            const stock = stockHoldings[code];
                            let stockSellAmount = 0;
                            if (stock.transactionStats && stock.transactionStats['賣出'] && stock.transactionStats['賣出'].transactions) {
                                stock.transactionStats['賣出'].transactions.forEach(trans => {
                                    // 根據頁面邏輯：trans.amount 或 trans.price * trans.quantity
                                    const sellAmount = parseFloat(trans.amount) || (parseFloat(trans.price) || 0) * (parseFloat(trans.quantity) || 0);
                                    stockSellAmount += sellAmount;
                                });
                            }
                            if (stockSellAmount > 0) {
                                totalSellAmount += stockSellAmount;
                            }
                        });
                    }
                    result.total_sell_amount = totalSellAmount;
                    
                    // 計算選擇權總收益：遍歷 stockHoldings，計算選擇權收益
                    let totalOptionProfit = 0;
                    if (typeof stockHoldings !== 'undefined' && stockHoldings) {
                        Object.keys(stockHoldings).forEach(code => {
                            const stock = stockHoldings[code];
                            if (stock.transactionStats && stock.transactionStats['選擇權']) {
                                const optionStats = stock.transactionStats['選擇權'];
                                if (optionStats.transactions && optionStats.transactions.length > 0) {
                                    let optionBuyTotal = 0;
                                    let optionSellTotal = 0;
                                    optionStats.transactions.forEach(trans => {
                                        if (trans.action === '買入') {
                                            optionBuyTotal += Math.abs(parseFloat(trans.amount) || 0);
                                        } else if (trans.action === '賣出') {
                                            optionSellTotal += parseFloat(trans.amount) || 0;
                                        }
                                    });
                                    const optionProfit = optionSellTotal - optionBuyTotal;
                                    totalOptionProfit += optionProfit;
                                }
                            }
                        });
                    }
                    result.total_option_profit = totalOptionProfit;
                    
                    // 提取各股票的最終持股數量
                    result.stock_holdings = {};
                    if (typeof stockHoldings !== 'undefined' && stockHoldings) {
                        Object.keys(stockHoldings).forEach(code => {
                            const stock = stockHoldings[code];
                            const quantity = parseFloat(stock.totalQuantity) || 0;
                            result.stock_holdings[code] = quantity;
                        });
                    }
                    
                    result.method = 'javascript';
                } catch (error) {
                    result.error = error.toString();
                    result.method = 'javascript_error';
                }
                
                return result;
            }
        """)
        
        if 'error' not in js_result and js_result.get('method') == 'javascript':
            values = js_result
            print(f"[OK] 使用 JavaScript 方法成功提取數值")
        else:
            raise Exception(f"JavaScript 執行失敗: {js_result.get('error', 'unknown error')}")
            
    except Exception as e:
        print(f"JavaScript 提取失敗: {e}，嘗試使用 DOM 方法...")
        
        # 方法 2：從 DOM 讀取（備用）
        try:
            # 讀取總本金
            principal_text = page.locator("#totalPrincipal").inner_text()
            principal_value = float(re.search(r'[\d,]+\.?\d*', principal_text.replace(',', '')).group() if re.search(r'[\d,]+\.?\d*', principal_text) else '0')
            values['total_principal'] = principal_value
            
            # 其他數值需要展開詳情區塊或從其他地方讀取
            # 這裡先只提取能直接讀取的數值
            values['method'] = 'dom'
            print(f"[OK] 使用 DOM 方法部分提取數值（僅總本金）")
        except Exception as dom_error:
            print(f"DOM 提取也失敗: {dom_error}")
            values['method'] = 'failed'
            values['error'] = str(dom_error)
    
    return values


def format_currency(value: float) -> str:
    """格式化貨幣數值為字串（移除貨幣符號和逗號）"""
    return f"${value:,.2f}"


def compare_values(actual: float, expected: float, tolerance: float = 0.01, label: str = "") -> Dict[str, Any]:
    """
    比較實際值與預期值
    
    Args:
        actual: 實際值
        expected: 預期值
        tolerance: 允許的誤差範圍
        label: 數值標籤（用於錯誤訊息）
    
    Returns:
        包含比較結果的字典
    """
    diff = abs(actual - expected)
    is_match = diff <= tolerance
    
    return {
        "actual": actual,
        "expected": expected,
        "difference": diff,
        "tolerance": tolerance,
        "match": is_match,
        "label": label
    }


class TestExpectedResults:
    """驗證 example.csv 計算結果是否符合預期"""
    
    @pytest.fixture(autouse=True)
    def setup(self, page: Page):
        """每個測試前的設定"""
        # 不在此導航，讓每個測試自己控制頁面載入
        # 只在需要時清除 localStorage
        pass
    
    def test_core_financial_metrics(self, page: Page, example_csv_path: str, expected_results_md_path: str):
        """
        驗證核心財務指標
        
        驗證項目：
        - 總本金 ($21,200.00)
        - 總買進成本 ($16,125.00)
        - 總賣出金額 ($1,100.00)
        - 選擇權總收益 ($250.00)
        """
        # 確認檔案存在
        assert os.path.exists(example_csv_path), f"找不到 example.csv: {example_csv_path}"
        assert os.path.exists(expected_results_md_path), f"找不到 EXPECTED_RESULTS.md: {expected_results_md_path}"
        
        # 解析預期值
        expected = parse_expected_results(expected_results_md_path)
        assert "core_metrics" in expected, "無法從 EXPECTED_RESULTS.md 解析核心指標"
        
        # 載入頁面
        page.goto(f"{BASE_URL}/index.html", wait_until="domcontentloaded", timeout=30000)
        
        # 清除 localStorage（如果有的話）
        try:
            page.evaluate("() => { localStorage.clear(); }")
        except:
            pass
        
        # 等待頁面完全載入
        page.wait_for_load_state("networkidle", timeout=15000)
        
        # 嘗試多種方式定位文件輸入元素
        file_input = None
        try:
            # 方法 1: 通過 ID
            file_input = page.locator("#csvFile")
            file_input.wait_for(state="attached", timeout=5000)
        except:
            try:
                # 方法 2: 通過 type=file
                file_input = page.locator('input[type="file"]')
                file_input.wait_for(state="attached", timeout=5000)
            except:
                # 如果都失敗，截圖並檢查頁面
                screenshot_path = "debug_page_load.png"
                page.screenshot(path=screenshot_path)
                page_content = page.content()
                # 檢查是否包含 csvFile
                if "csvFile" in page_content:
                    pytest.fail(f"頁面中包含 csvFile，但找不到元素。截圖已保存: {screenshot_path}")
                else:
                    pytest.fail(f"頁面內容中沒有 csvFile。截圖已保存: {screenshot_path}\n頁面內容前 500 字元: {page_content[:500]}")
        
        # 等待一下確保頁面完全穩定
        page.wait_for_timeout(1000)
        
        # 上傳 CSV 檔案
        file_input.set_input_files(example_csv_path)
        
        # 等待處理完成
        wait_for_calculation_complete(page)
        
        # 打印提示信息
        print("\n" + "="*70)
        print("CSV 檔案已上傳並處理完成")
        print("頁面上的數值已顯示，可以在瀏覽器中檢查")
        print("="*70 + "\n")
        
        # 提取實際值
        actual_values = extract_page_values(page)
        
        # 如果提取失敗，截圖並失敗測試
        if actual_values.get('method') == 'failed' or 'error' in actual_values:
            screenshot_path = "test_failure_screenshot.png"
            page.screenshot(path=screenshot_path)
            pytest.fail(f"無法提取頁面數值: {actual_values.get('error', 'unknown error')}\n截圖已保存: {screenshot_path}")
        
        # 打印檢測到的所有數值
        print("\n" + "="*70)
        print("檢測到的頁面數值（實際值）：")
        print("="*70)
        if "total_principal" in actual_values:
            print(f"  總本金: {format_currency(actual_values['total_principal'])}")
        if "total_buy_cost" in actual_values:
            print(f"  總買進成本: {format_currency(actual_values['total_buy_cost'])}")
        if "total_sell_amount" in actual_values:
            print(f"  總賣出金額: {format_currency(actual_values['total_sell_amount'])}")
        if "total_option_profit" in actual_values:
            print(f"  選擇權總收益: {format_currency(actual_values['total_option_profit'])}")
        if "stock_holdings" in actual_values:
            print(f"\n  持股統計:")
            for symbol, quantity in sorted(actual_values['stock_holdings'].items()):
                print(f"    {symbol}: {quantity:.4f} 股")
        print("="*70 + "\n")
        
        # 驗證核心指標
        core_metrics = expected["core_metrics"]
        failures = []
        
        # 驗證總本金
        if "total_principal" in core_metrics:
            comparison = compare_values(
                actual_values.get("total_principal", 0),
                core_metrics["total_principal"],
                label="總本金"
            )
            if not comparison["match"]:
                failures.append(f"總本金: 預期 {format_currency(comparison['expected'])}, "
                              f"實際 {format_currency(comparison['actual'])}, "
                              f"差異 {format_currency(comparison['difference'])}")
            else:
                print(f"[PASS] 總本金驗證通過: {format_currency(comparison['actual'])}")
        
        # 驗證總買進成本
        if "total_buy_cost" in core_metrics:
            comparison = compare_values(
                actual_values.get("total_buy_cost", 0),
                core_metrics["total_buy_cost"],
                label="總買進成本"
            )
            if not comparison["match"]:
                failures.append(f"總買進成本: 預期 {format_currency(comparison['expected'])}, "
                              f"實際 {format_currency(comparison['actual'])}, "
                              f"差異 {format_currency(comparison['difference'])}")
            else:
                print(f"[PASS] 總買進成本驗證通過: {format_currency(comparison['actual'])}")
        
        # 驗證總賣出金額
        if "total_sell_amount" in core_metrics:
            comparison = compare_values(
                actual_values.get("total_sell_amount", 0),
                core_metrics["total_sell_amount"],
                label="總賣出金額"
            )
            if not comparison["match"]:
                failures.append(f"總賣出金額: 預期 {format_currency(comparison['expected'])}, "
                              f"實際 {format_currency(comparison['actual'])}, "
                              f"差異 {format_currency(comparison['difference'])}")
            else:
                print(f"[PASS] 總賣出金額驗證通過: {format_currency(comparison['actual'])}")
        
        # 驗證選擇權總收益
        if "total_option_profit" in core_metrics:
            comparison = compare_values(
                actual_values.get("total_option_profit", 0),
                core_metrics["total_option_profit"],
                label="選擇權總收益"
            )
            if not comparison["match"]:
                failures.append(f"選擇權總收益: 預期 {format_currency(comparison['expected'])}, "
                              f"實際 {format_currency(comparison['actual'])}, "
                              f"差異 {format_currency(comparison['difference'])}")
            else:
                print(f"[PASS] 選擇權總收益驗證通過: {format_currency(comparison['actual'])}")
        
        # 打印預期值與實際值的對比
        print("\n" + "="*70)
        print("預期值 vs 實際值對比：")
        print("="*70)
        print(f"  總本金: 預期 {format_currency(core_metrics.get('total_principal', 0))}, 實際 {format_currency(actual_values.get('total_principal', 0))}")
        print(f"  總買進成本: 預期 {format_currency(core_metrics.get('total_buy_cost', 0))}, 實際 {format_currency(actual_values.get('total_buy_cost', 0))}")
        print(f"  總賣出金額: 預期 {format_currency(core_metrics.get('total_sell_amount', 0))}, 實際 {format_currency(actual_values.get('total_sell_amount', 0))}")
        print(f"  選擇權總收益: 預期 {format_currency(core_metrics.get('total_option_profit', 0))}, 實際 {format_currency(actual_values.get('total_option_profit', 0))}")
        print("="*70 + "\n")
        
        # 測試完成總結
        print("\n" + "="*70)
        print("測試完成總結：")
        print("="*70)
        print("所有檢測到的數值（最終結果）：")
        print(f"  總本金: {format_currency(actual_values.get('total_principal', 0))}")
        print(f"  總買進成本: {format_currency(actual_values.get('total_buy_cost', 0))}")
        print(f"  總賣出金額: {format_currency(actual_values.get('total_sell_amount', 0))}")
        print(f"  選擇權總收益: {format_currency(actual_values.get('total_option_profit', 0))}")
        if "stock_holdings" in actual_values:
            print("\n  持股統計:")
            for symbol, quantity in sorted(actual_values['stock_holdings'].items()):
                print(f"    {symbol}: {quantity:.4f} 股")
        print("="*70)
        print("瀏覽器將保持開啟 60 秒，你可以檢查頁面上的數值")
        print("="*70 + "\n")
        
        # 如果有失敗，截圖並報告
        if failures:
            screenshot_path = "test_core_metrics_failure.png"
            page.screenshot(path=screenshot_path)
            error_msg = "\n".join(failures)
            pytest.fail(f"核心財務指標驗證失敗:\n{error_msg}\n截圖已保存: {screenshot_path}")
    
    def test_stock_holdings(self, page: Page, example_csv_path: str, expected_results_md_path: str):
        """
        驗證持股統計
        
        驗證各股票的最終持股數量：
        - AAPL: 3.393580 股
        - GOOGL: 53.6 股
        - SPY: 19.184456 股
        - MSFT: 10 股
        - TSLA: 1.514301 股
        - NVDA: 0.0002 股
        """
        # 確認檔案存在
        assert os.path.exists(example_csv_path), f"找不到 example.csv: {example_csv_path}"
        assert os.path.exists(expected_results_md_path), f"找不到 EXPECTED_RESULTS.md: {expected_results_md_path}"
        
        # 解析預期值
        expected = parse_expected_results(expected_results_md_path)
        assert "stock_holdings" in expected, "無法從 EXPECTED_RESULTS.md 解析持股統計"
        
        # 載入頁面
        page.goto(f"{BASE_URL}/index.html", wait_until="domcontentloaded", timeout=30000)
        page.wait_for_load_state("networkidle", timeout=10000)
        
        # 確保元素存在並準備好（文件輸入元素通常被隱藏，所以只檢查 attached）
        file_input = page.locator("#csvFile")
        # 等待元素出現，增加超時時間
        file_input.wait_for(state="attached", timeout=10000)
        
        # 等待一下確保頁面完全穩定
        page.wait_for_timeout(1000)
        
        # 上傳 CSV 檔案
        file_input.set_input_files(example_csv_path)
        
        # 等待處理完成
        wait_for_calculation_complete(page)
        
        # 提取實際值
        actual_values = extract_page_values(page)
        
        # 如果提取失敗，截圖並失敗測試
        if actual_values.get('method') == 'failed' or 'error' in actual_values:
            screenshot_path = "test_stock_holdings_failure_screenshot.png"
            page.screenshot(path=screenshot_path)
            pytest.fail(f"無法提取頁面數值: {actual_values.get('error', 'unknown error')}\n截圖已保存: {screenshot_path}")
        
        # 驗證持股統計
        expected_holdings = expected["stock_holdings"]
        actual_holdings = actual_values.get("stock_holdings", {})
        failures = []
        
        for symbol, expected_quantity in expected_holdings.items():
            actual_quantity = actual_holdings.get(symbol, 0)
            
            # 所有持股數量都是精確值，使用統一的誤差範圍（0.01）
            tolerance = 0.01
            
            comparison = compare_values(
                actual_quantity,
                expected_quantity,
                tolerance=tolerance,
                label=f"{symbol} 持股"
            )
            
            if not comparison["match"]:
                failures.append(f"{symbol}: 預期 {comparison['expected']:.4f} 股, "
                              f"實際 {comparison['actual']:.4f} 股, "
                              f"差異 {comparison['difference']:.4f} 股 (容差: {tolerance:.4f})")
            else:
                print(f"[PASS] {symbol} 持股驗證通過: {comparison['actual']:.4f} 股")
        
        # 打印預期值與實際值的對比
        print("\n" + "="*70)
        print("持股統計 - 預期值 vs 實際值對比：")
        print("="*70)
        for symbol, expected_quantity in expected_holdings.items():
            actual_quantity = actual_holdings.get(symbol, 0)
            print(f"  {symbol}: 預期 {expected_quantity:.4f} 股, 實際 {actual_quantity:.4f} 股")
        print("="*70 + "\n")
        
        # 測試完成總結
        print("\n" + "="*70)
        print("測試完成總結：")
        print("="*70)
        print("所有檢測到的持股統計（最終結果）：")
        for symbol, quantity in sorted(actual_holdings.items()):
            print(f"  {symbol}: {quantity:.4f} 股")
        print("="*70)
        print("瀏覽器將保持開啟 60 秒，你可以檢查頁面上的數值")
        print("="*70 + "\n")
        
        # 如果有失敗，截圖並報告
        if failures:
            screenshot_path = "test_stock_holdings_failure.png"
            page.screenshot(path=screenshot_path)
            error_msg = "\n".join(failures)
            pytest.fail(f"持股統計驗證失敗:\n{error_msg}\n截圖已保存: {screenshot_path}")

