import './style.css';
import { showToast } from './modules/toast.js';
import { 
    labelConfig, 
    loadSavedSettings, 
    saveSettings, 
    applyPreset,
    syncSpacingInputs,
    syncMarginInputs,
    syncGapInput,
    syncFeedOffsetInput,
    setFeedMode,
    setVerticalAlign,
    openSettingsFAB,
    closeSettingsFAB,
    toggleSettingsFAB,
    toggleAccordion,
    handleFabClick,
    toggleFabSpeedDial,
    closeFabSpeedDial
} from './modules/paperSettings.js';
import { 
    updatePreview, 
    adjustQty, 
    triggerPrintSystem, 
    downloadLabelImage,
    printSingleDirectBT,
    toggleExtrasSubcard,
    updateExtrasIndicator,
    updateDynamicButtons,
    openPreviewModal,
    closePreviewModal
} from './modules/singleLabel.js';
import { 
    saveCurrentSingleLabel, 
    loadSavedLabel, 
    clearSingleLabelForm, 
    deleteSavedLabel, 
    addSavedLabelToBatch, 
    printSavedLabelDirectBT, 
    openSavedLabelsModal, 
    closeSavedLabelsModal, 
    filterSavedLabels, 
    updateSavedLabelsUI 
} from './modules/savedLabels.js';
import { 
    openAiScanModal, 
    closeAiScanModal, 
    handleAiImageUpload, 
    confirmAndApplyAiData, 
    saveAiSettings, 
    refreshAiModels,
    setupClipboardPasteListener 
} from './modules/aiScanModal.js';
import { 
    batchItems, 
    renderBatchTable, 
    addBatchRow, 
    clearBatch, 
    printBatch,
    printBatchBT,
    toggleSelectAll,
    deleteSelectedItems,
    setQtyForSelectedItems,
    setBatchSearchQuery,
    clearBatchSearch,
    setBatchFilterOnlySelected,
    removeBatchRowById
} from './modules/batchPrinting.js';
import { 
    designerState,
    loadDesignerConfig,
    saveDesignerConfig,
    syncDesignerFormFromState,
    syncDesignerStateFromForm,
    handleLogoUpload,
    removeLogo,
    renderDesignerPreview,
    printDesignerDirectBT,
    downloadDesignerLabelImage,
    triggerDesignerPrintSystem,
    adjustDesignerQty
} from './modules/designer.js';
import {
    initScaleTab,
    renderScalePreview,
    printScaleDirectBT,
    printScaleSystem
} from './modules/scaleLabel.js';
import { 
    connectBluetoothPrinter, 
    connectSerialPrinter,
    isBluetoothConnected, 
    updateBluetoothUI,
    sendRawToPrinter, 
    buildTSPLCommands,
    feedOneLabelBluetooth
} from './services/bluetooth.js';
import { 
    initFirebase, 
    loginWithGoogle, 
    logoutGoogle, 
    getCurrentUser 
} from './services/firebase.js';
import { 
    listGoogleDriveSheets, 
    loadSpreadsheetMetadata, 
    updateMappingPreview, 
    applyMappingAndImport, 
    switchSpreadsheetTab, 
    closeMappingModal 
} from './services/googleDrive.js';
import { triggerCloudSave } from './services/cloudSync.js';

window.triggerCloudSave = triggerCloudSave;

