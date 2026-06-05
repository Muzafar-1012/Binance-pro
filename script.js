// ---------- PROFESSIONAL CRYPTO DASHBOARD JAVASCRIPT ----------
// Base assets list with initial data
const coinsData = [
    { symbol: "BTC", name: "Bitcoin", icon: "₿", basePrice: 67245, volume: 32400000000, highVol: true },
    { symbol: "ETH", name: "Ethereum", icon: "Ξ", basePrice: 3480, volume: 16800000000, highVol: true },
    { symbol: "BNB", name: "Binance Coin", icon: "B", basePrice: 585, volume: 5200000000, highVol: true },
    { symbol: "SOL", name: "Solana", icon: "S", basePrice: 152.4, volume: 3400000000, highVol: true },
    { symbol: "XRP", name: "XRP", icon: "X", basePrice: 0.62, volume: 1800000000, highVol: false },
    { symbol: "ADA", name: "Cardano", icon: "A", basePrice: 0.45, volume: 650000000, highVol: false }
];

// Global state variables
let btcHistory = [];
let currentBtcPrice = 67245;
let currentMarketCap = 2410000000000;
let currentVolumeTotal = 68200000000;
let btcDominanceVal = 51.2;
let fearGreedVal = 68;
let liveCoins = [];
let chart = null;
let intervalId = null;

// Generate initial BTC history (last 30 data points)
function initBtcHistory() {
    let price = 67245;
    let arr = [];
    for (let i = 0; i < 30; i++) {
        let variation = (Math.random() - 0.5) * 400;
        price = Math.max(30000, price + variation);
        arr.push(parseFloat(price.toFixed(2)));
    }
    return arr;
}

// Initialize live coins with random price movements
function initLiveCoins() {
    return coinsData.map(coin => {
        let changePercent = (Math.random() * 8) - 3; // -3% to +5%
        let newPrice = coin.basePrice * (1 + changePercent / 100);
        return {
            ...coin,
            price: parseFloat(newPrice.toFixed(2)),
            change: parseFloat(changePercent.toFixed(2)),
            volume: coin.volume
        };
    });
}

// Refresh market prices with realistic volatility
function refreshMarketPrices() {
    // Update each coin with volatility
    liveCoins = liveCoins.map(coin => {
        let volatility = coin.symbol === "BTC" ? 0.012 : (coin.symbol === "ETH" ? 0.018 : 0.025);
        let rawChange = (Math.random() - 0.5) * volatility * 100;
        let newChange = coin.change + (rawChange * 0.4);
        newChange = Math.min(18, Math.max(-15, newChange));
        let newPrice = coin.price * (1 + newChange / 100);
        newPrice = parseFloat(newPrice.toFixed(2));
        let newVolume = coin.volume * (1 + ((Math.random() - 0.5) * 0.08));
        return {
            ...coin,
            price: newPrice,
            change: parseFloat(newChange.toFixed(2)),
            volume: Math.floor(newVolume)
        };
    });
    
    // Update BTC specifically for chart and global stats
    const btcObj = liveCoins.find(c => c.symbol === "BTC");
    if (btcObj) {
        let newBtcPrice = btcObj.price;
        currentBtcPrice = newBtcPrice;
        // Add new point to chart history
        btcHistory.push(currentBtcPrice);
        if (btcHistory.length > 30) btcHistory.shift();
        updateChart();
        
        // Update BTC price display
        document.getElementById("currentBtcPrice").innerText = `$${currentBtcPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        let btcChange = btcObj.change;
        let btcChangeSpan = document.getElementById("btcChangeHeader");
        btcChangeSpan.innerText = `${btcChange > 0 ? '+' : ''}${btcChange}%`;
        btcChangeSpan.className = btcChange >= 0 ? "positive" : "negative";
    }
    
    // Update global market metrics
    updateGlobalMetrics();
    
    // Render the market table with new data
    renderTable();
}

// Update global metrics (market cap, volume, dominance, fear & greed)
function updateGlobalMetrics() {
    // Approximate circulating supplies for market cap calculation
    const supplies = {
        BTC: 19500000,
        ETH: 120000000,
        BNB: 153000000,
        SOL: 450000000,
        XRP: 55000000000,
        ADA: 35000000000
    };
    
    let totalMarket = liveCoins.reduce((sum, coin) => {
        let supply = supplies[coin.symbol] || 100000000;
        return sum + (coin.price * supply);
    }, 0);
    
    currentMarketCap = totalMarket > 0 ? totalMarket : 2.41e12;
    
    // Total volume
    let totalVol = liveCoins.reduce((sum, coin) => sum + coin.volume, 0);
    currentVolumeTotal = totalVol;
    
    // BTC Dominance
    const btcSupply = supplies.BTC;
    const btcPrice = liveCoins.find(c => c.symbol === "BTC")?.price || 67000;
    const btcMarketCap = btcPrice * btcSupply;
    btcDominanceVal = parseFloat((btcMarketCap / currentMarketCap * 100).toFixed(1));
    
    // Fear & Greed random walk
    fearGreedVal = Math.min(98, Math.max(12, fearGreedVal + (Math.random() > 0.6 ? 1 : -1) * (Math.random() * 2)));
    fearGreedVal = parseFloat(fearGreedVal.toFixed(0));
    
    // Update UI
    document.getElementById("totalMarketCap").innerHTML = `$${(currentMarketCap / 1e12).toFixed(2)}T`;
    document.getElementById("totalVolume").innerHTML = `$${(currentVolumeTotal / 1e9).toFixed(1)}B`;
    document.getElementById("btcDominance").innerHTML = `${btcDominanceVal}%`;
    document.getElementById("fearGreed").innerHTML = Math.floor(fearGreedVal);
    
    // Update dominance change trend (simple simulation)
    const dominanceChangeSpan = document.querySelector("#btcDominance").parentElement.querySelector(".stat-change");
    if (dominanceChangeSpan) {
        let randomChange = (Math.random() - 0.5) * 1.5;
        let changeText = randomChange >= 0 ? `+${randomChange.toFixed(1)}%` : `${randomChange.toFixed(1)}%`;
        dominanceChangeSpan.innerHTML = randomChange >= 0 ? `<i class="fas fa-arrow-up"></i> ${changeText}` : `<i class="fas fa-arrow-down"></i> ${changeText}`;
        dominanceChangeSpan.className = randomChange >= 0 ? "stat-change positive" : "stat-change negative";
    }
}

// Render cryptocurrency table with dynamic data
function renderTable() {
    const tbody = document.getElementById("tableBody");
    if (!tbody) return;
    
    tbody.innerHTML = "";
    
    liveCoins.forEach(coin => {
        const row = tbody.insertRow();
        const changeClass = coin.change >= 0 ? "positive" : "negative";
        const changeSymbol = coin.change >= 0 ? '<i class="fas fa-caret-up"></i>' : '<i class="fas fa-caret-down"></i>';
        
        // Format volume display
        let volumeDisplay;
        if (coin.volume >= 1e9) {
            volumeDisplay = (coin.volume / 1e9).toFixed(2) + "B";
        } else if (coin.volume >= 1e6) {
            volumeDisplay = (coin.volume / 1e6).toFixed(1) + "M";
        } else {
            volumeDisplay = (coin.volume / 1e3).toFixed(0) + "K";
        }
        
        // Format price with appropriate decimals
        let priceDisplay;
        if (coin.price < 1) {
            priceDisplay = `$${coin.price.toFixed(4)}`;
        } else if (coin.price < 10) {
            priceDisplay = `$${coin.price.toFixed(3)}`;
        } else {
            priceDisplay = `$${coin.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        }
        
        row.innerHTML = `
            <td><div class="coin-cell"><div class="coin-icon">${coin.icon}</div> ${coin.symbol}</div></td>
            <td class="price-live">${priceDisplay}</td>
            <td class="${changeClass}">${changeSymbol} ${Math.abs(coin.change)}%</td>
            <td style="color:#a3afbf;">$${volumeDisplay}</td>
        `;
        
        // Add blink animation for significant price changes
        if (Math.abs(coin.change) > 0.8) {
            const priceCell = row.cells[1];
            priceCell.classList.add('blink-green');
            setTimeout(() => priceCell.classList.remove('blink-green'), 400);
        }
    });
}

