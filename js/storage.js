/**
 * 資料保存與載入（localStorage）
 * Storage & utilities
 *
 * 主要職責 Main responsibilities:
 * - 提供通用格式化函式（貨幣 / 百分比）與錯誤顯示
 * - 將目前交易資料 allTransactions 保存到 localStorage
 * - 載入 / 列出 / 刪除已保存的資料，並可一次載入全部進行統計
 *
 * 主要函式 Key functions:
 * - formatCurrency(amount): 將數值轉為美金格式字串
 * - formatPercent(value): 將數值轉為 ±XX.XX% 形式
 * - showError(message): 顯示錯誤訊息並隱藏結果區塊
 * - saveCurrentData(): 將 allTransactions 以新條目形式存入 localStorage
 * - loadSavedFilesList(): 更新畫面上的已保存檔案列表
 * - deleteSavedData(id): 刪除指定 id 的保存資料
 * - clearAllSavedData(): 清除所有保存資料
 * - loadAllSavedData(): 載入所有保存資料並呼叫 calculateFinance 重新統計
 */
function formatCurrency(amount) {
    const num = parseFloat(amount) || 0;
    return '$ ' + num.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function formatPercent(value) {
    const sign = value >= 0 ? '+' : '';
    return `${sign}${value.toFixed(2)}%`;
}

function showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    if (!errorDiv) return;
    errorDiv.textContent = message;
    errorDiv.classList.remove('hidden');
    const results = document.getElementById('results');
    if (results) results.classList.add('hidden');
}

// 保存當前數據到 localStorage
function saveCurrentData() {
    if (!allTransactions || allTransactions.length === 0) {
        showError('沒有數據可保存，請先上傳 CSV 檔案');
        return;
    }

    try {
        const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const newEntry = {
            id: Date.now().toString(),
            fileName: `數據_${new Date().toLocaleString('zh-TW')}`,
            date: new Date().toISOString(),
            transactions: allTransactions
        };

        savedData.push(newEntry);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(savedData));

        alert('數據已成功保存！');
        loadSavedFilesList();
    } catch (error) {
        showError('保存數據時發生錯誤：' + error.message);
    }
}

// 載入已保存的檔案列表
function loadSavedFilesList() {
    try {
        const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const savedFilesList = document.getElementById('savedFilesList');
        const clearAllBtn = document.getElementById('clearAllData');
        const noSavedFiles = document.getElementById('noSavedFiles');

        if (!savedFilesList || !clearAllBtn) return;

        if (savedData.length === 0) {
            savedFilesList.innerHTML = '<p class="info-text" id="noSavedFiles">尚未保存任何數據</p>';
            clearAllBtn.classList.add('hidden');
            return;
        }

        clearAllBtn.classList.remove('hidden');
        savedFilesList.innerHTML = '';

        savedData.forEach((entry) => {
            const fileItem = document.createElement('div');
            fileItem.className = 'saved-file-item';
            
            const date = new Date(entry.date);
            const dateStr = date.toLocaleString('zh-TW', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit',
                hour: '2-digit',
                minute: '2-digit'
            });

            fileItem.innerHTML = `
                <div class="saved-file-info">
                    <div class="saved-file-name">${entry.fileName}</div>
                    <div class="saved-file-date">保存時間：${dateStr} | 交易筆數：${entry.transactions.length}</div>
                </div>
                <button class="btn-delete" onclick="deleteSavedData('${entry.id}')">刪除</button>
            `;
            savedFilesList.appendChild(fileItem);
        });
    } catch (error) {
        console.error('載入已保存檔案列表時發生錯誤：', error);
    }
}

// 刪除已保存的數據（全局函數，供 HTML 調用）
window.deleteSavedData = function(id) {
    if (!confirm('確定要刪除這筆數據嗎？')) {
        return;
    }

    try {
        const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        const filteredData = savedData.filter(entry => entry.id !== id);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filteredData));
        loadSavedFilesList();
    } catch (error) {
        showError('刪除數據時發生錯誤：' + error.message);
    }
};

// 清除所有已保存的數據
function clearAllSavedData() {
    if (!confirm('確定要清除所有已保存的數據嗎？此操作無法復原！')) {
        return;
    }

    try {
        localStorage.removeItem(STORAGE_KEY);
        loadSavedFilesList();
        alert('所有數據已清除');
    } catch (error) {
        showError('清除數據時發生錯誤：' + error.message);
    }
}

// 載入所有已保存的數據並統計
function loadAllSavedData() {
    try {
        const savedData = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        
        if (savedData.length === 0) {
            showError('沒有已保存的數據');
            return;
        }

        const mergedTransactions = [];
        savedData.forEach(entry => {
            entry.transactions.forEach(transaction => {
                const transactionWithSource = { ...transaction };
                if (!transactionWithSource.source && !transactionWithSource['_source']) {
                    transactionWithSource['_source'] = entry.fileName || '已保存的數據';
                }
                mergedTransactions.push(transactionWithSource);
            });
        });

        allTransactions = mergedTransactions;
        calculateFinance(mergedTransactions);
        
        const fileNameEl = document.getElementById('fileName');
        if (fileNameEl) {
            fileNameEl.textContent = `已載入 ${savedData.length} 筆已保存的數據，共 ${mergedTransactions.length} 筆交易記錄`;
        }
        const saveDataBtn = document.getElementById('saveData');
        if (saveDataBtn) saveDataBtn.classList.add('hidden');
    } catch (error) {
        showError('載入數據時發生錯誤：' + error.message);
    }
}

