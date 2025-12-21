/**
 * 選擇權區塊（Options 模組）
 * Options module
 *
 * 主要職責 Main responsibilities:
 * - 統一計算單檔股票的選擇權損益與統計（買入 / 賣出 / 權利金）
 * - 產生選擇權交易時間軸所需的資料結構（option-buy / option-sell）
 * - 產生「選擇權統計」摘要區塊的 HTML（買進/賣出選擇權＋選擇權總收益）
 *
 * 主要函式 Key functions:
 * - calculateOptionStats(optionStats): 回傳買入/賣出張數、成本、權利金與總收益
 * - buildOptionTimelineEntries(optionStats): 產生時間軸用的選擇權交易條目（含 icon / 類型文字）
 * - buildOptionSummaryHtml(optionStats): 產生選擇權統計摘要區塊的 HTML 片段
 */

// 計算單一股票的選擇權統計資料（買入 / 賣出 / 總收益）
function calculateOptionStats(optionStats) {
    if (!optionStats || !optionStats.transactions || optionStats.transactions.length === 0) {
        return {
            buyCount: 0,
            buyQuantity: 0,
            buyCost: 0,
            buyAmount: 0,
            sellCount: 0,
            sellQuantity: 0,
            sellCost: 0,
            sellAmount: 0,
            totalProfit: 0
        };
    }

    let buyCount = 0;
    let buyQuantity = 0;
    let buyCost = 0;
    let buyAmount = 0;

    let sellCount = 0;
    let sellQuantity = 0;
    let sellCost = 0;
    let sellAmount = 0;

    optionStats.transactions.forEach(trans => {
        const qty = Math.abs(parseFloat(trans.quantity) || 0);
        const cost = Math.abs(parseFloat(trans.cost) || 0);
        const amount = parseFloat(trans.amount) || 0;

        if (trans.action === '買入') {
            buyCount++;
            buyQuantity += qty;
            buyCost += cost;
            buyAmount += amount;
        } else if (trans.action === '賣出') {
            sellCount++;
            sellQuantity += qty;
            sellCost += cost;
            sellAmount += amount;
        }
    });

    // 總收益 = 賣出權利金收入 - 買入權利金支出
    const totalProfit = sellAmount - Math.abs(buyAmount);

    return {
        buyCount,
        buyQuantity,
        buyCost,
        buyAmount,
        sellCount,
        sellQuantity,
        sellCost,
        sellAmount,
        totalProfit
    };
}

/**
 * 建立時間軸用的選擇權交易資料（買進 / 賣出）
 * 供 index.html 的交易 timeline 使用。
 *
 * @param {Object} optionStats - stock.transactionStats['選擇權']
 * @returns {Array<Object>} - 已加上 displayType / filterType / icon / color 的交易陣列
 */
function buildOptionTimelineEntries(optionStats) {
    if (!optionStats || !optionStats.transactions || optionStats.transactions.length === 0) {
        return [];
    }

    const entries = [];

    optionStats.transactions.forEach(trans => {
        const optionTypeName =
            trans.optionType === 'CALL'
                ? '看漲'
                : trans.optionType === 'PUT'
                ? '看跌'
                : trans.optionType || '';

        if (trans.action === '買入') {
            entries.push({
                ...trans,
                displayType: '買進選擇權',
                filterType: 'option-buy',
                typeIcon: '🟣',
                typeColor: '#6f42c1',
                optionTypeName
            });
        } else if (trans.action === '賣出') {
            entries.push({
                ...trans,
                displayType: '賣出選擇權',
                filterType: 'option-sell',
                typeIcon: '🟣',
                typeColor: '#e83e8c',
                optionTypeName
            });
        }
    });

    return entries;
}

/**
 * 產生「選擇權統計」區塊的 HTML（買進/賣出統計＋選擇權總收益）。
 * 僅在 option 分頁下使用。
 *
 * @param {Object} optionStats - stock.transactionStats['選擇權']
 * @returns {string} - HTML 片段（可直接塞進 summary 區塊）
 */
function buildOptionSummaryHtml(optionStats) {
    const stats = calculateOptionStats(optionStats);

    const hasAny =
        stats.buyCount > 0 ||
        stats.sellCount > 0 ||
        stats.buyQuantity > 0 ||
        stats.sellQuantity > 0;

    if (!hasAny) {
        return '';
    }

    const profitColor = stats.totalProfit >= 0 ? '#28a745' : '#dc3545';

    return `
        <div class="summary-item">
            <h5>買進/賣出選擇權</h5>
            <div class="value">${stats.buyCount} 筆 / ${stats.sellCount} 筆</div>
            <div style="font-size: 12px; color: #666;">
                總張數: ${stats.buyQuantity.toFixed(0)} 張 / ${stats.sellQuantity.toFixed(0)} 張
            </div>
            <div style="font-size: 12px; color: #666;">
                買進總價: $${stats.buyCost.toFixed(2)} / 賣出總價: $${stats.sellCost.toFixed(2)}
            </div>
        </div>
        <div class="summary-item">
            <h5>選擇權總收益</h5>
            <div class="value" style="color: ${profitColor};">
                ${stats.totalProfit >= 0 ? '+' : ''}$${stats.totalProfit.toFixed(2)}
            </div>
            <div style="font-size: 12px; color: #666;">
                賣出收入: $${stats.sellAmount.toFixed(2)}
            </div>
            <div style="font-size: 12px; color: #666;">
                買進支出: $${Math.abs(stats.buyAmount).toFixed(2)}
            </div>
        </div>
    `;
}

// 之後若還有更多選擇權 UI 區塊，可繼續在此擴充 helper，供其他模組呼叫。


