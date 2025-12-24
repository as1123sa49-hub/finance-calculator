"""
Playwright 測試設定檔
Playwright test configuration
"""
import pytest
from playwright.sync_api import Page, sync_playwright
import subprocess
import time
import os
import sys
import urllib.request
import urllib.error

# 取得專案根目錄
PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, PROJECT_ROOT)


def wait_for_server(url, max_attempts=10, delay=1):
    """
    等待伺服器啟動
    Wait for server to be ready
    """
    for i in range(max_attempts):
        try:
            urllib.request.urlopen(url, timeout=2)
            return True
        except (urllib.error.URLError, OSError):
            time.sleep(delay)
    return False


@pytest.fixture(scope="session")
def server():
    """
    啟動本地 HTTP 伺服器
    Start local HTTP server for testing
    """
    print("\n啟動本地 HTTP 伺服器...")
    server_url = "http://localhost:8000"
    
    # 檢查端口是否已被占用
    server_running = False
    try:
        urllib.request.urlopen(server_url, timeout=1)
        print("警告：端口 8000 已被占用，嘗試使用現有伺服器")
        server_running = True
        yield None
        return
    except (urllib.error.URLError, OSError):
        pass  # 端口未被占用，繼續啟動
    
    # 啟動 Python HTTP 伺服器
    process = None
    try:
        process = subprocess.Popen(
            ["python", "-m", "http.server", "8000"],
            cwd=PROJECT_ROOT,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0
        )
        
        # 等待伺服器啟動並驗證（增加等待時間和重試次數）
        if wait_for_server(server_url, max_attempts=15, delay=1):
            print(f"HTTP 伺服器已啟動在 {server_url}")
        else:
            print("警告：無法確認伺服器是否已啟動，但繼續執行測試...")
            # 即使無法確認，也繼續執行（可能是網路延遲）
        
        yield process
        
    finally:
        # 測試結束後關閉伺服器
        if process and not server_running:
            print("\n關閉 HTTP 伺服器...")
            try:
                process.terminate()
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait()
            print("HTTP 伺服器已關閉")


@pytest.fixture(scope="function")
def page(server):
    """
    建立 Playwright 頁面（function-scoped，每個測試函數一個新頁面）
    Create Playwright page instance (function-scoped, one page per test function)
    """
    # 確保伺服器已啟動（每次測試前都檢查）
    server_url = "http://localhost:8000"
    max_retries = 10
    retry_delay = 0.5
    
    for attempt in range(max_retries):
        if wait_for_server(server_url, max_attempts=3, delay=0.3):
            break
        if attempt < max_retries - 1:
            time.sleep(retry_delay)
    else:
        pytest.fail(f"無法連接到伺服器 {server_url}，已重試 {max_retries} 次")
    
    with sync_playwright() as p:
        # 啟動瀏覽器（headless=False 可以看到瀏覽器操作）
        browser = p.chromium.launch(headless=False)
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            locale="zh-TW"  # 設定為繁體中文
        )
        page = context.new_page()
        
        yield page
        
        # 測試結束後等待 60 秒讓用戶檢查頁面，然後關閉瀏覽器
        print("\n" + "="*60)
        print("測試完成！瀏覽器將在 60 秒後自動關閉")
        print("你可以在這段時間內檢查頁面內容")
        print("="*60 + "\n")
        time.sleep(60)
        browser.close()


@pytest.fixture(scope="class")
def class_page(server):
    """
    建立 Playwright 頁面（class-scoped，整個測試類別共用一個頁面）
    Create Playwright page instance (class-scoped, one page for entire test class)
    
    用於 TestFileUpload 類別，只開啟一次頁面，所有測試在同一頁面上執行
    Used for TestFileUpload class, opens page only once, all tests run on the same page
    """
    # 確保伺服器已啟動
    server_url = "http://localhost:8000"
    max_retries = 10
    retry_delay = 0.5
    
    for attempt in range(max_retries):
        if wait_for_server(server_url, max_attempts=3, delay=0.3):
            break
        if attempt < max_retries - 1:
            time.sleep(retry_delay)
    else:
        pytest.fail(f"無法連接到伺服器 {server_url}，已重試 {max_retries} 次")
    
    with sync_playwright() as p:
        # 啟動瀏覽器（headless=False 可以看到瀏覽器操作）
        browser = p.chromium.launch(headless=False)
        context = browser.new_context(
            viewport={"width": 1920, "height": 1080},
            locale="zh-TW"  # 設定為繁體中文
        )
        page = context.new_page()
        
        yield page
        
        # 測試類別結束後關閉瀏覽器
        browser.close()


@pytest.fixture(scope="session")
def fixtures_dir():
    """
    測試資料檔案目錄
    Test fixtures directory
    """
    return os.path.join(os.path.dirname(__file__), "fixtures")


@pytest.fixture(scope="session")
def example_csv_path():
    """
    example.csv 檔案路徑
    Path to example.csv file
    """
    finance_calculator_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    csv_path = os.path.join(finance_calculator_dir, "example.csv")
    return csv_path


@pytest.fixture(scope="session")
def expected_results_md_path():
    """
    EXPECTED_RESULTS.md 檔案路徑
    Path to EXPECTED_RESULTS.md file
    """
    finance_calculator_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    md_path = os.path.join(finance_calculator_dir, "EXPECTED_RESULTS.md")
    return md_path
