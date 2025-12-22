// 計算 example.csv 的預期結果
const fs = require('fs');
const path = require('path');

// 讀取 CSV 檔案
const csvContent = fs.readFileSync(path.join(__dirname, 'example.csv'), 'utf-8');
const lines = csvContent.split('\n').filter(line => line.trim() !== '');

// 解析 CSV
const headers = lines[0].split(',');
const data = [];

for (let i = 1; i < lines.length; i++) {
    const values = parseCSVLine(lines[i]);
    const row = {};
    headers.forEach((header, index) => {
        row[header.trim()] = (values[index] || '').trim();
    });
    data.push(row);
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

// 計算各項指標
let totalWireDeposits = 0;
let totalWithdrawals = 0;
let totalBuyCost = 0;
let totalSellAmount = 0;
let totalDividendIncome = 0;
let totalInterestIncome = 0;
let totalDividendReinvestCost = 0;
let totalOptionBuyCost = 0;
let totalOptionSellAmount = 0;

const stockHoldings = {};

data.forEach(row => {
    const symbol = (row.Symbol || '').trim();
    const action = (row.Action || '').trim();
    const description = (row.Description || '').toUpperCase();
    const amount = parseFloat(row.Amount || 0);
    const quantity = parseFloat(row.Quantity || 0);
    const price = parseFloat(row.Price || 0);
    
    // 電匯存款
    if (description.includes('WIRE FUNDS RECEIVED') && amount > 0) {
        totalWireDeposits += amount;
    }
    
    // 提領出金（需要根據實際格式判斷）
    // 目前 example.csv 中沒有提領出金
    
    // 買進交易（BUY）
    if (action === 'BUY' && symbol && symbol.trim() !== '') {
        totalBuyCost += Math.abs(amount);
        
        if (!stockHoldings[symbol]) {
            stockHoldings[symbol] = { buyQuantity: 0, buyCost: 0, sellQuantity: 0, sellAmount: 0 };
        }
        stockHoldings[symbol].buyQuantity += quantity;
        stockHoldings[symbol].buyCost += Math.abs(amount);
    }
    
    // 賣出交易（SELL）
    if (action === 'SELL' && symbol && symbol.trim() !== '') {
        totalSellAmount += amount;
        
        if (!stockHoldings[symbol]) {
            stockHoldings[symbol] = { buyQuantity: 0, buyCost: 0, sellQuantity: 0, sellAmount: 0 };
        }
        stockHoldings[symbol].sellQuantity += Math.abs(quantity);
        stockHoldings[symbol].sellAmount += amount;
    }
    
    // 股息收入（Dividend）
    if (action === 'Dividend' && amount > 0) {
        // 判斷是否需要扣稅（非 BTI 和 NGG 需要扣 30%）
        const isTaxFree = symbol === 'BTI' || symbol === 'NGG';
        const netAmount = isTaxFree ? amount : amount * 0.7;
        totalDividendIncome += netAmount;
    }
    
    // 股息再投資（REIN）
    if (action === 'Other' && description.includes('REIN') && amount < 0) {
        totalDividendReinvestCost += Math.abs(amount);
        
        if (symbol && symbol.trim() !== '') {
            if (!stockHoldings[symbol]) {
                stockHoldings[symbol] = { buyQuantity: 0, buyCost: 0, sellQuantity: 0, sellAmount: 0, reinQuantity: 0, reinCost: 0 };
            }
            stockHoldings[symbol].reinQuantity = (stockHoldings[symbol].reinQuantity || 0) + quantity;
            stockHoldings[symbol].reinCost = (stockHoldings[symbol].reinCost || 0) + Math.abs(amount);
        }
    }
    
    // 利息收入（Interest）
    if (action === 'Interest' && amount > 0) {
        totalInterestIncome += amount;
    }
    
    // 選擇權交易
    if (description.includes('CALL') || description.includes('PUT')) {
        if (action === 'BUY') {
            totalOptionBuyCost += Math.abs(amount);
        } else if (action === 'SELL') {
            totalOptionSellAmount += amount;
        }
    }
});

// 計算總本金
const totalPrincipal = totalWireDeposits - totalWithdrawals;

// 計算選擇權收益
const totalOptionProfit = totalOptionSellAmount - totalOptionBuyCost;

// 計算各股票最終持股
Object.keys(stockHoldings).forEach(symbol => {
    const stock = stockHoldings[symbol];
    stock.finalQuantity = (stock.buyQuantity || 0) + (stock.reinQuantity || 0) - (stock.sellQuantity || 0);
});

console.log('=== Example.csv 預期結果 ===\n');
console.log('1. 電匯存款總額:', totalWireDeposits.toFixed(2));
console.log('2. 總提領出金:', totalWithdrawals.toFixed(2));
console.log('3. 總本金 (= 電匯存款 - 提領出金):', totalPrincipal.toFixed(2));
console.log('\n4. 總買進成本 (BUY):', totalBuyCost.toFixed(2));
console.log('5. 總股息再投資成本 (REIN):', totalDividendReinvestCost.toFixed(2));
console.log('6. 總賣出金額 (SELL):', totalSellAmount.toFixed(2));
console.log('7. 總股息收入 (稅後):', totalDividendIncome.toFixed(2));
console.log('8. 總利息收入:', totalInterestIncome.toFixed(2));
console.log('\n9. 選擇權買進成本:', totalOptionBuyCost.toFixed(2));
console.log('10. 選擇權賣出金額:', totalOptionSellAmount.toFixed(2));
console.log('11. 選擇權總收益:', totalOptionProfit.toFixed(2));

console.log('\n=== 各股票持股統計 ===');
Object.keys(stockHoldings).sort().forEach(symbol => {
    const stock = stockHoldings[symbol];
    console.log(`${symbol}:`);
    console.log(`  買進: ${(stock.buyQuantity || 0).toFixed(4)} 股, 成本: $${(stock.buyCost || 0).toFixed(2)}`);
    if (stock.reinQuantity) {
        console.log(`  股息再投資: ${stock.reinQuantity.toFixed(4)} 股, 成本: $${(stock.reinCost || 0).toFixed(2)}`);
    }
    if (stock.sellQuantity) {
        console.log(`  賣出: ${stock.sellQuantity.toFixed(4)} 股, 金額: $${(stock.sellAmount || 0).toFixed(2)}`);
    }
    console.log(`  最終持股: ${stock.finalQuantity.toFixed(4)} 股`);
    console.log('');
});

