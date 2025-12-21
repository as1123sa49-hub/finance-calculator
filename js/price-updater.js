/**
 * 價格更新與重新計算 Price input & recalculation
 *
 * 主要職責 Main responsibilities:
 * - 根據持股顯示價格輸入區（showPriceInputs）
 * - 透過 Yahoo Finance API（搭配 CORS 代理與重試機制）抓取即時價格（fetchStockPrice, fetchAllPrices）
 * - 同步更新 currentPrices 與 stockHoldings，並重新計算總資產與報酬（updatePricesAndCalculate）
 *
 * 主要函式 Key functions:
 * - showPriceInputs(stockDetails): 依目前持股產生價格輸入欄位
 * - fetchStockPrice(symbol, retryCount, maxRetries): 單一股票價格抓取（含超時與重試）
 * - fetchAllPrices(): 依序抓取所有持股價格並更新畫面與計算
 * - updatePricesAndCalculate(): 讀取輸入價格 → 更新 currentPrices/stockHoldings → 呼叫 displayResults
 */
// 價格輸入區
function showPriceInputs(stockDetails) {
    const priceInputSection = document.getElementById('priceInputSection');
    const priceInputs = document.getElementById('priceInputs');
    
    const heldStocks = stockDetails.filter(stock => {
        const quantity = parseFloat(stock.quantity) || 0;
        return quantity > 0;
    });
    
    if (heldStocks.length === 0) {
        priceInputSection.classList.add('hidden');
        return;
    }

    priceInputSection.classList.remove('hidden');
    priceInputs.innerHTML = '';

    heldStocks.forEach(stock => {
        const div = document.createElement('div');
        div.style.marginBottom = '10px';
        div.innerHTML = `
            <label style="display: inline-block; width: 150px;">${stock.code} (${stock.name}):</label>
            <input type="number" 
                   step="0.01" 
                   id="price_${stock.code}" 
                   value="${stock.currentPrice > 0 ? stock.currentPrice.toFixed(2) : ''}" 
                   placeholder="當前價格"
                   style="padding: 5px 10px; border: 1px solid #ddd; border-radius: 5px; width: 150px;">
            <span style="margin-left: 10px; color: #666; font-size: 12px;">持有 ${stock.quantity.toFixed(4)} 股</span>
            <span id="status_${stock.code}" style="margin-left: 10px; font-size: 12px;"></span>
        `;
        priceInputs.appendChild(div);
    });
}

