let properties = JSON.parse(localStorage.getItem('gp_properties')) || [];
let cashbook = JSON.parse(localStorage.getItem('gp_cashbook')) || [];
let receiptCounter = parseInt(localStorage.getItem('gp_rec_no')) || 101;

// લોગિન ચેક કરવું (ડિફોલ્ટ પાસવર્ડ: 1234)
function checkLogin() {
    const role = document.getElementById('loginRole').value;
    const pass = document.getElementById('loginPass').value;

    if (pass === '1234') {
        sessionStorage.setItem('gp_logged_in', role);
        initApp(role);
    } else {
        alert("ખોટો પાસવર્ડ! કૃપા કરીને '1234' દાખલ કરો.");
    }
}

function initApp(role) {
    document.getElementById('loginScreen').style.display = 'none';
    document.getElementById('mainApp').style.display = 'block';
    document.getElementById('currentUserRole').innerText = role === 'talati' ? 'તલાટી કમ મંત્રી' : 'સરપંચ શ્રી';

    document.getElementById('recDate').valueAsDate = new Date();
    document.getElementById('cbDate').valueAsDate = new Date();
    document.getElementById('recNo').value = 'REC-' + receiptCounter;

    renderAll();
}

function logout() {
    sessionStorage.removeItem('gp_logged_in');
    location.reload();
}

window.onload = function() {
    const savedRole = sessionStorage.getItem('gp_logged_in');
    if (savedRole) {
        initApp(savedRole);
    }
};

function showTab(tabId, btn) {
    document.querySelectorAll('.section').forEach(sec => sec.classList.remove('active'));
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    btn.classList.add('active');
}

// ૧. મિલકત ઉમેરવી (નમૂનો ૮)
function addProperty() {
    const houseNo = document.getElementById('propHouseNo').value.trim();
    const owner = document.getElementById('propOwner').value.trim();
    const arrears = parseFloat(document.getElementById('propArrears').value) || 0;
    const tax = parseFloat(document.getElementById('propTax').value) || 0;

    if (!houseNo || !owner) {
        alert("મકાન નંબર અને ખાતેદારનું નામ ફરજિયાત છે.");
        return;
    }

    if (properties.some(p => p.houseNo === houseNo)) {
        alert("આ મકાન નંબર પહેલેથી જ રજિસ્ટરમાં છે!");
        return;
    }

    properties.push({
        houseNo: houseNo,
        owner: owner,
        arrears: arrears,
        currentTax: tax,
        paidAmount: 0
    });

    localStorage.setItem('gp_properties', JSON.stringify(properties));
    document.getElementById('propHouseNo').value = '';
    document.getElementById('propOwner').value = '';
    document.getElementById('propArrears').value = '0';
    document.getElementById('propTax').value = '';

    renderAll();
    alert("મિલકત સફળતાપૂર્વક ઉમેરાઈ ગઈ છે!");
}

// મકાન નંબર લખતા બાકી વેરો ઓટો-ફિલ થવો
function autoFillOwner() {
    const hNo = document.getElementById('houseNo').value.trim();
    const found = properties.find(p => p.houseNo === hNo);
    if (found) {
        document.getElementById('ownerName').value = found.owner;
        document.getElementById('arrears').value = found.arrears;
        document.getElementById('houseTax').value = found.currentTax;
    }
}

// ૨. વેરાની પાવતી અને બાકી વેરામાંથી બાદબાકી
function generateReceipt() {
    const recNo = document.getElementById('recNo').value;
    const date = document.getElementById('recDate').value;
    const houseNo = document.getElementById('houseNo').value.trim();
    const name = document.getElementById('ownerName').value.trim();

    const arrearsPaid = parseFloat(document.getElementById('arrears').value) || 0;
    const houseTaxPaid = parseFloat(document.getElementById('houseTax').value) || 0;
    const waterTaxPaid = parseFloat(document.getElementById('waterTax').value) || 0;
    const lightTaxPaid = parseFloat(document.getElementById('lightTax').value) || 0;

    const total = arrearsPaid + houseTaxPaid + waterTaxPaid + lightTaxPaid;

    if (!name || total <= 0) {
        alert("ખાતેદારનું નામ અને વેરાની રકમ લખો.");
        return;
    }

    // મિલકત રજિસ્ટરમાંથી ભરેલો વેરો ઓછો કરવો
    const propIndex = properties.findIndex(p => p.houseNo === houseNo);
    if (propIndex !== -1) {
        properties[propIndex].paidAmount += (arrearsPaid + houseTaxPaid);
        properties[propIndex].arrears = Math.max(0, properties[propIndex].arrears - arrearsPaid);
        properties[propIndex].currentTax = Math.max(0, properties[propIndex].currentTax - houseTaxPaid);
        localStorage.setItem('gp_properties', JSON.stringify(properties));
    }

    // પ્રિવ્યુ બતાવવું
    document.getElementById('pRecNo').innerText = recNo;
    document.getElementById('pDate').innerText = date;
    document.getElementById('pHouse').innerText = houseNo || '-';
    document.getElementById('pName').innerText = name;
    document.getElementById('pArrears').innerText = arrearsPaid;
    document.getElementById('pHouseTax').innerText = houseTaxPaid;
    document.getElementById('pWaterTax').innerText = waterTaxPaid;
    document.getElementById('pLightTax').innerText = lightTaxPaid;
    document.getElementById('pTotal').innerText = '₹ ' + total;
    document.getElementById('receiptPreview').style.display = 'block';

    // રોજમેળમાં આવક ઉમેરવી
    cashbook.unshift({
        date: date,
        desc: `વેરા વસૂલાત (${name} - પાવતી: ${recNo})`,
        head: 'સ્વભંડોળ',
        type: 'Income',
        amount: total
    });
    localStorage.setItem('gp_cashbook', JSON.stringify(cashbook));

    receiptCounter++;
    localStorage.setItem('gp_rec_no', receiptCounter);
    document.getElementById('recNo').value = 'REC-' + receiptCounter;

    renderAll();
}

