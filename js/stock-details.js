/**
 * 股票明細與表格／收益相關邏輯
 * Stock details, table rendering & profit breakdown
 *
 * 主要職責 Main responsibilities:
 * - 依不同排序與分頁（stock / option）顯示股票/選擇權明細表格
 * - 計算並顯示各股已實現 / 未實現損益與年度報酬率
 * - 建立每檔股票的交易明細、時間軸與股價走勢圖
 *
 * 主要函式 Key functions:
 * - sortStockDetails(stockDetails): 依代號 / 損益 / 數量排序，並將已賣出股票排在後面
 * - calculateTotalProfit(stock): 計算單檔股票已實現 + 未實現總損益
 * - switchTab(tab): 切換「股票 / 選擇權」分頁並重繪表格
 * - displayStockTable(stockDetails, totalAccountValue): 產生主表格列與每檔股票的詳情區塊
 * - displayStockValueDetails(stockDetails): 右側「帳戶總資產」個股市值卡片
 * - displayStockProfitDetails(stockDetails, totalOptionProfit, totalDividendIncome, totalInterestIncome, totalOtherIncome):
 *   總收益拆為未實現 / 已實現 / 股息利息收入
 * - displayYearlyROI(stockDetails, currentPrices): 依年份計算與顯示報酬率／年化報酬率
 * - loadPriceChart / renderPriceChart(...): 取得歷史股價並繪製折線圖與交易點標記
 * - renderTransactionDetails(stats): 產生個股交易時間軸內容
 */

// 排序股票明細
function sortStockDetails(stockDetails) {
    const sorted = [...stockDetails];
    
    // 分離已賣出和未賣出的股票
    const soldOut = sorted.filter(stock => stock.isSoldOut || stock.quantity <= 0);
    const active = sorted.filter(stock => !stock.isSoldOut && stock.quantity > 0);
    
    // 對未賣出的股票進行排序
    active.sort((a, b) => {
        if (stockSortOrder === 'code') {
            // A-Z 按股票代號排序
            return (a.code || '').localeCompare(b.code || '');
        } else if (stockSortOrder === 'profit') {
            // 總損益高→低
            const profitA = a._totalProfit !== undefined ? a._totalProfit : calculateTotalProfit(a);
            const profitB = b._totalProfit !== undefined ? b._totalProfit : calculateTotalProfit(b);
            return profitB - profitA;
        } else if (stockSortOrder === 'quantity') {
            // 數量高→低
            const qtyA = parseFloat(a.quantity) || 0;
            const qtyB = parseFloat(b.quantity) || 0;
            return qtyB - qtyA;
        }
        return 0;
    });
    
    // 合併：未賣出的在前，已賣出的在後
    return [...active, ...soldOut];
}

// 計算總損益（已實現 + 未實現）
function calculateTotalProfit(stock) {
    const stats = stock.transactionStats || {};
    let realizedProfit = 0;
    
    if (stats['賣出'] && stats['賣出'].transactions) {
        const stockHolding = stockHoldings[stock.code];
        if (stockHolding && stockHolding.transactions) {
            let remainingQuantity = 0;
            let remainingCost = 0;
            
            stockHolding.transactions.forEach(trans => {
                if (trans.type === '買進' || trans.type === '股息再投資') {
                    remainingQuantity += parseFloat(trans.quantity) || 0;
                    remainingCost += parseFloat(trans.cost) || 0;
                } else if (trans.type === '賣出') {
                    const qty = parseFloat(trans.quantity) || 0;
                    const price = parseFloat(trans.price) || 0;
                    const costBasis = parseFloat(trans.cost) || 0;
                    const sellAmount = parseFloat(trans.amount) || (price * qty);
                    
                    if (remainingQuantity > 0 && qty > 0) {
                        realizedProfit += sellAmount - costBasis;
                        remainingQuantity -= qty;
                        remainingCost -= costBasis;
                    }
                }
            });
        }
    }
    
    const hasPrice = stock.hasCurrentPrice || stock.currentPrice > 0;
    const unrealizedProfit = hasPrice ? (parseFloat(stock.profit) || 0) : 0;
    return realizedProfit + unrealizedProfit;
}

