import { showToast } from './toast.js';
import { labelConfig } from './paperSettings.js';
import {
    isBluetoothConnected,
    connectBluetoothPrinter,
    sendRawToPrinter,
    canvasToEscPosCommands
} from '../services/bluetooth.js';

const L_CODES = [
    '0001101', '0011001', '0010011', '0111101', '0100011',
    '0110001', '0101111', '0111011', '0110111', '0001011'
];
const G_CODES = [
    '0100111', '0110011', '0011011', '0100001', '0011101',
    '0111001', '0000101', '0010001', '0001001', '0010111'
];
const R_CODES = [
    '1110010', '1100110', '1101100', '1000010', '1011100',
    '1001110', '1010000', '1000100', '1001000', '1110100'
];
const PARITY_PATTERNS = [
    'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
    'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'
];

const STORAGE_KEY = 'balanza_etiquetas_config_v1';

const DEFAULT_SCALE_STATE = {
    products: [
        {
            id: 'clavo-olor',
            name: 'CLAVO OLOR SUELTO',
            plu: '00099',
            pricePerKg: 123725.0,
            prefix: '20'
        }
    ],
    selectedId: 'clavo-olor'
};

let scaleState = loadScaleState();
let currentTicket = null;

function loadScaleState() {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return structuredClone(DEFAULT_SCALE_STATE);
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed.products) || parsed.products.length === 0) {
            return structuredClone(DEFAULT_SCALE_STATE);
        }
        return {
            products: parsed.products,
            selectedId: parsed.selectedId || parsed.products[0].id
        };
    } catch {
        return structuredClone(DEFAULT_SCALE_STATE);
    }
}

function saveScaleState() {
    const existingRaw = localStorage.getItem(STORAGE_KEY);
    let existing = {};
    try {
        if (existingRaw) existing = JSON.parse(existingRaw);
    } catch {}
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
            ...existing,
            products: scaleState.products,
            selectedId: scaleState.selectedId
        })
    );
}

function getSelectedProduct() {
    return scaleState.products.find(p => p.id === scaleState.selectedId) || scaleState.products[0];
}

function parseDecimal(str) {
    const cleaned = String(str || '').trim().replace(',', '.');
    if (!cleaned) return NaN;
    return Number(cleaned);
}

function computeEan13CheckDigit(code12) {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
        const digit = Number(code12[i]);
        sum += i % 2 === 0 ? digit : digit * 3;
    }
    return String((10 - (sum % 10)) % 10);
}

function encodeEan13Bits(code13) {
    const first = Number(code13[0]);
    const pattern = PARITY_PATTERNS[first];
    let bits = '101';
    for (let i = 1; i <= 6; i++) {
        const d = Number(code13[i]);
        bits += pattern[i - 1] === 'L' ? L_CODES[d] : G_CODES[d];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) {
        const d = Number(code13[i]);
        bits += R_CODES[d];
    }
    bits += '101';
    return bits;
}

function buildBarcode(prefix, plu, grams) {
    const pref2 = String(prefix).replace(/\D/g, '').padStart(2, '0').slice(0, 2);
    const plu5 = String(plu).replace(/\D/g, '').padStart(5, '0').slice(-5);
    const weight5 = String(grams).padStart(5, '0').slice(-5);
    const code12 = pref2 + plu5 + weight5;
    return code12 + computeEan13CheckDigit(code12);
}

function formatBarcodeText(code13) {
    return `${code13[0]} ${code13.slice(1, 7)} ${code13.slice(7, 13)}`;
}

function formatDateShort(d) {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yy = String(d.getFullYear()).slice(-2);
    return `${dd}/${mm}/${yy}`;
}

