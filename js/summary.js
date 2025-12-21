/**
 * 總結區塊（Summary 模組）
 * Summary module
 *
 * 主要職責 Main responsibilities:
 * - 更新主要統計卡片：總本金、帳戶總資產、總收益、年化報酬率
 * - 串接股票明細 / 收益 / 年度報酬率模組，統一刷新主要區塊
 * - 計算年度現金流（股息）並產生年度現金流長條圖
 *
 * 主要函式 Key functions:
 * - displayResults(results): 接收 calculateFinance / updatePricesAndCalculate 結果並更新整體畫面
 * - calculateAndDisplayCashflow(stockDetails): 依各股股息交易計算每年股息與個股貢獻
 * - extractYear(dateStr): 從日期字串提取年份（YYYY-MM-DD / YYYY/MM/DD）
 * - renderCashflowChart(yearlyData): 產生年度現金流長條圖（每年 by stock 的股息堆疊）
 */

// 顯示主要總結結果與明細
function displayResults(results) {
    console.log(`[displayResults] 開始更新前端顯示`);
    console.log(`  總本金: ${results.totalPrincipal.toFixed(2)}`);
    console.log(`  帳戶總資產: ${results.totalCurrentValue.toFixed(2)}`);
    console.log(`  總收益: ${results.totalProfit.toFixed(2)}`);
    console.log(`  年化報酬率: ${results.annualizedROI.toFixed(2)}%`);
    console.log(`  股票明細數量: ${results.stockDetails.length}`);

    const resultsElement = document.getElementById('results');
    if (!resultsElement) {
        console.error('[displayResults] 找不到 results 元素');
        return;
    }
    resultsElement.classList.remove('hidden');

    // 更新總本金
    const totalPrincipalElement = document.getElementById('totalPrincipal');
    if (totalPrincipalElement) {
        totalPrincipalElement.textContent = formatCurrency(results.totalPrincipal);
        console.log(`[displayResults] 已更新總本金: ${formatCurrency(results.totalPrincipal)}`);
    } else {
        console.error('[displayResults] 找不到 totalPrincipal 元素');
    }

    // 顯示存款明細
    if (typeof displayDepositDetails === 'function') {
        displayDepositDetails();
    }

    // 顯示個股持股明細
    if (typeof displayStockValueDetails === 'function') {
        displayStockValueDetails(results.stockDetails);
    }

    // 顯示個股收益明細（包含選擇權收益和股息/利息收入）
    const totalOptionProfit = results.totalOptionProfit || 0;
    const totalDividendIncome = results.totalDividendIncome || 0;
    const totalInterestIncome = results.totalInterestIncome || 0;
    const totalOtherIncome = results.totalOtherIncome || 0;
    if (typeof displayStockProfitDetails === 'function') {
        displayStockProfitDetails(
            results.stockDetails,
            totalOptionProfit,
            totalDividendIncome,
            totalInterestIncome,
            totalOtherIncome
        );
    }

    // 顯示每年報酬率明細
    if (typeof displayYearlyROI === 'function') {
        displayYearlyROI(results.stockDetails, currentPrices);
    }

    const hasAllPrices = results.stockDetails.every(
        s => s.hasCurrentPrice || s.currentPrice > 0
    );

    const currentValueElement = document.getElementById('currentValue');
    const totalProfitElement = document.getElementById('totalProfit');
    const annualizedROIElement = document.getElementById('annualizedROI');

    if (hasAllPrices) {
        if (currentValueElement) {
            currentValueElement.textContent = formatCurrency(results.totalCurrentValue);
            console.log(
                `[displayResults] 已更新帳戶總資產: ${formatCurrency(
                    results.totalCurrentValue
                )}`
            );
        }
        if (totalProfitElement) {
            totalProfitElement.textContent = formatCurrency(results.totalProfit);
            console.log(
                `[displayResults] 已更新總收益: ${formatCurrency(results.totalProfit)}`
            );
        }
        if (annualizedROIElement) {
            annualizedROIElement.textContent = formatPercent(results.annualizedROI);
            console.log(
                `[displayResults] 已更新年化報酬率: ${formatPercent(
                    results.annualizedROI
                )}`
            );
        }
    } else {
        if (currentValueElement)
            currentValueElement.textContent = '請輸入當前價格';
        if (totalProfitElement)
            totalProfitElement.textContent = '請輸入當前價格';
        if (annualizedROIElement)
            annualizedROIElement.textContent = '請輸入當前價格';
    }

    // 更新卡片顏色（保持與原本邏輯一致：使用 stat-card / positive / negative 類別）
    const profitCard = document.getElementById('profitCard');
    const roiCard = document.getElementById('roiCard');
    if (profitCard) {
        profitCard.className =
            'stat-card ' + (hasAllPrices ? (results.totalProfit >= 0 ? 'positive' : 'negative') : '');
    }
    if (roiCard) {
        roiCard.className =
            'stat-card ' +
            (hasAllPrices ? (results.annualizedROI >= 0 ? 'positive' : 'negative') : '');
    }

    // 保存股票明細數據（供分頁切換與表格使用）
    if (typeof currentStockDetails !== 'undefined') {
        currentStockDetails = results.stockDetails;
    }

    // 更新股票表格
    if (typeof displayStockTable === 'function') {
        console.log(
            `[displayResults] 準備調用 displayStockTable，股票數量: ${results.stockDetails.length}`
        );
        displayStockTable(results.stockDetails, results.totalCurrentValue);
        console.log(`[displayResults] displayStockTable 調用完成`);
    }

    // 計算並顯示年度現金流
    if (typeof calculateAndDisplayCashflow === 'function') {
        calculateAndDisplayCashflow(results.stockDetails);
    }
}

