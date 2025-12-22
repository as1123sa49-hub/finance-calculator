"""
檔案上傳功能自動化測試
File upload functionality automated tests

測試案例：TC-001 到 TC-003
Test Cases: TC-001 to TC-003

優化：只開啟一次頁面，所有測試在同一頁面上執行
Optimization: Open page only once, all tests run on the same page
"""
import pytest
from playwright.sync_api import Page, expect
import os

# 基礎 URL
BASE_URL = "http://localhost:8000"


class TestFileUpload:
    """檔案上傳測試類別（共用同一個頁面實例）"""
    
    _page_initialized = False  # 類別變數：追蹤頁面是否已初始化
    
    @classmethod
    def setup_class(cls):
        """
        類別級別初始化：開啟頁面一次
        Class-level setup: Open page once
        """
        # 這個方法會在類別的第一個測試前執行
        # 但實際的頁面初始化由 class_page fixture 處理
        pass
    
    @classmethod
    def teardown_class(cls):
        """
        類別級別清理：關閉瀏覽器
        Class-level teardown: Close browser
        """
        # 這個方法會在類別的最後一個測試後執行
        # 但實際的瀏覽器關閉由 class_page fixture 處理
        pass
    
    def setup_method(self, method):
        """
        每個測試方法前重置頁面狀態
        Reset page state before each test method
        """
        # 這個方法會在每個測試方法前執行
        # 重置邏輯在測試方法中處理（因為需要訪問 class_page）
        pass
    
    def reset_page_state(self, page: Page):
        """
        重置頁面狀態：清除檔案輸入、錯誤訊息等
        Reset page state: Clear file input, error messages, etc.
        """
        # 清除檔案輸入
        file_input = page.locator("#csvFile")
        file_input.set_input_files([])
        
        # 清除錯誤訊息（透過 JavaScript）
        page.evaluate("""
            () => {
                const errorMsg = document.getElementById('errorMessage');
                if (errorMsg) {
                    errorMsg.textContent = '';
                    errorMsg.classList.add('hidden');
                }
                const fileName = document.getElementById('fileName');
                if (fileName) {
                    fileName.textContent = '';
                }
                const saveButton = document.getElementById('saveData');
                if (saveButton) {
                    saveButton.classList.add('hidden');
                }
                const results = document.getElementById('results');
                if (results) {
                    results.classList.add('hidden');
                }
            }
        """)
        
        # 等待一下確保狀態已重置
        page.wait_for_timeout(500)
    
    def test_tc001_valid_single_csv(self, class_page: Page, fixtures_dir: str):
        """
        TC-001: 驗證單個符合要求的 CSV 檔案上傳（全部符合要求才能讀取）
        """
        page = class_page
        
        # 1. 如果是第一個測試，開啟網站；否則重置狀態
        if not TestFileUpload._page_initialized:
            try:
                page.goto(f"{BASE_URL}/index.html", wait_until="domcontentloaded", timeout=30000)
            except Exception as e:
                page.wait_for_timeout(2000)
                page.goto(f"{BASE_URL}/index.html", wait_until="domcontentloaded", timeout=30000)
            
            # 等待頁面完全載入
            try:
                page.wait_for_load_state("networkidle", timeout=10000)
            except:
                pass
            
            TestFileUpload._page_initialized = True
        else:
            # 重置頁面狀態
            self.reset_page_state(page)
        
        # 2. 驗證初始狀態
        error_message = page.locator("#errorMessage")
        expect(error_message).to_have_class("error-message hidden")
        
        # 3. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        expect(file_input).to_be_attached()
        
        # 4. 上傳檔案
        file_path = os.path.join(fixtures_dir, "valid_simple.csv")
        file_input.set_input_files(file_path)
        
        # 5. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 6. 驗證成功
        save_button = page.locator("#saveData")
        expect(save_button).to_be_visible()  # 確認按鈕顯示（已移除 hidden）
        expect(error_message).to_have_class("error-message hidden")  # 確認無錯誤
        
        # 7. 驗證檔案名稱顯示
        file_name = page.locator("#fileName")
        expect(file_name).to_contain_text("valid_simple.csv")
    
    def test_tc001_1_non_csv_file(self, class_page: Page, fixtures_dir: str):
        """
        TC-001-1: 驗證單個非 CSV 檔案上傳
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳非 CSV 檔案
        file_path = os.path.join(fixtures_dir, "invalid_not_csv.txt")
        file_input.set_input_files(file_path)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()  # 確認錯誤訊息顯示
        expect(error_message).to_contain_text("不是 CSV 檔案")  # 檢查錯誤訊息內容
        expect(error_message).to_contain_text("請上傳 CSV 檔案")
        
        # 5. 驗證成功標記未顯示
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")  # 確認仍為隱藏
    
    def test_tc001_2_invalid_columns(self, class_page: Page, fixtures_dir: str):
        """
        TC-001-2: 驗證單個 CSV 檔案欄位不正確
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳欄位不正確的 CSV 檔案
        file_path = os.path.join(fixtures_dir, "invalid_missing_columns.csv")
        file_input.set_input_files(file_path)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()
        expect(error_message).to_contain_text("欄位不正確")
        expect(error_message).to_contain_text("缺少必要欄位")
        
        # 5. 驗證成功標記未顯示
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")
    
    def test_tc001_2_invalid_amount_not_number(self, class_page: Page, fixtures_dir: str):
        """
        TC-001-2: 驗證單個 CSV 檔案 Amount 欄位不是數字
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳 Amount 不是數字的 CSV 檔案
        file_path = os.path.join(fixtures_dir, "invalid_amount_not_number.csv")
        file_input.set_input_files(file_path)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()
        expect(error_message).to_contain_text("欄位不正確")
        expect(error_message).to_contain_text("Amount 欄位必須是數字")
        
        # 5. 驗證成功標記未顯示
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")
    
    def test_tc001_2_invalid_amount_with_text(self, class_page: Page, fixtures_dir: str):
        """
        TC-001-2: 驗證單個 CSV 檔案 Amount 欄位包含文字
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳 Amount 包含文字的 CSV 檔案
        file_path = os.path.join(fixtures_dir, "invalid_amount_with_text.csv")
        file_input.set_input_files(file_path)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()
        expect(error_message).to_contain_text("欄位不正確")
        expect(error_message).to_contain_text("Amount 欄位必須是數字")
        
        # 5. 驗證成功標記未顯示
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")
    
    def test_tc002_valid_multiple_csv(self, class_page: Page, fixtures_dir: str):
        """
        TC-002: 驗證多個 CSV 檔案上傳（全部符合要求才能讀取）
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳多個符合要求的 CSV 檔案
        file_paths = [
            os.path.join(fixtures_dir, "valid_simple.csv"),
            os.path.join(fixtures_dir, "valid_with_comma_amount.csv")
        ]
        file_input.set_input_files(file_paths)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證成功
        save_button = page.locator("#saveData")
        expect(save_button).to_be_visible()
        
        error_message = page.locator("#errorMessage")
        expect(error_message).to_have_class("error-message hidden")
        
        # 5. 驗證檔案名稱顯示
        file_name = page.locator("#fileName")
        expect(file_name).to_contain_text("valid_simple.csv")
        expect(file_name).to_contain_text("valid_with_comma_amount.csv")
    
    def test_tc002_1_one_invalid_in_multiple(self, class_page: Page, fixtures_dir: str):
        """
        TC-002-1: 驗證多個 CSV 檔案中有一個不符合要求
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳多個檔案（一個符合，一個不符合）
        file_paths = [
            os.path.join(fixtures_dir, "valid_simple.csv"),
            os.path.join(fixtures_dir, "invalid_missing_columns.csv")
        ]
        file_input.set_input_files(file_paths)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息（全部拒絕）
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()
        expect(error_message).to_contain_text("欄位不正確")  # 檢查錯誤訊息
        
        # 5. 驗證成功標記未顯示（全部拒絕）
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")
    
    def test_tc002_2_multiple_invalid(self, class_page: Page, fixtures_dir: str):
        """
        TC-002-2: 驗證多個 CSV 檔案中有多個不符合要求
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳多個不符合的檔案
        file_paths = [
            os.path.join(fixtures_dir, "invalid_missing_action.csv"),
            os.path.join(fixtures_dir, "invalid_missing_tradedate.csv")
        ]
        file_input.set_input_files(file_paths)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息（列出所有有問題的檔案）
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()
        expect(error_message).to_contain_text("以下檔案有問題")  # 多檔案錯誤訊息
        expect(error_message).to_contain_text("欄位不正確")  # 檢查錯誤訊息
        
        # 5. 驗證成功標記未顯示
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")
    
    def test_tc003_mixed_file_types(self, class_page: Page, fixtures_dir: str):
        """
        TC-003: 驗證混合檔案類型上傳處理
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳混合檔案類型（CSV + 非 CSV）
        file_paths = [
            os.path.join(fixtures_dir, "valid_simple.csv"),
            os.path.join(fixtures_dir, "invalid_not_csv.txt")
        ]
        file_input.set_input_files(file_paths)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證錯誤訊息（全部拒絕）
        error_message = page.locator("#errorMessage")
        expect(error_message).to_be_visible()
        expect(error_message).to_contain_text("不是 CSV 檔案")  # 檢查錯誤訊息
        
        # 5. 驗證成功標記未顯示（全部拒絕）
        save_button = page.locator("#saveData")
        expect(save_button).to_have_class("btn-save hidden")
    
    def test_tc001_valid_chinese_headers(self, class_page: Page, fixtures_dir: str):
        """
        額外測試：驗證中文欄位名稱的 CSV 檔案
        """
        page = class_page
        
        # 重置頁面狀態
        self.reset_page_state(page)
        
        # 1. 定位檔案上傳元件
        file_input = page.locator("#csvFile")
        
        # 2. 上傳中文欄位名稱的 CSV 檔案
        file_path = os.path.join(fixtures_dir, "valid_chinese_headers.csv")
        file_input.set_input_files(file_path)
        
        # 3. 等待處理完成
        page.wait_for_timeout(2000)
        
        # 4. 驗證成功
        save_button = page.locator("#saveData")
        expect(save_button).to_be_visible()
        
        error_message = page.locator("#errorMessage")
        expect(error_message).to_have_class("error-message hidden")