function formatMoneyAr(n) {
    return n.toLocaleString('es-AR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function renderBarcodeSvg(svgEl, code13) {
    if (!svgEl) return;
    const bits = encodeEan13Bits(code13);
    while (svgEl.firstChild) svgEl.removeChild(svgEl.firstChild);
    const ns = 'http://www.w3.org/2000/svg';
    let x = 0;
    while (x < bits.length) {
        if (bits[x] === '1') {
            let w = 1;
            while (x + w < bits.length && bits[x + w] === '1') w++;
            const rect = document.createElementNS(ns, 'rect');
            rect.setAttribute('x', String(x));
            rect.setAttribute('y', '0');
            rect.setAttribute('width', String(w));
            rect.setAttribute('height', '36');
            rect.setAttribute('fill', '#000');
            svgEl.appendChild(rect);
            x += w;
        } else {
            x++;
        }
    }
}

function populateProductSelect() {
    const sel = document.getElementById('scale-product-select');
    const delBtn = document.getElementById('scale-delete-product-btn');
    if (!sel) return;
    sel.innerHTML = '';
    for (const p of scaleState.products) {
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.textContent = `${p.name} (PLU ${p.plu})`;
        if (p.id === scaleState.selectedId) opt.selected = true;
        sel.appendChild(opt);
    }
    if (delBtn) delBtn.disabled = scaleState.products.length <= 1;
}

function loadProductToConfig() {
    const p = getSelectedProduct();
    const n = document.getElementById('scale-cfg-name');
    const plu = document.getElementById('scale-cfg-plu');
    const price = document.getElementById('scale-cfg-price');
    const pref = document.getElementById('scale-cfg-prefix');
    if (n) n.value = p.name;
    if (plu) plu.value = p.plu;
    if (price) price.value = p.pricePerKg.toFixed(2);
    if (pref) pref.value = p.prefix;
}

function setScaleError(msg) {
    const el = document.getElementById('scale-error-msg');
    if (!el) return;
    if (!msg) {
        el.classList.add('hidden');
        el.textContent = '';
    } else {
        el.classList.remove('hidden');
        el.textContent = msg;
    }
}

export function renderScalePreview() {
    const previewBox = document.getElementById('scale-ticket-preview');
    const sizeBadge = document.getElementById('scale-size-badge');
    if (previewBox) {
        previewBox.style.width = `${labelConfig.widthMm}mm`;
        previewBox.style.height = `${labelConfig.heightMm}mm`;
        previewBox.style.padding = `${labelConfig.paddingTopMm ?? 2}mm ${labelConfig.paddingMm ?? 2}mm ${labelConfig.paddingBottomMm ?? 2}mm`;
    }
    if (sizeBadge) {
        sizeBadge.textContent = `${labelConfig.widthMm} x ${labelConfig.heightMm} mm`;
    }

    const p = getSelectedProduct();
    const weightInp = document.getElementById('scale-weight-input');
    const gramsHint = document.getElementById('scale-grams-hint');
    const unitDisplay = document.getElementById('scale-unit-price-display');
    const totalDisplay = document.getElementById('scale-total-display');
    const btnBt = document.getElementById('scale-btn-print-bt');
    const btnSys = document.getElementById('scale-btn-print-sys');

    const lblName = document.getElementById('scale-lbl-name');
    const lblDate = document.getElementById('scale-lbl-date');
    const lblWeight = document.getElementById('scale-lbl-weight');
    const lblUnit = document.getElementById('scale-lbl-unit-price');
    const lblPlu = document.getElementById('scale-lbl-plu');
    const lblTotal = document.getElementById('scale-lbl-total');
    const lblBarcodeText = document.getElementById('scale-lbl-barcode-text');
    const svgEl = document.getElementById('scale-barcode-svg');

    if (unitDisplay) unitDisplay.textContent = `$/kg: $ ${formatMoneyAr(p.pricePerKg)}`;
    if (lblName) lblName.textContent = p.name;
    if (lblDate) lblDate.textContent = formatDateShort(new Date());
    if (lblUnit) lblUnit.textContent = p.pricePerKg.toFixed(2);
    if (lblPlu) lblPlu.textContent = `PLU:${p.plu.padStart(5, '0')}`;

    const rawWeight = weightInp ? weightInp.value : '';
    const weightKg = parseDecimal(rawWeight);

    if (!rawWeight.trim()) {
        setScaleError('');
        if (gramsHint) gramsHint.textContent = '0 g';
        if (totalDisplay) totalDisplay.textContent = '$ 0,00';
        if (btnBt) btnBt.disabled = true;
        if (btnSys) btnSys.disabled = true;
        currentTicket = null;
        const sampleCode = buildBarcode(p.prefix, p.plu, 105);
        if (lblWeight) lblWeight.textContent = '0.000';
        if (lblTotal) lblTotal.textContent = '0.00';
        if (lblBarcodeText) lblBarcodeText.textContent = formatBarcodeText(sampleCode);
        renderBarcodeSvg(svgEl, sampleCode);
        return;
    }

    if (Number.isNaN(weightKg) || weightKg <= 0) {
        setScaleError('Ingresá un peso válido mayor a 0 (ej: 0.105).');
        if (btnBt) btnBt.disabled = true;
        if (btnSys) btnSys.disabled = true;
        currentTicket = null;
        return;
    }

    const grams = Math.round(weightKg * 1000);
    if (grams <= 0 || grams > 99999) {
        setScaleError('El código EAN-13 soporta pesos entre 0.001 kg (1 g) y 99.999 kg.');
        if (btnBt) btnBt.disabled = true;
        if (btnSys) btnSys.disabled = true;
        currentTicket = null;
        return;
    }

    setScaleError('');
    if (btnBt) btnBt.disabled = false;
    if (btnSys) btnSys.disabled = false;
    if (gramsHint) gramsHint.textContent = `${grams} g`;

    const normalizedKg = grams / 1000;
    const total = normalizedKg * p.pricePerKg;
    const code13 = buildBarcode(p.prefix, p.plu, grams);
    const dateStr = formatDateShort(new Date());

    currentTicket = {
        name: p.name,
        plu: p.plu.padStart(5, '0'),
        dateStr,
        weightStr: normalizedKg.toFixed(3),
        unitPriceStr: p.pricePerKg.toFixed(2),
        totalStr: total.toFixed(2),
        code13,
        barcodeText: formatBarcodeText(code13)
    };

    if (totalDisplay) totalDisplay.textContent = `$ ${formatMoneyAr(total)}`;
    if (lblDate) lblDate.textContent = dateStr;
    if (lblWeight) lblWeight.textContent = currentTicket.weightStr;
    if (lblTotal) lblTotal.textContent = currentTicket.totalStr;
    if (lblBarcodeText) lblBarcodeText.textContent = currentTicket.barcodeText;
    renderBarcodeSvg(svgEl, code13);
}

function renderScaleTicketToCanvas(ticket, config) {
    let dotsWidth = Math.round(config.widthMm * 8);
    if (!config.exportFullResolution && config.widthMm <= 58 && dotsWidth > 384) {
        dotsWidth = 384;
    }
    const dotsHeight = Math.round(config.heightMm * 8);
    const padSides = Math.round((config.paddingMm ?? 2.0) * 8);
    const padTop = Math.round((config.paddingTopMm ?? config.paddingMm ?? 2.0) * 8);
    const padBottom = Math.round((config.paddingBottomMm ?? config.paddingMm ?? 2.0) * 8);
    const contentW = dotsWidth - padSides * 2;

    const canvas = document.createElement('canvas');
    canvas.width = dotsWidth;
    canvas.height = dotsHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, dotsWidth, dotsHeight);
    ctx.fillStyle = '#000000';

    ctx.font = 'bold 24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(ticket.name.toUpperCase(), dotsWidth / 2, padTop, contentW);

    const metaY = padTop + 32;
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FECHA', padSides, metaY);
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(ticket.dateStr, padSides, metaY + 15);

    ctx.textAlign = 'right';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('$/kg', dotsWidth - padSides, metaY);
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(ticket.unitPriceStr, dotsWidth - padSides, metaY + 15);

    const pesoX = dotsWidth - padSides - 110;
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('PESO (kg)', pesoX, metaY);
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText(ticket.weightStr, pesoX, metaY + 15);

    const bottomY = dotsHeight - padBottom;
    const bits = encodeEan13Bits(ticket.code13);
    const modulePx = 2;
    const barcodeW = bits.length * modulePx;
    const barcodeH = Math.max(70, Math.min(110, dotsHeight - (metaY + 75) - padBottom - 24));
    const barcodeY = bottomY - 22 - barcodeH;

    ctx.textAlign = 'left';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText(`PLU:${ticket.plu}`, padSides, barcodeY - 18);

    for (let i = 0; i < bits.length; i++) {
        if (bits[i] === '1') {
            ctx.fillRect(padSides + i * modulePx, barcodeY, modulePx, barcodeH);
        }
    }

    ctx.font = 'bold 17px monospace';
    ctx.fillText(ticket.barcodeText, padSides, barcodeY + barcodeH + 4, barcodeW + 10);

    ctx.textAlign = 'right';
    ctx.font = 'bold 15px sans-serif';
    ctx.fillText('IMPORTE ($)', dotsWidth - padSides, bottomY - 58);
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(ticket.totalStr, dotsWidth - padSides, bottomY - 38, Math.max(110, dotsWidth - padSides * 2 - barcodeW - 8));

    return canvas;
}

