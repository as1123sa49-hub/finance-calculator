/**
 * DOM 事件與 CSV 讀取/保存
 * DOM events & CSV load/save
 *
 * 主要職責 Main responsibilities:
 * - 綁定頁面事件（檔案上傳、保存、清除、排序切換、載入所有保存資料）
 * - 讀取多個 CSV 檔並合併為 allTransactions
 * - 檔案驗證（檔案類型、必要欄位、資料格式）
 * - 資料規範化（Symbol.trim, Action.toUpperCase, Amount 去除逗號, Date 格式化）
 * - 呼叫 calculateFinance 進行財務計算，並在完成後觸發自動抓價
 *
 * 主要函式 Key functions:
 * - handleFileUpload(event): 處理多檔 CSV 上傳與合併、觸發計算與自動抓價
 * - validateFileType(file): 驗證檔案是否為 CSV
 * - validateCSVColumns(headers): 驗證 CSV 必要欄位
 * - validateCSVData(data): 驗證 CSV 資料格式（Amount 必須是數字）
 * - validateAllFiles(files): 驗證所有檔案，全部符合才能讀取
 * - parseCSV(csv): 解析單一 CSV 字串為物件陣列
 * - parseCSVLine(line): 處理含引號與逗號的單行 CSV 內容
 * - normalizeAction(action): 統一 Action 為大寫
 * - normalizeDate(dateStr): 統一 Date 為 YYYY-MM-DD 格式
 * - normalizeAmount(amountStr): 去除 Amount 的千分位逗號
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

/**
 * 驗證檔案是否為 CSV
 * @param {File} file - 檔案物件
 * @returns {Object} { valid: boolean, error: string }
 */
function validateFileType(file) {
    const fileName = file.name.toLowerCase();
    if (!fileName.endsWith('.csv')) {
        return {
            valid: false,
            error: `${file.name} 不是 CSV 檔案，請上傳 CSV 檔案`
        };
    }
    return { valid: true, error: null };
}

/**
 * 驗證 CSV 必要欄位
 * @param {Array<string>} headers - CSV 標題列
 * @returns {Object} { valid: boolean, error: string, missingFields: Array<string> }
 */
function validateCSVColumns(headers) {
    const requiredFields = ['Action', 'TradeDate', 'Amount'];
    const headerMap = {};
    
    // 建立欄位名稱對照表（支援中英文）
    headers.forEach(header => {
        const normalizedHeader = header.trim();
        headerMap[normalizedHeader] = true;
        
        // 支援中文欄位名稱
        if (normalizedHeader === '交易類別' || normalizedHeader === '交易類型') {
            headerMap['Action'] = true;
        }
        if (normalizedHeader === '日期' || normalizedHeader === '交易日期') {
            headerMap['TradeDate'] = true;
        }
        if (normalizedHeader === '金額') {
            headerMap['Amount'] = true;
        }
    });
    
    const missingFields = [];
    requiredFields.forEach(field => {
        if (!headerMap[field]) {
            missingFields.push(field);
        }
    });
    
    if (missingFields.length > 0) {
        return {
            valid: false,
            error: `欄位不正確，缺少必要欄位：${missingFields.join(', ')}`,
            missingFields: missingFields
        };
    }
    
    return { valid: true, error: null, missingFields: [] };
}

/**
 * 驗證 CSV 資料格式（Amount 必須是數字）
 * @param {Array<Object>} data - CSV 資料陣列
 * @returns {Object} { valid: boolean, error: string, invalidRowIndex: number }
 */