// ૩. રોજમેળ એન્ટ્રી
function addCashbookEntry() {
    const date = document.getElementById('cbDate').value;
    const type = document.getElementById('cbType').value;
    const head = document.getElementById('cbHead').value;
    const amount = parseFloat(document.getElementById('cbAmount').value) || 0;
    const desc = document.getElementById('cbDesc').value.trim();

    if (!desc || amount <= 0) {
        alert("વિગત અને રકમ લખો.");
        return;
    }

    cashbook.unshift({ date, desc, head, type, amount });
    localStorage.setItem('gp_cashbook', JSON.stringify(cashbook));

    document.getElementById('cbAmount').value = '';
    document.getElementById('cbDesc').value = '';
    renderAll();
    alert("રોજમેળમાં એન્ટ્રી થઈ ગઈ છે!");
}

// બધા ટેબલ અને ડેશબોર્ડ અપડેટ કરવા
function renderAll() {
    const propTbody = document.getElementById('propertyTable');
    const demandTbody = document.getElementById('demandTable');
    propTbody.innerHTML = '';
    demandTbody.innerHTML = '';

    let totalPending = 0;

    properties.forEach(p => {
        const pending = p.arrears + p.currentTax;
        const originalTotal = pending + p.paidAmount;
        totalPending += pending;

        // નમૂનો ૮ ટેબલ
        propTbody.innerHTML += `<tr>
            <td>${p.houseNo}</td>
            <td>${p.owner}</td>
            <td>₹ ${p.arrears}</td>
            <td>₹ ${p.currentTax}</td>
            <td><strong>₹ ${pending}</strong></td>
        </tr>`;

        // નમૂનો ૯ (બાકી વેરાની યાદી) ટેબલ
        const statusBadge = pending === 0 
            ? `<span class="badge-paid">ભરાઈ ગયેલ</span>` 
            : `<span class="badge-due">બાકી છે</span>`;

        demandTbody.innerHTML += `<tr>
            <td>${p.houseNo}</td>
            <td>${p.owner}</td>
            <td>₹ ${originalTotal}</td>
            <td>₹ ${p.paidAmount}</td>
            <td><strong>₹ ${pending}</strong></td>
            <td>${statusBadge}</td>
        </tr>`;
    });

    // રોજમેળ ટેબલ
    const cbTbody = document.getElementById('cashbookTable');
    cbTbody.innerHTML = '';
    let income = 0, expense = 0;

    cashbook.forEach(item => {
        if (item.type === 'Income') income += item.amount;
        else expense += item.amount;

        cbTbody.innerHTML += `<tr>
            <td>${item.date}</td>
            <td>${item.desc}</td>
            <td>${item.head}</td>
            <td>${item.type === 'Income' ? '₹ ' + item.amount : '-'}</td>
            <td>${item.type === 'Expense' ? '₹ ' + item.amount : '-'}</td>
        </tr>`;
    });

    // ડેશબોર્ડ કાર્ડ્સ
    document.getElementById('dashProps').innerText = properties.length;
    document.getElementById('dashPendingTax').innerText = '₹ ' + totalPending;
    document.getElementById('dashIncome').innerText = '₹ ' + income;
    document.getElementById('dashExpense').innerText = '₹ ' + expense;
    document.getElementById('dashBalance').innerText = '₹ ' + (income - expense);
}

// રોજમેળ Excel ડાઉનલોડ
function exportToCSV() {
    if (cashbook.length === 0) return alert("કોઈ ડેટા નથી.");
    let csv = "\uFEFFતારીખ,વિગત,ખાતું,પ્રકાર,રકમ\n";
    cashbook.forEach(r => {
        csv += `"${r.date}","${r.desc}","${r.head}","${r.type === 'Income' ? 'આવક' : 'ખર્ચ'}",${r.amount}\n`;
    });
    downloadFile(csv, "Gram_Panchayat_Rojmel.csv");
}

// બાકી વેરાની યાદી Excel ડાઉનલોડ
function exportDemandCSV() {
    if (properties.length === 0) return alert("કોઈ ડેટા નથી.");
    let csv = "\uFEFFમકાન નંબર,ખાતેદારનું નામ,પાછલો બાકી,ચાલુ વેરો,કુલ બાકી વેરો\n";
    properties.forEach(p => {
        csv += `"${p.houseNo}","${p.owner}",${p.arrears},${p.currentTax},${p.arrears + p.currentTax}\n`;
    });
    downloadFile(csv, "Baki_Vera_Yadi_Namuno_9.csv");
}

function downloadFile(csvContent, fileName) {
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = fileName;
    link.click();
}

function clearAllData() {
    if (confirm("શું તમે ખરેખર બધો ડેટા ડિલીટ કરવા માંગો છો?")) {
        localStorage.clear();
        location.reload();
    }
}