export async function printScaleDirectBT() {
    if (!currentTicket) return;
    if (!isBluetoothConnected()) {
        const ok = await connectBluetoothPrinter();
        if (!ok) return;
    }

    try {
        const canvas = renderScaleTicketToCanvas(currentTicket, labelConfig);
        const payload = canvasToEscPosCommands(canvas, labelConfig);
        await sendRawToPrinter(payload);
        showToast(`Etiqueta de ${currentTicket.weightStr} kg impresa`, 'success');
        const weightInp = document.getElementById('scale-weight-input');
        if (weightInp) weightInp.select();
    } catch (e) {
        console.error('Error al imprimir etiqueta de balanza:', e);
        showToast('Error al enviar etiqueta a la impresora', 'error');
    }
}

export function printScaleSystem() {
    if (!currentTicket) return;
    const printArea = document.getElementById('print-area');
    const preview = document.getElementById('scale-ticket-preview');
    if (!printArea || !preview) return;

    const clone = preview.cloneNode(true);
    clone.style.border = 'none';
    clone.classList.remove('label-preview-shadow', 'thermal-paper');
    printArea.innerHTML = '';
    printArea.appendChild(clone);
    window.print();
    const weightInp = document.getElementById('scale-weight-input');
    if (weightInp) weightInp.select();
}