function validateCSVData(data) {
    for (let i = 0; i < data.length; i++) {
        const row = data[i];
        
        // 取得 Amount 欄位（支援多種欄位名稱）
        const amountStr = row['Amount'] || row['amount'] || row['金額'] || '';
        
        // 空值檢查：如果 Amount 欄位存在但為空，視為錯誤
        if (amountStr === '' || amountStr.trim() === '') {
            // 檢查該行是否有其他交易相關欄位（如果有，則 Amount 不應為空）
            const hasAction = row['Action'] || row['action'] || row['交易類別'] || row['交易類型'] || '';
            const hasTradeDate = row['TradeDate'] || row['tradedate'] || row['日期'] || row['交易日期'] || row['SettledDate'] || '';
            if (hasAction || hasTradeDate) {
                return {
                    valid: false,
                    error: `欄位不正確，Amount 欄位必須是數字（可含小數）`,
                    invalidRowIndex: i + 2 // +2 因為有標題列，且從 1 開始
                };
            }
            // 如果沒有交易相關欄位，可能是標題行或其他非交易記錄，跳過
            continue;
        }
        
        // 去除逗號後檢查是否只包含數字、小數點、負號
        const amountWithoutComma = amountStr.toString().replace(/,/g, '').trim();
        
        // 嚴格檢查：只允許數字、小數點、負號（開頭）、正號（開頭）
        // 正則表達式：可選的負號或正號，後跟數字（可含小數點）
        const numberPattern = /^-?\d+(\.\d+)?$/;
        
        if (!numberPattern.test(amountWithoutComma)) {
            return {
                valid: false,
                error: `欄位不正確，Amount 欄位必須是數字（可含小數）`,
                invalidRowIndex: i + 2 // +2 因為有標題列，且從 1 開始
            };
        }
        
        // 額外檢查：確保 parseFloat 也能正確解析
        const amountNum = parseFloat(amountWithoutComma);
        if (isNaN(amountNum)) {
            return {
                valid: false,
                error: `欄位不正確，Amount 欄位必須是數字（可含小數）`,
                invalidRowIndex: i + 2
            };
        }
    }
    
    return { valid: true, error: null, invalidRowIndex: -1 };
}

/**
 * 驗證所有檔案，全部符合才能讀取
 * @param {FileList} files - 檔案列表
 * @returns {Promise<Object>} { valid: boolean, errors: Array<string> }
 */
async function validateAllFiles(files) {
    const errors = [];
    const fileArray = Array.from(files);
    
    // 第一階段：檢查檔案類型
    for (const file of fileArray) {
        const typeValidation = validateFileType(file);
        if (!typeValidation.valid) {
            errors.push(typeValidation.error);
        }
    }
    
    // 如果有檔案類型錯誤，直接返回
    if (errors.length > 0) {
        return { valid: false, errors: errors };
    }
    
    // 第二階段：檢查 CSV 內容（欄位和資料格式）
    for (const file of fileArray) {
        try {
            const csv = await readFileAsText(file);
            const lines = csv.split('\n').filter(line => line.trim());
            
            if (lines.length < 2) {
                errors.push(`${file.name} CSV 檔案至少需要標題列和一行數據`);
                continue;
            }
            
            // 檢查必要欄位（先檢查欄位，不解析資料）
            const headers = parseCSVLine(lines[0]);
            const columnValidation = validateCSVColumns(headers);
            if (!columnValidation.valid) {
                errors.push(`${file.name} ${columnValidation.error}`);
                continue;
            }
            
            // 檢查資料格式（使用原始 CSV 資料，不經過 parseCSV 規範化）
            const rawData = [];
            for (let i = 1; i < lines.length; i++) {
                const values = parseCSVLine(lines[i]);
                if (values.length < headers.length) continue;
                
                const row = {};
                headers.forEach((header, index) => {
                    let value = values[index] || '';
                    value = value.replace(/^"|"$/g, ''); // 只去除引號，不進行其他規範化
                    row[header] = value;
                });
                rawData.push(row);
            }
            
            const dataValidation = validateCSVData(rawData);
            if (!dataValidation.valid) {
                errors.push(`${file.name} ${dataValidation.error}`);
            }
        } catch (error) {
            errors.push(`${file.name} 讀取失敗：${error.message}`);
        }
    }
    
    if (errors.length > 0) {
        return { valid: false, errors: errors };
    }
    
    return { valid: true, errors: [] };
}