window.showToast = showToast;
window.switchTab = switchTab;
window.adjustQty = adjustQty;
window.updatePreview = updatePreview;
window.applyPreset = (w, h) => { applyPreset(w, h, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.saveSettings = () => { saveSettings(updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.syncMarginInputs = (type, val) => { syncMarginInputs(type, val, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.syncSpacingInputs = (type, val) => { syncSpacingInputs(type, val, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.syncGapInput = (val) => { syncGapInput(val, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.syncFeedOffsetInput = (val) => { syncFeedOffsetInput(val, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.setFeedMode = (mode) => { setFeedMode(mode, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.setVerticalAlign = (align) => { setVerticalAlign(align, updatePreview); renderDesignerPreview(); renderScalePreview(); };
window.printScaleDirectBT = printScaleDirectBT;
window.printScaleSystem = printScaleSystem;
window.feedOneLabelBluetooth = feedOneLabelBluetooth;
window.triggerPrintSystem = triggerPrintSystem;
window.downloadLabelImage = downloadLabelImage;
window.printSingleDirectBT = printSingleDirectBT;
window.addBatchRow = addBatchRow;
window.clearBatch = clearBatch;
window.setBatchSearchQuery = setBatchSearchQuery;
window.clearBatchSearch = clearBatchSearch;
window.setBatchFilterOnlySelected = setBatchFilterOnlySelected;
window.removeBatchRowById = removeBatchRowById;
window.printBatch = printBatch;
window.printBatchBT = printBatchBT;
window.toggleSelectAll = toggleSelectAll;
window.deleteSelectedItems = deleteSelectedItems;
window.setQtyForSelectedItems = setQtyForSelectedItems;
window.connectBluetoothPrinter = connectBluetoothPrinter;
window.connectSerialPrinter = connectSerialPrinter;
window.openHelpModal = () => {
    document.getElementById('help-modal')?.classList.remove('hidden');
    if (window.switchHelpTab) window.switchHelpTab('guide');
};
window.closeHelpModal = () => document.getElementById('help-modal')?.classList.add('hidden');
window.switchHelpTab = (tab) => {
    const guideContent = document.getElementById('help-content-guide');
    const driversContent = document.getElementById('help-content-drivers');
    const guideBtn = document.getElementById('help-tab-btn-guide');
    const driversBtn = document.getElementById('help-tab-btn-drivers');

    if (tab === 'drivers') {
        guideContent?.classList.add('hidden');
        driversContent?.classList.remove('hidden');
        guideBtn?.classList.remove('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
        guideBtn?.classList.add('bg-slate-100', 'text-slate-600', 'border-transparent');
        driversBtn?.classList.remove('bg-slate-100', 'text-slate-600', 'border-transparent');
        driversBtn?.classList.add('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
    } else {
        driversContent?.classList.add('hidden');
        guideContent?.classList.remove('hidden');
        driversBtn?.classList.remove('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
        driversBtn?.classList.add('bg-slate-100', 'text-slate-600', 'border-transparent');
        guideBtn?.classList.remove('bg-slate-100', 'text-slate-600', 'border-transparent');
        guideBtn?.classList.add('bg-indigo-50', 'text-indigo-700', 'border-indigo-200');
    }
};
window.openDriveModal = openDriveModal;
window.closeDriveModal = () => document.getElementById('drive-modal')?.classList.add('hidden');
window.updateMappingPreview = updateMappingPreview;
window.applyMappingAndImport = applyMappingAndImport;
window.switchSpreadsheetTab = switchSpreadsheetTab;
window.closeMappingModal = closeMappingModal;
window.installPWA = installPWA;
window.saveCurrentSingleLabel = saveCurrentSingleLabel;
window.loadSavedLabel = loadSavedLabel;
window.clearSingleLabelForm = clearSingleLabelForm;
window.deleteSavedLabel = deleteSavedLabel;
window.addSavedLabelToBatch = addSavedLabelToBatch;
window.printSavedLabelDirectBT = printSavedLabelDirectBT;
window.openSavedLabelsModal = openSavedLabelsModal;
window.closeSavedLabelsModal = closeSavedLabelsModal;
window.filterSavedLabels = filterSavedLabels;
window.openSettingsFAB = openSettingsFAB;
window.closeSettingsFAB = closeSettingsFAB;
window.toggleSettingsFAB = toggleSettingsFAB;
window.toggleAccordion = toggleAccordion;
window.handleFabClick = handleFabClick;
window.toggleFabSpeedDial = toggleFabSpeedDial;
window.closeFabSpeedDial = closeFabSpeedDial;
window.openAiScanModal = openAiScanModal;
window.closeAiScanModal = closeAiScanModal;
window.handleAiImageUpload = handleAiImageUpload;
window.confirmAndApplyAiData = confirmAndApplyAiData;
window.saveAiSettings = saveAiSettings;
window.refreshAiModels = refreshAiModels;
window.handleHeaderNew = function() {
    closeFabSpeedDial();
    const batchTab = document.getElementById('tab-batch');
    const designerTab = document.getElementById('tab-designer');

    if (batchTab && !batchTab.classList.contains('hidden')) {
        addBatchRow();
        showToast('Fila agregada al lote', 'info');
        setTimeout(() => {
            const inputs = document.querySelectorAll('#batch-table-body input[data-field="title"]');
            const lastInput = inputs[inputs.length - 1];
            if (lastInput) {
                lastInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                lastInput.focus();
                if (typeof lastInput.select === 'function') lastInput.select();
            }
        }, 120);
    } else if (designerTab && !designerTab.classList.contains('hidden')) {
        designerState.headerText = '';
        designerState.subHeaderText = '';
        designerState.codeValue = '';
        designerState.footerText = '';
        designerState.price = '';
        syncDesignerFormFromState();
        renderDesignerPreview();
        showToast('Plantilla limpia en blanco', 'info');
        setTimeout(() => {
            const headerInp = document.getElementById('inp-designer-header');
            if (headerInp) {
                headerInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
                headerInp.focus();
                if (typeof headerInp.select === 'function') headerInp.select();
            }
        }, 120);
    } else {
        if (window.switchTab) window.switchTab('single');
        clearSingleLabelForm();
        setTimeout(() => {
            const titleInp = document.getElementById('inp-title');
            if (titleInp) {
                titleInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
                titleInp.focus();
                if (typeof titleInp.select === 'function') titleInp.select();
            }
        }, 120);
    }
};
window.toggleExtrasSubcard = toggleExtrasSubcard;
window.updateExtrasIndicator = updateExtrasIndicator;
window.updateDynamicButtons = updateDynamicButtons;
window.openPreviewModal = openPreviewModal;
window.closePreviewModal = closePreviewModal;

// Diseñador Personalizado Window Bindings
window.handleLogoUpload = handleLogoUpload;
window.removeLogo = removeLogo;
window.saveDesignerConfig = saveDesignerConfig;
window.printDesignerDirectBT = printDesignerDirectBT;
window.downloadDesignerLabelImage = downloadDesignerLabelImage;
window.triggerDesignerPrintSystem = triggerDesignerPrintSystem;
window.adjustDesignerQty = adjustDesignerQty;
window.setDesignerLogoAlign = (align) => {
    designerState.logoAlign = align;
    saveDesignerConfig(false);
    renderDesignerPreview();
};

// PWA Install Prompt
let deferredInstallPrompt = null;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    const btn = document.getElementById('pwa-install-btn');
    if (btn) {
        btn.classList.remove('hidden');
        btn.classList.add('flex');
    }
});

window.addEventListener('appinstalled', () => {
    document.getElementById('pwa-install-btn')?.classList.add('hidden');
    showToast('¡PrintLabel Pro instalada correctamente!', 'success');
    deferredInstallPrompt = null;
});

async function installPWA() {
    if (!deferredInstallPrompt) {
        showToast('Para instalar, pulsa "Instalar" en el menú de tu navegador.', 'info');
        return;
    }
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    if (outcome === 'accepted') {
        showToast('Instalando app...', 'success');
    }
    deferredInstallPrompt = null;
}

// Navegación de pestañas
export function switchTab(tabName) {
    if (tabName === 'settings') {
        openSettingsFAB();
        return;
    }

    document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
    document.querySelectorAll('.tab-btn').forEach(el => {
        el.classList.remove('active');
    });

    const contentEl = document.getElementById(`tab-${tabName}`);
    const btnEl = document.getElementById(`tab-btn-${tabName}`);

    if (contentEl && btnEl) {
        contentEl.classList.remove('hidden');
        btnEl.classList.add('active');
        history.replaceState(null, null, `#${tabName}`);
    }

    const recentBar = document.getElementById('recent-saved-labels-bar');
    if (recentBar) {
        if (tabName === 'single') {
            updateSavedLabelsUI();
        } else {
            recentBar.classList.add('hidden');
        }
    }

    if (tabName === 'single') {
        updatePreview();
    } else if (tabName === 'designer') {
        renderDesignerPreview();
        updateDynamicButtons();
    } else if (tabName === 'scale') {
        renderScalePreview();
        updateDynamicButtons();
        setTimeout(() => document.getElementById('scale-weight-input')?.focus(), 80);
    } else {
        updateDynamicButtons();
    }
}

window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
        closeSettingsFAB();
        closePreviewModal();
        closeFabSpeedDial();
    }
});

// Modal de Google Drive
async function openDriveModal() {
    const modal = document.getElementById('drive-modal');
    const listContainer = document.getElementById('drive-files-list');
    if (!modal || !listContainer) return;

    modal.classList.remove('hidden');
    listContainer.innerHTML = `
        <div class="py-8 text-center text-slate-500 text-xs">
            <i class="fa-solid fa-spinner fa-spin text-xl text-indigo-600 mb-2"></i>
            <p>Buscando hojas de cálculo en tu Google Drive...</p>
        </div>
    `;

    const sheets = await listGoogleDriveSheets();
    if (sheets.length === 0) {
        listContainer.innerHTML = `
            <div class="py-8 text-center text-slate-500 text-xs space-y-2">
                <i class="fa-regular fa-folder-open text-2xl text-slate-400"></i>
                <p>No se encontraron hojas de cálculo o debes iniciar sesión con Google.</p>
                <button onclick="loginWithGoogle()" class="mt-2 bg-indigo-600 text-white text-xs px-3 py-1.5 rounded-lg">Iniciar Sesión</button>
            </div>
        `;
        return;
    }

    listContainer.innerHTML = sheets.map(file => `
        <div class="flex items-center justify-between p-3 border border-slate-200 rounded-xl hover:border-indigo-400 hover:bg-indigo-50/50 transition cursor-pointer" onclick="selectDriveSheet('${file.id}', '${encodeURIComponent(file.name)}')">
            <div class="flex items-center space-x-3">
                <i class="fa-solid fa-file-excel text-emerald-600 text-xl"></i>
                <div>
                    <h4 class="text-xs font-bold text-slate-800">${file.name}</h4>
                    <p class="text-[10px] text-slate-400">Modificado: ${new Date(file.modifiedTime).toLocaleDateString()}</p>
                </div>
            </div>
            <button class="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold px-2.5 py-1.5 rounded-lg">
                Seleccionar
            </button>
        </div>
    `).join('');
}

window.selectDriveSheet = async function(fileId, fileName) {
    window.closeDriveModal();
    await loadSpreadsheetMetadata(fileId, decodeURIComponent(fileName));
};

window.loginWithGoogle = async function() {
    await loginWithGoogle();
    openDriveModal();
};

// Eventos de conectividad
function setupNetworkListeners() {
    const badge = document.getElementById('offline-badge');
    function updateStatus() {
        if (navigator.onLine) {
            badge?.classList.add('hidden');
        } else {
            badge?.classList.remove('hidden');
            badge?.classList.add('inline-flex');
        }
    }
    window.addEventListener('online', () => {
        showToast('Conexión restaurada', 'success');
        updateStatus();
    });
    window.addEventListener('offline', () => {
        showToast('Modo sin conexión', 'warning');
        updateStatus();
    });
    updateStatus();
}

// Navegación con tecla Enter entre inputs para teclado físico y virtual
function setupEnterKeyNavigation() {
    const nextMap = {
        'inp-title': () => document.getElementById('inp-code'),
        'inp-code': () => {
            const subcard = document.getElementById('extras-subcard');
            const isExtrasOpen = subcard && !subcard.classList.contains('hidden');
            if (isExtrasOpen) {
                return document.getElementById('inp-price');
            }
            return document.getElementById('inp-quantity');
        },
        'inp-price': () => document.getElementById('inp-currency'),
        'inp-currency': () => document.getElementById('inp-extra'),
        'inp-extra': () => document.getElementById('inp-quantity'),
        'inp-quantity': () => null
    };

    Object.keys(nextMap).forEach(id => {
        const input = document.getElementById(id);
        if (!input) return;

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.keyCode === 13) {
                e.preventDefault();
                const getNext = nextMap[id];
                const nextEl = getNext ? getNext() : null;
                if (nextEl && nextEl.offsetParent !== null) {
                    nextEl.focus();
                    if (typeof nextEl.select === 'function') {
                        nextEl.select();
                    }
                } else {
                    input.blur();
                }
            }
        });
    });
}

// Inicialización de la aplicación
document.addEventListener('DOMContentLoaded', () => {
    initFirebase();
    loadSavedSettings(updatePreview);
    renderBatchTable();
    setupNetworkListeners();
    updateBluetoothUI();
    updateSavedLabelsUI();
    setupClipboardPasteListener();
    setupEnterKeyNavigation();

    const btProtoSelect = document.getElementById('setting-bt-protocol');
    if (btProtoSelect) {
        btProtoSelect.value = localStorage.getItem('bt_protocol') || 'escpos';
    }

    const initialTab = window.location.hash ? window.location.hash.replace('#', '') : 'single';
    if (['single', 'batch', 'designer', 'scale', 'settings'].includes(initialTab)) {
        switchTab(initialTab);
    } else {
        updatePreview();
    }

    // Inicializar Balanza
    initScaleTab();

    // Inicializar Diseñador & Logo
    loadDesignerConfig();
    syncDesignerFormFromState();
    renderDesignerPreview();

    // Listeners para campos del Diseñador Personalizado
    const designerInputs = [
        'inp-designer-header', 'inp-designer-subheader', 'inp-designer-code-value', 
        'inp-designer-code-sub', 'inp-designer-footer', 'inp-designer-price', 
        'inp-designer-currency'
    ];
    designerInputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => { syncDesignerStateFromForm(); renderDesignerPreview(); });
    });

    ['chk-designer-show-logo', 'chk-designer-invert-logo', 'chk-designer-show-divider', 'chk-designer-show-code', 'inp-designer-code-type'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', () => { syncDesignerStateFromForm(); renderDesignerPreview(); });
    });

    ['setting-designer-threshold', 'setting-designer-logo-size'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', () => { syncDesignerStateFromForm(); renderDesignerPreview(); });
    });

    // Configurar listeners de inputs en etiqueta única para refresco reactivo
    const inputs = ['inp-title', 'inp-code', 'inp-symbology', 'inp-price', 'inp-currency', 'inp-extra', 
                    'chk-show-title', 'chk-show-price', 'chk-show-extra', 'chk-bold-price'];
    inputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', updatePreview);
            el.addEventListener('change', () => {
                updatePreview();
                triggerCloudSave();
            });
        }
    });

    // Listener para cambio de protocolo Bluetooth
    const protoSelect = document.getElementById('setting-bt-protocol');
    if (protoSelect) {
        protoSelect.addEventListener('change', () => {
            triggerCloudSave();
        });
    }

    // Listeners para dimensiones de etiqueta y código
    ['setting-barcode-height', 'setting-barcode-width', 'setting-width', 'setting-height', 'setting-padding', 'setting-fontsize'].forEach(id => {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener('input', () => saveSettings(updatePreview));
            el.addEventListener('change', () => saveSettings(updatePreview));
        }
    });

    // Detectar si está en modo standalone
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
    const modeLabel = document.getElementById('display-mode-label');
    if (modeLabel) {
        modeLabel.innerText = isStandalone ? 'App Instalada (Standalone)' : 'Navegador Web';
        if (isStandalone) modeLabel.className = 'font-semibold text-indigo-600';
    }
});