export function initScaleTab() {
    populateProductSelect();
    loadProductToConfig();
    renderScalePreview();

    const sel = document.getElementById('scale-product-select');
    const weightInp = document.getElementById('scale-weight-input');
    const saveBtn = document.getElementById('scale-save-product-btn');
    const newBtn = document.getElementById('scale-new-product-btn');
    const delBtn = document.getElementById('scale-delete-product-btn');

    if (sel) {
        sel.addEventListener('change', () => {
            scaleState.selectedId = sel.value;
            saveScaleState();
            loadProductToConfig();
            renderScalePreview();
            if (weightInp) weightInp.focus();
        });
    }

    if (weightInp) {
        weightInp.addEventListener('input', renderScalePreview);
        weightInp.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                if (isBluetoothConnected()) {
                    printScaleDirectBT();
                } else {
                    printScaleSystem();
                }
            }
        });
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', () => {
            const name = (document.getElementById('scale-cfg-name')?.value || '').trim().toUpperCase();
            const plu = (document.getElementById('scale-cfg-plu')?.value || '').replace(/\D/g, '').padStart(5, '0').slice(-5);
            const price = parseDecimal(document.getElementById('scale-cfg-price')?.value);
            const prefix = (document.getElementById('scale-cfg-prefix')?.value || '').replace(/\D/g, '').padStart(2, '0').slice(0, 2);

            if (!name || Number.isNaN(price) || price <= 0) {
                showToast('Verificá el nombre y que el precio por kg sea mayor a 0', 'error');
                return;
            }

            const p = getSelectedProduct();
            p.name = name;
            p.plu = plu;
            p.pricePerKg = price;
            p.prefix = prefix;

            saveScaleState();
            populateProductSelect();
            loadProductToConfig();
            renderScalePreview();
            showToast('Producto de balanza guardado', 'success');
        });
    }

    if (newBtn) {
        newBtn.addEventListener('click', () => {
            const id = 'prod-' + Date.now();
            scaleState.products.push({
                id,
                name: 'NUEVO PRODUCTO',
                plu: '00100',
                pricePerKg: 100000.0,
                prefix: '20'
            });
            scaleState.selectedId = id;
            saveScaleState();
            populateProductSelect();
            loadProductToConfig();
            renderScalePreview();
            showToast('Nuevo producto agregado', 'info');
        });
    }

    if (delBtn) {
        delBtn.addEventListener('click', () => {
            if (scaleState.products.length <= 1) return;
            scaleState.products = scaleState.products.filter(p => p.id !== scaleState.selectedId);
            scaleState.selectedId = scaleState.products[0].id;
            saveScaleState();
            populateProductSelect();
            loadProductToConfig();
            renderScalePreview();
            showToast('Producto eliminado', 'info');
        });
    }
}