// Initialize and setup Chart.js
function initChart() {
    const ctx = document.getElementById('btcChart').getContext('2d');
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Array.from({ length: btcHistory.length }, (_, i) => ''),
            datasets: [{
                label: 'BTC/USDT',
                data: btcHistory,
                borderColor: '#F0B90B',
                backgroundColor: 'rgba(240, 185, 11, 0.05)',
                borderWidth: 2.5,
                pointRadius: 0,
                pointHoverRadius: 5,
                pointHoverBackgroundColor: '#F0B90B',
                tension: 0.3,
                fill: true,
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { 
                    display: false 
                },
                tooltip: { 
                    backgroundColor: '#1E232C', 
                    titleColor: '#F0B90B', 
                    bodyColor: '#EAECEF',
                    callbacks: {
                        label: function(context) {
                            return `Price: $${context.raw.toLocaleString()}`;
                        }
                    }
                }
            },
            scales: {
                y: { 
                    grid: { color: '#2B3139' }, 
                    ticks: { 
                        color: '#848E9C', 
                        callback: (val) => '$' + val.toLocaleString() 
                    } 
                },
                x: { 
                    grid: { display: false }, 
                    ticks: { display: false } 
                }
            },
            interaction: {
                intersect: false,
                mode: 'index'
            }
        }
    });
}

// Update chart with new data
function updateChart() {
    if (chart) {
        chart.data.datasets[0].data = [...btcHistory];
        chart.update();
    }
}

// Start automatic refresh every 6 seconds
function startAutoRefresh() {
    if (intervalId) clearInterval(intervalId);
    intervalId = setInterval(() => {
        refreshMarketPrices();
    }, 6000);
}

// Setup event listeners
function setupEventListeners() {
    const refreshBtn = document.getElementById("refreshPricesBtn");
    if (refreshBtn) {
        refreshBtn.addEventListener("click", () => {
            refreshMarketPrices();
            // Add click animation
            refreshBtn.style.transform = "scale(0.96)";
            setTimeout(() => { 
                refreshBtn.style.transform = ""; 
            }, 150);
        });
    }
}

// Initialize the entire dashboard
function init() {
    // Initialize data
    btcHistory = initBtcHistory();
    liveCoins = initLiveCoins();
    currentBtcPrice = btcHistory[btcHistory.length - 1];
    
    // Initialize chart
    initChart();
    
    // Set initial BTC price display
    const btcObj = liveCoins.find(c => c.symbol === "BTC");
    if (btcObj) {
        document.getElementById("currentBtcPrice").innerText = `$${btcObj.price.toLocaleString()}`;
        document.getElementById("btcChangeHeader").innerText = `${btcObj.change > 0 ? '+' : ''}${btcObj.change}%`;
    }
    
    // Render initial table
    renderTable();
    
    // Update global metrics
    updateGlobalMetrics();
    
    // Setup event listeners
    setupEventListeners();
    
    // Start auto refresh
    startAutoRefresh();
}

// Start the application when page loads
window.addEventListener('DOMContentLoaded', init);

// Cleanup interval on page unload
window.addEventListener('beforeunload', () => {
    if (intervalId) clearInterval(intervalId);
});