// 獲取股票價格（使用 Yahoo Finance API，帶重試機制）
async function fetchStockPrice(symbol, retryCount = 0, maxRetries = 3) {
    const timeout = 20000; // 20秒超時（增加超時時間）
    
    try {
        const yahooUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?interval=1d&range=1d`;
        const proxyUrl = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(yahooUrl);
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), timeout);
        
        const response = await fetch(proxyUrl, {
            method: 'GET',
            headers: {
                'Accept': 'application/json'
            },
            signal: controller.signal
        });
        
        clearTimeout(timeoutId);
        
        if (!response.ok) {
            if (response.status === 408 || response.status === 504) {
                if (retryCount < maxRetries) {
                    const delay = 2000 * (retryCount + 1); // 遞增延遲：2秒、4秒、6秒
                    console.log(`獲取 ${symbol} 價格超時（HTTP ${response.status}），${retryCount + 1}/${maxRetries} 次重試（${delay/1000}秒後）...`);
                    await new Promise(resolve => setTimeout(resolve, delay));
                    return fetchStockPrice(symbol, retryCount + 1, maxRetries);
                }
            }
            throw new Error(`HTTP ${response.status}`);
        }
        
        const data = await response.json();
        
        // 解析 Yahoo Finance 返回的數據
        if (data.chart && data.chart.result && data.chart.result.length > 0) {
            const result = data.chart.result[0];
            if (result.meta) {
                // 優先使用 regularMarketPrice（正常交易時間）
                if (result.meta.regularMarketPrice) {
                    return result.meta.regularMarketPrice;
                }
                // 備用：使用 previousClose（非交易時間）
                if (result.meta.previousClose) {
                    return result.meta.previousClose;
                }
            }
        }
        
        throw new Error('無法解析價格數據');
    } catch (error) {
        // 如果是超時錯誤（AbortError），進行重試
        if (error.name === 'AbortError') {
            if (retryCount < maxRetries) {
                const delay = 2000 * (retryCount + 1); // 遞增延遲：2秒、4秒、6秒
                console.log(`獲取 ${symbol} 價格超時，${retryCount + 1}/${maxRetries} 次重試（${delay/1000}秒後）...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                return fetchStockPrice(symbol, retryCount + 1, maxRetries);
            }
        }
        
        // 如果是網絡錯誤或其他錯誤，也進行重試
        if (retryCount < maxRetries && (error.message.includes('Failed to fetch') || error.message.includes('NetworkError'))) {
            const delay = 2000 * (retryCount + 1);
            console.log(`獲取 ${symbol} 價格失敗（${error.message}），${retryCount + 1}/${maxRetries} 次重試（${delay/1000}秒後）...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            return fetchStockPrice(symbol, retryCount + 1, maxRetries);
        }
        
        // 已達到最大重試次數或無法重試的錯誤
        if (retryCount >= maxRetries) {
            console.error(`獲取 ${symbol} 價格失敗（已重試 ${maxRetries} 次）:`, error);
        } else {
            console.error(`獲取 ${symbol} 價格失敗:`, error);
        }
        return null;
    }
}

// 批量獲取所有股票價格
async function fetchAllPrices() {
    const fetchButton = document.getElementById('fetchPrices');
    const statusSpan = document.getElementById('fetchStatus');
    const stockDetails = Array.from(document.querySelectorAll('#priceInputs > div')).map(div => {
        const label = div.querySelector('label');
        if (!label) return null;
        const codeMatch = label.textContent.match(/^([A-Z]+)\s/);
        return codeMatch ? codeMatch[1] : null;
    }).filter(Boolean);

    if (stockDetails.length === 0) {
        statusSpan.textContent = '沒有股票需要獲取價格';
        return;
    }

    fetchButton.disabled = true;
    fetchButton.textContent = '正在獲取價格...';
    statusSpan.textContent = `正在獲取 ${stockDetails.length} 支股票的價格...`;
    statusSpan.style.color = '#667eea';

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < stockDetails.length; i++) {
        const code = stockDetails[i];
        const statusElement = document.getElementById(`status_${code}`);
        if (statusElement) {
            statusElement.textContent = '獲取中...';
            statusElement.style.color = '#667eea';
        }
        
        statusSpan.textContent = `正在獲取 ${i + 1}/${stockDetails.length} 支股票的價格... (成功: ${successCount}, 失敗: ${failCount})`;

        const price = await fetchStockPrice(code);
        
        if (price !== null && price > 0) {
            const input = document.getElementById(`price_${code}`);
            if (input) {
                const priceValue = parseFloat(price) || 0;
                input.value = priceValue.toFixed(2);
                currentPrices[code] = priceValue;
                successCount++;
                if (statusElement) {
                    statusElement.textContent = '✓ 已更新';
                    statusElement.style.color = '#28a745';
                }
            }
        } else {
            failCount++;
            if (statusElement) {
                statusElement.textContent = '✗ 獲取失敗';
                statusElement.style.color = '#dc3545';
            }
        }

        if (i < stockDetails.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000));
        }
    }

    fetchButton.disabled = false;
    fetchButton.textContent = '🔄 自動抓取最新價格';
    
    if (successCount > 0) {
        Object.keys(stockHoldings).forEach(code => {
            const input = document.getElementById(`price_${code}`);
            if (input && input.value) {
                currentPrices[code] = parseFloat(input.value) || 0;
            }
        });
        
        updatePricesAndCalculate();
        
        setTimeout(() => {
            statusSpan.textContent = `成功獲取 ${successCount} 支股票價格${failCount > 0 ? `，${failCount} 支失敗` : ''}，已更新計算`;
            statusSpan.style.color = successCount === stockDetails.length ? '#28a745' : '#ffc107';
        }, 100);
    } else {
        statusSpan.textContent = '無法獲取價格，請手動輸入';
        statusSpan.style.color = '#dc3545';
    }
}

// 更新價格並重新計算（提取為獨立函數）
function updatePricesAndCalculate() {
    const priceInputs = document.querySelectorAll('#priceInputs input[type="number"]');
    console.log(`[updatePricesAndCalculate] 找到 ${priceInputs.length} 個價格輸入框`);
    priceInputs.forEach(input => {
        const code = input.id.replace('price_', '');
        if (input.value) {
            const price = parseFloat(input.value) || 0;
            currentPrices[code] = price;
            console.log(`[updatePricesAndCalculate] 更新 ${code} 的價格: ${price.toFixed(2)}`);
        } else {
            delete currentPrices[code];
        }
    });
    
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        const quantity = parseFloat(stock.totalQuantity) || 0;
        if (quantity <= 0) {
            delete currentPrices[code];
        }
    });
    
    const stockDetails = Object.keys(stockHoldings).map(code => {
        const stock = stockHoldings[code];
        
        let historicalTotalCost = parseFloat(stock.totalCost) || 0;
        let historicalTotalQuantity = parseFloat(stock.totalQuantity) || 0;
        
        if (stock.transactionStats && stock.transactionStats['賣出']) {
            const sellCost = parseFloat(stock.transactionStats['賣出'].totalCost) || 0;
            historicalTotalCost += sellCost;
        }
        
        if (stock.transactionStats) {
            if (stock.transactionStats['買進']) {
                historicalTotalQuantity += parseFloat(stock.transactionStats['買進'].totalQuantity) || 0;
            }
            if (stock.transactionStats['股息再投資']) {
                historicalTotalQuantity += parseFloat(stock.transactionStats['股息再投資'].totalQuantity) || 0;
            }
        }
        
        const totalQuantity = parseFloat(stock.totalQuantity) || 0;
        const totalCost = parseFloat(stock.totalCost) || 0;
        const avgBuyPrice = totalQuantity > 0 ? totalCost / totalQuantity : 0;
        
        let currentPrice = 0;
        if (currentPrices[code] !== undefined && currentPrices[code] !== null) {
            currentPrice = parseFloat(currentPrices[code]) || 0;
        } else {
            const input = document.getElementById(`price_${code}`);
            if (input && input.value) {
                currentPrice = parseFloat(input.value) || 0;
                currentPrices[code] = currentPrice;
            } else {
                currentPrice = parseFloat(stock.lastPrice) || 0;
            }
        }
        
        const currentValue = currentPrice * totalQuantity;
        const profit = currentValue - totalCost;
        const roi = historicalTotalCost > 0 ? ((profit / historicalTotalCost) * 100) : 0;
        
        const today = new Date();
        let holdingDays = 0;
        if (stock.firstBuyDate) {
            try {
                let buyDate = null;
                if (stock.firstBuyDate.includes('/')) {
                    const dateParts = stock.firstBuyDate.split('/');
                    if (dateParts.length === 3) {
                        buyDate = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
                    }
                } else if (stock.firstBuyDate.includes('-')) {
                    buyDate = new Date(stock.firstBuyDate);
                }
                
                if (buyDate && !isNaN(buyDate.getTime())) {
                    holdingDays = Math.floor((today - buyDate) / (1000 * 60 * 60 * 24));
                }
            } catch (e) {}
        }
        
        let realizedProfit = 0;
        const stats = stock.transactionStats || {};
        if (stats['賣出'] && stats['賣出'].transactions) {
            let remainingQuantity = 0;
            let remainingCost = 0;
            const allTransactions = [];
            if (stats['買進'] && stats['買進'].transactions) {
                allTransactions.push(...stats['買進'].transactions);
            }
            if (stats['股息再投資'] && stats['股息再投資'].transactions) {
                allTransactions.push(...stats['股息再投資'].transactions);
            }
            if (stats['賣出'] && stats['賣出'].transactions) {
                allTransactions.push(...stats['賣出'].transactions);
            }
            
            allTransactions.sort((a, b) => {
                const dateA = a.date ? new Date(a.date.replace(/\//g, '-')) : new Date(0);
                const dateB = b.date ? new Date(b.date.replace(/\//g, '-')) : new Date(0);
                return dateA - dateB;
            });
            
            allTransactions.forEach(trans => {
                if (trans.type === '買進' || trans.type === '股息再投資') {
                    const qty = parseFloat(trans.quantity) || 0;
                    const cost = parseFloat(trans.cost) || 0;
                    remainingQuantity += qty;
                    remainingCost += cost;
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
        
        const unrealizedProfit = totalQuantity > 0 && currentPrice > 0 ? profit : 0;
        
        return {
            code: stock.code,
            name: stock.name,
            buyPrice: avgBuyPrice,
            quantity: totalQuantity,
            cost: totalCost,
            historicalCost: historicalTotalCost,
            historicalQuantity: historicalTotalQuantity,
            currentPrice: currentPrice,
            currentValue: currentValue,
            profit: profit,
            roi: roi,
            holdingDays: holdingDays,
            hasCurrentPrice: !!currentPrices[code],
            transactionStats: stock.transactionStats,
            isSoldOut: totalQuantity <= 0,
            realizedProfit: realizedProfit,
            unrealizedProfit: unrealizedProfit
        };
    }).filter(s => s !== null);

    console.log(`[updatePricesAndCalculate] 計算完成，共 ${stockDetails.length} 支股票`);
    stockDetails.slice(0, 5).forEach(s => {
        console.log(`  ${s.code}: 價格=${s.currentPrice.toFixed(2)}, 市值=${s.currentValue.toFixed(2)}`);
    });

    if (!depositRecords || depositRecords.length === 0) {
        console.warn('⚠️ updatePricesAndCalculate: depositRecords 為空或未定義');
    }
    
    let totalWireDeposits = 0;
    if (depositRecords && depositRecords.length > 0) {
        depositRecords.forEach(deposit => {
            const desc = (deposit.description || '').toUpperCase();
            const source = (deposit.source || '').toUpperCase();
            if (desc.includes('WIRE FUNDS RECEIVED') || source.includes('電匯') || desc.includes('WIRE FUNDS')) {
                totalWireDeposits += parseFloat(deposit.amount) || 0;
            }
        });
    }
    
    let totalWithdrawals = 0;
    if (withdrawalRecords && withdrawalRecords.length > 0) {
        withdrawalRecords.forEach(withdrawal => {
            totalWithdrawals += parseFloat(withdrawal.amount) || 0;
        });
    }
    
    const totalPrincipalForUpdate = parseFloat(totalWireDeposits) - parseFloat(totalWithdrawals);
    
    let totalInvestedCost = 0;
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        if (stock.totalQuantity > 0) {
            const cost = parseFloat(stock.totalCost) || 0;
            totalInvestedCost += cost;
        }
    });
    
    let totalCurrentValue = 0;
    stockDetails.forEach(s => {
        const value = parseFloat(s.currentValue) || 0;
        totalCurrentValue += value;
    });
    
    let totalBuyCost = 0;
    let totalDividendReinvestCost = 0;
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        if (stock.transactionStats) {
            if (stock.transactionStats['買進']) {
                totalBuyCost += parseFloat(stock.transactionStats['買進'].totalCost) || 0;
            }
            if (stock.transactionStats['股息再投資']) {
                totalDividendReinvestCost += parseFloat(stock.transactionStats['股息再投資'].totalCost) || 0;
            }
        }
    });
    
    let totalSellAmount = 0;
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        if (stock.transactionStats && stock.transactionStats['賣出'] && stock.transactionStats['賣出'].transactions) {
            stock.transactionStats['賣出'].transactions.forEach(trans => {
                const sellAmount = parseFloat(trans.amount) || (parseFloat(trans.price) || 0) * (parseFloat(trans.quantity) || 0);
                totalSellAmount += sellAmount;
            });
        }
    });
    
    let totalDividendIncome = 0;
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        if (stock.transactionStats && stock.transactionStats['股息']) {
            const dividendAmount = parseFloat(stock.transactionStats['股息'].totalAmount) || 0;
            if (dividendAmount > 0) {
                let actualDividendIncome = 0;
                if (code === 'BTI' || code === 'NGG') {
                    actualDividendIncome = dividendAmount;
                    totalDividendIncome += dividendAmount;
                } else {
                    actualDividendIncome = dividendAmount * 0.7;
                    totalDividendIncome += actualDividendIncome;
                }
            }
        }
    });
    
    let totalInterestIncome = 0;
    let totalOtherIncome = 0;
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        if (stock.transactionStats && stock.transactionStats['其他'] && stock.transactionStats['其他'].transactions) {
            stock.transactionStats['其他'].transactions.forEach(trans => {
                const amountVal = parseFloat(trans.amount) || 0;
                if (amountVal > 0) {
                    const description = (trans.description || '').toUpperCase();
                    const transactionType = (trans.type || '').toUpperCase();
                    const isInterest = (
                        transactionType === '利息收入' ||
                        transactionType === 'INTEREST' ||
                        description.includes('INTEREST ON CREDIT') ||
                        description.includes('FULLYPAID LENDING REBATE') ||
                        description.includes('REBATE') ||
                        description.includes('利息')
                    );
                    
                    if (isInterest) {
                        totalInterestIncome += amountVal;
                    } else {
                        totalOtherIncome += amountVal;
                    }
                }
            });
        }
    });
    
    let totalOptionProfit = 0;
    Object.keys(stockHoldings).forEach(code => {
        const stock = stockHoldings[code];
        if (stock.transactionStats && stock.transactionStats['選擇權'] && stock.transactionStats['選擇權'].transactions) {
            let optionBuyTotalAmount = 0;
            let optionSellTotalAmount = 0;
            
            stock.transactionStats['選擇權'].transactions.forEach(trans => {
                if (trans.action === '買入') {
                    optionBuyTotalAmount += parseFloat(trans.amount) || 0;
                } else if (trans.action === '賣出') {
                    optionSellTotalAmount += parseFloat(trans.amount) || 0;
                }
            });
            
            const optionProfit = optionSellTotalAmount - Math.abs(optionBuyTotalAmount);
            totalOptionProfit += optionProfit;
        }
    });
    
    const totalPrincipalForCash = totalWireDeposits - totalWithdrawals;
    const totalDepositsForCashBalance = totalPrincipalForCash;
    const cashBalance = totalDepositsForCashBalance - totalBuyCost - totalDividendReinvestCost + totalSellAmount + totalDividendIncome + totalOtherIncome - totalWithdrawals;
    const totalAccountValue = totalCurrentValue + cashBalance;
    const totalProfit = totalAccountValue - totalPrincipalForCash;
    const totalROI = totalPrincipalForCash > 0 ? ((totalProfit / totalPrincipalForCash) * 100) : 0;
    
    let totalWeightedDays = 0;
    let totalWeight = 0;
    stockDetails.forEach(s => {
        const cost = parseFloat(s.cost) || 0;
        const holdingDays = parseFloat(s.holdingDays) || 0;
        if (cost > 0 && holdingDays > 0) {
            totalWeightedDays += holdingDays * cost;
            totalWeight += cost;
        }
    });
    const avgHoldingDays = totalWeight > 0 ? totalWeightedDays / totalWeight : 0;
    let annualizedROI = totalROI;
    if (avgHoldingDays > 0 && avgHoldingDays < 36500) {
        try {
            const years = avgHoldingDays / 365;
            if (years > 0) {
                annualizedROI = (Math.pow(1 + totalROI / 100, 1 / years) - 1) * 100;
            }
        } catch (e) {
            console.error('計算年化報酬率時發生錯誤:', e);
            annualizedROI = totalROI;
        }
    }
    
    displayResults({
        totalPrincipal: parseFloat(totalPrincipalForCash) || 0,
        totalCurrentValue: parseFloat(totalAccountValue) || 0,
        totalProfit: parseFloat(totalProfit) || 0,
        totalROI: parseFloat(totalROI) || 0,
        annualizedROI: parseFloat(annualizedROI) || 0,
        stockDetails,
        totalOptionProfit: parseFloat(totalOptionProfit) || 0,
        totalDividendIncome: parseFloat(totalDividendIncome) || 0,
        totalInterestIncome: parseFloat(totalInterestIncome) || 0,
        totalOtherIncome: parseFloat(totalOtherIncome) || 0
    });
}

// 綁定事件
document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'fetchPrices') {
        fetchAllPrices();
    }
});

document.addEventListener('click', function(e) {
    if (e.target && e.target.id === 'updatePrices') {
        updatePricesAndCalculate();
    }
});

