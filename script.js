// script.js

let billHistory = JSON.parse(localStorage.getItem('milkBillHistory')) || [];

function saveToHistory(record) {
    record.id = Date.now();
    billHistory.unshift(record); // Add to top
    if(billHistory.length > 50) billHistory.pop(); // Keep last 50
    localStorage.setItem('milkBillHistory', JSON.stringify(billHistory));
}

function updateHistoryUI() {
    const list = document.getElementById('historyList');
    if (!list) return;
    if (billHistory.length === 0) {
        list.innerHTML = '<p class="empty-state">No bills generated yet.</p>';
        return;
    }
    
    let html = '';
    billHistory.forEach(bill => {
        html += `
            <div class="history-item">
                <div class="history-item-header">
                    <span>${bill.date}</span>
                    <span style="color: var(--success);">₹${bill.total.toFixed(2)}</span>
                </div>
                <div class="history-item-details">
                    <span><b>Member:</b> ${bill.code} | ${bill.name}</span>
                    <span><b>Qty:</b> ${bill.qty.toFixed(2)} Ltr</span>
                    <span><b>Fat:</b> ${bill.fat.toFixed(2)}% | <b>SNF:</b> ${bill.snf.toFixed(2)}</span>
                    <span><b>Rate:</b> ₹${bill.rate.toFixed(2)}/Ltr</span>
                </div>
            </div>
        `;
    });
    list.innerHTML = html;
}

function toggleHistory() {
    const modal = document.getElementById('historyModal');
    if (modal) {
        if(modal.classList.contains('hidden')) {
            updateHistoryUI();
        }
        modal.classList.toggle('hidden');
    }
}

function clearHistory() {
    if(confirm("Are you sure you want to clear all history?")) {
        billHistory = [];
        localStorage.setItem('milkBillHistory', JSON.stringify(billHistory));
        updateHistoryUI();
    }
}

// Report functions
function toggleReport() {
    const modal = document.getElementById('reportModal');
    if (modal) {
        modal.classList.toggle('hidden');
        document.getElementById('reportOutput').classList.add('hidden');
    }
}

function generateReport() {
    const mCode = document.getElementById('reportMemberCode').value.trim().toLowerCase();
    const fromVal = document.getElementById('reportFromDate').value;
    const toVal = document.getElementById('reportToDate').value;
    
    if(!mCode) { alert("Please enter a Member Code"); return; }
    
    const fromDate = fromVal ? new Date(fromVal) : new Date("2000-01-01");
    const toDate = toVal ? new Date(toVal) : new Date();
    toDate.setHours(23, 59, 59, 999);
    
    const results = billHistory.filter(b => {
        // Handle date parsing defensively
        const dateStringRaw = b.date.split('|')[0].trim();
        const bDate = new Date(dateStringRaw);
        const codeMatches = b.code.toLowerCase() === mCode;
        return codeMatches && bDate >= fromDate && bDate <= toDate;
    });
    
    const out = document.getElementById('reportOutput');
    const printArea = document.getElementById('reportPrintArea');
    out.classList.remove('hidden');
    
    if(results.length === 0) {
        printArea.innerHTML = '<p class="empty-state">No records found for this member in the selected period.</p>';
        return;
    }
    
    // Sort oldest to newest
    results.sort((a,b) => a.id - b.id);
    
    let totalQty = 0;
    let totalAmount = 0;
    const mName = results[0].name;
    
    let html = `
        <div class="bill-header">
            <h3>CHAM DAIRY</h3>
            <p>Member Period Report</p>
        </div>
        <div class="bill-row"><span>Member:</span> <b>${results[0].code.toUpperCase()} | ${mName}</b></div>
        <div class="bill-row"><span>Period:</span> <b>${fromVal || 'Start'} to ${toVal || 'End'}</b></div>
        <hr class="dashed">
    `;
    
    results.forEach(r => {
        const dParts = r.date.split('|');
        const dStr = dParts[0].trim();
        const sStr = dParts[1] ? dParts[1].replace('Shift:', '').trim() : '';
        html += `
            <div style="font-size: 0.9rem; margin-bottom: 0.5rem; border-bottom: 1px solid #eee; padding-bottom: 0.5rem;">
                <div style="display:flex; justify-content:space-between; margin-bottom: 0.2rem;">
                    <span><b>${dStr}</b> <span style="font-size:0.8em; color:#666;">(${sStr})</span></span>
                    <span><b>₹${r.total.toFixed(2)}</b></span>
                </div>
                <div style="display:flex; justify-content:space-between; color: #555;">
                    <span>Qty: ${r.qty.toFixed(2)} L</span>
                    <span>Rate: ₹${r.rate.toFixed(2)}</span>
                </div>
            </div>
        `;
        totalQty += r.qty;
        totalAmount += r.total;
    });
    
    html += `
        <hr class="dashed">
        <div class="total-row" style="font-size: 1.2rem; margin-top: 1rem; padding-top: 1rem;">
            <span>TOTAL QTY: ${totalQty.toFixed(2)} L</span>
            <span>₹${totalAmount.toFixed(2)}</span>
        </div>
    `;
    printArea.innerHTML = html;
}

