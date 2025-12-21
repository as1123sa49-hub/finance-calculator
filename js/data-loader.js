/**
 * DOM 事件與 CSV 讀取/保存
 * DOM events & CSV load/save
 *
 * 主要職責 Main responsibilities:
 * - 綁定頁面事件（檔案上傳、保存、清除、排序切換、載入所有保存資料）
 * - 讀取多個 CSV 檔並合併為 allTransactions
 * - 呼叫 calculateFinance 進行財務計算，並在完成後觸發自動抓價
 *
 * 主要函式 Key functions:
 * - handleFileUpload(event): 處理多檔 CSV 上傳與合併、觸發計算與自動抓價
 * - parseCSV(csv): 解析單一 CSV 字串為物件陣列
 * - parseCSVLine(line): 處理含引號與逗號的單行 CSV 內容
 */
window.addEventListener('DOMContentLoaded', function() {
    loadSavedFilesList();
    document.getElementById('csvFile').addEventListener('change', handleFileUpload);
    document.getElementById('saveData').addEventListener('click', saveCurrentData);
    document.getElementById('clearAllData').addEventListener('click', clearAllSavedData);
    document.getElementById('stockSort').addEventListener('change', function() {
        stockSortOrder = this.value;
        if (currentStockDetails.length > 0) {
            const currentValueElement = document.getElementById('currentValue');
            const totalAccountValue = currentValueElement ? parseFloat(currentValueElement.textContent.replace(/[^0-9.-]/g, '')) || 0 : 0;
            displayStockTable(currentStockDetails, totalAccountValue);
        }
    });
    document.getElementById('loadAllData').addEventListener('click', loadAllSavedData);
});

function handleFileUpload(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    document.getElementById('errorMessage').classList.add('hidden');
    document.getElementById('saveData').classList.remove('hidden');

    const fileNames = Array.from(files).map(f => f.name).join(', ');
    document.getElementById('fileName').textContent = `已選擇 ${files.length} 個檔案：${fileNames}`;

    let loadedCount = 0;
    const allData = [];

    Array.from(files).forEach((file) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                const csv = e.target.result;
                const data = parseCSV(csv);
                allData.push({ fileName: file.name, data });
                loadedCount++;
                
                if (loadedCount === files.length) {
                    const mergedData = [];
                    allData.forEach(fileData => {
                        fileData.data.forEach(row => {
                            const rowWithSource = { ...row };
                            rowWithSource['_source'] = fileData.fileName;
                            mergedData.push(rowWithSource);
                        });
                    });
                    
                    console.log(`已讀取 ${mergedData.length} 筆交易記錄`);
                    allTransactions = mergedData;
                    
                    try {
                        calculateFinance(mergedData);
                        setTimeout(() => {
                            console.log('[自動抓取價格] CSV匯入完成，開始自動抓取最新價格...');
                            fetchAllPrices();
                        }, 500);
                    } catch (err) {
                        showError('計算財務時發生錯誤：' + err.message);
                    }
                }
            } catch (error) {
                showError('解析 CSV 時發生錯誤：' + error.message);
                console.error('解析 CSV 時發生錯誤：', error);
            }
        };
        reader.onerror = function() {
            showError(`讀取檔案失敗：${file.name}`);
        };
        reader.readAsText(file, 'UTF-8');
    });
}

function parseCSV(csv) {
    const lines = csv.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
        throw new Error('CSV 檔案至少需要標題列和一行數據');
    }

    const headers = parseCSVLine(lines[0]);
    const data = [];

    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length < headers.length) continue;

        const row = {};
        headers.forEach((header, index) => {
            let value = values[index] || '';
            value = value.replace(/^"|"$/g, '');
            row[header] = value;
        });
        data.push(row);
    }

    return data;
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        
        if (char === '"') {
            inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
            result.push(current.trim());
            current = '';
        } else {
            current += char;
        }
    }
    result.push(current.trim());
    
    return result;
}