/**
 * 讀取檔案為文字（Promise 版本）
 * @param {File} file - 檔案物件
 * @returns {Promise<string>} 檔案內容
 */
function readFileAsText(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            resolve(e.target.result);
        };
        reader.onerror = function() {
            reject(new Error(`讀取檔案失敗：${file.name}`));
        };
        reader.readAsText(file, 'UTF-8');
    });
}

/**
 * 統一 Action 為大寫
 * @param {string} action - 原始 Action 值
 * @returns {string} 大寫的 Action
 */
function normalizeAction(action) {
    if (!action) return '';
    return action.toString().toUpperCase().trim();
}

/**
 * 統一 Date 為 YYYY-MM-DD 格式
 * @param {string} dateStr - 原始日期字串
 * @returns {string} YYYY-MM-DD 格式的日期
 */
function normalizeDate(dateStr) {
    if (!dateStr) return '';
    
    const dateStrTrimmed = dateStr.toString().trim();
    if (!dateStrTrimmed) return '';
    
    // 如果已經是 YYYY-MM-DD 格式，直接返回
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStrTrimmed)) {
        return dateStrTrimmed;
    }
    
    // 嘗試解析各種日期格式
    const date = new Date(dateStrTrimmed);
    if (isNaN(date.getTime())) {
        // 如果無法解析，返回原始字串
        return dateStrTrimmed;
    }
    
    // 轉換為 YYYY-MM-DD 格式
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

/**
 * 去除 Amount 的千分位逗號
 * @param {string} amountStr - 原始 Amount 字串
 * @returns {string} 去除逗號後的 Amount
 */
function normalizeAmount(amountStr) {
    if (!amountStr) return '0';
    return amountStr.toString().replace(/,/g, '');
}

/**
 * 處理檔案上傳
 * @param {Event} event - 檔案選擇事件
 */
async function handleFileUpload(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    document.getElementById('errorMessage').classList.add('hidden');
    document.getElementById('saveData').classList.add('hidden');

    const fileNames = Array.from(files).map(f => f.name).join(', ');
    document.getElementById('fileName').textContent = `已選擇 ${files.length} 個檔案：${fileNames}`;

    // 驗證所有檔案
    const validation = await validateAllFiles(files);
    
    if (!validation.valid) {
        // 有檔案不符合要求，顯示錯誤訊息，不讀取任何資料
        let errorMessage = '';
        if (validation.errors.length === 1) {
            errorMessage = validation.errors[0];
        } else {
            errorMessage = '以下檔案有問題：' + validation.errors.join('、');
        }
        showError(errorMessage);
        // 清空檔案選擇
        event.target.value = '';
        return;
    }

    // 所有檔案都符合要求，開始讀取
    document.getElementById('errorMessage').classList.add('hidden');
    document.getElementById('saveData').classList.remove('hidden');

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

/**
 * 解析 CSV 字串為物件陣列
 * @param {string} csv - CSV 字串
 * @returns {Array<Object>} 解析後的資料陣列
 */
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
            
            // 資料規範化
            const normalizedHeader = header.trim();
            if (normalizedHeader === 'Action' || normalizedHeader === '交易類別' || normalizedHeader === '交易類型') {
                value = normalizeAction(value);
            } else if (normalizedHeader === 'TradeDate' || normalizedHeader === '日期' || normalizedHeader === '交易日期' || normalizedHeader === 'SettledDate') {
                value = normalizeDate(value);
            } else if (normalizedHeader === 'Amount' || normalizedHeader === '金額') {
                value = normalizeAmount(value);
            } else if (normalizedHeader === 'Symbol' || normalizedHeader === '代號' || normalizedHeader === '股票代號') {
                value = value.trim(); // Symbol 去除前後空格
            }
            
            row[header] = value;
        });
        data.push(row);
    }

    return data;
}

/**
 * 解析 CSV 單行（處理含引號與逗號的內容）
 * @param {string} line - CSV 單行字串
 * @returns {Array<string>} 解析後的欄位陣列
 */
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