function printReport() {
    document.body.classList.add('print-mode-report');
    window.print();
    setTimeout(() => {
        document.body.classList.remove('print-mode-report');
    }, 1000);
}

// Live update function to make the UI feel reactive
function liveUpdate() {
    generateBill(false);
}

function generateBill(isManual) {
    // Get Inputs
    const code = document.getElementById('memberCode').value || "-";
    const name = document.getElementById('memberName').value || "-";
    const qtyStr = document.getElementById('milkQty').value;
    const fatStr = document.getElementById('fat').value;
    const snfStr = document.getElementById('snf').value;
    const baseRateStr = document.getElementById('baseRate').value;

    const qty = parseFloat(qtyStr);
    const fat = parseFloat(fatStr);
    const snf = parseFloat(snfStr);
    const baseRate = parseFloat(baseRateStr);

    // Show empty state if vital data is completely missing
    if (isNaN(qty) || isNaN(fat) || isNaN(baseRate)) {
        const contentDiv = document.getElementById('bill-content');
        contentDiv.innerHTML = '<p class="empty-state">Start typing to see live preview...</p>';
        return;
    }

    // Logic
    const q = isNaN(qty) ? 0 : qty;
    const f = isNaN(fat) ? 0 : fat;
    const s = isNaN(snf) ? 0 : snf;
    const br = isNaN(baseRate) ? 0 : baseRate;

    const ratePerFatUnit = br / 10.0;
    const ratePerLtr = f * ratePerFatUnit;
    const totalAmount = q * ratePerLtr;

    // Date and Time
    const now = new Date();
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    const dtString = now.toLocaleDateString('en-US', options);
    
    // Determine the shift (Morning / Evening based on 2 PM cut-off)
    const currentHour = now.getHours();
    const shiftText = currentHour < 14 ? "Morning 🌅" : "Evening 🌇";
    const finalDateTimeString = `${dtString} | Shift: ${shiftText}`;
    
    document.getElementById('bill-dt').innerText = finalDateTimeString;

    // HTML for Bill
    const html = `
        <div class="bill-row"><span>Member Info:</span> <b>${code} | ${name}</b></div>
        <hr class="dashed">
        <div class="bill-row"><span>Milk Quantity:</span> <b>${q.toFixed(2)} Ltr</b></div>
        <div class="bill-row"><span>Fat Content:</span> <b>${f.toFixed(2)} %</b></div>
        <div class="bill-row"><span>SNF Value:</span> <b>${s.toFixed(2)}</b></div>
        <div class="bill-row"><span>Rate Per Ltr:</span> <b>₹${ratePerLtr.toFixed(2)}</b></div>
        <div class="total-row">
            <span>TOTAL PAYABLE</span>
            <span>₹${totalAmount.toFixed(2)}</span>
        </div>
    `;
    
    const contentDiv = document.getElementById('bill-content');
    
    // Add subtle animation when manually generated
    if (isManual) {
        // Save to History
        saveToHistory({
            code: code,
            name: name,
            qty: q,
            fat: f,
            snf: s,
            rate: ratePerLtr,
            total: totalAmount,
            date: finalDateTimeString
        });

        contentDiv.style.opacity = '0';
        contentDiv.style.transform = 'translateY(10px)';
        setTimeout(() => {
            contentDiv.innerHTML = html;
            contentDiv.style.transition = 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)';
            contentDiv.style.opacity = '1';
            contentDiv.style.transform = 'translateY(0)';
        }, 100);
    } else {
        contentDiv.innerHTML = html;
    }
}

// Initialize with live update to show defaults
window.onload = liveUpdate;