// 計算年度現金流數據（僅股息）
function calculateAndDisplayCashflow(stockDetails) {
    const yearlyData = {}; // { year: { dividend: 0, dividendByStock: {} } }

    stockDetails.forEach(stock => {
        const stats = stock.transactionStats || {};
        const stockCode = stock.code;

        // 股息收入（稅後）
        if (stats['股息'] && stats['股息'].transactions) {
            stats['股息'].transactions.forEach(trans => {
                const dateStr = trans.date || '';
                const year = extractYear(dateStr);
                if (!year) return;

                if (!yearlyData[year]) {
                    yearlyData[year] = {
                        dividend: 0,
                        dividendByStock: {}
                    };
                }

                const isTaxFree = stock.code === 'BTI' || stock.code === 'NGG';
                const grossAmount = parseFloat(trans.amount) || 0;
                const netAmount = isTaxFree ? grossAmount : grossAmount * 0.7;
                yearlyData[year].dividend += netAmount;

                if (!yearlyData[year].dividendByStock[stockCode]) {
                    yearlyData[year].dividendByStock[stockCode] = 0;
                }
                yearlyData[year].dividendByStock[stockCode] += netAmount;
            });
        }
    });

    // 更新摘要
    const summaryElement = document.getElementById('cashflowSummary');
    if (summaryElement) {
        const years = Object.keys(yearlyData).sort();
        if (years.length > 0) {
            const totalDividend = years.reduce(
                (sum, year) => sum + yearlyData[year].dividend,
                0
            );
            summaryElement.textContent = `${years.length} 年 | 總股息: ${formatCurrency(
                totalDividend
            )}`;
        } else {
            summaryElement.textContent = '暫無數據';
        }
    }

    renderCashflowChart(yearlyData);
}

// 從日期字串提取年份
function extractYear(dateStr) {
    if (!dateStr) return null;
    const match = dateStr.match(/^(\d{4})[\/\-]/);
    return match ? match[1] : null;
}

// 渲染年度現金流堆疊條圖
function renderCashflowChart(yearlyData) {
    const chartElement = document.getElementById('cashflowChart');
    if (!chartElement) return;

    const years = Object.keys(yearlyData).sort();
    if (years.length === 0) {
        chartElement.innerHTML =
            '<p style="color: rgba(255,255,255,0.7); text-align: center; padding: 20px;">暫無現金流數據</p>';
        return;
    }

    const maxValue = Math.max(
        ...years.map(year => Math.max(0, yearlyData[year].dividend))
    );

    let html = '<div class="cashflow-chart">';

    years.forEach(year => {
        const data = yearlyData[year];
        const dividend = Math.max(0, data.dividend);

        const greenColors = ['#28a745', '#48c774', '#6ed89e', '#8ee5b8', '#aef2d2'];

        let dividendSegments = '';
        if (dividend > 0 && data.dividendByStock) {
            const dividendStocks = Object.entries(data.dividendByStock)
                .filter(([code, amount]) => amount > 0)
                .sort((a, b) => b[1] - a[1]);

            dividendStocks.forEach(([code, amount], index) => {
                const stockPercent = (amount / dividend) * 100;

                let segmentText = '';
                let fontSize = '11px';

                if (stockPercent >= 20) {
                    segmentText = `${code} ${stockPercent.toFixed(1)}%`;
                    fontSize = '12px';
                } else if (stockPercent >= 10) {
                    segmentText = `${code} ${stockPercent.toFixed(0)}%`;
                } else if (stockPercent >= 5) {
                    segmentText = `${code}`;
                } else {
                    segmentText = '';
                }

                const bgColor =
                    greenColors[index % greenColors.length] || greenColors[0];

                dividendSegments += `
                    <div class="cashflow-segment"
                        style="
                            flex: ${amount};
                            background: ${bgColor};
                            border-right: 2px solid rgba(0,0,0,0.4);
                            font-size: ${fontSize};
                        "
                        title="${code} 股息貢獻: ${formatCurrency(
                            amount
                        )} (${stockPercent.toFixed(2)}%)">
                        <span class="segment-label">${segmentText}</span>
                    </div>
                `;
            });
        }

        const barHeight =
            maxValue > 0 ? (dividend / maxValue) * 100 : 0;

        html += `
            <div class="cashflow-bar-wrapper">
                <div class="cashflow-year-label">
                    <span>${year}</span>
                    <span class="cashflow-total">總股息: ${formatCurrency(
                        dividend
                    )}</span>
                </div>
                <div class="cashflow-bar-container">
                    <div class="cashflow-bar" style="height: ${barHeight}%; width: 100%; display: flex;">
                        ${dividendSegments}
                    </div>
                </div>
            </div>
        `;
    });

    html += '</div>';
    chartElement.innerHTML = html;
}