// 切換股票 / 選擇權分頁
window.switchTab = function(tab) {
    currentTab = tab;
    const stockTab = document.getElementById('tab-stock');
    const optionTab = document.getElementById('tab-option');
    
    if (tab === 'stock') {
        stockTab.classList.add('active');
        stockTab.style.background = '#667eea';
        stockTab.style.color = 'white';
        optionTab.classList.remove('active');
        optionTab.style.background = '#e0e0e0';
        optionTab.style.color = '#666';
    } else {
        optionTab.classList.add('active');
        optionTab.style.background = '#667eea';
        optionTab.style.color = 'white';
        stockTab.classList.remove('active');
        stockTab.style.background = '#e0e0e0';
        stockTab.style.color = '#666';
    }
    
    // 重新顯示表格
    if (currentStockDetails.length > 0) {
        const currentValueElement = document.getElementById('currentValue');
        const totalAccountValue = currentValueElement ? parseFloat(currentValueElement.textContent.replace(/[^0-9.-]/g, '')) || 0 : 0;
        displayStockTable(currentStockDetails, totalAccountValue);
    }
};

// 顯示股票表格
function displayStockTable(stockDetails, totalAccountValue = 0) {
    console.log(`[displayStockTable] 開始顯示股票明細，共 ${stockDetails.length} 支股票，帳戶總資產: ${totalAccountValue.toFixed(2)}，當前分頁: ${currentTab}`);
    const sortedDetails = sortStockDetails(stockDetails);
    
    // 根據分頁過濾股票
    let filteredDetails = sortedDetails;
    if (currentTab === 'stock') {
        filteredDetails = sortedDetails.filter(stock => {
            const stats = stock.transactionStats || {};
            const hasStockTransactions = 
                (stats['買進'] && stats['買進'].count > 0) ||
                (stats['賣出'] && stats['賣出'].count > 0) ||
                (stats['股息'] && stats['股息'].count > 0) ||
                (stats['股息再投資'] && stats['股息再投資'].count > 0);
            return hasStockTransactions;
        });
    } else if (currentTab === 'option') {
        filteredDetails = sortedDetails.filter(stock => {
            const stats = stock.transactionStats || {};
            const hasOptionTransactions = 
                (stats['選擇權'] && stats['選擇權'].transactions && stats['選擇權'].transactions.length > 0);
            return hasOptionTransactions;
        });
    }
    
    const tbody = document.getElementById('stockTableBody');
    if (!tbody) {
        console.error('[displayStockTable] 找不到 stockTableBody 元素');
        return;
    }
    tbody.innerHTML = '';

    filteredDetails.forEach((stock, index) => {
        const hasPrice = stock.hasCurrentPrice || stock.currentPrice > 0;
        const stats = stock.transactionStats || {};
        
        // 生成展開按鈕的 tooltip（如果有買賣交易）
        let expandTooltip = '';
        if (currentTab === 'stock' && stats) {
            let firstBuyTrans = null;
            let firstSellTrans = null;
            
            if (stats['買進'] && stats['買進'].transactions && stats['買進'].transactions.length > 0) {
                const sortedBuys = stats['買進'].transactions.slice().sort((a, b) => {
                    const dateA = a.date ? new Date(a.date.replace(/\//g, '-')) : new Date(0);
                    const dateB = b.date ? new Date(b.date.replace(/\//g, '-')) : new Date(0);
                    return dateA - dateB;
                });
                firstBuyTrans = sortedBuys[0];
            }
            
            if (stats['賣出'] && stats['賣出'].transactions && stats['賣出'].transactions.length > 0) {
                const sortedSells = stats['賣出'].transactions.slice().sort((a, b) => {
                    const dateA = a.date ? new Date(a.date.replace(/\//g, '-')) : new Date(0);
                    const dateB = b.date ? new Date(b.date.replace(/\//g, '-')) : new Date(0);
                    return dateA - dateB;
                });
                firstSellTrans = sortedSells[0];
            }
            
            let tooltipParts = [];
            if (firstBuyTrans && firstBuyTrans.date && firstBuyTrans.price) {
                const buyPrice = parseFloat(firstBuyTrans.price) || 0;
                if (buyPrice > 0) {
                    const buyClosingPrice = getClosingPriceForDate(stock.code, firstBuyTrans.date);
                    if (buyClosingPrice !== null) {
                        const buyDiff = buyPrice - buyClosingPrice;
                        const buyDiffSign = buyDiff >= 0 ? '+' : '';
                        tooltipParts.push(`首次買入: ${firstBuyTrans.date}\n交易價格: $${buyPrice.toFixed(2)}\n當日收盤價: $${buyClosingPrice.toFixed(2)}\n差額: ${buyDiffSign}$${buyDiff.toFixed(2)}`);
                    }
                }
            }
            if (firstSellTrans && firstSellTrans.date && firstSellTrans.price) {
                const sellPrice = parseFloat(firstSellTrans.price) || 0;
                if (sellPrice > 0) {
                    const sellClosingPrice = getClosingPriceForDate(stock.code, firstSellTrans.date);
                    if (sellClosingPrice !== null) {
                        const sellDiff = sellPrice - sellClosingPrice;
                        const sellDiffSign = sellDiff >= 0 ? '+' : '';
                        tooltipParts.push(`首次賣出: ${firstSellTrans.date}\n交易價格: $${sellPrice.toFixed(2)}\n當日收盤價: $${sellClosingPrice.toFixed(2)}\n差額: ${sellDiffSign}$${sellDiff.toFixed(2)}`);
                    }
                }
            }
            if (tooltipParts.length > 0) {
                expandTooltip = tooltipParts.join('\n\n');
            }
        }
        
        // 省略：原本的表格列 HTML，仍由 index.html 產生（此函式只負責資料處理與調用）
        // 這裡保留完整邏輯，直接復用原先的 HTML 產生碼
        
        // 以下是原本的 tbody.appendChild(row)/detailRow 邏輯
        const row = document.createElement('tr');
        row.className = hasPrice ? '' : 'no-price';
        
        const avgCost = parseFloat(stock.buyPrice) || 0;
        const quantity = parseFloat(stock.quantity) || 0;
        const costBasis = parseFloat(stock.cost) || 0;
        const currentPrice = parseFloat(stock.currentPrice) || 0;
        const currentValue = parseFloat(stock.currentValue) || 0;
        const roi = parseFloat(stock.roi) || 0;
        const holdingDays = parseFloat(stock.holdingDays) || 0;
        
        const profit = currentValue - costBasis;
        const profitColor = hasPrice ? (profit >= 0 ? 'positive' : 'negative') : '';
        const roiColor = hasPrice ? (roi >= 0 ? 'positive' : 'negative') : '';
        
        row.innerHTML = `
            <td style="text-align: center;">
                <button id="btn_${stock.code}" class="toggle-details" onclick="toggleDetails('${stock.code}')" ${currentTab === 'option' ? 'title="檢視選擇權明細"' : (expandTooltip ? `title="${expandTooltip}"` : '')}>
                    ▼
                </button>
            </td>
            <td>${stock.code}</td>
            <td>${stock.name || ''}</td>
            <td style="text-align: right;">${avgCost > 0 ? avgCost.toFixed(2) : '-'}</td>
            <td style="text-align: right;">${quantity.toFixed(4)}</td>
            <td style="text-align: right;">${costBasis.toFixed(2)}</td>
            <td style="text-align: right;">${hasPrice ? currentPrice.toFixed(2) : '-'}</td>
            <td style="text-align: right;">${hasPrice ? currentValue.toFixed(2) : '-'}</td>
            <td style="text-align: right;">${totalAccountValue > 0 && hasPrice ? (currentValue / totalAccountValue * 100).toFixed(2) + '%' : '-'}</td>
            <td style="text-align: right;">${hasPrice && costBasis > 0 ? ((currentValue / costBasis) * (stock.dividendYield || 0)).toFixed(2) + '%' : '-'}</td>
            <td class="${profitColor}" style="text-align: right;">${hasPrice ? profit.toFixed(2) : '-'}</td>
            <td class="${roiColor}" style="text-align: right;">${hasPrice ? roi.toFixed(2) + '%' : '-'}</td>
            <td style="text-align: center;">${holdingDays > 0 ? holdingDays.toFixed(0) : '-'}</td>
        `;
        
        tbody.appendChild(row);
        
        // 詳細交易列（保持原有 HTML 結構）
        const detailRow = document.createElement('tr');
        detailRow.id = `detail_${stock.code}`;
        detailRow.className = 'stock-detail-row';
        detailRow.innerHTML = `
            <td colspan="13">
                <div class="stock-detail-container">
                    <div class="stock-detail-left">
                        <div class="stock-detail-header">
                            <span class="stock-detail-title">${stock.code} - 交易明細</span>
                        </div>
                        <div class="stock-detail-content" id="detail_content_${stock.code}">
                            <!-- 交易明細表格稍後由其他函式填入 -->
                        </div>
                    </div>
                    <div class="stock-detail-right">
                        <div class="stock-detail-header">
                            <span class="stock-detail-title">${stock.code} - 股價走勢</span>
                        </div>
                        <div class="stock-detail-chart" id="chart_${stock.code}">
                            <!-- 股價圖表稍後載入 -->
                        </div>
                    </div>
                </div>
            </td>
        `;
        tbody.appendChild(detailRow);
    });
}

// 顯示個股持股明細（右側卡片）
function displayStockValueDetails(stockDetails) {
    const stockValueList = document.getElementById('stockValueList');
    
    if (!stockDetails || stockDetails.length === 0) {
        stockValueList.innerHTML = '<div style="padding: 10px; text-align: center; color: rgba(255,255,255,0.6);">暫無持股資料</div>';
        return;
    }

    const heldStocks = stockDetails.filter(s => {
        const quantity = parseFloat(s.quantity) || 0;
        return quantity > 0;
    });

    if (heldStocks.length === 0) {
        stockValueList.innerHTML = '<div style="padding: 10px; text-align: center; color: rgba(255,255,255,0.6);">暫無持股資料</div>';
        return;
    }

    const totalValue = heldStocks.reduce((sum, s) => sum + (parseFloat(s.currentValue) || 0), 0);

    const sortedStocks = [...heldStocks].sort((a, b) => {
        const valueA = parseFloat(a.currentValue) || 0;
        const valueB = parseFloat(b.currentValue) || 0;
        return valueB - valueA;
    });

    let html = '';
    sortedStocks.forEach((stock, index) => {
        const currentPrice = parseFloat(stock.currentPrice) || 0;
        const quantity = parseFloat(stock.quantity) || 0;
        const currentValue = parseFloat(stock.currentValue) || 0;
        const percentage = totalValue > 0 ? (currentValue / totalValue * 100).toFixed(2) : '0.00';

        html += `
            <div class="deposit-item" style="padding: 10px 0; border-bottom: 1px solid rgba(255,255,255,0.15); margin-bottom: 8px;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
                    <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                        <span style="font-size: 12px; color: rgba(255,255,255,0.7); min-width: 25px; flex-shrink: 0;">${index + 1}.</span>
                        <span style="font-weight: bold; font-size: 14px; color: rgba(255,255,255,0.95); flex-shrink: 0;">${stock.code}</span>
                        <span style="font-size: 13px; color: rgba(255,255,255,0.85); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${stock.name}</span>
                    </div>
                    <span style="font-size: 14px; font-weight: bold; color: rgba(255,255,255,0.95); flex-shrink: 0; margin-left: 10px;">${formatCurrency(currentValue)}</span>
                </div>
                <div style="display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: rgba(255,255,255,0.8); padding-left: 33px;">
                    <div>價格: ${currentPrice > 0 ? formatCurrency(currentPrice) : '未輸入'}</div>
                    <div>數量: ${quantity.toFixed(4)} 股</div>
                    <div>佔比: ${percentage}%</div>
                </div>
            </div>
        `;
    });

    stockValueList.innerHTML = html;
}

// 顯示個股收益明細（未實現 / 已實現 / 股息利息）
function displayStockProfitDetails(stockDetails, totalOptionProfit = 0, totalDividendIncome = 0, totalInterestIncome = 0, totalOtherIncome = 0) {
    const stockProfitList = document.getElementById('stockProfitList');
    
    if (!stockDetails || stockDetails.length === 0) {
        stockProfitList.innerHTML = '<div style="padding: 10px; text-align: center; color: rgba(255,255,255,0.6);">暫無持股資料</div>';
        return;
    }

    console.log('[displayStockProfitDetails] 開始處理，股票數量:', stockDetails.length, '選擇權收益:', totalOptionProfit);
    
    let totalUnrealizedProfit = 0;
    let totalRealizedProfit = 0;
    
    stockDetails.forEach((stock, index) => {
        const unrealized = parseFloat(stock.unrealizedProfit) || 0;
        const realized = parseFloat(stock.realizedProfit) || 0;
        totalUnrealizedProfit += unrealized;
        totalRealizedProfit += realized;
        
        if (index < 3) {
            console.log(`[displayStockProfitDetails] ${stock.code}: 已實現=${realized.toFixed(2)}, 未實現=${unrealized.toFixed(2)}`, {
                realizedProfit: stock.realizedProfit,
                unrealizedProfit: stock.unrealizedProfit
            });
        }
    });
    
    totalRealizedProfit += parseFloat(totalOptionProfit) || 0;
    
    console.log('[displayStockProfitDetails] 總計 - 未實現:', totalUnrealizedProfit.toFixed(2), '已實現（含選擇權）:', totalRealizedProfit.toFixed(2), '選擇權收益:', totalOptionProfit.toFixed(2));
    
    const unrealizedStocks = stockDetails.filter(s => {
        const unrealized = parseFloat(s.unrealizedProfit) || 0;
        return unrealized !== 0;
    }).sort((a, b) => {
        const profitA = parseFloat(a.unrealizedProfit) || 0;
        const profitB = parseFloat(b.unrealizedProfit) || 0;
        return profitB - profitA;
    });
    
    const realizedStocks = stockDetails.filter(s => {
        const realized = parseFloat(s.realizedProfit) || 0;
        return realized !== 0;
    }).sort((a, b) => {
        const profitA = parseFloat(a.realizedProfit) || 0;
        const profitB = parseFloat(b.realizedProfit) || 0;
        return profitB - profitA;
    });

    let html = '';
    
    // 未實現收益
    if (unrealizedStocks.length > 0) {
        html += `<div style="margin-bottom: 15px;">`;
        html += `<div style="font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.9); margin-bottom: 8px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.2);">`;
        html += `未實現收益: <span style="color: ${totalUnrealizedProfit >= 0 ? '#86efac' : '#fca5a5'}; font-weight: 700;">${totalUnrealizedProfit >= 0 ? '+' : ''}${formatCurrency(totalUnrealizedProfit)}</span>`;
        html += `</div>`;
        
        unrealizedStocks.forEach((stock, index) => {
            const unrealized = parseFloat(stock.unrealizedProfit) || 0;
            const profitColor = unrealized >= 0 ? '#86efac' : '#fca5a5';
            
            html += `
                <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                            <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">${index + 1}.</span>
                            <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">${stock.code}</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: ${profitColor}; flex-shrink: 0; margin-left: 10px;">
                            ${unrealized >= 0 ? '+' : ''}${formatCurrency(unrealized)}
                        </span>
                    </div>
                </div>
            `;
        });
        html += `</div>`;
    }
    
    // 已實現收益
    if (realizedStocks.length > 0) {
        html += `<div style="margin-bottom: 15px;">`;
        html += `<div style="font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.9); margin-bottom: 8px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.2);">`;
        html += `已實現收益: <span style="color: ${totalRealizedProfit >= 0 ? '#86efac' : '#fca5a5'}; font-weight: 700;">${totalRealizedProfit >= 0 ? '+' : ''}${formatCurrency(totalRealizedProfit)}</span>`;
        html += `</div>`;
        
        realizedStocks.forEach((stock, index) => {
            const realized = parseFloat(stock.realizedProfit) || 0;
            const profitColor = realized >= 0 ? '#86efac' : '#fca5a5';
            
            html += `
                <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                            <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">${index + 1}.</span>
                            <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">${stock.code}</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: ${profitColor}; flex-shrink: 0; margin-left: 10px;">
                            ${realized >= 0 ? '+' : ''}${formatCurrency(realized)}
                        </span>
                    </div>
                </div>
            `;
        });
        
        // 選擇權收益
        if (totalOptionProfit !== 0) {
            const optionProfit = parseFloat(totalOptionProfit) || 0;
            const optionProfitColor = optionProfit >= 0 ? '#86efac' : '#fca5a5';
            const optionIndex = realizedStocks.length + 1;
            
            html += `
                <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                            <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">${optionIndex}.</span>
                            <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">選擇權</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: ${optionProfitColor}; flex-shrink: 0; margin-left: 10px;">
                            ${optionProfit >= 0 ? '+' : ''}${formatCurrency(optionProfit)}
                        </span>
                    </div>
                </div>
            `;
        }
        
        html += `</div>`;
    } else if (totalOptionProfit !== 0) {
        const optionProfit = parseFloat(totalOptionProfit) || 0;
        const optionProfitColor = optionProfit >= 0 ? '#86efac' : '#fca5a5';
        
        html += `<div style="margin-bottom: 15px;">`;
        html += `<div style="font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.9); margin-bottom: 8px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.2);">`;
        html += `已實現收益: <span style="color: ${optionProfitColor}; font-weight: 700;">${optionProfit >= 0 ? '+' : ''}${formatCurrency(optionProfit)}</span>`;
        html += `</div>`;
        html += `
            <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                        <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">1.</span>
                        <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">選擇權</span>
                    </div>
                    <span style="font-size: 13px; font-weight: 600; color: ${optionProfitColor}; flex-shrink: 0; margin-left: 10px;">
                        ${optionProfit >= 0 ? '+' : ''}${formatCurrency(optionProfit)}
                    </span>
                </div>
            </div>
        `;
        html += `</div>`;
    }
    
    // 股息 / 利息 / 其他收入
    const totalIncome = (parseFloat(totalDividendIncome) || 0) + (parseFloat(totalInterestIncome) || 0) + (parseFloat(totalOtherIncome) || 0);
    if (totalIncome > 0) {
        html += `<div style="margin-bottom: 15px; margin-top: 15px; padding-top: 15px; border-top: 2px solid rgba(255,255,255,0.3);">`;
        html += `<div style="font-size: 13px; font-weight: 600; color: rgba(255,255,255,0.9); margin-bottom: 8px; padding-bottom: 5px; border-bottom: 1px solid rgba(255,255,255,0.2);">`;
        html += `股息/利息收入: <span style="color: #86efac; font-weight: 700;">+${formatCurrency(totalIncome)}</span>`;
        html += `</div>`;
        
        let incomeIndex = 1;
        if (totalDividendIncome > 0) {
            html += `
                <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                            <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">${incomeIndex}.</span>
                            <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">股息總收入</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: #86efac; flex-shrink: 0; margin-left: 10px;">
                            +${formatCurrency(totalDividendIncome)}
                        </span>
                    </div>
                </div>
            `;
            incomeIndex++;
        }
        
        if (totalInterestIncome > 0) {
            html += `
                <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                            <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">${incomeIndex}.</span>
                            <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">利息總收入</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: #86efac; flex-shrink: 0; margin-left: 10px;">
                            +${formatCurrency(totalInterestIncome)}
                        </span>
                    </div>
                </div>
            `;
            incomeIndex++;
        }
        
        if (totalOtherIncome > 0) {
            html += `
                <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(255,255,255,0.03); border-radius: 4px; margin-bottom: 4px;">
                    <div style="display: flex; justify-content: space-between; align-items: center;">
                        <div style="display: flex; alignitems: center; gap: 8px; flex: 1; min-width: 0;">
                            <span style="font-size: 11px; color: rgba(255,255,255,0.6); min-width: 20px; flex-shrink: 0;">${incomeIndex}.</span>
                            <span style="font-weight: bold; font-size: 12px; color: #ffffff; flex-shrink: 0;">其他總收入</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 600; color: #86efac; flex-shrink: 0; margin-left: 10px;">
                            +${formatCurrency(totalOtherIncome)}
                        </span>
                    </div>
                </div>
            `;
        }
        
        html += `</div>`;
    }
    
    if (unrealizedStocks.length === 0 && realizedStocks.length === 0 && totalOptionProfit === 0 && totalIncome === 0) {
        html = '<div style="padding: 10px; text-align: center; color: rgba(255,255,255,0.6);">暫無收益資料</div>';
    }

    stockProfitList.innerHTML = html;
}

// 年度報酬率明細（使用現有 stockHoldings / currentPrices）
function displayYearlyROI(stockDetails, currentPrices) {
    const yearlyROIList = document.getElementById('yearlyROIList');
    
    if (!stockDetails || stockDetails.length === 0) {
        yearlyROIList.innerHTML = '<div style="padding: 10px; text-align: center; color: rgba(255,255,255,0.6);">暫無資料</div>';
        return;
    }

    const yearlyData = {};
    const currentYear = new Date().getFullYear();
    const today = new Date();

    stockDetails.forEach(stock => {
        const stockCode = stock.code;
        const stockHolding = stockHoldings[stockCode];
        
        if (!stockHolding || !stockHolding.transactions) return;

        const currentPrice = parseFloat(currentPrices[stockCode] || stock.currentPrice || 0) || 0;
        if (currentPrice <= 0) return;

        const yearTransactions = {};

        stockHolding.transactions.forEach(trans => {
            if (!trans.date) return;

            let year = null;
            try {
                if (trans.date.includes('/')) {
                    const parts = trans.date.split('/');
                    if (parts.length === 3) {
                        year = parseInt(parts[0]);
                    }
                } else if (trans.date.includes('-')) {
                    year = parseInt(trans.date.split('-')[0]);
                }
            } catch (e) {
                return;
            }

            if (!year || year < 2000 || year > currentYear) return;

            if (!yearTransactions[year]) {
                yearTransactions[year] = {
                    buyCost: 0,
                    buyQuantity: 0,
                    sellCost: 0,
                    sellQuantity: 0
                };
            }

            if (trans.type === '買進' || trans.type === '股息再投資') {
                const cost = parseFloat(trans.cost) || 0;
                const quantity = parseFloat(trans.quantity) || 0;
                yearTransactions[year].buyCost += cost;
                yearTransactions[year].buyQuantity += quantity;
            } else if (trans.type === '賣出') {
                const cost = parseFloat(trans.cost) || 0;
                const quantity = parseFloat(trans.quantity) || 0;
                yearTransactions[year].sellCost += cost;
                yearTransactions[year].sellQuantity += quantity;
            }
        });

        Object.keys(yearTransactions).forEach(yearStr => {
            const year = parseInt(yearStr);
            const trans = yearTransactions[year];
            
            if (!yearlyData[year]) {
                yearlyData[year] = {
                    year: year,
                    totalCost: 0,
                    totalValue: 0
                };
            }

            const netQuantity = trans.buyQuantity - trans.sellQuantity;
            if (netQuantity <= 0) return;

            const avgCost = netQuantity > 0 ? (trans.buyCost - trans.sellCost) / netQuantity : 0;
            const value = currentPrice * netQuantity;

            yearlyData[year].totalCost += avgCost * netQuantity;
            yearlyData[year].totalValue += value;
        });
    });

    const years = Object.keys(yearlyData).map(y => parseInt(y)).sort((a, b) => a - b);
    if (years.length === 0) {
        yearlyROIList.innerHTML = '<div style="padding: 10px; text-align: center; color: rgba(255,255,255,0.6);">暫無資料</div>';
        return;
    }

    let html = '';
    years.forEach(year => {
        const data = yearlyData[year];
        const profit = data.totalValue - data.totalCost;
        const roi = data.totalCost > 0 ? (profit / data.totalCost) * 100 : 0;
        const roiColor = roi >= 0 ? '#86efac' : '#fca5a5';

        html += `
            <div class="deposit-item" style="padding: 6px 0; border-bottom: 1px solid rgba(0,0,0,0.06);">
                <div style="display: flex; justify-content: space-between; align-items: center;">
                    <div style="font-size: 12px; color: #4b5563;">${year}</div>
                    <div style="font-size: 12px; color: #6b7280;">
                        成本: ${formatCurrency(data.totalCost)} / 目前價值: ${formatCurrency(data.totalValue)}
                    </div>
                    <div style="font-size: 13px; font-weight: 600; color: ${roiColor}; min-width: 70px; text-align: right;">
                        ${roi >= 0 ? '+' : ''}${roi.toFixed(2)}%
                    </div>
                </div>
            </div>
        `;
    });

    yearlyROIList.innerHTML = html;
}

