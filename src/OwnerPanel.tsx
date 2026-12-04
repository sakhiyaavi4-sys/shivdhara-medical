// @ts-nocheck
/* eslint-disable */
import { useState, useEffect, useRef, useCallback } from "react";
import { Search, Plus, Edit2, Trash2, ShoppingCart, Package, LogOut, Eye, EyeOff, X, Check, CheckCircle, AlertCircle, User, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, Phone, Mail, MapPin, Clock, FileText, TrendingUp, Truck, CreditCard, Users, Home, Printer } from "lucide-react";
import React from 'react';
import PurchaseChallan from './PurchaseChallan';
import PurchaseChlnToBill from './PurchaseChlnToBill';
import SaleTransfer from './SaleTransfer';
import StockEntryItemwise from './StockEntryItemwise';
import StockAdjust from './StockAdjust';
import OrderProcessing from './OrderProcessing';
import PurchaseOrder from './PurchaseOrder';
import ExpiryList from './ExpiryList';
import SalesReceipt from './SalesReceipt';
import PurchasePayment from './PurchasePayment';
import CashEntry from './CashEntry';
import BankEntry from './BankEntry';
import JVEntry from './JVEntry';
import ApplicationSetupModal from './ApplicationSetupModal';
import LockBillModal from './components/supervisor/LockBillModal';
import UserwiseChangesModal from './components/supervisor/UserwiseChangesModal';
import DataUtilityModal from './components/supervisor/DataUtilityModal';
import MergeFacilityModal from './components/supervisor/MergeFacilityModal';
import StockRateDetailModal from './components/supervisor/StockRateDetailModal';
import BillNumberChangeModal from './components/supervisor/BillNumberChangeModal';
import TransferDataModal from './components/supervisor/TransferDataModal';
import TransferOtherDataModal from './components/supervisor/TransferOtherDataModal';
import ChallanProblemModal from './components/supervisor/ChallanProblemModal';
import ChangeBillsModal from './components/supervisor/ChangeBillsModal';
import SalesBillDeleteModal from './components/supervisor/SalesBillDeleteModal';
import PurchaseBillDeleteModal from './components/supervisor/PurchaseBillDeleteModal';
import MastersModule from './components/masters/MastersModule';
import { useMedicalStore, DIVISIONS, GST_RATES, MENU_RIGHTS_LIST, STATUS_STYLE, fmt, num, int, uid, today, inp, lbl, btn } from "./MedicalStoreContext";
const _useState = useState, _useEffect = useEffect, _useRef = useRef, _useCallback = useCallback;

// ═══════════════════════════════════════
// CAMERA BARCODE SCANNER COMPONENT (ZXing)
// ═══════════════════════════════════════

function CameraBarcodeScanner({ onDetected, onClose }) {
  const videoRef = _useRef(null);
  const streamRef = _useRef(null);
  const readerRef = _useRef(null);
  const [error, setError] = _useState("");
  const [scanning, setScanning] = _useState(false);
  const [detected, setDetected] = _useState(null);
  const [manualCode, setManualCode] = _useState("");

  const stopCamera = _useCallback(() => {
    // Stop ZXing reader
    if (readerRef.current) {
      try { readerRef.current.reset(); } catch (_) { }
      readerRef.current = null;
    }
    // Stop media stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
  }, []);

  _useEffect(() => {
    startScanner();
    return () => stopCamera();
  }, []);

  const startScanner = async () => {
    setError("");
    try {
      // Dynamic import so it doesn't fail if lib is missing
      const { BrowserMultiFormatReader, NotFoundException } = await import("@zxing/library");
      const codeReader = new BrowserMultiFormatReader();
      readerRef.current = codeReader;

      // Get available cameras — prefer back camera
      const devices = await codeReader.listVideoInputDevices();
      const backCam = devices.find(d => /back|rear|environment/i.test(d.label)) || devices[0];
      const deviceId = backCam?.deviceId || undefined;

      setScanning(true);

      // Start continuous decode
      codeReader.decodeFromVideoDevice(deviceId, videoRef.current, (result, err) => {
        if (result) {
          const code = result.getText();
          setDetected(code);
          stopCamera();
          setTimeout(() => {
            onDetected(code);
          }, 400);
        }
        // NotFoundException = no barcode yet in frame — normal, keep scanning
        if (err && !(err instanceof NotFoundException)) {
          console.warn("ZXing error:", err?.message);
        }
      });

      // Also capture the stream for display
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" }
        });
        streamRef.current = stream;
      } catch (_) { }

    } catch (e) {
      console.error("Scanner error:", e);
      if (e?.name === "NotAllowedError" || String(e).includes("Permission")) {
        setError("Camera permission denied. Allow camera in browser settings.\n\nOr type barcode manually below.");
      } else if (String(e).includes("Could not start")) {
        setError("Could not start camera. Close camera in other tabs.");
      } else {
        setError("Camera error: " + (e?.message || String(e)));
      }
      setScanning(false);
    }
  };

  const handleManualSubmit = () => {
    const v = manualCode.trim();
    if (!v) return;
    setManualCode("");
    stopCamera();
    onDetected(v);
  };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.93)", zIndex: 19999, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
      {/* Header */}
      <div style={{ width: "100%", maxWidth: "400px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", marginBottom: "8px" }}>
        <div style={{ color: "var(--color-text-dark)", fontWeight: "800", fontSize: "16px" }}>📷 Barcode Scan Karo</div>
        <button onClick={() => { stopCamera(); onClose(); }} style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "var(--color-text-dark)", borderRadius: "50%", width: "34px", height: "34px", cursor: "pointer", fontSize: "16px" }}>✕</button>
      </div>

      {/* Camera View */}
      <div style={{ position: "relative", width: "min(360px,92vw)", height: "260px", borderRadius: "16px", overflow: "hidden", border: `2px solid ${detected ? "#22c55e" : "rgba(255,255,255,0.3)"}`, background: "#111" }}>
        <video ref={videoRef} style={{ width: "100%", height: "100%", objectFit: "cover" }} playsInline muted autoPlay />

        {/* Scan overlay guide */}
        {scanning && !detected && (
          <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
            {/* Dim edges */}
            <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.35)" }} />
            {/* Scan window */}
            <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: "76%", height: "50%", border: "2px solid #22d3ee", borderRadius: "8px", boxShadow: "0 0 0 9999px rgba(0,0,0,0.0)" }}>
              {/* Corners */}
              {[["top", "left"], ["top", "right"], ["bottom", "left"], ["bottom", "right"]].map(([v, h], i) => (
                <div key={i} style={{
                  position: "absolute", [v]: "-2px", [h]: "-2px", width: "22px", height: "22px",
                  borderTop: v === "top" ? "3px solid #22d3ee" : "none",
                  borderBottom: v === "bottom" ? "3px solid #22d3ee" : "none",
                  borderLeft: h === "left" ? "3px solid #22d3ee" : "none",
                  borderRight: h === "right" ? "3px solid #22d3ee" : "none"
                }} />
              ))}
              {/* Animated scan line */}
              <div style={{ position: "absolute", left: 0, right: 0, height: "2px", background: "linear-gradient(90deg, transparent, #22d3ee, transparent)", animation: "scanline 1.8s ease-in-out infinite" }} />
            </div>
          </div>
        )}

        {/* Detected overlay */}
        {detected && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(34,197,94,0.88)", display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column" }}>
            <div style={{ fontSize: "44px" }}>✅</div>
            <div style={{ color: "var(--color-text-dark)", fontWeight: "800", marginTop: "8px", fontSize: "18px" }}>{detected}</div>
            <div style={{ color: "var(--color-text-dark)", fontSize: "12px", marginTop: "4px" }}>Milli gayu!</div>
          </div>
        )}

        {/* Error overlay */}
        {error && !detected && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.88)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
            <div style={{ color: "#dc2626", textAlign: "center", fontSize: "12px", lineHeight: "1.6", whiteSpace: "pre-line" }}>{error}</div>
          </div>
        )}
      </div>

      {/* Status */}
      <div style={{ color: "var(--color-text-muted)", fontSize: "12px", textAlign: "center", marginTop: "12px", maxWidth: "300px", lineHeight: "1.5" }}>
        {detected ? "Barcode detected!" : scanning ? "📦 Keep barcode steady in front of camera" : error ? "" : "Starting camera..."}
      </div>

      {/* Manual fallback */}
      {!detected && (
        <div style={{ marginTop: "14px", display: "flex", gap: "8px", width: "min(360px,92vw)" }}>
          <input
            value={manualCode}
            onChange={e => setManualCode(e.target.value)}
            placeholder="Or manually type barcode..."
            style={{ flex: 1, padding: "10px 12px", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.25)", background: "rgba(255,255,255,0.1)", color: "var(--color-text-dark)", fontSize: "14px", outline: "none" }}
            onKeyDown={e => { if (e.key === "Enter") handleManualSubmit(); }}
            autoComplete="off"
          />
          <button onClick={handleManualSubmit} style={{ padding: "10px 16px", background: "#22c55e", color: "var(--color-text-dark)", border: "none", borderRadius: "8px", cursor: "pointer", fontWeight: "700", fontSize: "13px" }}>Go</button>
        </div>
      )}

      <style>{`@keyframes scanline { 0%{top:5%} 50%{top:90%} 100%{top:5%} }`}</style>
    </div>
  );
}


const matchesDate = (dateVal, query) => {
  if (!dateVal || !query) return false;
  const qClean = query.trim().toLowerCase().replace(/[\/\.]/g, "-");
  const dStr = String(dateVal).toLowerCase();
  if (dStr.includes(qClean)) return true;
  try {
    const d = new Date(dateVal);
    if (!isNaN(d.getTime())) {
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      const m = String(d.getMonth() + 1);
      const dSingle = String(d.getDate());

      const d1 = `${yyyy}-${mm}-${dd}`;
      const d2 = `${dd}-${mm}-${yyyy}`;
      const d3 = `${dSingle}-${m}-${yyyy}`;
      const d4 = `${dd}-${mm}`;
      const d5 = `${dSingle}-${m}`;
      const dIndian = d.toLocaleDateString("en-IN").toLowerCase().replace(/[\/\.]/g, "-");

      const monthNames = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
      const shortMonths = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
      const mName = monthNames[d.getMonth()];
      const mShort = shortMonths[d.getMonth()];

      if (
        d1.includes(qClean) ||
        d2.includes(qClean) ||
        d3.includes(qClean) ||
        d4.includes(qClean) ||
        d5.includes(qClean) ||
        dIndian.includes(qClean) ||
        `${dd} ${mName} ${yyyy}`.includes(query.toLowerCase()) ||
        `${dd} ${mShort} ${yyyy}`.includes(query.toLowerCase()) ||
        `${dSingle} ${mName}`.includes(query.toLowerCase()) ||
        `${dSingle} ${mShort}`.includes(query.toLowerCase())
      ) {
        return true;
      }
    }
  } catch (_) { }
  return false;
};

export default function OwnerPanel() {
  const {
    currentUser, isOwner, activeSection, setActiveSection,
    ownerSubTab, setOwnerSubTab,
    hoveredNav, setHoveredNav, activeMenu, setActiveMenu, menuDropPos, setMenuDropPos,
    supBtnRef, supPanelCoords, setSupPanelCoords,
    items, batches, suppliers, purchaseBills, salesBills, payments, bankEntries,
    saveItems, saveBatches, saveSuppliers, savePurchaseBills, saveSalesBills, savePayments, saveBankEntries,
    showItemForm, setShowItemForm, editingItem, setEditingItem, itemForm, setItemForm,
    itemDivision, setItemDivision, itemSearch, setItemSearch, filterStock, setFilterStock,
    sortBy, setSortBy, quickStockItem, setQuickStockItem, quickQty, setQuickQty,
    showPurchaseForm, setShowPurchaseForm, purchaseForm, setPurchaseForm,
    purchaseItems, setPurchaseItems, expandedPurchase, setExpandedPurchase,
    expandedOwnerOrder, setExpandedOwnerOrder, orderFilter, setOrderFilter,
    purchaseBillSearch, setPurchaseBillSearch,
    salesBillSearch, setSalesBillSearch,
    paymentSearch, setPaymentSearch,
    reportSearch, setReportSearch,
    masterSearch, setMasterSearch,
    purchaseItemSearch, setPurchaseItemSearch, purchaseItemDropdown, setPurchaseItemDropdown,
    purchaseItemHighlight, setPurchaseItemHighlight, purchaseDropdownPos, setPurchaseDropdownPos,
    showSalesForm, setShowSalesForm, salesForm, setSalesForm, salesItems, setSalesItems,
    salesItemSearch, setSalesItemSearch, salesItemDropdown, setSalesItemDropdown,
    salesItemHighlight, setSalesItemHighlight, salesDropdownPos, setSalesDropdownPos,
    expandedSale, setExpandedSale, isReturn, setIsReturn,
    showPaymentForm, setShowPaymentForm, paymentForm, setPaymentForm,
    showSupplierForm, setShowSupplierForm, editingSupplier, setEditingSupplier, supplierForm, setSupplierForm,
    upiSettings, setUpiSettings, showUpiSetup, setShowUpiSetup,
    doctors, setDoctors, doctorForm, setDoctorForm, showDoctorForm, setShowDoctorForm, editDoctorId, setEditDoctorId,
    reportPeriod, setReportPeriod, reportSubTab, setReportSubTab,
    showShortcuts, setShowShortcuts, printHtml, setPrintHtml,
    confirmDialog, setConfirmDialog, stockReportComp, setStockReportComp, stockReportSupp, setStockReportSupp,
    showBankForm, setShowBankForm, bankForm, setBankForm,
    showUserMaster, setShowUserMaster, showGroupRights, setShowGroupRights,
    showAppSetup, setShowAppSetup, appSetupTab, setAppSetupTab, appSetupData, setAppSetupData,
    grSelectedUser, setGrSelectedUser, grUserRights, setGrUserRights,
    appUsers, setAppUsers, userGroups, setUserGroups,
    umForm, setUmForm, umEditId, setUmEditId, umShowPass, setUmShowPass,
    umSelectedUser, setUmSelectedUser, umGroupForm, setUmGroupForm,
    umSelectedGroup, setUmSelectedGroup, umGroupUserSel, setUmGroupUserSel,
    showToast, showConfirm, forceSync, save,
    openItemForm, handleSaveItem, handleDeleteItem, handleQuickStock,
    openPurchaseForm, updatePurchaseItem, addPurchaseItem, removePurchaseItem, handleSavePurchase, focusNext,
    openSalesForm, updateSalesItem, addSalesItem, removeSalesItem, handleSaveSales, handlePrintSalesBill,
    openPaymentForm, handleSavePayment,
    openSupplierForm, handleDeletePurchaseBill, handleDeleteSalesBill,
    handleDeleteSupplier, handleDeleteDoctor, handleDeleteCustomer, handleDeletePayment,
    handleDeleteBankEntry, handleDeleteKhataEntry, handleDeleteAdvanceDeposit,
    handleDeleteReminder, handleDeleteBundleOffer, handleSaveSupplier, handleSaveDoctor,
    getSalesReport, handleExportData, handleImportData, doEncryptedBackup, doRestoreData, handleLogout, handleDeleteOwnerAccount,
    showBackupPassModal, setShowBackupPassModal, backupPassInput, setBackupPassInput, backupPassError,
    backupIsFirstTime, backupConfirmInput, setBackupConfirmInput,
    showForgotBackupPass, setShowForgotBackupPass, forgotOldPass, setForgotOldPass, forgotNewPass, setForgotNewPass,
    forgotConfirmPass, setForgotConfirmPass, handleForgotBackupPass,
    showRestorePassModal, setShowRestorePassModal, restorePassInput, setRestorePassInput,
    newPassInput, setNewPassInput, showNewPassStep, setShowNewPassStep,
    showDeletePassModal, setShowDeletePassModal, deletePassInput, setDeletePassInput, deletePassError, setDeletePassError,
    isExpired, isExpiringSoon, getDivision, itemBatches, filteredItems, calcTotal,
    calcPurchaseItemAmt, calcSalesItemAmt,
    emptyItemForm, emptyPurchaseForm, emptyPurchaseItem, emptySalesForm, emptySalesItem, emptySupplierForm,
    // NEW FEATURES
    khataEntries, showKhataForm, setShowKhataForm, khataForm, setKhataForm,
    showKhataCollect, setShowKhataCollect, khataCollectAmt, setKhataCollectAmt,
    handleSaveKhata, handleCollectKhataPayment, getKhataBalance,
    advanceDeposits, showAdvanceForm, setShowAdvanceForm, advanceForm, setAdvanceForm, handleSaveAdvance, getAdvanceBalance,
    splitPayMode, setSplitPayMode, splitCash, setSplitCash, splitUpi, setSplitUpi, splitUpiTxn, setSplitUpiTxn,
    bundleOffers, showOfferForm, setShowOfferForm, offerForm, setOfferForm, editOfferId, setEditOfferId, handleSaveOffer, checkBundleOffer,
    loyaltyData, getCustomerPoints, getVIPLevel,
    billInstructions, setBillInstructions,
    dayEndHistory, showDayEnd, setShowDayEnd, physicalCash, setPhysicalCash, handleSaveDayEnd,
    expiryCalMonth, setExpiryCalMonth, expiryCalYear, setExpiryCalYear,
    getBestSellers, getDeadStock, getPatientHistory, getDueDateAlerts, getDoctorReport,
    getSupplierScore, getLiveProfitToday, getMonthlyGrowth, getAutoPurchaseDrafts,
    purchaseReturns, showPurchaseReturnForm, setShowPurchaseReturnForm,
    purchaseReturnForm, setPurchaseReturnForm, purchaseReturnItems, setPurchaseReturnItems,
    openPurchaseReturnForm, updatePurchaseReturnItem, handleSavePurchaseReturn, handleDeletePurchaseReturn,
    emptyPurchaseReturnItem, emptyPurchaseReturnForm,
    showSupplierLedger, setShowSupplierLedger, ledgerSupplierId, setLedgerSupplierId,
    getSupplierLedger,
    barcodeInput, setBarcodeInput, findItemByBarcode,
    barcodeQtyModal, setBarcodeQtyModal, barcodeQtyInput, setBarcodeQtyInput,
    barcodeNewItemModal, setBarcodeNewItemModal, barcodeNewItemForm, setBarcodeNewItemForm,
    barcodeFetching, setBarcodeFetching, barcodeFetchSource, setBarcodeFetchSource, handleBarcodeNewItemSave,
    handleBarcodeDetected, handleBarcodeQtyConfirm, getItemByBarcode,
    showLabelPrint, setShowLabelPrint, labelItem, setLabelItem, labelQty, setLabelQty,
    labelBatch, setLabelBatch, handlePrintLabel, generateLabelHTML,
    getGSTR1, getGSTR3B,
    handleWhatsAppBill, healthCards, getHealthCard,
    lockBillData, setLockBillData, saveLockBillData, isDateLocked,
    auditLogs, loadAuditLogs, logUserChange,
    purchaseChallans, savePurchaseChallans,
  } = useMedicalStore();

  // ── Camera Scanner States ──
  const [showCameraScanner, setShowCameraScanner] = useState(false);
  const [scannerTarget, setScannerTarget] = useState("purchase");

  // ── Sidebar State ──
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // ── GSTR Report Filter States (kept top-level to obey Rules of Hooks) ──
  const [gstr1Month, setGstr1Month] = useState(() => String(new Date().getMonth()));
  const [gstr1Year, setGstr1Year] = useState(() => String(new Date().getFullYear()));
  const [gstr3bMonth, setGstr3bMonth] = useState(() => String(new Date().getMonth()));
  const [gstr3bYear, setGstr3bYear] = useState(() => String(new Date().getFullYear()));

  // ── Search Dropdowns ──
  const [salesBillSearchDropdown, setSalesBillSearchDropdown] = useState(false);
  const [salesBillSearchHighlight, setSalesBillSearchHighlight] = useState(0);

  // ── Sales Bill Enhanced States (Legacy Visual InfoSoft Parity) ──
  const [activeSalesItemIdx, setActiveSalesItemIdx] = useState(0);
  const [pendingSalesBills, setPendingSalesBills] = useState(() => {
    try {
      const saved = localStorage.getItem("store_pending_sales_bills");
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });
  const [showPendingModal, setShowPendingModal] = useState(false);
  const [showSalesPreviewModal, setShowSalesPreviewModal] = useState(false);
  const [salesPreviewBill, setSalesPreviewBill] = useState<any>(null);
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [salesBillListDrawer, setSalesBillListDrawer] = useState(false);
  const [printCopies, setPrintCopies] = useState(1);

  useEffect(() => {
    try {
      localStorage.setItem("store_pending_sales_bills", JSON.stringify(pendingSalesBills));
    } catch (_) { }
  }, [pendingSalesBills]);

  // ── Purchase Return Enhanced States (Legacy Visual InfoSoft Parity) ──
  const [activePurchaseReturnItemIdx, setActivePurchaseReturnItemIdx] = useState(0);
  const [pendingPurchaseReturns, setPendingPurchaseReturns] = useState(() => {
    try {
      const saved = localStorage.getItem("store_pending_purchase_returns");
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });
  const [showPendingPurchaseReturnModal, setShowPendingPurchaseReturnModal] = useState(false);
  const [showPurchaseReturnPreviewModal, setShowPurchaseReturnPreviewModal] = useState(false);
  const [purchaseReturnPreview, setPurchaseReturnPreview] = useState<any>(null);
  const [showDuplicatePurchaseReturnModal, setShowDuplicatePurchaseReturnModal] = useState(false);
  const [purchaseReturnListDrawer, setPurchaseReturnListDrawer] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("store_pending_purchase_returns", JSON.stringify(pendingPurchaseReturns));
    } catch (_) { }
  }, [pendingPurchaseReturns]);

  const [purchaseReturnSearch, setPurchaseReturnSearch] = useState("");
  const [purchaseReturnSearchDropdown, setPurchaseReturnSearchDropdown] = useState(false);
  const [purchaseReturnSearchHighlight, setPurchaseReturnSearchHighlight] = useState(0);

  const [purchaseReturnItemSearch, setPurchaseReturnItemSearch] = useState<any>({});
  const [purchaseReturnItemHighlight, setPurchaseReturnItemHighlight] = useState<any>({});
  const [purchaseReturnItemDropdown, setPurchaseReturnItemDropdown] = useState<number | null>(null);
  const [purchaseReturnDropdownPos, setPurchaseReturnDropdownPos] = useState({ top: 0, left: 0, width: 240 });

  // ── Purchase Bill Enhanced States (Legacy Visual InfoSoft Parity) ──
  const [activePurchaseItemIdx, setActivePurchaseItemIdx] = useState(0);
  const [pendingPurchaseBills, setPendingPurchaseBills] = useState(() => {
    try {
      const saved = localStorage.getItem("store_pending_purchase_bills");
      return saved ? JSON.parse(saved) : [];
    } catch (_) {
      return [];
    }
  });
  const [showPendingPurchaseModal, setShowPendingPurchaseModal] = useState(false);
  const [showPurchasePreviewModal, setShowPurchasePreviewModal] = useState(false);
  const [purchasePreviewBill, setPurchasePreviewBill] = useState<any>(null);
  const [showDuplicatePurchaseModal, setShowDuplicatePurchaseModal] = useState(false);
  const [purchaseBillListDrawer, setPurchaseBillListDrawer] = useState(false);
  const [showCreditNoteModal, setShowCreditNoteModal] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem("store_pending_purchase_bills", JSON.stringify(pendingPurchaseBills));
    } catch (_) { }
  }, [pendingPurchaseBills]);

  const [purchaseBillSearchDropdown, setPurchaseBillSearchDropdown] = useState(false);
  const [purchaseBillSearchHighlight, setPurchaseBillSearchHighlight] = useState(0);

  const [itemSearchDropdown, setItemSearchDropdown] = useState(false);
  const [itemSearchHighlight, setItemSearchHighlight] = useState(0);

  // ── Lock Bill States ──
  const [showLockBill, setShowLockBill] = useState(false);
  const [showUserwiseChanges, setShowUserwiseChanges] = useState(false);

  // ── Data Utility States ──
  const [showDataUtility, setShowDataUtility] = useState(false);
  // ── Bill Number Change States (Supervisor) ──
  const [showBillNumberChange, setShowBillNumberChange] = useState(false);
  // ── Merge Facility States ──
  const [showMergeFacility, setShowMergeFacility] = useState(false);
  // ── Stock Rate Detail States ──
  const [showStockRateDetail, setShowStockRateDetail] = useState(false);
  // ── Supervisor Modals States ──
  const [showTransferData, setShowTransferData] = useState(false);
  const [showChallanProblem, setShowChallanProblem] = useState(false);
  const [showTransferOtherData, setShowTransferOtherData] = useState(false);
  const [showChangeBills, setShowChangeBills] = useState(false);
  const [showSalesBillDelete, setShowSalesBillDelete] = useState(false);
  const [showPurchaseBillDelete, setShowPurchaseBillDelete] = useState(false);

  // ── Masters View Modes ──
  const [kitViewMode, setKitViewMode] = useState('editor');
  const [contractEmpViewMode, setContractEmpViewMode] = useState('editor');

  const handleDeleteSelectedOtherMasterEntries = () => {
    if (selectedMasterEntryIds.length === 0) {
      alert("Please select at least one entry from the table to delete.");
      return;
    }
    if (!window.confirm("Are you sure you want to delete the " + selectedMasterEntryIds.length + " selected entries?")) return;
    const currentList = otherMastersData[selectedOtherMasterCode] || [];
    const updatedList = currentList.filter((it: any) => !selectedMasterEntryIds.includes(it.id));
    const renumbered = updatedList.map((it: any, idx: number) => ({ ...it, srNo: idx + 1 }));
    saveOtherMastersData((prev: any) => ({
      ...prev,
      [selectedOtherMasterCode]: renumbered
    }));
    setSelectedMasterEntryIds([]);
    handleCancelOtherMasterEdit();
    showToast(selectedMasterEntryIds.length + " entries deleted successfully!");
  };

  const handleDeleteAllOtherMasterEntries = () => {
    const currentList = otherMastersData[selectedOtherMasterCode] || [];
    if (currentList.length === 0) {
      alert("The current master list is already empty.");
      return;
    }
    const cat = OTHER_MASTER_CATEGORIES.find(c => c.code === selectedOtherMasterCode);
    const catName = cat ? cat.name : "this category";
    if (!window.confirm("WARNING: Are you sure you want to delete ALL entries in " + catName + "? This action cannot be undone.")) return;
    saveOtherMastersData((prev: any) => ({
      ...prev,
      [selectedOtherMasterCode]: []
    }));
    setSelectedMasterEntryIds([]);
    handleCancelOtherMasterEdit();
    showToast("All entries in " + catName + " deleted.");
  };

  const handleResetOtherMasterDefaults = () => {
    const cat = OTHER_MASTER_CATEGORIES.find(c => c.code === selectedOtherMasterCode);
    const catName = cat ? cat.name : "this category";
    if (!window.confirm("Reset " + catName + " to standard pharmacy defaults?")) return;
    const defaultForCat = INITIAL_OTHER_MASTERS_DATA[selectedOtherMasterCode] || [];
    saveOtherMastersData((prev: any) => ({
      ...prev,
      [selectedOtherMasterCode]: defaultForCat
    }));
    setSelectedMasterEntryIds([]);
    handleCancelOtherMasterEdit();
    showToast(catName + " reset to default items!");
  };





  // (PurchaseBillDelete state moved to PurchaseBillDeleteModal component)
  // -- WIP Feature State --
  const [showWipModal, setShowWipModal] = useState("");

  const expiredCount = items.filter(i => isExpired(i.expiryDate)).length;
  const expiringSoonCount = items.filter(i => isExpiringSoon(i.expiryDate) && !isExpired(i.expiryDate)).length;
  const lowStockCount = items.filter(i => i.stock > 0 && i.stock <= (i.minimum || 5)).length;
  const alertCount = expiredCount + expiringSoonCount + lowStockCount;

  const parseExpiry = (d) => {
    if (!d) return null;
    const mmyy = d.match(/^(\d{1,2})\/(\d{2})$/);
    if (mmyy) { const yr = parseInt(mmyy[2]) + 2000; return new Date(yr, parseInt(mmyy[1]) - 1, 1); }
    const dt = new Date(d); return isNaN(dt) ? null : dt;
  };

  // ── Sales Bill Enhanced Helpers (Visual InfoSoft Legacy Parity) ──
  const [dupSearch, setDupSearch] = useState("");
  const [listDrawerSearch, setListDrawerSearch] = useState("");

  const holdCurrentSalesBill = () => {
    const validItems = salesItems.filter((si: any) => si.itemId || si.itemName);
    if (!validItems.length && !salesForm.patientName) {
      showToast("Nothing to hold in current bill", "info");
      return;
    }
    const totalAmt = salesItems.reduce((s: number, si: any) => s + num(si.amount || 0), 0);
    const held = {
      id: uid(),
      heldAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: salesForm.date || today(),
      patientName: salesForm.patientName || "Walk-in Customer",
      salesForm: { ...salesForm },
      salesItems: [...salesItems],
      isReturn: !!isReturn,
      totalAmt
    };
    setPendingSalesBills(prev => [held, ...prev]);
    setSalesForm(emptySalesForm());
    setSalesItems([emptySalesItem()]);
    showToast(`Bill held in Pending Queue! (${pendingSalesBills.length + 1} pending)`);
  };

  const resumePendingSalesBill = (pendingBill: any) => {
    setSalesForm({ ...emptySalesForm(), ...pendingBill.salesForm });
    setSalesItems(pendingBill.salesItems && pendingBill.salesItems.length > 0 ? pendingBill.salesItems : [emptySalesItem()]);
    setIsReturn(!!pendingBill.isReturn);
    setPendingSalesBills(prev => prev.filter(b => b.id !== pendingBill.id));
    setShowPendingModal(false);
    showToast(`Resumed bill for ${pendingBill.patientName || 'Customer'}`);
  };

  const discardPendingSalesBill = (id: string) => {
    setPendingSalesBills(prev => prev.filter(b => b.id !== id));
    showToast("Pending bill discarded");
  };

  const handlePrevBill = () => {
    if (!salesBills.length) { showToast("No sales bills found", "info"); return; }
    if (!salesForm.id) {
      openSalesForm(salesBills[0].isReturn, salesBills[0]);
    } else {
      const idx = salesBills.findIndex((b: any) => String(b.id) === String(salesForm.id));
      if (idx < salesBills.length - 1) {
        openSalesForm(salesBills[idx + 1].isReturn, salesBills[idx + 1]);
      } else {
        showToast("Already at oldest bill", "info");
      }
    }
  };

  const handleNextBill = () => {
    if (!salesBills.length) { showToast("No sales bills found", "info"); return; }
    if (!salesForm.id) {
      showToast("Already at new bill", "info");
      return;
    }
    const idx = salesBills.findIndex((b: any) => String(b.id) === String(salesForm.id));
    if (idx > 0) {
      openSalesForm(salesBills[idx - 1].isReturn, salesBills[idx - 1]);
    } else {
      openSalesForm(false);
      showToast("Opened new fresh bill");
    }
  };

  const duplicateSalesBill = (targetBill: any) => {
    if (!targetBill) return;
    setSalesForm({
      ...emptySalesForm(),
      patientName: targetBill.patientName || "",
      patientArea: targetBill.patientArea || "",
      doctorName: targetBill.doctorName || "",
      mobile: targetBill.mobile || "",
      address: targetBill.address || "",
      paymentMode: targetBill.paymentMode || "cash",
      discount: targetBill.discount || targetBill.lessDisc || "0",
      salesMan: targetBill.salesMan || "",
      quotation: false
    });
    const dupItems = (targetBill.items || []).map((si: any) => ({
      ...si,
      amount: calcSalesItemAmt(si)
    }));
    setSalesItems(dupItems.length > 0 ? dupItems : [emptySalesItem()]);
    setShowDuplicateModal(false);
    showToast(`Duplicated ${dupItems.length} items from Bill #${targetBill.billNo}`);
  };

  // ── Purchase Bill Helper Functions (Parity with Legacy Visual InfoSoft) ──
  const holdCurrentPurchaseBill = () => {
    const validItems = purchaseItems.filter((pi: any) => pi.itemId || pi.itemName);
    if (!validItems.length) { showToast("Add at least 1 item to hold purchase bill", "error"); return; }
    const totalAmt = purchaseItems.reduce((s: any, pi: any) => s + (pi.amount || 0), 0);
    const held = {
      id: uid(),
      heldAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: purchaseForm.billDate || purchaseForm.entryDate || today(),
      partyName: purchaseForm.partyName || "Supplier",
      purchaseForm: { ...purchaseForm },
      purchaseItems: [...purchaseItems],
      totalAmt
    };
    setPendingPurchaseBills((prev: any) => [held, ...prev]);
    setPurchaseForm(emptyPurchaseForm());
    setPurchaseItems([emptyPurchaseItem()]);
    showToast(`Purchase bill held in Pending Queue! (${pendingPurchaseBills.length + 1} pending)`);
  };

  const resumePendingPurchaseBill = (pendingBill: any) => {
    setPurchaseForm({ ...emptyPurchaseForm(), ...pendingBill.purchaseForm });
    setPurchaseItems(pendingBill.purchaseItems && pendingBill.purchaseItems.length > 0 ? pendingBill.purchaseItems : [emptyPurchaseItem()]);
    setPendingPurchaseBills((prev: any) => prev.filter((b: any) => b.id !== pendingBill.id));
    setShowPendingPurchaseModal(false);
    showToast(`Resumed purchase bill for ${pendingBill.partyName || 'Supplier'}`);
  };

  const discardPendingPurchaseBill = (id: string) => {
    setPendingPurchaseBills((prev: any) => prev.filter((b: any) => b.id !== id));
    showToast("Pending purchase bill discarded");
  };

  const handlePrevPurchaseBill = () => {
    if (!purchaseBills.length) { showToast("No purchase bills found", "info"); return; }
    if (!purchaseForm.id) {
      openPurchaseForm(purchaseBills[0]);
    } else {
      const idx = purchaseBills.findIndex((b: any) => String(b.id) === String(purchaseForm.id));
      if (idx < purchaseBills.length - 1) {
        openPurchaseForm(purchaseBills[idx + 1]);
      } else {
        showToast("Already at oldest purchase bill", "info");
      }
    }
  };

  const handleNextPurchaseBill = () => {
    if (!purchaseBills.length) { showToast("No purchase bills found", "info"); return; }
    if (!purchaseForm.id) {
      showToast("Already at new purchase bill", "info");
      return;
    }
    const idx = purchaseBills.findIndex((b: any) => String(b.id) === String(purchaseForm.id));
    if (idx > 0) {
      openPurchaseForm(purchaseBills[idx - 1]);
    } else {
      openPurchaseForm(null);
      showToast("Opened new fresh purchase bill");
    }
  };

  const duplicatePurchaseBill = (targetBill: any) => {
    if (!targetBill) return;
    const nextEntry = (purchaseBills.length > 0 ? Math.max(...purchaseBills.map((b: any) => parseInt(b.entryNo) || 0)) : 0) + 1;
    setPurchaseForm({
      ...emptyPurchaseForm(),
      entryNo: String(nextEntry),
      billSeries: targetBill.billSeries || "G",
      partyName: targetBill.partyName || "",
      supplierId: targetBill.supplierId || "",
      billDate: today(),
      entryDate: today(),
      taxType: targetBill.taxType || "exclusive",
      paymentMode: targetBill.paymentMode || "cash",
      taxZone: targetBill.taxZone || "sgst_ugst",
      remarks: targetBill.remarks ? `Copy of ${targetBill.billNo || targetBill.entryNo}` : "",
      billMsg: targetBill.billMsg || ""
    });
    const dupItems = (targetBill.items || []).map((pi: any) => ({
      ...emptyPurchaseItem(),
      ...pi,
      batchNo: "",
      expiryDate: "",
      amount: calcPurchaseItemAmt(pi)
    }));
    setPurchaseItems(dupItems.length > 0 ? dupItems : [emptyPurchaseItem()]);
    setShowDuplicatePurchaseModal(false);
    showToast(`Duplicated ${dupItems.length} items from Bill #${targetBill.billNo || targetBill.entryNo}`);
  };

  const printPurchaseVoucher = (bill: any) => {
    setPurchasePreviewBill(bill);
    setShowPurchasePreviewModal(true);
  };

  // ── Purchase Return Helper Functions (Legacy Visual InfoSoft Parity) ──
  const holdCurrentPurchaseReturn = () => {
    const validItems = purchaseReturnItems.filter((pi: any) => pi.itemId || pi.itemName);
    if (!validItems.length) { showToast("Add at least 1 item to hold purchase return", "error"); return; }
    const totalAmt = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.amount || 0), 0);
    const held = {
      id: uid(),
      heldAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      date: purchaseReturnForm.entryDate || purchaseReturnForm.date || today(),
      partyName: purchaseReturnForm.partyName || purchaseReturnForm.supplierName || "Supplier",
      purchaseReturnForm: { ...purchaseReturnForm },
      purchaseReturnItems: [...purchaseReturnItems],
      totalAmt
    };
    setPendingPurchaseReturns((prev: any) => [held, ...prev]);
    setPurchaseReturnForm(emptyPurchaseReturnForm());
    setPurchaseReturnItems([emptyPurchaseReturnItem()]);
    showToast(`Purchase return held in Pending Queue! (${pendingPurchaseReturns.length + 1} pending)`);
  };

  const resumePendingPurchaseReturn = (pendingRet: any) => {
    setPurchaseReturnForm({ ...emptyPurchaseReturnForm(), ...pendingRet.purchaseReturnForm });
    setPurchaseReturnItems(pendingRet.purchaseReturnItems && pendingRet.purchaseReturnItems.length > 0 ? pendingRet.purchaseReturnItems : [emptyPurchaseReturnItem()]);
    setPendingPurchaseReturns((prev: any) => prev.filter((r: any) => r.id !== pendingRet.id));
    setShowPendingPurchaseReturnModal(false);
    showToast(`Resumed purchase return for ${pendingRet.partyName || 'Supplier'}`);
  };

  const discardPendingPurchaseReturn = (id: string) => {
    setPendingPurchaseReturns((prev: any) => prev.filter((r: any) => r.id !== id));
    showToast("Pending purchase return discarded");
  };

  const handlePrevPurchaseReturn = () => {
    if (!purchaseReturns.length) { showToast("No purchase returns found", "info"); return; }
    if (!purchaseReturnForm.id) {
      openPurchaseReturnForm(purchaseReturns[0]);
    } else {
      const idx = purchaseReturns.findIndex((r: any) => String(r.id) === String(purchaseReturnForm.id));
      if (idx < purchaseReturns.length - 1) {
        openPurchaseReturnForm(purchaseReturns[idx + 1]);
      } else {
        showToast("Already at oldest purchase return", "info");
      }
    }
  };

  const handleNextPurchaseReturn = () => {
    if (!purchaseReturns.length) { showToast("No purchase returns found", "info"); return; }
    if (!purchaseReturnForm.id) {
      showToast("Already at new purchase return", "info");
      return;
    }
    const idx = purchaseReturns.findIndex((r: any) => String(r.id) === String(purchaseReturnForm.id));
    if (idx > 0) {
      openPurchaseReturnForm(purchaseReturns[idx - 1]);
    } else {
      openPurchaseReturnForm(null);
      showToast("Opened new fresh purchase return");
    }
  };

  const duplicatePurchaseReturn = (targetRet: any) => {
    if (!targetRet) return;
    const nextEntry = (purchaseReturns.length > 0 ? Math.max(...purchaseReturns.map((r: any) => parseInt(r.entryNo || r.returnNo) || 0)) : 0) + 1;
    setPurchaseReturnForm({
      ...emptyPurchaseReturnForm(),
      entryNo: String(nextEntry),
      billSeries: targetRet.billSeries || "G",
      partyName: targetRet.partyName || targetRet.supplierName || "",
      supplierId: targetRet.supplierId || "",
      entryDate: today(),
      billDate: today(),
      billType: targetRet.billType || "TAX",
      taxZone: targetRet.taxZone || "sgst_ugst",
      refBillNo: targetRet.refBillNo || "",
      reason: targetRet.reason || "Expired",
      detail: targetRet.detail || "",
      billMsg: targetRet.billMsg || ""
    });
    const dupItems = (targetRet.items || []).map((pi: any) => {
      const found = items.find((i: any) => i.id === pi.itemId || i.name === pi.itemName);
      const r = {
        ...emptyPurchaseReturnItem(),
        ...pi,
        unit: pi.unit || found?.unit || "",
        rate: pi.rate || pi.ptr || found?.pRate || "",
        gst: pi.gst || found?.gst || 5,
        location: pi.location || found?.location || found?.rack || ""
      };
      const rate = num(r.rate), qty = int(r.qty), gst = num(r.gst), disc = num(r.disc);
      const base = rate * qty, discAmt = base * disc / 100, taxable = base - discAmt;
      r.discAmt = discAmt;
      r.base = taxable;
      r.amount = taxable + taxable * gst / 100;
      return r;
    });
    setPurchaseReturnItems(dupItems.length > 0 ? dupItems : [emptyPurchaseReturnItem()]);
    setShowDuplicatePurchaseReturnModal(false);
    showToast(`Duplicated ${dupItems.length} items from Return #${targetRet.returnNo || targetRet.entryNo}`);
  };

  const printPurchaseReturnVoucher = (ret: any) => {
    setPurchaseReturnPreview(ret);
    setShowPurchaseReturnPreviewModal(true);
  };

  const [challanDrawerRequested, setChallanDrawerRequested] = _useState(false);
  const [selectedChallanForBill, setSelectedChallanForBill] = _useState<any>(null);
  const [stockEntryModalOpen, setStockEntryModalOpen] = _useState(false);
  const [stockEntryInitialName, setStockEntryInitialName] = _useState("");
  const [stockEntryTargetIdx, setStockEntryTargetIdx] = _useState<number | null>(null);

  const ownerNavItems = [
    { id: "home", label: "Dashboard", icon: <Home size={15} /> },
    { id: "inventory", label: "Inventory", icon: <Package size={15} /> },
    { id: "purchase", label: "Purchase", icon: <Truck size={15} /> },
    { id: "purchase_return", label: "P.Return", icon: <span>↩️</span> },
    { id: "purchase_challan", label: "P.Challan", icon: <span style={{ fontSize: "13px" }}>📦</span> },
    { id: "purchase_chln_to_bill", label: "Chln to Bill", icon: <FileText size={15} /> },
    { id: "sales_pos", label: "Sales Bill", icon: <FileText size={15} /> },
    { id: "payments", label: "Payments", icon: <CreditCard size={15} /> },
    { id: "bank", label: "Bank Entry", icon: <span style={{ fontSize: "13px" }}>🏦</span> },
    { id: "reports", label: "Reports", icon: <TrendingUp size={15} /> },
    { id: "masters", label: "Masters", icon: <Users size={15} /> },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "row", flex: 1, minHeight: 0, overflow: "hidden", width: "100%", background: "var(--bg-body)" }}>

      {/* ─── MODERN SIDEBAR ─── */}
      {isOwner && (
        <div style={{ width: isSidebarOpen ? "260px" : "80px", background: "white", borderRight: "1px solid var(--color-border)", display: "flex", flexDirection: "column", flexShrink: 0, zIndex: 100, transition: "width 0.3s ease" }}>
          <div style={{ padding: isSidebarOpen ? "24px 20px" : "24px 0", display: "flex", alignItems: "center", justifyContent: isSidebarOpen ? "flex-start" : "center", gap: "10px", borderBottom: "1px solid var(--color-border)", position: "relative" }}>
            <div style={{ width: "32px", height: "32px", background: "var(--color-primary)", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-dark)", fontWeight: "bold", fontSize: "18px", flexShrink: 0 }}>S</div>
            {isSidebarOpen && <div style={{ fontSize: "20px", fontWeight: "800", color: "var(--color-text-dark)", letterSpacing: "-0.5px" }}>Shivdhara</div>}

            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              style={{ position: "absolute", right: isSidebarOpen ? "15px" : "-12px", top: "50%", marginTop: "-12px", width: "24px", height: "24px", background: "#f8fafc", border: "1px solid var(--color-border)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "var(--color-text-muted)", zIndex: 10 }}
            >
              {isSidebarOpen ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
            </button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", overflowX: "hidden", padding: "16px 12px", display: "flex", flexDirection: "column", gap: "6px" }}>
            {isSidebarOpen && <div style={{ fontSize: "11px", fontWeight: "700", color: "var(--color-text-muted)", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", paddingLeft: "12px" }}>Dashboard</div>}
            {ownerNavItems.map(t => {
              const isActive = activeSection === t.id;
              return (
                <button key={t.id}
                  onClick={() => {
                    setActiveSection(t.id);
                    setOwnerSubTab("");
                    if (t.id === "purchase") openPurchaseForm();
                    else if (t.id === "sales_pos") openSalesForm(false);
                    else if (t.id === "purchase_return") openPurchaseReturnForm();
                  }}
                  title={!isSidebarOpen ? t.label : ""}
                  style={{
                    padding: isSidebarOpen ? "12px 16px" : "12px", border: "none", background: isActive ? "#e0f7fa" : "transparent",
                    cursor: "pointer", fontWeight: isActive ? "700" : "500", fontSize: "14px",
                    color: isActive ? "var(--color-primary)" : "var(--color-text-muted)",
                    display: "flex", alignItems: "center", justifyContent: isSidebarOpen ? "flex-start" : "center", gap: "12px", borderRadius: "12px",
                    transition: "all 0.2s"
                  }}
                  onMouseEnter={e => { if (!isActive) { e.currentTarget.style.background = "#f8fafc"; e.currentTarget.style.color = "var(--color-text-dark)"; } }}
                  onMouseLeave={e => { if (!isActive) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--color-text-muted)"; } }}
                >
                  <div style={{ color: isActive ? "var(--color-primary)" : "#64748b", flexShrink: 0 }}>{t.icon}</div>
                  {isSidebarOpen && <span style={{ whiteSpace: "nowrap" }}>{t.label}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── MAIN CONTENT CONTAINER ─── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, height: "calc(100vh - 50px)", maxHeight: "calc(100vh - 50px)", overflow: "hidden" }}>

        {/* ─── MODERN TOP NAVBAR ─── */}
        <div style={{ background: "white", padding: "4px 12px", minHeight: "38px", display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid var(--color-border)", zIndex: 90 }}>

          {/* Legacy Menus Re-added (Full) */}
          <div style={{ display: "flex", alignItems: "center", gap: "6px", flex: 1, paddingLeft: "10px", flexWrap: "nowrap" }}>
            {[
              {
                id: "supervisor", label: "Supervisor", items: [
                  { label: "User Master", action: () => { setShowUserMaster(true); setActiveMenu(null); } },
                  { label: "Group/User Rights", action: () => { setShowGroupRights(true); setActiveMenu(null); } },
                  { label: "Application Setup", action: () => { setShowAppSetup(true); setActiveMenu(null); } },
                  { label: "Stationary Setting", action: () => { setShowWipModal("Stationary Setting"); } },
                  { sep: true },
                  { label: "Lock Bill", action: () => { setShowLockBill(true); setActiveMenu(null); } },
                  { label: "Userwise Changes", action: () => { setShowUserwiseChanges(true); setActiveMenu(null); } },
                  { label: "Data Utility", action: () => { setShowDataUtility(true); setActiveMenu(null); } },
                  { label: "Sync Offline Data to DB", action: () => { forceSync(); setActiveMenu(null); } },
                  { label: "Bill Number Change", action: () => { setShowBillNumberChange(true); setActiveMenu(null); } },
                  { label: "Merge Facility", action: () => { setShowMergeFacility(true); setActiveMenu(null); } },
                  { label: "Stock Rate Detail", action: () => { setShowStockRateDetail(true); setActiveMenu(null); } },
                  { label: "Transfer Data", action: () => { setShowTransferData(true); setActiveMenu(null); } },
                  { label: "Transfer Other Data", action: () => { setShowTransferOtherData(true); setActiveMenu(null); } },
                  { label: "Challan Problem", action: () => { setShowChallanProblem(true); setActiveMenu(null); } },
                  { label: "Change Bills", action: () => { setShowChangeBills(true); setActiveMenu(null); } },
                  { label: "Sales Bill Delete", action: () => { setShowSalesBillDelete(true); setActiveMenu(null); } },
                  { label: "Purchase Delete", action: () => { setShowPurchaseBillDelete(true); setActiveMenu(null); } },
                ]
              },
              {
                id: "master", label: "Master", items: [
                  { label: "Account Master", action: () => { setActiveSection("masters"); setOwnerSubTab("accounts"); setActiveMenu(null); } },
                  { label: "Company Master", action: () => { setActiveSection("masters"); setOwnerSubTab("companies"); setActiveMenu(null); } },
                  { label: "Supplier Master", action: () => { setActiveSection("masters"); setOwnerSubTab("suppliers"); setActiveMenu(null); } },
                  { label: "Drug Group Master", action: () => { setActiveSection("masters"); setOwnerSubTab("drug_groups"); setActiveMenu(null); } },
                  { label: "Item Master", action: () => { setActiveSection("inventory"); setActiveMenu(null); } },
                  { label: "Kit Master", action: () => { setActiveSection("masters"); setOwnerSubTab("kits"); setKitViewMode("editor"); setActiveMenu(null); } },
                  { label: "Doctor Master", action: () => { setActiveSection("masters"); setOwnerSubTab("doctors"); setActiveMenu(null); } },
                  { label: "Patient Master", action: () => { setActiveSection("masters"); setOwnerSubTab("customers"); setActiveMenu(null); } },
                  { label: "Contract Employee Master", action: () => { setActiveSection("masters"); setOwnerSubTab("contract_employees"); setContractEmpViewMode("editor"); setActiveMenu(null); } },
                  { label: "Other Masters", action: () => { setActiveSection("masters"); setOwnerSubTab("other_masters"); setActiveMenu(null); } },
                  { label: "Account Group", action: () => { setActiveSection("masters"); setOwnerSubTab("account_groups"); setActiveMenu(null); } },
                  { label: "Generic Group Item List", action: () => { setActiveSection("masters"); setOwnerSubTab("generic_group_items"); setActiveMenu(null); } },
                ]
              },
              {
                id: "transaction", label: "Transaction", items: [
                  { label: "Sales Bill", action: () => { setActiveSection("sales_pos"); setTimeout(() => openSalesForm(false), 50); setActiveMenu(null); } },
                  { label: "Purchase Bill", action: () => { setActiveSection("purchase"); setTimeout(() => openPurchaseForm(), 50); setActiveMenu(null); } },
                  { label: "Purchase Return", action: () => { setActiveSection("purchase_return"); setTimeout(() => openPurchaseReturnForm(), 50); setActiveMenu(null); } },
                  { label: "Purchase Challan", action: () => { setActiveSection("purchase_challan"); setActiveMenu(null); } },
                  { label: "Purchase Chln to Bill", action: () => { setActiveSection("purchase_chln_to_bill"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Sale Transfer", action: () => { setActiveSection("sale_transfer"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Stock Entry Itemwise", action: () => { setActiveSection("stock_entry_itemwise"); setActiveMenu(null); } },
                  { label: "Stock Adjust", action: () => { setActiveSection("stock_adjust"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Order Processing", action: () => { setActiveSection("order_processing"); setActiveMenu(null); } },
                  { label: "Purchase Order", action: () => { setActiveSection("purchase_order"); setActiveMenu(null); } },
                  { label: "Expiry List", action: () => { setActiveSection("expiry_list"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Sales Receipt", action: () => { setActiveSection("sales_receipt"); setActiveMenu(null); } },
                  { label: "Purchase Payment", action: () => { setActiveSection("purchase_payment"); setActiveMenu(null); } },
                  { label: "Cash Entry", action: () => { setActiveSection("cash_entry"); setActiveMenu(null); } },
                  { label: "Bank Entry", action: () => { setActiveSection("bank_entry"); setActiveMenu(null); } },
                  { label: "J V Entry", action: () => { setActiveSection("jv_entry"); setActiveMenu(null); } },
                ]
              },
              {
                id: "mis", label: "MIS Reports", items: [
                  { label: "Vat Forms", action: () => { setShowWipModal("Vat Forms"); } },
                  { label: "Sales Register", action: () => { setActiveSection("reports"); setReportSubTab("sales_reg"); setActiveMenu(null); } },
                  { label: "Sales Return Register", action: () => { setActiveSection("reports"); setReportSubTab("sales_reg"); setActiveMenu(null); } },
                  { label: "Sale Summary Itemwise", action: () => { setActiveSection("reports"); setReportSubTab("item_wise"); setActiveMenu(null); } },
                  { label: "Sales Receipt Register", action: () => { setActiveSection("payments"); setActiveMenu(null); } },
                  { label: "Sales Summary Datewise", action: () => { setActiveSection("reports"); setReportSubTab("daily"); setActiveMenu(null); } },
                  { label: "Sales Summary Date - Bill Wise", action: () => { setActiveSection("reports"); setReportSubTab("daily"); setActiveMenu(null); } },
                  { label: "Sales Summary", action: () => { setActiveSection("reports"); setReportSubTab("summary"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Purchase Register", action: () => { setActiveSection("reports"); setReportSubTab("purchase_reg"); setActiveMenu(null); } },
                  { label: "Purchase Return Register", action: () => { setShowWipModal("Purchase Return Register"); } },
                  { label: "Purchase Summary Item wise", action: () => { setActiveSection("reports"); setReportSubTab("item_wise"); setActiveMenu(null); } },
                  { label: "Purchase Payment Register", action: () => { setActiveSection("payments"); setActiveMenu(null); } },
                  { label: "Purchase Summary Datewise", action: () => { setActiveSection("reports"); setReportSubTab("daily"); setActiveMenu(null); } },
                  { label: "Purchase Register Detail", action: () => { setActiveSection("reports"); setReportSubTab("purchase_reg"); setActiveMenu(null); } },
                ]
              },
              {
                id: "financial", label: "Financial Reports", items: [
                  { label: "Cash Book", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Detail Cash Book", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Cash Flow", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Bank Book", action: () => { setActiveSection("bank"); setActiveMenu(null); } },
                  { label: "Detail Bank Book", action: () => { setActiveSection("bank"); setActiveMenu(null); } },
                  { label: "Bank Flow", action: () => { setActiveSection("bank"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Customer Ledger", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customer Status", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "All Customer Status", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customer Cash Bank Detail", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customer Pending Detail", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customerwise Pending List", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "All Customer Credit Limit List", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customerwise Credit Limit List", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customerwise Sale", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Customer Message and SMS", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Areawise Pending List", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "JVBook", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "PRL Report", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "PRL Item Report", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { sep: true },
                  { label: "Bank Reconciliation", action: () => { setActiveSection("bank"); setActiveMenu(null); } },
                  { label: "Depreciation Report", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Group Outstanding", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Account Groupwise Statement", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Account Groupwise Opening-Closing", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Trial Balance", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Trading Account", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Profit And Loss Account", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                  { label: "Balance Sheet", action: () => { setActiveSection("reports"); setActiveMenu(null); } },
                ]
              },
              {
                id: "other", label: "Other Facilities", items: [
                  { label: "Interest Calculation", action: () => { setShowWipModal("Interest Calculation"); } },
                  { label: "Directory", action: () => { setShowWipModal("Directory"); } },
                  { label: "Reminder Datewise", action: () => { setShowWipModal("Reminder Datewise"); } },
                  { label: "Reminder Detail", action: () => { setShowWipModal("Reminder Detail"); } },
                  { label: "Daily Message", action: () => { setShowWipModal("Daily Message"); } },
                  { label: "Reprocess of Data", action: () => { setShowWipModal("Reprocess of Data"); } },
                  { label: "Upgrading Software", action: () => { setShowWipModal("Upgrading Software"); } },
                  { label: "New Item master", action: () => { setActiveSection("inventory"); setActiveMenu(null); } },
                  { label: "Backup", action: () => { handleExportData(); setActiveMenu(null); } },
                  { label: "Year Closing", action: () => { setShowWipModal("Year Closing"); } },
                ]
              },
              {
                id: "window", label: "Window", items: [
                  { label: "Cascade Windows", action: () => { setShowWipModal("Cascade Windows"); } },
                  { label: "Tile Windows Horizontally", action: () => { setShowWipModal("Tile Windows Horizontally"); } },
                  { label: "Tile Windows Vertically", action: () => { setShowWipModal("Tile Windows Vertically"); } },
                  { sep: true },
                  { label: "1", action: () => { setShowWipModal("1"); } },
                  { label: "2 Sales Bill", action: () => { setActiveSection("sales_pos"); setActiveMenu(null); } },
                  { label: "3 Purchase Bill", action: () => { setActiveSection("purchase"); setActiveMenu(null); } },
                ]
              },
              {
                id: "exit", label: "Exit", items: [
                  { label: "Close", action: () => handleLogout() },
                  { label: "Close with Backup", action: () => { handleExportData(); handleLogout(); } },
                  { label: "Login as Different User", action: () => handleLogout() },
                  { label: "Year Change", action: () => { setShowWipModal("Year Change"); } },
                  { label: "Update Data from Last Year", action: () => { setShowWipModal("Update Data from Last Year"); } },
                  { sep: true },
                  { label: "Delete Account", action: () => handleDeleteOwnerAccount() },
                ]
              }
            ].map(m => (
              <div key={m.id} style={{ position: "relative" }}>
                <button onClick={() => setActiveMenu(activeMenu === m.id ? null : m.id)}
                  style={{ background: "transparent", border: "none", color: "var(--color-text-dark)", fontWeight: "600", fontSize: "13px", cursor: "pointer", display: "flex", alignItems: "center", gap: "2px", padding: "6px 10px", borderRadius: "6px", whiteSpace: "nowrap" }}
                  onMouseEnter={e => e.currentTarget.style.background = "#f1f5f9"}
                  onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                >
                  {m.label} <ChevronDown size={14} color="#64748b" />
                </button>
                {activeMenu === m.id && (
                  <div style={{ position: "absolute", top: "35px", left: 0, width: "240px", background: "white", borderRadius: "10px", boxShadow: "var(--shadow-lg)", border: "1px solid var(--color-border)", zIndex: 9999, padding: "6px", maxHeight: "80vh", overflowY: "auto" }}>
                    {m.items.map((item, idx) => item.sep ? (
                      <div key={idx} style={{ height: "1px", background: "var(--color-border)", margin: "4px 0" }} />
                    ) : (
                      <button key={idx} onClick={() => { if (item.action) item.action(); setActiveMenu(null); }}
                        style={{ width: "100%", textAlign: "left", padding: "8px 12px", fontSize: "13px", color: "var(--color-text-dark)", background: "transparent", border: "none", cursor: "pointer", borderRadius: "6px" }}
                        onMouseEnter={e => { e.currentTarget.style.background = "#f8fafc"; e.currentTarget.style.color = "var(--color-primary)"; }}
                        onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--color-text-dark)"; }}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Search */}
          <div style={{ position: "relative", display: "flex", alignItems: "center", width: "260px" }}>
            <Search size={16} style={{ position: "absolute", left: "16px", color: "#64748b" }} />
            <input
              placeholder="Search items, bills, patients..."
              value={itemSearch}
              onChange={e => setItemSearch(e.target.value)}
              style={{
                width: "100%", background: "#f3f4f7", border: "none", borderRadius: "20px",
                padding: "10px 16px 10px 42px", fontSize: "13px", color: "var(--color-text-dark)", outline: "none"
              }}
            />
            {itemSearch && (
              <button onClick={() => setItemSearch("")} style={{ position: "absolute", right: "12px", border: "none", background: "none", cursor: "pointer", color: "#64748b" }}><X size={14} /></button>
            )}
            {/* Quick Search Overlay */}
            {itemSearch && (
              <div style={{ position: "absolute", top: "45px", left: 0, width: "100%", background: "white", borderRadius: "12px", boxShadow: "var(--shadow-card)", border: "1px solid var(--color-border)", zIndex: 1000, overflow: "hidden" }}>
                <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--color-border)", background: "var(--color-primary)", color: "var(--color-text-dark)", fontSize: "13px", fontWeight: "700" }}>Quick results for "{itemSearch}"</div>
                <div style={{ padding: "8px" }}>
                  {items.filter(i => i.name?.toLowerCase().includes(itemSearch.toLowerCase())).slice(0, 5).map(i => (
                    <div key={i.id} onClick={() => { setActiveSection("inventory"); setOwnerSubTab(i.division); setItemSearch(""); }} style={{ padding: "8px 12px", cursor: "pointer", borderRadius: "8px", marginBottom: "4px" }} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>
                      <div style={{ fontSize: "13px", fontWeight: "600" }}>{i.name}</div>
                      <div style={{ fontSize: "11px", color: "var(--color-text-muted)" }}>Price: ₹{i.price} · Stock: {i.stock}</div>
                    </div>
                  ))}
                  {salesBills.filter(b => (b.billNo || "").includes(itemSearch) || (b.patientName || "").toLowerCase().includes(itemSearch.toLowerCase())).slice(0, 3).map(b => (
                    <div key={b.id} onClick={() => { setActiveSection("sales_pos"); setItemSearch(""); }} style={{ padding: "8px 12px", cursor: "pointer", borderRadius: "8px", background: "#e0f7fa", marginTop: "4px" }}>
                      <div style={{ fontSize: "12px", fontWeight: "600", color: "var(--color-text-dark)" }}>🧾 Bill #{b.billNo} — {b.patientName}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>


          {/* Right Utility Icons */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <button style={{ border: "none", background: "none", color: "#64748b", cursor: "pointer", display: "flex" }}><Package size={20} /></button>
            <button style={{ border: "none", background: "none", color: "#64748b", cursor: "pointer", display: "flex" }}><AlertCircle size={20} /></button>

            {/* System Settings Dropdown */}
            <div style={{ position: "relative" }}>
              <button onClick={() => setActiveMenu(activeMenu === "__system" ? null : "__system")} style={{ display: "flex", alignItems: "center", gap: "8px", background: "#f8fafc", border: "1px solid var(--color-border)", padding: "6px 12px", borderRadius: "20px", cursor: "pointer" }}>
                <div style={{ width: "24px", height: "24px", background: "var(--color-primary)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-text-dark)", fontSize: "12px", textTransform: "uppercase", fontWeight: "bold" }}>{(currentUser?.name || "U").slice(0, 1).toUpperCase()}</div>
                <span style={{ fontSize: "13px", fontWeight: "600", color: "var(--color-text-dark)" }}>{currentUser?.name || "Admin"}</span>
                <ChevronDown size={14} color="#64748b" />
              </button>
              {activeMenu === "__system" && (
                <div style={{ position: "absolute", top: "40px", right: 0, width: "220px", background: "white", borderRadius: "12px", boxShadow: "var(--shadow-card)", border: "1px solid var(--color-border)", zIndex: 999 }}>
                  <div style={{ padding: "12px 16px", borderBottom: "1px solid var(--color-border)" }}>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "var(--color-text-dark)" }}>System Options</div>
                  </div>
                  <div style={{ padding: "8px" }}>
                    <button onClick={() => { setShowTransferData(true); setActiveMenu(null); }} style={{ width: "100%", textAlign: "left", padding: "8px 12px", fontSize: "13px", color: "var(--color-text-muted)", background: "transparent", border: "none", cursor: "pointer", borderRadius: "6px" }} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>📤 Export Data</button>
                    <button onClick={() => { setShowTransferOtherData(true); setActiveMenu(null); }} style={{ width: "100%", textAlign: "left", padding: "8px 12px", fontSize: "13px", color: "var(--color-text-muted)", background: "transparent", border: "none", cursor: "pointer", borderRadius: "6px" }} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>📥 Import Data</button>
                    <div style={{ height: "1px", background: "var(--color-border)", margin: "4px 0" }} />
                    <button onClick={() => handleLogout()} style={{ width: "100%", textAlign: "left", padding: "8px 12px", fontSize: "13px", color: "#ef4444", background: "transparent", border: "none", cursor: "pointer", borderRadius: "6px", fontWeight: "600" }} onMouseEnter={e => e.currentTarget.style.background = "#fef2f2"} onMouseLeave={e => e.currentTarget.style.background = "transparent"}>🚪 Logout</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ─────────────────────────────────── */}
        {/* OWNER CONTENT SECTIONS               */}
        {/* ─────────────────────────────────── */}
        <div style={{ flex: 1, height: "calc(100vh - 88px)", maxHeight: "calc(100vh - 88px)", minHeight: 0, overflowX: "hidden", overflowY: (["sales_pos", "purchase", "purchase_return", "purchase_challan", "cash_entry", "bank_entry", "jv_entry"].includes(activeSection) ? "hidden" : "auto"), display: "flex", flexDirection: "column", padding: "4px 8px 6px 8px", width: "100%", boxSizing: "border-box", background: "var(--bg-body)", color: "var(--color-text-dark)" }}>

          {isOwner && activeSection === "home" && (
            <>
              {/* ── DARK DASHBOARD STYLES ── */}
              <style>{`
              @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=Inter:wght@400;500;600&display=swap');
              .dash-wrap { background: transparent; }
              .stat-card {
                background: white;
                border: 1px solid var(--color-border);
                border-radius: 14px;
                padding: 16px;
                position: relative;
                overflow: hidden;
                transition: transform 0.2s, box-shadow 0.2s;
                backdrop-filter: blur(10px);
              }
              .stat-card:hover { transform: translateY(-3px); box-shadow: 0 8px 30px rgba(0,0,0,0.3); }
              .stat-card::before {
                content: '';
                position: absolute;
                top: 0; left: 0; right: 0;
                height: 2px;
                border-radius: 14px 14px 0 0;
              }
              .card-blue::before { background: linear-gradient(90deg, #4f8ef7, #a78bfa); }
              .card-green::before { background: linear-gradient(90deg, #34d399, #059669); }
              .card-purple::before { background: linear-gradient(90deg, #a78bfa, #ec4899); }
              .card-orange::before { background: linear-gradient(90deg, #fb923c, #f59e0b); }
              .card-red::before { background: linear-gradient(90deg, #f87171, #ef4444); }
              .card-cyan::before { background: linear-gradient(90deg, #22d3ee, #3b82f6); }
              .mini-bar {
                height: 4px;
                border-radius: 2px;
                margin-top: 10px;
                background: #e2e8f0;
                overflow: hidden;
              }
              .mini-bar-fill {
                height: 100%;
                border-radius: 2px;
                animation: fillBar 1.2s ease-out forwards;
              }
              @keyframes fillBar { from { width: 0%; } }
              .risk-ring-wrap { position: relative; display: inline-flex; align-items: center; justify-content: center; }
              .risk-ring-wrap svg { transform: rotate(-90deg); }
              .ring-text { position: absolute; text-align: center; }
              .quick-btn {
                background: #f1f5f9;
                border: 1px solid #cbd5e1;
                border-radius: 10px;
                color: var(--color-text-dark);
                padding: 10px 16px;
                cursor: pointer;
                font-size: 12px;
                font-weight: 600;
                transition: all 0.2s;
                letter-spacing: 0.3px;
              }
              .quick-btn:hover { background: #e2e8f0; transform: translateY(-2px); }
              .order-row {
                background: white;
                border: 1px solid var(--color-border);
                border-radius: 10px;
                padding: 12px 16px;
                margin-bottom: 8px;
                transition: background 0.2s;
              }
              .order-row:hover { background: #f1f5f9; }
              .spark-bar {
                display: inline-block;
                width: 6px;
                border-radius: 3px 3px 0 0;
                background: linear-gradient(180deg, #4f8ef7, #a78bfa);
                animation: growBar 0.8s ease-out forwards;
                transform-origin: bottom;
              }
              @keyframes growBar { from { transform: scaleY(0); } to { transform: scaleY(1); } }
            `}</style>

              {(() => {
                const totalRevenue = salesBills.filter(b => !b.isReturn).reduce((s, b) => s + num(b.netAmount), 0);
                const totalPurchase = purchaseBills.reduce((s, b) => s + num(b.netAmount || b.totalAmount || 0), 0);
                const profit = totalRevenue - totalPurchase;
                const lowStock = items.filter(i => i.stock > 0 && i.stock <= (i.minimum || 5));
                const expiredItems = items.filter(i => isExpired(i.expiryDate));
                const expiringSoon = items.filter(i => isExpiringSoon(i.expiryDate) && !isExpired(i.expiryDate));
                const stockRiskPct = items.length ? Math.round(((lowStock.length + expiredItems.length) / items.length) * 100) : 0;
                const stockHealthPct = 100 - stockRiskPct;
                const salesLast7 = [0, 1, 2, 3, 4, 5, 6].map(d => {
                  const dt = new Date(); dt.setDate(dt.getDate() - d);
                  const ds = dt.toISOString().slice(0, 10);
                  return salesBills.filter(b => !b.isReturn && b.date && String(b.date).startsWith(ds)).reduce((s, b) => s + num(b.netAmount), 0);
                }).reverse();
                const maxSales = Math.max(...salesLast7, 1);

                const statCards = [
                  { label: "Total Items", val: items.length, icon: "📦", cls: "card-blue", pct: 70 },
                  { label: "Sales Bills", val: salesBills.filter(b => !b.isReturn).length, icon: "🧾", cls: "card-green", pct: 85 },
                  { label: "Purchase Bills", val: purchaseBills.length, icon: "🛒", cls: "card-purple", pct: 60 }, { label: "Low Stock", val: lowStock.length, icon: "⚠️", cls: "card-red", pct: lowStock.length * 10 },
                  { label: "Expiry Alerts", val: expiredItems.length + expiringSoon.length, icon: "💊", cls: "card-cyan", pct: 50 },
                ];

                const riskCircle = (pct, color, label, size = 80) => {
                  const r = (size - 12) / 2;
                  const circ = 2 * Math.PI * r;
                  const dash = circ * (pct / 100);
                  return (
                    <div className="risk-ring-wrap" style={{ width: size, height: size }}>
                      <svg width={size} height={size}>
                        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="6" />
                        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth="6"
                          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
                          style={{ transition: "stroke-dasharray 1s ease" }} />
                      </svg>
                      <div className="ring-text">
                        <div style={{ fontSize: size > 70 ? "16px" : "12px", fontWeight: "800", color: "var(--color-text-dark)" }}>{pct}%</div>
                        <div style={{ fontSize: "9px", color: "#64748b", marginTop: "1px" }}>{label}</div>
                      </div>
                    </div>
                  );
                };

                return (
                  <>
                    {/* Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                      <div>
                        <div style={{ fontSize: "22px", fontWeight: "800", color: "var(--color-text-dark)", letterSpacing: "-0.5px", fontFamily: "Rajdhani, sans-serif" }}>
                          🏥 Shivdhara Medical
                        </div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "2px" }}>Dashboard Overview</div>
                      </div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button onClick={() => setShowDayEnd(true)} style={{ background: "rgba(139,92,246,0.15)", color: "#7c3aed", border: "1px solid rgba(139,92,246,0.3)", borderRadius: "8px", padding: "7px 14px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>🏁 Day End</button>
                        <button onClick={handleExportData} style={{ background: "rgba(245,158,11,0.15)", color: "#d97706", border: "1px solid rgba(245,158,11,0.3)", borderRadius: "8px", padding: "7px 14px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>⬇️ Backup</button>
                        <label style={{ background: "rgba(22,163,74,0.15)", color: "#16a34a", border: "1px solid rgba(22,163,74,0.3)", borderRadius: "8px", padding: "7px 14px", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
                          ⬆️ Restore
                          <input type="file" accept=".json" onChange={handleImportData} style={{ display: "none" }} />
                        </label>
                      </div>
                    </div>

                    {/* LIVE PROFIT METER */}
                    {(() => {
                      const p = getLiveProfitToday(); const pct = p.sales > 0 ? Math.min(100, Math.round((p.profit / p.sales) * 100)) : 0; return (
                        <div style={{ background: "linear-gradient(135deg,rgba(16,163,74,0.15),rgba(5,150,105,0.1))", border: "1px solid rgba(16,163,74,0.25)", borderRadius: "14px", padding: "16px", marginBottom: "16px", display: "grid", gridTemplateColumns: "1fr 1fr 1fr 120px", gap: "12px", alignItems: "center" }}>
                          <div><div style={{ fontSize: "11px", color: "#64748b", marginBottom: "2px" }}>💰 Today's Sales</div><div style={{ fontSize: "20px", fontWeight: "800", color: "#16a34a" }}>₹{fmt(p.sales, 0)}</div></div>
                          <div><div style={{ fontSize: "11px", color: "#64748b", marginBottom: "2px" }}>🛒 Today's Purchase</div><div style={{ fontSize: "20px", fontWeight: "800", color: "#fb923c" }}>₹{fmt(p.purchase, 0)}</div></div>
                          <div><div style={{ fontSize: "11px", color: "#64748b", marginBottom: "2px" }}>📈 Live Profit</div><div style={{ fontSize: "20px", fontWeight: "800", color: p.profit >= 0 ? "#4ade80" : "#f87171" }}>₹{fmt(p.profit, 0)}</div></div>
                          <div style={{ textAlign: "center" }}>
                            <svg width="90" height="90" style={{ transform: "rotate(-90deg)" }}>
                              <circle cx="45" cy="45" r="35" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
                              <circle cx="45" cy="45" r="35" fill="none" stroke={p.profit >= 0 ? "#4ade80" : "#f87171"} strokeWidth="8" strokeDasharray={`${2 * Math.PI * 35 * (pct / 100)} ${2 * Math.PI * 35}`} strokeLinecap="round" />
                            </svg>
                            <div style={{ fontSize: "13px", fontWeight: "800", color: "var(--color-text-dark)", marginTop: "-56px", position: "relative", zIndex: 1 }}>{pct}%<br /><span style={{ fontSize: "9px", color: "#64748b" }}>Margin</span></div>
                          </div>
                        </div>
                      );
                    })()}

                    {/* NEW FEATURE ALERTS STRIP */}
                    {(() => {
                      const autoDrafts = getAutoPurchaseDrafts();
                      const dues = getDueDateAlerts();
                      const pending = [];
                      const khataUncleared = khataEntries.filter(e => !e.cleared);
                      if (!autoDrafts.length && !dues.length && !pending.length && !khataUncleared.length) return null;
                      return (
                        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "14px" }}>
                          {autoDrafts.length > 0 && <button onClick={() => { setActiveSection("purchase"); }} style={{ background: "rgba(239,68,68,0.15)", color: "#dc2626", border: "1px solid rgba(239,68,68,0.3)", borderRadius: "20px", padding: "5px 12px", cursor: "pointer", fontSize: "11px", fontWeight: "700" }}>🔄 {autoDrafts.length} Auto Reorder Pending</button>}
                          {dues.length > 0 && <button onClick={() => { setActiveSection("masters"); setOwnerSubTab("patients"); }} style={{ background: "rgba(251,146,60,0.15)", color: "#fb923c", border: "1px solid rgba(251,146,60,0.3)", borderRadius: "20px", padding: "5px 12px", cursor: "pointer", fontSize: "11px", fontWeight: "700" }}>💊 {dues.length} Refill Alerts</button>}
                          {pending.length > 0 && <button onClick={() => { setActiveSection("masters"); setOwnerSubTab("prescriptions"); }} style={{ background: "rgba(168,85,247,0.15)", color: "#c084fc", border: "1px solid rgba(168,85,247,0.3)", borderRadius: "20px", padding: "5px 12px", cursor: "pointer", fontSize: "11px", fontWeight: "700" }}>📋 {pending.length} Prescriptions Pending</button>}
                          {khataUncleared.length > 0 && <button onClick={() => { setActiveSection("payments"); setOwnerSubTab("khata"); }} style={{ background: "rgba(250,204,21,0.15)", color: "#facc15", border: "1px solid rgba(250,204,21,0.3)", borderRadius: "20px", padding: "5px 12px", cursor: "pointer", fontSize: "11px", fontWeight: "700" }}>📒 {khataUncleared.length} Khata Pending</button>}
                        </div>
                      );
                    })()}

                    {/* Stat Cards */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))", gap: "12px", marginBottom: "20px" }}>
                      {statCards.map(s => (
                        <div key={s.label} className={"stat-card " + s.cls}>
                          <div style={{ fontSize: "22px", marginBottom: "6px" }}>{s.icon}</div>
                          <div style={{ fontSize: "24px", fontWeight: "800", color: "var(--color-text-dark)", fontFamily: "Rajdhani, sans-serif" }}>{s.val}</div>
                          <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>{s.label}</div>
                          <div className="mini-bar">
                            <div className="mini-bar-fill" style={{ width: Math.min(s.pct, 100) + "%", background: "linear-gradient(90deg, var(--color-primary), #60a5fa)" }} />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Main Grid: Charts + Risk */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "14px", marginBottom: "14px" }}>

                      {/* Sales Chart */}
                      <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "18px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
                          <div>
                            <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-dark)" }}>📈 Sales — Last 7 Days</div>
                            <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>₹{fmt(salesLast7.reduce((a, b) => a + b, 0), 0)} total</div>
                          </div>
                          <div style={{ fontSize: "11px", color: "#4f8ef7", background: "rgba(79,142,247,0.12)", padding: "4px 10px", borderRadius: "20px", border: "1px solid rgba(79,142,247,0.2)" }}>Weekly</div>
                        </div>
                        {/* Bar Chart */}
                        <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", height: "90px", padding: "0 4px" }}>
                          {salesLast7.map((v, i) => {
                            const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
                            const d = new Date(); d.setDate(d.getDate() - (6 - i));
                            const label = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.getDay()];
                            const h = maxSales > 0 ? Math.max((v / maxSales) * 75, 3) : 3;
                            return (
                              <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
                                <div style={{ fontSize: "9px", color: "#64748b" }}>₹{v > 0 ? fmt(v, 0) : "-"}</div>
                                <div style={{
                                  width: "100%", height: h + "px",
                                  background: i === 6 ? "linear-gradient(180deg,#4f8ef7,#a78bfa)" : "linear-gradient(180deg,rgba(79,142,247,0.5),rgba(167,139,250,0.3))",
                                  borderRadius: "4px 4px 0 0",
                                  transition: "height 0.8s ease",
                                  boxShadow: i === 6 ? "0 0 12px rgba(79,142,247,0.4)" : "none"
                                }} />
                                <div style={{ fontSize: "9px", color: "#64748b" }}>{label}</div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Risk Panel */}
                      <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "18px" }}>
                        <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-dark)", marginBottom: "14px" }}>🛡️ Stock Risk</div>
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: "14px" }}>
                          {riskCircle(stockRiskPct, stockRiskPct > 30 ? "#f87171" : "#4ade80", "Risk", 100)}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>⚠️ Low Stock</div>
                            <div style={{ fontSize: "12px", fontWeight: "700", color: "#fb923c" }}>{lowStock.length} items</div>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>💊 Expiring Soon</div>
                            <div style={{ fontSize: "12px", fontWeight: "700", color: "#facc15" }}>{expiringSoon.length} items</div>
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>❌ Expired</div>
                            <div style={{ fontSize: "12px", fontWeight: "700", color: "#dc2626" }}>{expiredItems.length} items</div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Revenue Summary Row */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "12px", marginBottom: "14px" }}>
                      {[
                        { label: "Total Revenue", val: "₹" + fmt(totalRevenue, 0), color: "#16a34a", icon: "💰", bg: "rgba(74,222,128,0.1)" },
                        { label: "Total Purchase", val: "₹" + fmt(totalPurchase, 0), color: "#2563eb", icon: "🛒", bg: "rgba(96,165,250,0.1)" },
                        { label: "Gross Profit", val: "₹" + fmt(profit, 0), color: profit >= 0 ? "#a78bfa" : "#f87171", icon: "📊", bg: profit >= 0 ? "rgba(167,139,250,0.1)" : "rgba(248,113,113,0.1)" },
                      ].map(c => (
                        <div key={c.label} style={{ background: c.bg, border: "1px solid " + c.color + "33", borderRadius: "12px", padding: "14px 16px", display: "flex", alignItems: "center", gap: "12px" }}>
                          <div style={{ fontSize: "24px" }}>{c.icon}</div>
                          <div>
                            <div style={{ fontSize: "18px", fontWeight: "800", color: c.color, fontFamily: "Rajdhani, sans-serif" }}>{c.val}</div>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>{c.label}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Quick Actions */}
                    <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "16px", marginBottom: "14px" }}>
                      <div style={{ fontSize: "13px", fontWeight: "700", color: "#64748b", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "12px" }}>⚡ Quick Actions</div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        {[
                          { label: "🧾 New Sales Bill", action: () => openSalesForm(false), color: "#16a34a" },
                          { label: "🛒 New Purchase", action: () => openPurchaseForm(), color: "#2563eb" },
                          { label: "📦 Add Item", action: () => openItemForm("medicines"), color: "#7c3aed" },
                          { label: "💳 Payment Entry", action: () => openPaymentForm(), color: "#d97706" },
                          { label: "↩️ Sales Return", action: () => openSalesForm(true), color: "#dc2626" },
                        ].map(a => (
                          <button key={a.label} onClick={a.action} style={{
                            background: "rgba(255,255,255,0.06)",
                            border: "1px solid " + a.color + "44",
                            borderRadius: "10px",
                            color: a.color,
                            padding: "9px 16px",
                            cursor: "pointer",
                            fontSize: "12px",
                            fontWeight: "600",
                            transition: "all 0.2s"
                          }}
                            onMouseOver={e => { e.currentTarget.style.background = a.color + "22"; e.currentTarget.style.transform = "translateY(-2px)" }}
                            onMouseOut={e => { e.currentTarget.style.background = "rgba(255,255,255,0.06)"; e.currentTarget.style.transform = "translateY(0)" }}
                          >{a.label}</button>
                        ))}
                      </div>
                    </div>

                    {/* Online Orders */}
                    {([]).length > 0 && (
                      <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "16px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
                          <div style={{ fontSize: "14px", fontWeight: "700", color: "var(--color-text-dark)" }}>📦 Online Orders ({([]).length})</div>
                          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                            {["All", "Pending", "Ready", "Delivered", "Cancelled"].map(s => (
                              <button key={s} onClick={() => setOrderFilter(s)} style={{
                                fontSize: "11px", padding: "4px 12px", borderRadius: "20px", border: "none", cursor: "pointer", fontWeight: "600",
                                background: orderFilter === s ? "linear-gradient(135deg,#4f8ef7,#a78bfa)" : "rgba(255,255,255,0.07)",
                                color: orderFilter === s ? "white" : "#64748b",
                                transition: "all 0.2s"
                              }}>{s}</button>
                            ))}
                          </div>
                        </div>
                        {[...([])].reverse().filter(o => orderFilter === "All" || o.status === orderFilter).map(o => {
                          const ss = STATUS_STYLE[o.status] || STATUS_STYLE.Pending;
                          const [expanded, setExpanded] = [expandedOwnerOrder === o.id, id => setExpandedOwnerOrder(expandedOwnerOrder === id ? null : id)];
                          return (
                            <div key={o.id} className="order-row">
                              <div onClick={() => setExpanded(o.id)} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}>
                                <div>
                                  <div style={{ fontWeight: "700", fontSize: "13px", color: "#e2e8f0" }}>{o.customer?.name || "—"} <span style={{ color: "#64748b", fontWeight: "400", fontSize: "11px" }}>· {o.customer?.phone || ""}</span></div>
                                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "2px" }}>{(o.items || []).length} items · {new Date(o.date).toLocaleString("en-IN")}</div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                  <div style={{ textAlign: "right" }}>
                                    <div style={{ fontWeight: "800", fontSize: "14px", color: "#16a34a" }}>₹{fmt(o.total)}</div>
                                    <span style={{ background: ss.bg, color: ss.color, padding: "2px 8px", borderRadius: "5px", fontSize: "10px", fontWeight: "700" }}>{o.status}</span>
                                  </div>
                                  {expanded ? <ChevronUp size={14} color="#64748b" /> : <ChevronDown size={14} color="#64748b" />}
                                </div>
                              </div>
                              {expanded && (
                                <div style={{ borderTop: "1px solid rgba(255,255,255,0.06)", marginTop: "10px", paddingTop: "10px" }}>
                                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", marginBottom: "10px" }}>
                                    <thead><tr style={{ background: "rgba(255,255,255,0.05)" }}><th style={{ padding: "5px 8px", textAlign: "left", color: "#64748b" }}>Item</th><th style={{ padding: "5px 8px", textAlign: "right", color: "#64748b" }}>Qty</th><th style={{ padding: "5px 8px", textAlign: "right", color: "#64748b" }}>Amount</th></tr></thead>
                                    <tbody>
                                      {(o.items || []).map(item => (
                                        <tr key={item.id} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                                          <td style={{ padding: "5px 8px", color: "#e2e8f0" }}>{getDivision(item.division).icon} {item.name}</td>
                                          <td style={{ padding: "5px 8px", textAlign: "right", color: "#64748b" }}>×{item.quantity}</td>
                                          <td style={{ padding: "5px 8px", textAlign: "right", fontWeight: "700", color: "#2563eb" }}>₹{fmt(num(item.price) * item.quantity)}</td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <div style={{ fontWeight: "800", color: "#16a34a" }}>Total: ₹{fmt(o.total)}</div>
                                    <div style={{ display: "flex", gap: "6px" }}>
                                      {o.status === "Pending" && <button onClick={() => (() => { })(o.id, "Ready")} style={{ background: "rgba(251,146,60,0.2)", color: "#fb923c", border: "1px solid rgba(251,146,60,0.3)", borderRadius: "6px", padding: "5px 10px", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>Mark Ready</button>}
                                      {(o.status === "Pending" || o.status === "Ready") && <button onClick={() => (() => { })(o.id, "Delivered")} style={{ background: "rgba(74,222,128,0.2)", color: "#16a34a", border: "1px solid rgba(74,222,128,0.3)", borderRadius: "6px", padding: "5px 10px", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>Delivered</button>}
                                      {o.status !== "Cancelled" && o.status !== "Delivered" && <button onClick={() => showConfirm("Cancel this order?", () => { (() => { })(o.id, "Cancelled") })} style={{ background: "rgba(248,113,113,0.2)", color: "#dc2626", border: "1px solid rgba(248,113,113,0.3)", borderRadius: "6px", padding: "5px 10px", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>Cancel</button>}
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {([]).filter(o => orderFilter === "All" || o.status === orderFilter).length === 0 && (
                          <div style={{ textAlign: "center", padding: "20px", color: "#475569", fontSize: "13px" }}>No orders found</div>
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: INVENTORY
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "inventory" && (
            <>
              {(() => {
                return (
                  <>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "14px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "24px" }}>📦</span>
                      <div><h2 style={{ margin: 0, fontSize: "17px", fontWeight: "800" }}>Inventory</h2><p style={{ margin: 0, fontSize: "11px", color: "#64748b" }}>All items in stock</p></div>
                      <button onClick={() => openItemForm("")} style={{ ...btn("var(--color-primary)"), fontSize: "12px", marginLeft: "auto" }}><Plus size={13} />Add Item</button>
                      <button onClick={() => { setScannerTarget("inventory"); setShowCameraScanner(true); }}
                        style={{ ...btn("var(--color-primary)"), fontSize: "12px" }}>📷 Scan Barcode</button>
                    </div>
                    {/* Search */}
                    <div style={{ background: "white", borderRadius: "12px", padding: "14px 16px", marginBottom: "16px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-sm)", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: "160px", position: "relative" }}>
                        <Search size={12} style={{ position: "absolute", left: "9px", top: "18px", transform: "translateY(-50%)", color: "#64748b" }} />
                        {(() => {
                          const q = (itemSearch || "").toLowerCase();
                          const filtered = q ? items.filter(i => (i.name || "").toLowerCase().includes(q) || (i.barcode || "") === q || (i.company || "").toLowerCase().includes(q)).slice(0, 15) : [];
                          return (
                            <>
                              <input
                                value={itemSearch}
                                onChange={e => {
                                  setItemSearch(e.target.value);
                                  setItemSearchDropdown(true);
                                  setItemSearchHighlight(0);
                                }}
                                onKeyDown={e => {
                                  if (e.key === "ArrowDown") { e.preventDefault(); setItemSearchHighlight(prev => Math.min(prev + 1, filtered.length - 1)); }
                                  else if (e.key === "ArrowUp") { e.preventDefault(); setItemSearchHighlight(prev => Math.max(prev - 1, 0)); }
                                  else if (e.key === "Enter") {
                                    e.preventDefault();
                                    if (filtered.length > 0 && itemSearchDropdown) {
                                      openItemForm(filtered[itemSearchHighlight].division || "", filtered[itemSearchHighlight]);
                                      setItemSearchDropdown(false);
                                      setItemSearch("");
                                    } else if (q) {
                                      showToast("No item found matching: " + itemSearch, "error");
                                    }
                                  }
                                }}
                                onFocus={() => setItemSearchDropdown(true)}
                                onBlur={() => setTimeout(() => setItemSearchDropdown(false), 200)}
                                placeholder="Search Item or Barcode... + Enter"
                                style={{ ...inp, paddingLeft: "28px", padding: "8px 8px 8px 28px", width: "100%" }}
                              />
                              {itemSearchDropdown && filtered.length > 0 && (
                                <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "var(--shadow-lg)", zIndex: 50, marginTop: "4px", overflow: "hidden" }}>
                                  {filtered.map((i, idx) => (
                                    <div key={i.id} onClick={() => { openItemForm(i.division || "", i); setItemSearchDropdown(false); setItemSearch(""); }} style={{ padding: "8px 12px", cursor: "pointer", background: idx === itemSearchHighlight ? "#f1f5f9" : "white", borderBottom: "1px solid #f1f5f9" }} onMouseEnter={() => setItemSearchHighlight(idx)}>
                                      <div style={{ fontSize: "12px", fontWeight: "600", color: "#1e293b", display: "flex", justifyContent: "space-between" }}>
                                        <span>{i.name}</span>
                                        <span style={{ color: "#3b82f6" }}>₹{i.price}</span>
                                      </div>
                                      <div style={{ fontSize: "10px", color: "#64748b" }}>Stock: {i.stock} {i.unit} | {i.company}</div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...inp, width: "auto" }}>
                        <option value="name">Name A-Z</option>
                        <option value="price_asc">Price ↑</option>
                        <option value="price_desc">Price ↓</option>
                      </select>
                      <label style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "12px", fontWeight: "600", color: "#475569", cursor: "pointer" }}>
                        <input type="checkbox" checked={filterStock} onChange={e => setFilterStock(e.target.checked)} /> In Stock Only
                      </label>
                    </div>
                    {/* Item Form */}
                    {showItemForm && (
                      <div style={{ background: "white", borderRadius: "12px", padding: "24px", marginBottom: "20px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)", animation: "fadeIn 0.15s ease-out" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", paddingBottom: "10px", borderBottom: "1px solid #f1f5f9" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                            <span style={{ fontSize: "18px" }}>📦</span>
                            <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "800", color: "#0f172a" }}>
                              {editingItem ? `Edit Item: ${editingItem.name}` : "Add New Item"}
                            </h3>
                            {editingItem?.code && (
                              <span style={{ fontSize: "11px", fontWeight: "700", background: "#dbeafe", color: "#1e40af", padding: "2px 8px", borderRadius: "4px" }}>
                                Code: {editingItem.code}
                              </span>
                            )}
                            {itemForm.statusOff && (
                              <span style={{ fontSize: "11px", fontWeight: "700", background: "#fee2e2", color: "#991b1b", padding: "2px 8px", borderRadius: "4px" }}>
                                Status: Inactive
                              </span>
                            )}
                          </div>
                          <button onClick={() => { setShowItemForm(false); setEditingItem(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}>
                            <X size={18} />
                          </button>
                        </div>

                        {/* Main Fields Grid */}
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(180px,1fr))", gap: "10px", marginBottom: "14px" }}>
                          {[
                            { k: "name", l: "Item Name *", t: "text" },
                            { k: "code", l: "Item Code", t: "text" },
                            { k: "company", l: "Company", t: "text" },
                            { k: "drugGroup", l: "Drug Group", t: "text" },
                            { k: "pRate", l: "Purchase Rate (PTR)", t: "number" },
                            { k: "sRate", l: "Selling Rate (S.Rate)", t: "number" },
                            { k: "mrp", l: "MRP", t: "number" },
                            { k: "cess", l: "Cess %", t: "number" },
                            { k: "discount", l: "Discount %", t: "number" },
                            { k: "stock", l: "Stock", t: "number" },
                            { k: "unit", l: "Unit", t: "text" },
                            { k: "pack", l: "Pack Size", t: "text" },
                            { k: "minimum", l: "Min Stock Alert", t: "number" },
                            { k: "maximum", l: "Max Stock Limit", t: "number" },
                            { k: "expiryDate", l: "Expiry Date (MM/YY)", t: "text" },
                            { k: "hsn", l: "HSN Code", t: "text" },
                            { k: "barcode", l: "Barcode", t: "text" },
                            { k: "supplier", l: "Supplier", t: "text" },
                            { k: "location", l: "Location", t: "text" },
                            { k: "gst", l: "GST %", t: "number" },
                            { k: "message", l: "Billing Alert Message", t: "text" },
                          ].map(f => (
                            <div key={f.k} style={{ gridColumn: f.k === "name" ? "span 2" : undefined }}>
                              <label style={lbl}>{f.l}</label>
                              <input
                                type={f.t}
                                value={itemForm[f.k] ?? ""}
                                onChange={e => {
                                  let v = e.target.value;
                                  if (f.k === "expiryDate") {
                                    v = v.replace(/[^0-9/]/g, "");
                                    if (v.length === 2 && !v.includes("/") && (itemForm[f.k] || "").length !== 3) v = v + "/";
                                    if (v.length > 5) return;
                                    setItemForm({ ...itemForm, [f.k]: v });
                                    return;
                                  }
                                  setItemForm({ ...itemForm, [f.k]: f.t === "text" ? v.toUpperCase() : v });
                                }}
                                style={{
                                  ...inp,
                                  textTransform: f.k === "expiryDate" ? "none" : f.t === "text" ? "uppercase" : "none",
                                  fontWeight: f.k === "name" ? "700" : undefined
                                }}
                              />
                            </div>
                          ))}
                          <div><label style={lbl}>Category</label><select value={itemForm.division || itemDivision || "medicines"} onChange={e => setItemForm({ ...itemForm, division: e.target.value })} style={inp}>{DIVISIONS.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}</select></div>
                          <div><label style={lbl}>Tax Type</label><select value={itemForm.taxType || "taxable"} onChange={e => setItemForm({ ...itemForm, taxType: e.target.value })} style={inp}><option value="taxable">Taxable</option><option value="exempt">Exempt</option></select></div>
                        </div>

                        {/* ─── PHARMA REGULATORY & BILLING OPTIONS (Matching Legacy Image 6) ─── */}
                        <div style={{ background: "#f8fafc", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "12px 14px", marginBottom: "14px" }}>
                          <div style={{ fontSize: "11px", fontWeight: "700", color: "#475569", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                            Pharma Regulatory & Billing Controls
                          </div>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.scheduleH} onChange={e => setItemForm({ ...itemForm, scheduleH: e.target.checked })} />
                              <span style={{ fontWeight: "600", color: "#334155" }}>Schedule H Drug</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.rxRequired} onChange={e => setItemForm({ ...itemForm, rxRequired: e.target.checked })} />
                              <span style={{ fontWeight: "600", color: "#334155" }}>Without Rx Not Sale</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.tbProduct} onChange={e => setItemForm({ ...itemForm, tbProduct: e.target.checked })} />
                              <span style={{ fontWeight: "700", color: itemForm.tbProduct ? "#991b1b" : "#dc2626", background: itemForm.tbProduct ? "#fee2e2" : "transparent", padding: "1px 5px", borderRadius: "3px" }}>
                                TB Product
                              </span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.breakSaleNotAllowed} onChange={e => setItemForm({ ...itemForm, breakSaleNotAllowed: e.target.checked })} />
                              <span style={{ fontWeight: "600", color: "#334155" }}>Break Sale Not Allowed</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.discountNotAllowed} onChange={e => setItemForm({ ...itemForm, discountNotAllowed: e.target.checked })} />
                              <span style={{ fontWeight: "600", color: "#334155" }}>Discount Not Allowed</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.noMemberPoint} onChange={e => setItemForm({ ...itemForm, noMemberPoint: e.target.checked })} />
                              <span style={{ fontWeight: "600", color: "#334155" }}>No Count in Member Point</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.barcodeNotRequire} onChange={e => setItemForm({ ...itemForm, barcodeNotRequire: e.target.checked })} />
                              <span style={{ fontWeight: "600", color: "#334155" }}>Barcode Not Require</span>
                            </label>
                            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", cursor: "pointer", userSelect: "none" }}>
                              <input type="checkbox" checked={!!itemForm.statusOff} onChange={e => setItemForm({ ...itemForm, statusOff: e.target.checked })} />
                              <span style={{ fontWeight: "700", color: itemForm.statusOff ? "#dc2626" : "#16a34a" }}>
                                {itemForm.statusOff ? "Item Status: OFF (Inactive)" : "Item Status: ON (Active)"}
                              </span>
                            </label>
                          </div>
                        </div>

                        <div style={{ marginBottom: "14px" }}>
                          <label style={lbl}>Description / Notes</label>
                          <textarea value={itemForm.description || ""} onChange={e => setItemForm({ ...itemForm, description: e.target.value })} style={{ ...inp, height: "48px", resize: "vertical" }} placeholder="Additional notes, storage requirements, dosage form..." />
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                            <button
                              type="button"
                              onClick={() => {
                                if (!items || items.length === 0) return;
                                const curIdx = editingItem ? items.findIndex(i => i.id === editingItem.id) : 0;
                                let prevIdx = curIdx - 1;
                                if (prevIdx < 0) prevIdx = items.length - 1;
                                openItemForm(items[prevIdx].division || "", items[prevIdx]);
                              }}
                              style={{ ...btn("#475569"), fontSize: "11px", padding: "6px 10px" }}
                              title="Previous Medicine"
                            >
                              <ChevronLeft size={13} /> Prev
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!items || items.length === 0) return;
                                const curIdx = editingItem ? items.findIndex(i => i.id === editingItem.id) : 0;
                                let nextIdx = curIdx + 1;
                                if (nextIdx >= items.length) nextIdx = 0;
                                openItemForm(items[nextIdx].division || "", items[nextIdx]);
                              }}
                              style={{ ...btn("#475569"), fontSize: "11px", padding: "6px 10px" }}
                              title="Next Medicine"
                            >
                              Next <ChevronRight size={13} />
                            </button>
                          </div>

                          <div style={{ display: "flex", gap: "8px" }}>
                            <button onClick={() => { setShowItemForm(false); setEditingItem(null); }} style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), fontSize: "12px" }}>
                              <X size={13} /> Cancel
                            </button>
                            {!editingItem && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await handleSaveItem();
                                  openItemForm(itemForm.division || "medicines");
                                }}
                                style={{ ...btn("#0284c7"), fontSize: "12px", fontWeight: "700" }}
                              >
                                ⚡ Save & Continue
                              </button>
                            )}
                            <button onClick={handleSaveItem} style={{ ...btn("var(--color-primary)"), fontSize: "12px", fontWeight: "800" }}>
                              <CheckCircle size={13} /> {editingItem ? "Update Item" : "Save Item"}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                    {/* Items Grid is Hidden (Search to Edit Workflow) */}
                    {!showItemForm && (
                      <div style={{ textAlign: "center", padding: "80px 20px", color: "#64748b", background: "white", borderRadius: "8px", border: "1px dashed var(--color-border)", marginTop: "20px" }}>
                        <div style={{ fontSize: "44px", opacity: 0.5 }}>📦</div>
                        <p style={{ marginTop: "16px", fontWeight: "600", fontSize: "16px" }}>Search Item Name or Barcode to Edit</p>
                        <p style={{ fontSize: "13px", opacity: 0.7, marginTop: "6px" }}>Type in the search box above and press Enter to edit an existing item.</p>
                        <button onClick={() => openItemForm("")} style={{ ...btn("var(--color-primary)"), margin: "16px auto 0" }}><Plus size={13} />Add New Item</button>
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: PURCHASE BILL
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "purchase" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>🛒 Purchase Bills ({purchaseBills.length})</h2>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "#64748b" }} />
                  {(() => {
                    const q = (purchaseBillSearch || "").toLowerCase();
                    const filtered = q ? purchaseBills.filter(b => (String(b.entryNo) || "").toLowerCase().includes(q) || (b.billNo || "").toLowerCase().includes(q) || (b.partyName || "").toLowerCase().includes(q) || matchesDate(b.billDate || b.date, q)).slice(0, 15) : [];
                    return (
                      <>
                        <input
                          placeholder="Search Bill# / Party / Entry / Date... + Enter"
                          value={purchaseBillSearch || ""}
                          onChange={e => {
                            setPurchaseBillSearch(e.target.value);
                            setPurchaseBillSearchDropdown(true);
                            setPurchaseBillSearchHighlight(0);
                          }}
                          onKeyDown={e => {
                            if (e.key === "ArrowDown") { e.preventDefault(); setPurchaseBillSearchHighlight(prev => Math.min(prev + 1, filtered.length - 1)); }
                            else if (e.key === "ArrowUp") { e.preventDefault(); setPurchaseBillSearchHighlight(prev => Math.max(prev - 1, 0)); }
                            else if (e.key === "Enter") {
                              e.preventDefault();
                              if (filtered.length > 0 && purchaseBillSearchDropdown) {
                                openPurchaseForm(filtered[purchaseBillSearchHighlight]);
                                setPurchaseBillSearchDropdown(false);
                                setPurchaseBillSearch("");
                              } else if (q) {
                                const match = purchaseBills.find(b => (String(b.entryNo) || "").toLowerCase() === q || (b.billNo || "").toLowerCase() === q || (b.partyName || "").toLowerCase() === q || matchesDate(b.billDate || b.date, q));
                                if (match) {
                                  openPurchaseForm(match);
                                  setPurchaseBillSearchDropdown(false);
                                  setPurchaseBillSearch("");
                                } else {
                                  showToast("No purchase bill found matching: " + purchaseBillSearch, "error");
                                }
                              }
                            }
                          }}
                          onFocus={() => setPurchaseBillSearchDropdown(true)}
                          onBlur={() => setTimeout(() => setPurchaseBillSearchDropdown(false), 200)}
                          style={{ ...inp, width: "300px", paddingLeft: "30px", borderRadius: "20px", background: "#f8fafc" }}
                        />
                        {purchaseBillSearchDropdown && filtered.length > 0 && (
                          <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "var(--shadow-lg)", zIndex: 50, marginTop: "4px", overflow: "hidden" }}>
                            {filtered.map((b, idx) => (
                              <div key={b.id} onClick={() => { openPurchaseForm(b); setPurchaseBillSearchDropdown(false); setPurchaseBillSearch(""); }} style={{ padding: "8px 12px", cursor: "pointer", background: idx === purchaseBillSearchHighlight ? "#f1f5f9" : "white", borderBottom: "1px solid #f1f5f9" }} onMouseEnter={() => setPurchaseBillSearchHighlight(idx)}>
                                <div style={{ fontSize: "12px", fontWeight: "600", color: "#1e293b" }}>Entry #{b.entryNo} — {b.partyName}</div>
                                <div style={{ fontSize: "10px", color: "#64748b" }}>Bill: {b.billNo || "N/A"} | Amt: ₹{fmt(b.total)}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* ══════════════════════════════════════════
            OWNER: PURCHASE BILL (ENTRY & AUDIT)
        ══════════════════════════════════════════ */}
              {showPurchaseForm && (
                <div style={{ background: "white", borderRadius: "8px", padding: "10px 14px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)", display: "flex", flexDirection: "column", gap: "8px", height: "calc(100vh - 48px)", maxHeight: "calc(100vh - 48px)", overflow: "hidden" }}>

                  {/* ── TOP HEADER / TOOLBAR ── */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)", paddingBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <span style={{ fontWeight: "800", fontSize: "14px", color: "var(--color-primary)", display: "flex", alignItems: "center", gap: "6px" }}>
                        <Truck size={16} /> Purchase Bill Entry
                      </span>

                      {/* Bill Series & Entry No */}
                      <div style={{ display: "flex", alignItems: "center", background: "#f1f5f9", padding: "2px 8px", borderRadius: "6px", border: "1px solid var(--color-border)", gap: "4px" }}>
                        <span style={{ fontSize: "11px", color: "#64748b", fontWeight: "600" }}>Entry:</span>
                        <input
                          value={purchaseForm.billSeries || "G"}
                          onChange={e => setPurchaseForm({ ...purchaseForm, billSeries: e.target.value.toUpperCase() })}
                          maxLength={3}
                          style={{ width: "24px", textAlign: "center", fontWeight: "800", background: "white", border: "1px solid #cbd5e1", borderRadius: "3px", padding: "1px", fontSize: "11px" }}
                          title="Bill Series (e.g. G, A, R)"
                        />
                        <input
                          value={purchaseForm.entryNo || ""}
                          readOnly
                          style={{ width: "40px", textAlign: "center", fontWeight: "800", background: "#ecfdf5", border: "1px solid #a7f3d0", borderRadius: "3px", padding: "1px", fontSize: "11px", color: "#065f46" }}
                          title="Sequential Entry Number"
                        />
                      </div>

                      {/* Sequential Nav */}
                      <div style={{ display: "flex", gap: "2px" }}>
                        <button onClick={handlePrevPurchaseBill} style={{ ...btn("#f1f5f9", "#334155"), padding: "2px 7px", fontSize: "11px", border: "1px solid #cbd5e1" }} title="Previous Purchase Bill">◀ Prev</button>
                        <button onClick={handleNextPurchaseBill} style={{ ...btn("#f1f5f9", "#334155"), padding: "2px 7px", fontSize: "11px", border: "1px solid #cbd5e1" }} title="Next Purchase Bill">Next ▶</button>
                      </div>

                      {/* Tax Mode Toggle */}
                      <select
                        value={purchaseForm.taxType || "exclusive"}
                        onChange={e => setPurchaseForm({ ...purchaseForm, taxType: e.target.value })}
                        style={{ ...inp, width: "auto", padding: "2px 6px", height: "24px", fontSize: "11px", fontWeight: "700", background: "#eff6ff", color: "#1d4ed8", borderColor: "#bfdbfe" }}
                      >
                        <option value="exclusive">TAX (Exclusive)</option>
                        <option value="inclusive">RETAIL (Inclusive)</option>
                      </select>

                      {/* Tax Zone Badge */}
                      <select
                        value={purchaseForm.taxZone || "sgst_ugst"}
                        onChange={e => setPurchaseForm({ ...purchaseForm, taxZone: e.target.value })}
                        style={{ ...inp, width: "auto", padding: "2px 6px", height: "24px", fontSize: "11px", fontWeight: "600" }}
                      >
                        <option value="sgst_ugst">RD (Within State - SGST/CGST)</option>
                        <option value="igst">RD (Outside State - IGST)</option>
                        <option value="exempt">Tax Exempt</option>
                      </select>

                      {/* New MRP Alert Indicator */}
                      {(() => {
                        const newMrpCount = purchaseItems.filter((pi: any) => {
                          const found = items.find((i: any) => i.id === pi.itemId || i.name === pi.itemName);
                          return found && num(pi.mrp) > 0 && num(found.mrp || found.price) > 0 && num(pi.mrp) !== num(found.mrp || found.price);
                        }).length;
                        return (
                          <span style={{ fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "12px", background: newMrpCount > 0 ? "#fef3c7" : "#f1f5f9", color: newMrpCount > 0 ? "#b45309" : "#64748b", border: "1px solid " + (newMrpCount > 0 ? "#fde68a" : "#e2e8f0") }}>
                            🏷️ {newMrpCount} New MRP
                          </span>
                        );
                      })()}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <button
                        onClick={() => setShowCreditNoteModal(true)}
                        style={{ ...btn("#f8fafc", "#475569"), border: "1px solid #cbd5e1", padding: "3px 8px", fontSize: "11px" }}
                        title="Address F4 / Credit Note F5"
                      >
                        📑 Address F4 / Cr Note F5
                      </button>
                      <button onClick={() => setShowPurchaseForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={16} /></button>
                    </div>
                  </div>

                  {/* Lock Status Banner */}
                  {(() => {
                    const check = isDateLocked("purchase", purchaseForm.billDate || purchaseForm.entryDate || today());
                    if (!check.isLocked) return null;
                    return (
                      <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", padding: "6px 12px", display: "flex", alignItems: "center", gap: "8px", color: "#dc2626", fontSize: "12px", fontWeight: "600" }}>
                        <span>🔒</span>
                        <span>This date ({new Date(purchaseForm.billDate || purchaseForm.entryDate || today()).toLocaleDateString("en-IN")}) is <strong>LOCKED by Supervisor</strong> ({check.label}). Saving and deletion are blocked.</span>
                      </div>
                    );
                  })()}

                  {/* ── HEADER FORM FIELDS ── */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(135px, 1fr))", gap: "6px", background: "#f8fafc", borderRadius: "6px", padding: "8px 10px", border: "1px solid var(--color-border)" }}>
                    {/* Party Name */}
                    <div style={{ gridColumn: "span 2" }}>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "700" }}>Party / Supplier Name *</label>
                      <input
                        list="supp-list"
                        value={purchaseForm.partyName || ""}
                        onChange={e => {
                          const s = suppliers.find((x: any) => x.name === e.target.value);
                          setPurchaseForm({
                            ...purchaseForm,
                            partyName: e.target.value,
                            supplierId: s?.id || "",
                            addressF4: s?.address || purchaseForm.addressF4 || ""
                          });
                        }}
                        placeholder="Select or type Supplier Name..."
                        style={{ ...inp, fontWeight: "600" }}
                      />
                      <datalist id="supp-list">
                        {suppliers.map((s: any) => (
                          <option key={s.id} value={s.name}>{s.mobile ? `(${s.mobile})` : ""}</option>
                        ))}
                      </datalist>
                    </div>

                    {/* Bill No */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Party Bill No</label>
                      <input
                        value={purchaseForm.billNo || ""}
                        onChange={e => setPurchaseForm({ ...purchaseForm, billNo: e.target.value })}
                        placeholder="Bill / Invoice No"
                        style={{ ...inp, fontWeight: "600" }}
                      />
                    </div>

                    {/* Bill Date */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Bill Date</label>
                      <input
                        type="date"
                        value={purchaseForm.billDate || today()}
                        onChange={e => setPurchaseForm({ ...purchaseForm, billDate: e.target.value })}
                        style={inp}
                      />
                    </div>

                    {/* Entry Date */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Entry Date</label>
                      <input
                        type="date"
                        value={purchaseForm.entryDate || today()}
                        onChange={e => setPurchaseForm({ ...purchaseForm, entryDate: e.target.value })}
                        style={inp}
                      />
                    </div>

                    {/* Scheme Disc (SCH DISC) */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>SCH DISC %</label>
                      <input
                        type="number"
                        value={purchaseForm.schDisc || "0"}
                        onChange={e => setPurchaseForm({ ...purchaseForm, schDisc: e.target.value })}
                        placeholder="Scheme %"
                        style={inp}
                      />
                    </div>

                    {/* Payment Mode */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Payment Mode</label>
                      <select
                        value={purchaseForm.paymentMode || "cash"}
                        onChange={e => setPurchaseForm({ ...purchaseForm, paymentMode: e.target.value })}
                        style={inp}
                      >
                        <option value="cash">Cash</option>
                        <option value="credit">Credit (Udhar)</option>
                        <option value="cheque">Cheque</option>
                        <option value="neft">NEFT / UPI</option>
                      </select>
                    </div>

                    {/* Checkboxes: GST Inclusive, GST on Free, Order */}
                    <div style={{ display: "flex", gap: "10px", alignItems: "center", paddingTop: "14px", gridColumn: "span 2" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "var(--color-text-dark)", fontWeight: "600" }}>
                        <input
                          type="checkbox"
                          checked={!!purchaseForm.gstInclusive}
                          onChange={e => setPurchaseForm({ ...purchaseForm, gstInclusive: e.target.checked })}
                          style={{ width: "13px", height: "13px" }}
                        />
                        GST Inclusive
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "var(--color-text-dark)", fontWeight: "600" }}>
                        <input
                          type="checkbox"
                          checked={!!purchaseForm.gstOnFree}
                          onChange={e => setPurchaseForm({ ...purchaseForm, gstOnFree: e.target.checked })}
                          style={{ width: "13px", height: "13px" }}
                        />
                        GST on Free
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "#1d4ed8", fontWeight: "700" }}>
                        <input
                          type="checkbox"
                          checked={!!purchaseForm.isOrder}
                          onChange={e => setPurchaseForm({ ...purchaseForm, isOrder: e.target.checked })}
                          style={{ width: "13px", height: "13px" }}
                        />
                        Order / Challan
                      </label>
                    </div>
                  </div>

                  {/* ── PURCHASE ITEMS GRID (MATCHES LEGACY VISUAL INFOSOFT COLS) ── */}
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "auto", border: "1px solid var(--color-border)", borderRadius: "6px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                      <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                        <tr style={{ background: "#f1f5f9" }}>
                          {[
                            { l: "No", w: "32px", a: "center" },
                            { l: "Item Name *", w: "210px", a: "left" },
                            { l: "Unit", w: "55px", a: "center" },
                            { l: "Batch", w: "85px", a: "left" },
                            { l: "Exp Dt", w: "68px", a: "center" },
                            { l: "MRP", w: "68px", a: "right" },
                            { l: "Qty", w: "52px", a: "center" },
                            { l: "Fr", w: "46px", a: "center" },
                            { l: "PTR", w: "68px", a: "right" },
                            { l: "D%", w: "50px", a: "center" },
                            { l: "Disc", w: "65px", a: "right" },
                            { l: "BASE", w: "70px", a: "right" },
                            { l: "Gst%", w: "58px", a: "center" },
                            { l: "Amount", w: "80px", a: "right" },
                            { l: "L.P.", w: "65px", a: "right" },
                            { l: "Locat.", w: "58px", a: "center" },
                            { l: "", w: "30px", a: "center" },
                          ].map(h => (
                            <th
                              key={h.l}
                              style={{
                                width: h.w,
                                minWidth: h.w,
                                padding: "5px 4px",
                                textAlign: h.a as any,
                                fontWeight: "700",
                                color: "var(--color-text-dark)",
                                fontSize: "11px",
                                whiteSpace: "nowrap",
                                borderBottom: "1px solid #cbd5e1",
                                boxSizing: "border-box"
                              }}
                            >
                              {h.l}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseItems.map((pi: any, idx: number) => {
                          const isRowActive = activePurchaseItemIdx === idx;
                          return (
                            <tr
                              key={idx}
                              onClick={() => setActivePurchaseItemIdx(idx)}
                              style={{
                                borderBottom: "1px solid #e2e8f0",
                                background: isRowActive ? "#f0fdf4" : idx % 2 === 0 ? "white" : "#fafafa"
                              }}
                            >
                              {/* No */}
                              <td style={{ width: "32px", minWidth: "32px", padding: "3px 4px", textAlign: "center", fontWeight: "600", color: "#64748b", fontSize: "11px", boxSizing: "border-box" }}>
                                {idx + 1}
                              </td>

                              {/* Item Name (Compact 210px width) */}
                              <td style={{ width: "210px", minWidth: "210px", padding: "2px 4px", position: "relative", boxSizing: "border-box" }}>
                                {(() => {
                                  const q = (purchaseItemSearch[idx] || "").toLowerCase();
                                  const filtered = items.filter((i: any) => !q || (i.name || "").toLowerCase().includes(q) || (i.company || "").toLowerCase().includes(q));
                                  const hi = purchaseItemHighlight[idx] || 0;
                                  const selectItem = (i: any) => {
                                    updatePurchaseItem(idx, "itemId", i.id);
                                    setActivePurchaseItemIdx(idx);
                                    setPurchaseItemSearch((prev: any) => ({ ...prev, [idx]: undefined }));
                                    setPurchaseItemHighlight((prev: any) => ({ ...prev, [idx]: 0 }));
                                    setPurchaseItemDropdown(null);
                                  };
                                  return (
                                    <>
                                      <input
                                        value={purchaseItemSearch[idx] !== undefined ? purchaseItemSearch[idx] : (pi.itemName || "")}
                                        onChange={e => {
                                          const r = e.target.getBoundingClientRect();
                                          setPurchaseDropdownPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: Math.max(r.width, 240) });
                                          setPurchaseItemSearch({ ...purchaseItemSearch, [idx]: e.target.value });
                                          setPurchaseItemHighlight({ ...purchaseItemHighlight, [idx]: 0 });
                                          setPurchaseItemDropdown(idx);
                                          setActivePurchaseItemIdx(idx);
                                        }}
                                        onFocus={e => {
                                          const r = e.target.getBoundingClientRect();
                                          setPurchaseDropdownPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: Math.max(r.width, 240) });
                                          setPurchaseItemSearch((prev: any) => ({ ...prev, [idx]: prev[idx] ?? "" }));
                                          setPurchaseItemHighlight((prev: any) => ({ ...prev, [idx]: 0 }));
                                          setPurchaseItemDropdown(idx);
                                          setActivePurchaseItemIdx(idx);
                                        }}
                                        onBlur={() => setTimeout(() => setPurchaseItemDropdown(null), 200)}
                                        placeholder="Search medicine..."
                                        style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 6px", height: "24px", fontSize: "11px", fontWeight: "600" }}
                                        autoComplete="off"
                                        data-pf={`${idx}-item`}
                                        onKeyDown={e => {
                                          if (purchaseItemDropdown === idx && filtered.length > 0) {
                                            if (e.key === "ArrowDown") { e.preventDefault(); setPurchaseItemHighlight((prev: any) => ({ ...prev, [idx]: Math.min((prev[idx] || 0) + 1, filtered.length - 1) })); return; }
                                            if (e.key === "ArrowUp") { e.preventDefault(); setPurchaseItemHighlight((prev: any) => ({ ...prev, [idx]: Math.max((prev[idx] || 0) - 1, 0) })); return; }
                                            if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); const item = filtered[hi]; if (item) { selectItem(item); } return; }
                                          }
                                          if (e.key === "Enter") {
                                            const query = (purchaseItemSearch[idx] !== undefined ? purchaseItemSearch[idx] : (pi.itemName || "")).trim();
                                            if (query && filtered.length === 0) {
                                              e.preventDefault();
                                              e.stopPropagation();
                                              setStockEntryInitialName(query);
                                              setStockEntryTargetIdx(idx);
                                              setPurchaseItemDropdown(null);
                                              setStockEntryModalOpen(true);
                                              return;
                                            }
                                            if (purchaseItemDropdown !== idx) { focusNext(e, idx, "item"); }
                                          }
                                        }}
                                      />
                                      {purchaseItemDropdown === idx && (purchaseItemSearch[idx] || "").length >= 0 && (
                                        <div style={{ position: "fixed", top: purchaseDropdownPos.top, left: purchaseDropdownPos.left, zIndex: 9999, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "0 8px 24px rgba(0,0,0,0.15)", minWidth: purchaseDropdownPos.width }}>
                                          {filtered.map((i: any, pos: number) => (
                                            <div
                                              key={i.id}
                                              onMouseDown={() => selectItem(i)}
                                              onMouseEnter={() => setPurchaseItemHighlight((prev: any) => ({ ...prev, [idx]: pos }))}
                                              style={{ padding: "6px 10px", cursor: "pointer", borderBottom: "1px solid #e9ecef", fontSize: "11px", display: "flex", justifyContent: "space-between", alignItems: "center", background: pos === hi ? "#eff6ff" : "white" }}
                                            >
                                              <div>
                                                <strong>{i.name}</strong>
                                                <div style={{ fontSize: "10px", color: "#64748b" }}>{i.company || "Generic"} | Stock: {i.stock || 0}</div>
                                              </div>
                                              <span style={{ color: "#16a34a", fontWeight: "700", fontSize: "11px" }}>₹{i.price || i.mrp}</span>
                                            </div>
                                          ))}
                                          {filtered.length === 0 && (
                                            <div
                                              onMouseDown={() => {
                                                const query = (purchaseItemSearch[idx] !== undefined ? purchaseItemSearch[idx] : (pi.itemName || "")).trim();
                                                setStockEntryInitialName(query);
                                                setStockEntryTargetIdx(idx);
                                                setPurchaseItemDropdown(null);
                                                setStockEntryModalOpen(true);
                                              }}
                                              style={{ padding: "8px 10px", color: "#0284c7", fontSize: "11px", textAlign: "center", cursor: "pointer", background: "#f0f9ff", fontWeight: "700" }}
                                            >
                                              ➕ Item not found. Press Enter to open Stock Entry Itemwise
                                            </div>
                                          )}
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}
                              </td>

                              {/* Unit */}
                              <td style={{ width: "55px", minWidth: "55px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.unit || ""}
                                  onChange={e => updatePurchaseItem(idx, "unit", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "unit")}
                                  data-pf={`${idx}-unit`}
                                  placeholder="Unit"
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                  title="Unit (e.g. 10T, 1B)"
                                />
                              </td>

                              {/* Batch */}
                              <td style={{ width: "85px", minWidth: "85px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.batchNo || ""}
                                  onChange={e => updatePurchaseItem(idx, "batchNo", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "batchNo")}
                                  placeholder="Batch"
                                  data-pf={`${idx}-batchNo`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 4px", height: "24px", fontSize: "11px" }}
                                />
                              </td>

                              {/* Exp Dt (MM/YY) */}
                              <td style={{ width: "68px", minWidth: "68px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.expiryDate || ""}
                                  onChange={e => {
                                    let v = e.target.value.replace(/[^0-9/]/g, "");
                                    if (v.length === 2 && !v.includes("/") && pi.expiryDate?.length !== 3) v = v + "/";
                                    if (v.length > 5) return;
                                    updatePurchaseItem(idx, "expiryDate", v);
                                  }}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "expiryDate")}
                                  placeholder="MM/YY"
                                  data-pf={`${idx}-expiryDate`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "11px", textAlign: "center", letterSpacing: "1px" }}
                                />
                              </td>

                              {/* MRP */}
                              <td style={{ width: "68px", minWidth: "68px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.mrp || ""}
                                  onChange={e => updatePurchaseItem(idx, "mrp", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "mrp")}
                                  placeholder="MRP"
                                  data-pf={`${idx}-mrp`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 3px", height: "24px", fontSize: "11px", textAlign: "right" }}
                                />
                              </td>

                              {/* Qty */}
                              <td style={{ width: "52px", minWidth: "52px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.qty || ""}
                                  onChange={e => updatePurchaseItem(idx, "qty", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "qty")}
                                  placeholder="Qty"
                                  data-pf={`${idx}-qty`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "11px", textAlign: "center", fontWeight: "700" }}
                                />
                              </td>

                              {/* Fr (Free Qty) */}
                              <td style={{ width: "46px", minWidth: "46px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.freeQty || ""}
                                  onChange={e => updatePurchaseItem(idx, "freeQty", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "freeQty")}
                                  placeholder="Free"
                                  data-pf={`${idx}-freeQty`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "11px", textAlign: "center" }}
                                />
                              </td>

                              {/* PTR */}
                              <td style={{ width: "68px", minWidth: "68px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.ptr || ""}
                                  onChange={e => updatePurchaseItem(idx, "ptr", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "ptr")}
                                  placeholder="PTR"
                                  data-pf={`${idx}-ptr`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 3px", height: "24px", fontSize: "11px", textAlign: "right", fontWeight: "700" }}
                                />
                              </td>

                              {/* D% */}
                              <td style={{ width: "50px", minWidth: "50px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.disc || "0"}
                                  onChange={e => updatePurchaseItem(idx, "disc", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "disc")}
                                  placeholder="D%"
                                  data-pf={`${idx}-disc`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "11px", textAlign: "center" }}
                                />
                              </td>

                              {/* Disc Amt */}
                              <td style={{ width: "65px", minWidth: "65px", padding: "3px 4px", fontWeight: "700", color: "#ef4444", textAlign: "right", fontSize: "11px", whiteSpace: "nowrap", boxSizing: "border-box" }}>
                                ₹{fmt(num(pi.ptr) * int(pi.qty) * num(pi.disc) / 100)}
                              </td>

                              {/* BASE (Taxable) */}
                              <td style={{ width: "70px", minWidth: "70px", padding: "3px 4px", fontWeight: "700", color: "var(--color-primary)", textAlign: "right", fontSize: "11px", whiteSpace: "nowrap", boxSizing: "border-box" }}>
                                ₹{fmt(num(pi.ptr) * int(pi.qty) * (1 - num(pi.disc) / 100))}
                              </td>

                              {/* GST% */}
                              <td style={{ width: "58px", minWidth: "58px", padding: "2px", boxSizing: "border-box" }}>
                                <select
                                  value={pi.gst || "5"}
                                  onChange={e => updatePurchaseItem(idx, "gst", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "gst")}
                                  data-pf={`${idx}-gst`}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "1px 1px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                >
                                  {GST_RATES.map((r: any) => <option key={r} value={r}>{r}%</option>)}
                                </select>
                              </td>

                              {/* Amount */}
                              <td style={{ width: "80px", minWidth: "80px", padding: "3px 4px", fontWeight: "800", color: "#2563eb", textAlign: "right", fontSize: "11px", whiteSpace: "nowrap", boxSizing: "border-box" }}>
                                ₹{fmt(pi.amount || 0)}
                              </td>

                              {/* L.P. (Last Purchase Rate) */}
                              <td style={{ width: "65px", minWidth: "65px", padding: "3px 4px", color: "#475569", textAlign: "right", fontSize: "10px", whiteSpace: "nowrap", boxSizing: "border-box" }}>
                                {pi.lastPurchaseRate ? `₹${fmt(pi.lastPurchaseRate)}` : "—"}
                              </td>

                              {/* Locat. (Rack / Location) */}
                              <td style={{ width: "58px", minWidth: "58px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.location || ""}
                                  onChange={e => updatePurchaseItem(idx, "location", e.target.value)}
                                  onFocus={() => setActivePurchaseItemIdx(idx)}
                                  onKeyDown={e => focusNext(e, idx, "location")}
                                  data-pf={`${idx}-location`}
                                  placeholder="Loc"
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                  title="Rack / Shelf Location"
                                />
                              </td>

                              {/* Delete Row */}
                              <td style={{ width: "30px", minWidth: "30px", padding: "2px", textAlign: "center", boxSizing: "border-box" }}>
                                <button
                                  onClick={() => removePurchaseItem(idx)}
                                  style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", borderRadius: "4px", padding: "2px 4px", cursor: "pointer" }}
                                  title="Remove row"
                                >
                                  <X size={11} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ borderTop: "2px solid var(--color-border)", background: "#f8fafc" }}>
                          <td colSpan={10} style={{ padding: "5px 8px", fontWeight: "700", textAlign: "right", fontSize: "11px", color: "#64748b" }}>TOTALS →</td>
                          <td style={{ padding: "5px 4px", fontWeight: "800", textAlign: "right", fontSize: "11px", color: "#ef4444", whiteSpace: "nowrap" }}>
                            ₹{fmt(purchaseItems.reduce((s: any, pi: any) => s + num(pi.ptr) * int(pi.qty) * num(pi.disc) / 100, 0))}
                          </td>
                          <td style={{ padding: "5px 4px", fontWeight: "800", textAlign: "right", fontSize: "11px", color: "var(--color-primary)", whiteSpace: "nowrap" }}>
                            ₹{fmt(purchaseItems.reduce((s: any, pi: any) => s + num(pi.ptr) * int(pi.qty) * (1 - num(pi.disc) / 100), 0))}
                          </td>
                          <td></td>
                          <td style={{ padding: "5px 4px", fontWeight: "800", textAlign: "right", fontSize: "12px", color: "#16a34a", whiteSpace: "nowrap" }}>
                            ₹{fmt(purchaseItems.reduce((s: any, pi: any) => s + num(pi.amount || 0), 0))}
                          </td>
                          <td colSpan={3}></td>
                        </tr>
                        <tr style={{ background: "#eff6ff", borderTop: "1px solid #bfdbfe" }}>
                          <td colSpan={10} style={{ padding: "4px 8px", fontWeight: "700", textAlign: "right", fontSize: "10px", color: "#1d4ed8" }}>GST BREAKDOWN →</td>
                          <td colSpan={7} style={{ padding: "4px 8px", fontWeight: "700", fontSize: "10px", color: "#1d4ed8", textAlign: "right" }}>
                            {(() => {
                              const gT = purchaseItems.reduce((s: any, pi: any) => s + num(pi.ptr) * int(pi.qty) * (1 - num(pi.disc) / 100) * num(pi.gst) / 100, 0);
                              return `SGST: ₹${fmt(gT / 2)} | CGST: ₹${fmt(gT / 2)} | IGST: ₹${fmt(gT)}`;
                            })()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* ── ACTIVE ITEM DETAILS CARD & SUMMARY BOX (MATCHES TRANSECTION.PDF PAGE 3) ── */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "10px", alignItems: "start" }}>

                    {/* Left: Active Item Details Box */}
                    {(() => {
                      const cur = purchaseItems[activePurchaseItemIdx] || purchaseItems[0] || {};
                      const itemMaster = items.find((i: any) => i.id === cur.itemId || i.name === cur.itemName);
                      return (
                        <div style={{ background: "#f8fafc", border: "1px solid var(--color-border)", borderRadius: "6px", padding: "8px 12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: "4px" }}>
                            <span style={{ fontSize: "12px", fontWeight: "800", color: "#0f172a" }}>
                              💊 {cur.itemName || "Select an item to view live master details"}
                            </span>
                            {cur.batchNo && (
                              <span style={{ fontSize: "10px", background: "#ecfdf5", color: "#065f46", padding: "1px 6px", borderRadius: "4px", fontWeight: "700" }}>
                                Batch: {cur.batchNo} ({cur.expiryDate || "No Exp"})
                              </span>
                            )}
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px", fontSize: "11px" }}>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Company:</span>
                              <strong style={{ color: "#334155" }}>{cur.company || itemMaster?.company || "—"}</strong>
                            </div>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Packing:</span>
                              <strong style={{ color: "#334155" }}>{cur.packing || cur.unit || itemMaster?.packing || itemMaster?.unit || "—"}</strong>
                            </div>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Location:</span>
                              <strong style={{ color: "#1d4ed8" }}>📍 {cur.location || itemMaster?.location || itemMaster?.rack || "—"}</strong>
                            </div>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Current Stock:</span>
                              <strong style={{ color: (itemMaster?.stock || 0) > 0 ? "#16a34a" : "#dc2626" }}>{itemMaster?.stock || cur.stock || 0} Units</strong>
                            </div>
                          </div>
                          {/* Bill Remark / Message Input */}
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", whiteSpace: "nowrap" }}>Msg:</span>
                            <input
                              value={purchaseForm.billMsg || ""}
                              onChange={e => setPurchaseForm({ ...purchaseForm, billMsg: e.target.value })}
                              placeholder="Distributor / Purchase remark or note (e.g. Delivery memo, Transport ref)..."
                              style={{ ...inp, height: "24px", fontSize: "11px", padding: "2px 6px" }}
                            />
                          </div>
                        </div>
                      );
                    })()}

                    {/* Right: Summary & Adjustments Box */}
                    {(() => {
                      const base = purchaseItems.reduce((s: any, pi: any) => s + num(pi.ptr) * int(pi.qty), 0);
                      const discAmt = purchaseItems.reduce((s: any, pi: any) => s + num(pi.ptr) * int(pi.qty) * num(pi.disc) / 100, 0);
                      const taxable = base - discAmt;
                      const gstTotal = purchaseItems.reduce((s: any, pi: any) => { const b = num(pi.ptr) * int(pi.qty) * (1 - num(pi.disc) / 100); return s + b * num(pi.gst) / 100; }, 0);
                      const total = taxable + gstTotal;
                      const netTotal = total - num(purchaseForm.lessDisc) - num(purchaseForm.crNote) + num(purchaseForm.otherAdj) + num(purchaseForm.tcsValue);
                      return (
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "6px 10px", fontSize: "11px" }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2px 10px" }}>
                            <span>Base Amount:</span><span style={{ textAlign: "right", fontWeight: "600" }}>₹{fmt(base)}</span>
                            <span style={{ color: "#ef4444" }}>Less Disc:</span><span style={{ textAlign: "right", color: "#ef4444" }}>-₹{fmt(discAmt)}</span>
                            <span>Taxable:</span><span style={{ textAlign: "right" }}>₹{fmt(taxable)}</span>
                            <span style={{ color: "#64748b" }}>GST Total:</span><span style={{ textAlign: "right", color: "#1d4ed8", fontWeight: "700" }}>₹{fmt(gstTotal)}</span>
                            <span style={{ color: "#64748b" }}>Half Scheme:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseForm.halfScheme || "0"} onChange={e => setPurchaseForm({ ...purchaseForm, halfScheme: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>Oct on Free:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseForm.octOnFree || "0"} onChange={e => setPurchaseForm({ ...purchaseForm, octOnFree: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>Other +/-:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseForm.otherAdj || "0"} onChange={e => setPurchaseForm({ ...purchaseForm, otherAdj: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#ef4444" }}>Less Disc:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseForm.lessDisc || "0"} onChange={e => setPurchaseForm({ ...purchaseForm, lessDisc: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>Cr Note:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseForm.crNote || "0"} onChange={e => setPurchaseForm({ ...purchaseForm, crNote: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>TCS Value:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseForm.tcsValue || "0"} onChange={e => setPurchaseForm({ ...purchaseForm, tcsValue: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ fontWeight: "800", borderTop: "1px solid #cbd5e1", paddingTop: "4px" }}>NET PAYABLE:</span>
                            <span style={{ textAlign: "right", fontWeight: "900", color: "#16a34a", fontSize: "14px", borderTop: "1px solid #cbd5e1", paddingTop: "4px" }}>₹{fmt(netTotal)}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* ── BOTTOM ACTION TOOLBAR (ZERO SCROLL COMPLIANT) ── */}
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center", borderTop: "1px solid var(--color-border)", paddingTop: "8px" }}>
                    <button
                      onClick={handleSavePurchase}
                      style={{ ...btn("#16a34a"), fontSize: "12px", padding: "5px 12px", fontWeight: "700" }}
                    >
                      <CheckCircle size={14} /> Save & Update Stock
                    </button>
                    <button
                      onClick={() => printPurchaseVoucher({ ...purchaseForm, items: purchaseItems })}
                      style={{ ...btn("#0284c7"), fontSize: "12px", padding: "5px 10px" }}
                    >
                      <Printer size={13} /> Print Voucher
                    </button>
                    <button
                      onClick={holdCurrentPurchaseBill}
                      style={{ ...btn("#eab308", "#713f12"), fontSize: "12px", padding: "5px 10px" }}
                      title="Hold draft purchase bill"
                    >
                      ⏸️ Hold ({pendingPurchaseBills.length})
                    </button>
                    <button
                      onClick={() => setShowDuplicatePurchaseModal(true)}
                      style={{ ...btn("#6366f1"), fontSize: "12px", padding: "5px 10px" }}
                      title="Duplicate from existing purchase bill"
                    >
                      📋 Duplicate
                    </button>
                    <button
                      onClick={() => { setScannerTarget("purchase"); setShowCameraScanner(true); }}
                      style={{ ...btn("#0f766e"), fontSize: "12px", padding: "5px 10px" }}
                    >
                      📷 Scan
                    </button>
                    {purchaseForm.id && (
                      <button
                        onClick={() => handleDeletePurchaseBill(purchaseForm)}
                        style={{ ...btn("#ef4444"), fontSize: "12px", padding: "5px 10px" }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                    <button
                      onClick={() => openPurchaseForm()}
                      style={{ ...btn("#2563eb", "white"), fontSize: "12px", padding: "5px 14px", fontWeight: "700" }}
                      title="New Purchase Bill (Alt+N)"
                    >
                      ➕ New (Alt+N)
                    </button>
                  </div>
                </div>
              )}

              {/* Ensure form is always open */}
              {!showPurchaseForm && (
                <div style={{ textAlign: "center", padding: "40px" }}>
                  <button onClick={openPurchaseForm} style={{ ...btn("var(--color-primary)"), padding: "8px 16px" }}>➕ Open Purchase Form</button>
                </div>
              )}

              {/* ── MODAL: PENDING PURCHASE BILLS QUEUE ── */}
              {showPendingPurchaseModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "600px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>⏸️ Pending (Held) Purchase Bills ({pendingPurchaseBills.length})</div>
                      <button onClick={() => setShowPendingPurchaseModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                      {pendingPurchaseBills.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "30px 0", color: "#64748b", fontSize: "13px" }}>
                          No held purchase bills in the pending queue.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                          {pendingPurchaseBills.map((pb: any) => (
                            <div key={pb.id} style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                              <div>
                                <div style={{ fontWeight: "700", fontSize: "13px", color: "#1e293b" }}>{pb.partyName || "Supplier"} {pb.purchaseForm?.billNo ? `(Bill: ${pb.purchaseForm.billNo})` : ""}</div>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>Held at: {pb.heldAt} | Items: {pb.purchaseItems?.length || 0} | Total: ₹{fmt(pb.totalAmt || 0)}</div>
                              </div>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <button onClick={() => resumePendingPurchaseBill(pb)} style={{ ...btn("#16a34a"), padding: "4px 10px", fontSize: "12px" }}>▶️ Resume</button>
                                <button onClick={() => discardPendingPurchaseBill(pb.id)} style={{ ...btn("#ef4444"), padding: "4px 10px", fontSize: "12px" }}>🗑️ Discard</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowPendingPurchaseModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: PURCHASE BILL LIST DRAWER ── */}
              {purchaseBillListDrawer && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "800px", maxHeight: "85vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>📋 Purchase Bills Directory ({purchaseBills.length})</div>
                      <button onClick={() => setPurchaseBillListDrawer(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                      {purchaseBills.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "30px 0", color: "#64748b", fontSize: "13px" }}>
                          No purchase bills recorded yet.
                        </div>
                      ) : (
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                          <thead>
                            <tr style={{ background: "#f1f5f9", borderBottom: "1px solid #cbd5e1" }}>
                              <th style={{ padding: "6px 8px", textAlign: "left" }}>Entry#</th>
                              <th style={{ padding: "6px 8px", textAlign: "left" }}>Bill No</th>
                              <th style={{ padding: "6px 8px", textAlign: "left" }}>Date</th>
                              <th style={{ padding: "6px 8px", textAlign: "left" }}>Party Name</th>
                              <th style={{ padding: "6px 8px", textAlign: "center" }}>Items</th>
                              <th style={{ padding: "6px 8px", textAlign: "right" }}>Total</th>
                              <th style={{ padding: "6px 8px", textAlign: "center" }}>Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {purchaseBills.map((b: any) => (
                              <tr key={b.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                <td style={{ padding: "6px 8px", fontWeight: "700", color: "#0284c7" }}>{b.entryNo || b.id}</td>
                                <td style={{ padding: "6px 8px", fontWeight: "600" }}>{b.billNo || "—"}</td>
                                <td style={{ padding: "6px 8px", color: "#64748b" }}>{new Date(b.billDate || b.date).toLocaleDateString("en-IN")}</td>
                                <td style={{ padding: "6px 8px", fontWeight: "600" }}>{b.partyName || "Supplier"}</td>
                                <td style={{ padding: "6px 8px", textAlign: "center" }}>{b.items?.length || 0}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: "800", color: "#16a34a" }}>₹{fmt(b.total || 0)}</td>
                                <td style={{ padding: "6px 8px", textAlign: "center" }}>
                                  <div style={{ display: "flex", gap: "4px", justifyContent: "center" }}>
                                    <button
                                      onClick={() => { openPurchaseForm(b); setPurchaseBillListDrawer(false); }}
                                      style={{ ...btn("#0284c7"), padding: "3px 8px", fontSize: "11px" }}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => printPurchaseVoucher(b)}
                                      style={{ ...btn("#475569"), padding: "3px 8px", fontSize: "11px" }}
                                    >
                                      Voucher
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setPurchaseBillListDrawer(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: PREVIEW PURCHASE VOUCHER ── */}
              {showPurchasePreviewModal && purchasePreviewBill && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "680px", maxHeight: "85vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>👁️ Purchase Voucher - Bill #{purchasePreviewBill.billNo || purchasePreviewBill.entryNo}</div>
                      <button onClick={() => setShowPurchasePreviewModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1, fontFamily: "monospace", fontSize: "12px" }}>
                      <div style={{ textAlign: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: "8px", marginBottom: "8px" }}>
                        <div style={{ fontWeight: "800", fontSize: "15px" }}>{(currentUser?.pharmacyName || "SHIV DHARA MEDICAL STORE").toUpperCase()}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>GOODS INWARD / PURCHASE VOUCHER</div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", fontSize: "11px", marginBottom: "8px" }}>
                        <div><strong>Party:</strong> {purchasePreviewBill.partyName || "Supplier"}</div>
                        <div style={{ textAlign: "right" }}><strong>Entry No:</strong> {purchasePreviewBill.billSeries || "G"}-{purchasePreviewBill.entryNo}</div>
                        <div><strong>Bill No:</strong> {purchasePreviewBill.billNo || "—"}</div>
                        <div style={{ textAlign: "right" }}><strong>Date:</strong> {new Date(purchasePreviewBill.billDate || purchasePreviewBill.entryDate || today()).toLocaleDateString("en-IN")}</div>
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", marginBottom: "10px" }}>
                        <thead>
                          <tr style={{ borderTop: "1px solid #cbd5e1", borderBottom: "1px solid #cbd5e1", background: "#f8fafc" }}>
                            <th style={{ textAlign: "left", padding: "4px" }}>Item</th>
                            <th style={{ textAlign: "center", padding: "4px" }}>Unit</th>
                            <th style={{ textAlign: "left", padding: "4px" }}>Batch</th>
                            <th style={{ textAlign: "center", padding: "4px" }}>Exp</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>Qty</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>PTR</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>Amt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(purchasePreviewBill.items || []).map((it: any, i: number) => (
                            <tr key={i} style={{ borderBottom: "1px dotted #e2e8f0" }}>
                              <td style={{ padding: "4px" }}>{it.itemName || it.name}</td>
                              <td style={{ textAlign: "center", padding: "4px" }}>{it.unit || "—"}</td>
                              <td style={{ padding: "4px" }}>{it.batchNo || "—"}</td>
                              <td style={{ textAlign: "center", padding: "4px" }}>{it.expiryDate || "—"}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>{it.qty} {it.freeQty > 0 ? `+${it.freeQty}` : ""}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>₹{fmt(it.ptr || 0)}</td>
                              <td style={{ textAlign: "right", padding: "4px", fontWeight: "700" }}>₹{fmt(it.amount || 0)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "6px", display: "flex", justifyContent: "space-between", fontWeight: "800", fontSize: "13px" }}>
                        <span>NET PAYABLE TOTAL:</span>
                        <span style={{ color: "#16a34a" }}>₹{fmt(purchasePreviewBill.total || 0)}</span>
                      </div>
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", background: "#f8fafc" }}>
                      <button
                        onClick={() => {
                          const win = window.open('', '_blank');
                          if (win) {
                            win.document.write(`<html><head><title>Purchase Voucher</title><style>body{font-family:monospace;padding:20px;}</style></head><body>${document.querySelector('[fontFamily="monospace"]')?.outerHTML || ''}</body></html>`);
                            win.document.close();
                            win.print();
                          }
                        }}
                        style={{ ...btn("#0284c7"), padding: "6px 16px" }}
                      >
                        <Printer size={14} /> Print
                      </button>
                      <button onClick={() => setShowPurchasePreviewModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: DUPLICATE PURCHASE BILL ── */}
              {showDuplicatePurchaseModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "550px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>📋 Clone / Duplicate Past Purchase Bill</div>
                      <button onClick={() => setShowDuplicatePurchaseModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                      <p style={{ fontSize: "12px", color: "#64748b", marginBottom: "10px" }}>Select a distributor bill below to copy its item list into a new fresh purchase entry:</p>
                      {purchaseBills.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "20px 0", color: "#64748b", fontSize: "12px" }}>No previous bills to clone.</div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          {purchaseBills.slice(0, 20).map((b: any) => (
                            <div
                              key={b.id}
                              onClick={() => duplicatePurchaseBill(b)}
                              style={{ border: "1px solid #cbd5e1", borderRadius: "6px", padding: "8px 12px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc", transition: "0.2s" }}
                              onMouseEnter={e => e.currentTarget.style.background = "#eff6ff"}
                              onMouseLeave={e => e.currentTarget.style.background = "#f8fafc"}
                            >
                              <div>
                                <strong style={{ fontSize: "12px" }}>{b.partyName || "Supplier"}</strong>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>Bill #{b.billNo || b.entryNo} | Date: {new Date(b.billDate || b.date).toLocaleDateString("en-IN")}</div>
                              </div>
                              <div style={{ textAlign: "right" }}>
                                <strong style={{ color: "#16a34a", fontSize: "12px" }}>₹{fmt(b.total || 0)}</strong>
                                <div style={{ fontSize: "10px", color: "#0284c7" }}>{b.items?.length || 0} Items</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowDuplicatePurchaseModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Cancel</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: ADDRESS F4 / CREDIT NOTE F5 ── */}
              {showCreditNoteModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "550px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>📑 Address F4 / Credit Note F5 Lookup</div>
                      <button onClick={() => setShowCreditNoteModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1, display: "flex", flexDirection: "column", gap: "10px" }}>
                      <div>
                        <label style={{ ...lbl, fontWeight: "700" }}>Supplier Address (F4)</label>
                        <textarea
                          value={purchaseForm.addressF4 || ""}
                          onChange={e => setPurchaseForm({ ...purchaseForm, addressF4: e.target.value })}
                          placeholder="Enter or view supplier registered address / contact..."
                          rows={2}
                          style={{ ...inp, width: "100%", height: "auto" }}
                        />
                      </div>
                      <div>
                        <label style={{ ...lbl, fontWeight: "700" }}>Credit Note Amount / Ref (F5)</label>
                        <input
                          type="number"
                          value={purchaseForm.crNote || "0"}
                          onChange={e => setPurchaseForm({ ...purchaseForm, crNote: e.target.value })}
                          placeholder="Credit note amount to deduct..."
                          style={{ ...inp, width: "100%" }}
                        />
                      </div>
                      <div>
                        <label style={{ ...lbl, fontWeight: "700" }}>Credit Note Remark / Voucher No</label>
                        <input
                          value={purchaseForm.creditNoteF5 || ""}
                          onChange={e => setPurchaseForm({ ...purchaseForm, creditNoteF5: e.target.value })}
                          placeholder="E.g. CRN-2026-004 Expired returns deduction"
                          style={{ ...inp, width: "100%" }}
                        />
                      </div>
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowCreditNoteModal(false)} style={{ ...btn("#16a34a"), padding: "6px 14px" }}>Save & Apply</button>
                    </div>
                  </div>
                </div>
              )}

            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: SALES BILL (POS)
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "sales_pos" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "15px", flexWrap: "wrap" }}>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>🧾 Sales Bills ({salesBills.length})</h2>
                  <div style={{ position: "relative" }}>
                    <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "#64748b" }} />
                    {(() => {
                      const q = (salesBillSearch || "").toLowerCase();
                      const filtered = q ? salesBills.filter((b: any) => (String(b.billNo) || "").toLowerCase().includes(q) || (b.mobile || "").includes(q) || (b.patientName || "").toLowerCase().includes(q) || matchesDate(b.date, q)).slice(0, 15) : [];
                      return (
                        <>
                          <input
                            placeholder="Search Patient / Bill# / Mobile / Date... + Enter"
                            value={salesBillSearch}
                            onChange={e => {
                              setSalesBillSearch(e.target.value);
                              setSalesBillSearchDropdown(true);
                              setSalesBillSearchHighlight(0);
                            }}
                            onKeyDown={e => {
                              if (e.key === "ArrowDown") { e.preventDefault(); setSalesBillSearchHighlight(prev => Math.min(prev + 1, filtered.length - 1)); }
                              else if (e.key === "ArrowUp") { e.preventDefault(); setSalesBillSearchHighlight(prev => Math.max(prev - 1, 0)); }
                              else if (e.key === "Enter") {
                                e.preventDefault();
                                if (filtered.length > 0 && salesBillSearchDropdown) {
                                  openSalesForm(filtered[salesBillSearchHighlight].isReturn, filtered[salesBillSearchHighlight]);
                                  setSalesBillSearchDropdown(false);
                                  setSalesBillSearch("");
                                } else if (q) {
                                  const match = salesBills.find((b: any) => (String(b.billNo) || "").toLowerCase() === q || (b.mobile || "") === q || (b.patientName || "").toLowerCase() === q || matchesDate(b.date, q));
                                  if (match) {
                                    openSalesForm(match.isReturn, match);
                                    setSalesBillSearchDropdown(false);
                                    setSalesBillSearch("");
                                  } else {
                                    showToast("No bill found matching: " + salesBillSearch, "error");
                                  }
                                }
                              }
                            }}
                            onFocus={() => setSalesBillSearchDropdown(true)}
                            onBlur={() => setTimeout(() => setSalesBillSearchDropdown(false), 200)}
                            style={{ ...inp, width: "300px", paddingLeft: "30px", borderRadius: "20px", background: "#f8fafc" }}
                          />
                          {salesBillSearchDropdown && filtered.length > 0 && (
                            <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "var(--shadow-lg)", zIndex: 50, marginTop: "4px", overflow: "hidden" }}>
                              {filtered.map((b: any, idx: number) => (
                                <div key={b.id} onClick={() => { openSalesForm(b.isReturn, b); setSalesBillSearchDropdown(false); setSalesBillSearch(""); }} style={{ padding: "8px 12px", cursor: "pointer", background: idx === salesBillSearchHighlight ? "#f1f5f9" : "white", borderBottom: "1px solid #f1f5f9" }} onMouseEnter={() => setSalesBillSearchHighlight(idx)}>
                                  <div style={{ fontSize: "12px", fontWeight: "600", color: "#1e293b" }}>Bill #{b.billNo} {b.patientName ? ` - ${b.patientName}` : ""}</div>
                                  <div style={{ fontSize: "10px", color: "#64748b" }}>Date: {new Date(b.date).toLocaleDateString("en-IN")} | Net: ₹{fmt(Math.abs(num(b.netAmount)))}</div>
                                </div>
                              ))}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                  {pendingSalesBills.length > 0 && (
                    <button onClick={() => setShowPendingModal(true)} style={{ ...btn("#f59e0b"), padding: "6px 12px", fontSize: "12px", display: "inline-flex", alignItems: "center", gap: "6px" }} title="View Held/Pending Bills">
                      <span>⏸️</span>
                      <span><strong>{pendingSalesBills.length}</strong> Pending</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Sales Form */}
              {showSalesForm && (
                <div style={{ background: "white", borderRadius: "8px", padding: "12px 14px", border: `2px solid ${isReturn ? "#fecaca" : "#bbf7d0"}`, boxShadow: "0 2px 10px rgba(0,0,0,0.06)", display: "flex", flexDirection: "column", height: "calc(100vh - 48px)", maxHeight: "calc(100vh - 48px)", overflow: "hidden" }}>
                  {/* Header Bar with Bill No Series, Prev/Next, Mode Switcher & Date */}
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px", alignItems: "center", flexWrap: "wrap", gap: "8px", background: "#f8fafc", padding: "8px 12px", borderRadius: "6px", border: "1px solid #e2e8f0" }}>
                    {/* Left: Bill No, Series, Navigation & Mode */}
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "12px", fontWeight: "700", color: "#475569" }}>Bill No:</span>
                        <span style={{ background: "#e2e8f0", border: "1px solid #cbd5e1", borderRadius: "4px", padding: "2px 8px", fontWeight: "800", fontSize: "12px", color: "#1e293b" }}>{salesForm.billSeries || (isReturn ? "R" : (salesForm.quotation ? "Q" : (salesForm.billType === "Tax" ? "T" : "G")))}</span>
                        <span style={{ background: "#ffffff", border: "1px solid #cbd5e1", borderRadius: "4px", padding: "2px 10px", fontWeight: "800", fontSize: "13px", color: "#0f172a" }}>{salesForm.billNo || (salesBills.length + 1)}</span>
                      </div>

                      <div style={{ display: "flex", gap: "3px" }}>
                        <button type="button" onClick={handlePrevBill} title="Previous Bill" style={{ ...btn("#f1f5f9"), color: "#334155", padding: "2px 8px", fontSize: "11px", height: "24px" }}>◀ Prev</button>
                        <button type="button" onClick={handleNextBill} title="Next Bill" style={{ ...btn("#f1f5f9"), color: "#334155", padding: "2px 8px", fontSize: "11px", height: "24px" }}>Next ▶</button>
                      </div>

                      {/* Mode Buttons: Retail, Tax, Return, Quot */}
                      <div style={{ display: "inline-flex", background: "#e2e8f0", padding: "2px", borderRadius: "6px", gap: "2px" }}>
                        <button
                          type="button"
                          onClick={() => { setIsReturn(false); setSalesForm({ ...salesForm, quotation: false, billType: "Retail", billSeries: "G" }); }}
                          style={{
                            border: "none",
                            background: !isReturn && !salesForm.quotation && salesForm.billType !== "Tax" ? "#16a34a" : "transparent",
                            color: !isReturn && !salesForm.quotation && salesForm.billType !== "Tax" ? "white" : "#475569",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: "700",
                            cursor: "pointer"
                          }}
                        >
                          Retail
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsReturn(false); setSalesForm({ ...salesForm, quotation: false, billType: "Tax", billSeries: "T" }); }}
                          style={{
                            border: "none",
                            background: !isReturn && !salesForm.quotation && salesForm.billType === "Tax" ? "#2563eb" : "transparent",
                            color: !isReturn && !salesForm.quotation && salesForm.billType === "Tax" ? "white" : "#475569",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: "700",
                            cursor: "pointer"
                          }}
                        >
                          Tax
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsReturn(true); setSalesForm({ ...salesForm, quotation: false, billType: "Return", billSeries: "R" }); }}
                          style={{
                            border: "none",
                            background: isReturn ? "#ef4444" : "transparent",
                            color: isReturn ? "white" : "#475569",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: "700",
                            cursor: "pointer"
                          }}
                        >
                          Return
                        </button>
                        <button
                          type="button"
                          onClick={() => { setIsReturn(false); setSalesForm({ ...salesForm, quotation: true, billType: "Quot", billSeries: "Q" }); }}
                          style={{
                            border: "none",
                            background: salesForm.quotation ? "#d97706" : "transparent",
                            color: salesForm.quotation ? "white" : "#475569",
                            padding: "2px 8px",
                            borderRadius: "4px",
                            fontSize: "11px",
                            fontWeight: "700",
                            cursor: "pointer"
                          }}
                        >
                          Quot
                        </button>
                      </div>
                    </div>

                    {/* Right: Tax Indicator, Date & Close */}
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <span style={{ background: "#dbeafe", color: "#1e40af", padding: "3px 8px", borderRadius: "4px", fontSize: "10px", fontWeight: "700" }}>
                        RD (Within State - SGST/CGST)
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "600", color: "#64748b" }}>Date:</span>
                        <input
                          type="date"
                          value={salesForm.date ? String(salesForm.date).slice(0, 10) : today()}
                          onChange={e => setSalesForm({ ...salesForm, date: e.target.value })}
                          style={{ ...inp, width: "125px", height: "26px", fontSize: "11px", fontWeight: "600" }}
                        />
                      </div>
                      <button onClick={() => setShowSalesForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                  </div>

                  {/* Lock Status Banner */}
                  {(() => {
                    const check = isDateLocked(isReturn ? "salesReturn" : "sales", salesForm.date || today());
                    if (!check.isLocked) return null;
                    return (
                      <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 12px", marginBottom: "8px", display: "flex", alignItems: "center", gap: "8px", color: "#dc2626", fontSize: "12px", fontWeight: "600" }}>
                        <span>🔒</span>
                        <span>This date ({new Date(salesForm.date || today()).toLocaleDateString("en-IN")}) is <strong>LOCKED by Supervisor</strong> ({check.label}). Edits and deletions are blocked.</span>
                      </div>
                    );
                  })()}

                  {/* Patient/Doctor details */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(130px,1fr))", gap: "6px", marginBottom: "8px", background: "#f8fafc", borderRadius: "8px", padding: "8px 12px", border: "1px solid var(--color-border)" }}>
                    <div>
                      <label style={lbl}>A/c Name</label>
                      <input
                        type="text"
                        value={salesForm.acName || "CASH ***"}
                        onChange={e => setSalesForm({ ...salesForm, acName: e.target.value.toUpperCase() })}
                        placeholder="CASH ***"
                        style={inp}
                      />
                    </div>
                    {[
                      { k: "patientName", l: "Patient Name", t: "text", ph: "Patient name" }, { k: "patientArea", l: "Patient Area", t: "text", ph: "Area/Locality" },
                      { k: "mobile", l: "Mobile No", t: "tel", ph: "Mobile no" }, { k: "address", l: "Address", t: "text", ph: "Address" },
                      { k: "salesMan", l: "S.Man (Salesman)", t: "text", ph: "Salesman name" },
                    ].map(f => (
                      <div key={f.k}><label style={lbl}>{f.l}</label><input type={f.t} value={salesForm[f.k] || ""} onChange={e => setSalesForm({ ...salesForm, [f.k]: e.target.value.toUpperCase() })} placeholder={f.ph} style={inp} /></div>
                    ))}
                    <div><label style={lbl}>Doctor Name</label>
                      <select value={salesForm.doctorName || ""} onChange={e => setSalesForm({ ...salesForm, doctorName: e.target.value })} style={inp}>
                        <option value="">-- Select Doctor --</option>
                        {doctors.map((d: any) => <option key={d.id} value={d.name}>{d.name}{d.speciality ? " (" + d.speciality + ")" : ""}</option>)}
                        <option value="OTHER">Other / Manual</option>
                      </select>
                    </div>
                    <div><label style={lbl}>Payment Mode</label><select value={salesForm.paymentMode || "cash"} onChange={e => { setSalesForm({ ...salesForm, paymentMode: e.target.value }); setSplitPayMode(false); }} style={inp}><option value="cash">Cash</option><option value="split">Split (Cash+UPI)</option><option value="card">Card/CD</option><option value="upi">UPI/NEFT</option><option value="credit">Credit/Khata</option><option value="cheque">Cheque</option></select></div>
                    {salesForm.paymentMode === "split" && (
                      <div style={{ gridColumn: "span 2", background: "rgba(255,255,255,0.1)", borderRadius: "6px", padding: "6px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
                        <div><label style={{ ...lbl, color: "#d97706" }}>💵 Cash Amount ₹</label><input type="number" value={splitCash} onChange={e => { setSplitCash(e.target.value); }} placeholder="Cash" style={inp} /></div>
                        <div><label style={{ ...lbl, color: "#2563eb" }}>📱 UPI Amount ₹</label><input type="number" value={splitUpi} onChange={e => setSplitUpi(e.target.value)} placeholder="UPI" style={inp} /></div>
                        <div style={{ gridColumn: "span 2" }}><label style={{ ...lbl, color: "#64748b" }}>UPI Txn ID</label><input value={splitUpiTxn} onChange={e => setSplitUpiTxn(e.target.value.toUpperCase())} placeholder="Transaction ID" style={inp} /></div>
                      </div>
                    )}
                    {salesForm.paymentMode === "credit" && salesForm.patientName && (
                      <div style={{ gridColumn: "span 2", background: "rgba(250,204,21,0.15)", borderRadius: "6px", padding: "6px", border: "1px solid rgba(250,204,21,0.3)" }}>
                        <span style={{ fontSize: "11px", color: "#facc15", fontWeight: "700" }}>📒 {salesForm.patientName} - Current Khata Balance: ₹{fmt(getKhataBalance(salesForm.patientName))}</span>
                      </div>
                    )}
                    <div><label style={lbl}>Extra Discount %</label><input type="number" value={salesForm.discount || "0"} onChange={e => setSalesForm({ ...salesForm, discount: e.target.value })} style={inp} /></div>
                    <div><label style={lbl}>Refill Due Date (Optional)</label><input type="date" value={salesForm.refillDate || ""} onChange={e => setSalesForm({ ...salesForm, refillDate: e.target.value })} style={inp} /></div>
                    <div><label style={lbl}>Pay Rec / Refund (₹)</label><input type="number" value={salesForm.payRec || "0"} onChange={e => setSalesForm({ ...salesForm, payRec: e.target.value })} placeholder="0.00" style={inp} /></div>
                    <div style={{ display: "flex", gap: "12px", alignItems: "center", paddingTop: "6px" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "var(--color-text-dark)", fontWeight: "600" }}>
                        <input type="checkbox" checked={!!isReturn} disabled style={{ width: "13px", height: "13px" }} />
                        Return Bill
                      </label>
                      <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "var(--color-text-dark)", fontWeight: "600" }}>
                        <input type="checkbox" checked={!!salesForm.quotation} onChange={e => setSalesForm({ ...salesForm, quotation: e.target.checked })} style={{ width: "13px", height: "13px" }} />
                        Quotation
                      </label>
                    </div>
                  </div>

                  {/* Item search + table (Legacy Visual InfoSoft Parity Columns: No, Item Name, Unit, Batch, Expiry, MRP, Base, GST%, Qty, Disc%, Amount) */}
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "auto", marginBottom: "8px", border: "1px solid var(--color-border)", borderRadius: "6px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                        <tr style={{ background: "#f1f5f9" }}>
                          {[
                            { l: "NO", w: "35px", a: "center" },
                            { l: "ITEM NAME", w: "240px", a: "left" },
                            { l: "UNIT", w: "65px", a: "center" },
                            { l: "BATCH", w: "95px", a: "left" },
                            { l: "EXPIRY", w: "75px", a: "center" },
                            { l: "MRP", w: "75px", a: "right" },
                            { l: "BASE", w: "75px", a: "right" },
                            { l: "GST%", w: "65px", a: "center" },
                            { l: "QTY", w: "55px", a: "center" },
                            { l: "DISC%", w: "55px", a: "center" },
                            { l: "AMOUNT", w: "85px", a: "right" },
                            { l: "", w: "30px", a: "center" },
                          ].map(h => (
                            <th
                              key={h.l}
                              style={{
                                width: h.w,
                                minWidth: h.w,
                                padding: "5px 4px",
                                textAlign: h.a as any,
                                fontWeight: "700",
                                color: "var(--color-text-dark)",
                                fontSize: "11px",
                                textTransform: "uppercase",
                                borderBottom: "1px solid #cbd5e1",
                                boxSizing: "border-box"
                              }}
                            >
                              {h.l}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {salesItems.map((si: any, idx: number) => (
                          <tr
                            key={idx}
                            onClick={() => setActiveSalesItemIdx(idx)}
                            style={{ borderBottom: "1px solid #e9ecef", background: activeSalesItemIdx === idx ? "#f0fdf4" : "white" }}
                          >
                            {/* No */}
                            <td style={{ width: "35px", minWidth: "35px", padding: "3px 4px", textAlign: "center", fontWeight: "600", color: "#64748b", fontSize: "11px", boxSizing: "border-box" }}>
                              {idx + 1}
                            </td>

                            {/* Item Name (Compact 240px width) */}
                            <td style={{ width: "240px", minWidth: "240px", padding: "3px 4px", position: "relative", boxSizing: "border-box" }}>
                              {(() => {
                                const q = (salesItemSearch[idx] || "").toLowerCase();
                                const filtered = items.filter((i: any) => { const alreadyAdded = salesItems.some((s: any, sidx: number) => sidx !== idx && s.itemId === i.id); if (alreadyAdded) return false; return !q || (i.name || "").toLowerCase().includes(q) || (i.company || "").toLowerCase().includes(q); });
                                const hi = salesItemHighlight[idx] || 0;
                                const selectItem = (i: any) => {
                                  const availBatches = batches.filter((b: any) => String(b.itemId) === String(i.id) && int(b.qty) > 0 && !isExpired(b.expiryDate));
                                  const firstB = availBatches[0];
                                  const bNo = firstB ? (firstB.batchNo || firstB.batch || "") : "";
                                  const bExp = firstB ? (firstB.expiryDate || firstB.expiry || "") : (i.expiryDate || "");
                                  const bMrp = firstB ? (num(firstB.mrp) || num(i.mrp) || num(i.price)) : (num(i.mrp) || num(i.price));
                                  const bRate = firstB ? (num(firstB.sRate) || num(i.sRate) || num(firstB.mrp) || num(i.price)) : (num(i.price));
                                  const bGst = num(i.gst) || 0;
                                  const bBase = bGst > 0 ? (bMrp / (1 + bGst / 100)) : bMrp;

                                  setSalesItems((prev: any) => {
                                    const updated = [...prev];
                                    const si2 = {
                                      ...emptySalesItem(),
                                      itemId: i.id,
                                      itemName: i.name,
                                      unit: i.unit || i.pack || "10's",
                                      batchNo: bNo,
                                      expiry: bExp,
                                      qty: "1",
                                      freeQty: "0",
                                      mrp: bMrp,
                                      rate: bRate,
                                      base: bBase > 0 ? bBase.toFixed(2) : "",
                                      gst: bGst,
                                      disc: "0",
                                      company: i.company || "",
                                      genericName: i.drugGroup || i.description || "",
                                      location: i.location || "",
                                      message: i.message || "",
                                      oldMrp: i.mrp || "",
                                      newMrp: bMrp
                                    };
                                    si2.amount = calcSalesItemAmt(si2);
                                    updated[idx] = { ...updated[idx], ...si2 };
                                    return updated;
                                  });
                                  setActiveSalesItemIdx(idx);
                                  setSalesItemSearch((prev: any) => ({ ...prev, [idx]: undefined }));
                                  setSalesItemHighlight((prev: any) => ({ ...prev, [idx]: 0 }));
                                  setSalesItemDropdown(null);
                                };
                                return (<>
                                  <input
                                    id={`sales-item-${idx}`}
                                    value={salesItemSearch[idx] !== undefined ? salesItemSearch[idx] : (si.itemName || "")}
                                    onChange={e => { const r = e.target.getBoundingClientRect(); setSalesDropdownPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: Math.max(r.width, 240) }); setSalesItemSearch({ ...salesItemSearch, [idx]: e.target.value }); setSalesItemHighlight({ ...salesItemHighlight, [idx]: 0 }); setSalesItemDropdown(idx); }}
                                    onFocus={e => { setActiveSalesItemIdx(idx); const r = e.target.getBoundingClientRect(); setSalesDropdownPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: Math.max(r.width, 240) }); setSalesItemSearch((prev: any) => ({ ...prev, [idx]: prev[idx] ?? "" })); setSalesItemHighlight((prev: any) => ({ ...prev, [idx]: 0 })); setSalesItemDropdown(idx); }}
                                    onBlur={() => setTimeout(() => setSalesItemDropdown(null), 200)}
                                    onKeyDown={e => {
                                      if (e.key === "Enter") {
                                        e.preventDefault(); e.stopPropagation();
                                        if (salesItemDropdown === idx && filtered.length > 0) {
                                          const item = filtered[hi]; if (item) { selectItem(item); setTimeout(() => document.getElementById(`sales-unit-${idx}`)?.focus() || document.getElementById(`sales-batch-${idx}`)?.focus(), 50); }
                                        } else {
                                          document.getElementById(`sales-unit-${idx}`)?.focus() || document.getElementById(`sales-batch-${idx}`)?.focus();
                                        }
                                      }
                                      else if (e.key === "ArrowDown" && salesItemDropdown === idx && filtered.length > 0) { e.preventDefault(); setSalesItemHighlight((prev: any) => ({ ...prev, [idx]: Math.min((prev[idx] || 0) + 1, filtered.length - 1) })) }
                                      else if (e.key === "ArrowUp" && salesItemDropdown === idx && filtered.length > 0) { e.preventDefault(); setSalesItemHighlight((prev: any) => ({ ...prev, [idx]: Math.max((prev[idx] || 0) - 1, 0) })) }
                                    }}
                                    placeholder="Search item..."
                                    style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 8px", height: "26px", fontSize: "12px", fontWeight: "600" }}
                                    autoComplete="off"
                                    data-pf="skip"
                                  />
                                  {salesItemDropdown === idx && salesItemSearch[idx] !== undefined && (
                                    <div style={{ position: "fixed", top: salesDropdownPos.top, left: salesDropdownPos.left, zIndex: 9999, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "0 8px 24px rgba(0,0,0,0.15)", minWidth: salesDropdownPos.width }}>
                                      {filtered.map((i: any, pos: number) => (
                                        <div key={i.id} onMouseDown={() => selectItem(i)} onMouseEnter={() => setSalesItemHighlight((prev: any) => ({ ...prev, [idx]: pos }))} style={{ padding: "7px 10px", cursor: "pointer", borderBottom: "1px solid #e9ecef", fontSize: "12px", display: "flex", justifyContent: "space-between", alignItems: "center", background: pos === hi ? "#eff6ff" : "white" }}>
                                          <span><strong>{i.name}</strong> {i.unit ? `(${i.unit})` : ""}</span>
                                          <span style={{ color: "#64748b", fontSize: "11px", marginLeft: "8px" }}>{getDivision(i.division).icon} ₹{i.price} {i.stock <= 0 ? <span style={{ color: "#ef4444", fontSize: "10px" }}>OOS</span> : ""}</span>
                                        </div>
                                      ))}
                                      {filtered.length === 0 && (
                                        <div style={{ padding: "10px", color: "#64748b", fontSize: "12px", textAlign: "center" }}>No items found</div>
                                      )}
                                    </div>
                                  )}
                                </>);
                              })()}
                            </td>

                            {/* Unit / Packing */}
                            <td style={{ width: "65px", minWidth: "65px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-unit-${idx}`}
                                type="text"
                                value={si.unit || ""}
                                onChange={e => updateSalesItem(idx, "unit", e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-batch-${idx}`)?.focus(); } }}
                                placeholder="10's"
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 2px", height: "26px", fontSize: "11px", textAlign: "center" }}
                              />
                            </td>

                            {/* Batch No */}
                            <td style={{ width: "95px", minWidth: "95px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-batch-${idx}`}
                                type="text"
                                value={si.batchNo || ""}
                                onChange={e => {
                                  const v = e.target.value;
                                  updateSalesItem(idx, "batchNo", v);
                                  if (si.itemId) {
                                    const matchB = batches.find((b: any) => String(b.itemId) === String(si.itemId) && String(b.batchNo || b.batch).toLowerCase() === v.toLowerCase());
                                    if (matchB) {
                                      const bExp = matchB.expiryDate || matchB.expiry || "";
                                      const bMrp = num(matchB.mrp) || si.mrp;
                                      const bRate = num(matchB.sRate) || si.rate;
                                      const bGst = num(si.gst) || 0;
                                      const bBase = bGst > 0 ? (bMrp / (1 + bGst / 100)) : bMrp;
                                      setSalesItems((prev: any) => {
                                        const up = [...prev];
                                        up[idx] = { ...up[idx], batchNo: v, expiry: bExp, mrp: bMrp, rate: bRate, base: bBase > 0 ? bBase.toFixed(2) : up[idx].base };
                                        up[idx].amount = calcSalesItemAmt(up[idx]);
                                        return up;
                                      });
                                    }
                                  }
                                }}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-expiry-${idx}`)?.focus(); } }}
                                placeholder="Batch"
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 4px", height: "26px", fontSize: "11px" }}
                              />
                            </td>

                            {/* Expiry Date */}
                            <td style={{ width: "75px", minWidth: "75px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-expiry-${idx}`}
                                type="text"
                                value={si.expiry || ""}
                                onChange={e => {
                                  let v = e.target.value.replace(/[^0-9/]/g, "");
                                  const prev = si.expiry || "";
                                  if (v.length === 2 && !v.includes("/") && prev.length !== 3) {
                                    v = v + "/";
                                  } else if (v.length === 4 && !v.includes("/")) {
                                    v = v.slice(0, 2) + "/" + v.slice(2);
                                  }
                                  if (v.length > 5) return;
                                  updateSalesItem(idx, "expiry", v);
                                }}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-mrp-${idx}`)?.focus(); } }}
                                placeholder="MM/YY"
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 2px", height: "26px", fontSize: "11px", textAlign: "center", letterSpacing: "1px" }}
                              />
                            </td>

                            {/* MRP */}
                            <td style={{ width: "75px", minWidth: "75px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-mrp-${idx}`}
                                type="number"
                                value={si.mrp || ""}
                                onChange={e => updateSalesItem(idx, "mrp", e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-base-${idx}`)?.focus(); } }}
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 4px", height: "26px", fontSize: "11px", textAlign: "right" }}
                              />
                            </td>

                            {/* Base Rate */}
                            <td style={{ width: "75px", minWidth: "75px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-base-${idx}`}
                                type="number"
                                value={si.base || ""}
                                onChange={e => updateSalesItem(idx, "base", e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-gst-${idx}`)?.focus(); } }}
                                placeholder="Base"
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 4px", height: "26px", fontSize: "11px", textAlign: "right", background: "#f8fafc" }}
                              />
                            </td>

                            {/* GST % */}
                            <td style={{ width: "65px", minWidth: "65px", padding: "2px", boxSizing: "border-box" }}>
                              <select
                                id={`sales-gst-${idx}`}
                                value={si.gst || "0"}
                                onChange={e => updateSalesItem(idx, "gst", e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-qty-${idx}`)?.focus(); } }}
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "26px", fontSize: "11px" }}
                              >
                                {GST_RATES.map(r => <option key={r} value={r}>{r}%</option>)}
                              </select>
                            </td>

                            {/* Qty */}
                            <td style={{ width: "55px", minWidth: "55px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-qty-${idx}`}
                                type="number"
                                value={si.qty || ""}
                                onChange={e => updateSalesItem(idx, "qty", e.target.value)}
                                onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); document.getElementById(`sales-disc-${idx}`)?.focus(); } }}
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 2px", height: "26px", fontSize: "11px", textAlign: "center", fontWeight: "700" }}
                              />
                            </td>

                            {/* Disc % */}
                            <td style={{ width: "55px", minWidth: "55px", padding: "2px", boxSizing: "border-box" }}>
                              <input
                                id={`sales-disc-${idx}`}
                                type="number"
                                value={si.disc || "0"}
                                onChange={e => updateSalesItem(idx, "disc", e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    addSalesItem();
                                    setTimeout(() => document.getElementById(`sales-item-${idx + 1}`)?.focus(), 100);
                                  }
                                }}
                                style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "3px 2px", height: "26px", fontSize: "11px", textAlign: "center" }}
                              />
                            </td>

                            {/* Amount */}
                            <td style={{ width: "85px", minWidth: "85px", padding: "3px 6px", fontWeight: "700", color: "#3b82f6", whiteSpace: "nowrap", textAlign: "right", fontSize: "12px", boxSizing: "border-box" }}>
                              ₹{fmt(si.amount || 0)}
                            </td>

                            {/* Action */}
                            <td style={{ width: "30px", minWidth: "30px", padding: "2px", textAlign: "center", boxSizing: "border-box" }}>
                              <button onClick={() => removeSalesItem(idx)} style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", borderRadius: "4px", padding: "3px 5px", cursor: "pointer" }}><X size={11} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Active Item Details Bar (Legacy Visual InfoSoft Parity Box below grid) */}
                  {(() => {
                    const activeSi = salesItems[activeSalesItemIdx] || salesItems[0] || {};
                    const activeItemObj = items.find((i: any) => i.id === activeSi.itemId) || {};
                    const companyName = activeSi.company || activeItemObj.company || "—";
                    const genericName = activeSi.genericName || activeItemObj.drugGroup || activeItemObj.description || "—";
                    const location = activeSi.location || activeItemObj.location || "—";
                    const itemMsg = activeSi.message || activeItemObj.message || "—";
                    const oldMrp = activeSi.oldMrp || activeItemObj.mrp || activeSi.mrp || "—";
                    const currentMrp = activeSi.mrp || activeItemObj.price || "—";

                    return (
                      <div style={{
                        background: "#f8fafc",
                        border: "1px solid #cbd5e1",
                        borderRadius: "6px",
                        padding: "8px 12px",
                        marginBottom: "8px",
                        display: "grid",
                        gridTemplateColumns: "1.2fr 1fr",
                        gap: "10px",
                        fontSize: "11px"
                      }}>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <span style={{ color: "#64748b", width: "95px", fontWeight: "600" }}>Company Name :</span>
                            <span style={{ color: "#0f172a", fontWeight: "700" }}>{companyName}</span>
                          </div>
                          <div style={{ display: "flex", gap: "6px" }}>
                            <span style={{ color: "#64748b", width: "95px", fontWeight: "600" }}>Drug Name :</span>
                            <span style={{ color: "#2563eb", fontWeight: "600" }}>{genericName}</span>
                          </div>
                          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                            <span style={{ color: "#64748b", width: "95px", fontWeight: "600" }}>Location :</span>
                            <span style={{
                              background: location !== "—" ? "#fef3c7" : "#f1f5f9",
                              color: location !== "—" ? "#92400e" : "#64748b",
                              padding: "1px 8px",
                              borderRadius: "4px",
                              fontWeight: "700"
                            }}>
                              📍 {location}
                            </span>
                            {itemMsg !== "—" && (
                              <span style={{ color: "#dc2626", marginLeft: "10px", fontStyle: "italic" }}>
                                ⚠️ {itemMsg}
                              </span>
                            )}
                          </div>
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span style={{ color: "#64748b" }}>Old / New MRP :</span>
                            <span style={{ fontWeight: "700", color: "#334155" }}>
                              Old: ₹{fmt(oldMrp)} | New: ₹{fmt(currentMrp)}
                            </span>
                          </div>
                          <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                            <span style={{ color: "#64748b", width: "60px", fontWeight: "600" }}>Msg :</span>
                            <input
                              value={salesForm.billMsg || "HAVE A FAST RECOVERY & GOOD HEALTH"}
                              onChange={e => setSalesForm({ ...salesForm, billMsg: e.target.value.toUpperCase() })}
                              placeholder="Footer message on bill"
                              style={{ ...inp, flex: 1, padding: "2px 6px", height: "24px", fontSize: "11px", background: "white" }}
                            />
                          </div>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", color: "#64748b", fontSize: "10px" }}>
                            <span>⏰ {new Date().toLocaleTimeString()} | User: <strong>{currentUser?.name || "SHIV"}</strong></span>
                            <span style={{ color: "#059669", fontWeight: "600" }}>● READY TO BILL</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Totals & Tax Breakdown - PDF / Visual InfoSoft style */}
                  {(() => {
                    const gross = salesItems.reduce((s: number, si: any) => s + num(si.amount || 0), 0);
                    const lessDisc = gross * num(salesForm.discount) / 100;
                    const net = gross - lessDisc;
                    const sgst = salesItems.reduce((s: number, si: any) => { const b = num(si.rate || si.mrp) * int(si.qty) * (1 - num(si.disc) / 100); return s + b * num(si.gst) / 200; }, 0);
                    const cgst = sgst;
                    const totalGst = sgst + cgst;
                    const taxableBase = gross > totalGst ? (gross - totalGst) : gross;
                    const netFinal = net - num(salesForm.crNote) + num(salesForm.otherAdj) + num(salesForm.tcsValue);

                    return (
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "8px" }}>
                        {/* Left: GST Breakdown */}
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "6px 12px", fontSize: "11px" }}>
                          <div style={{ fontWeight: "700", color: "#1e293b", marginBottom: "4px", borderBottom: "1px solid #e2e8f0", paddingBottom: "2px" }}>GST Tax Breakdown</div>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2px 14px" }}>
                            <span style={{ color: "#64748b" }}>Taxable Base:</span><span style={{ textAlign: "right" }}>₹{fmt(taxableBase)}</span>
                            <span style={{ color: "#64748b" }}>SGST:</span><span style={{ textAlign: "right" }}>₹{fmt(sgst)}</span>
                            <span style={{ color: "#64748b" }}>CGST:</span><span style={{ textAlign: "right" }}>₹{fmt(cgst)}</span>
                            <span style={{ color: "#64748b" }}>IGST:</span><span style={{ textAlign: "right" }}>₹0.00</span>
                            <span style={{ fontWeight: "700", color: "#0f172a", borderTop: "1px solid #e2e8f0", paddingTop: "2px" }}>Total Tax:</span>
                            <span style={{ textAlign: "right", fontWeight: "700", color: "#0f172a", borderTop: "1px solid #e2e8f0", paddingTop: "2px" }}>₹{fmt(totalGst)}</span>
                          </div>
                        </div>

                        {/* Right: Gross, Discount & Net Final */}
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "6px 12px", fontSize: "11px" }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2px 14px" }}>
                            <span style={{ fontWeight: "600" }}>Gross Amount:</span><span style={{ textAlign: "right", fontWeight: "600" }}>₹{fmt(gross)}</span>
                            <span style={{ color: "#ef4444" }}>Less Disc ({salesForm.discount || 0}%):</span><span style={{ textAlign: "right", color: "#ef4444" }}>-₹{fmt(lessDisc)}</span>
                            <span style={{ color: "#495057" }}>Other +/-:</span><span style={{ textAlign: "right" }}><input type="number" value={salesForm.otherAdj || "0"} onChange={e => setSalesForm({ ...salesForm, otherAdj: e.target.value })} style={{ ...inp, width: "65px", padding: "1px 4px", fontSize: "10px", height: "20px" }} /></span>
                            <span style={{ color: "#495057" }}>Cr Note:</span><span style={{ textAlign: "right" }}><input type="number" value={salesForm.crNote || "0"} onChange={e => setSalesForm({ ...salesForm, crNote: e.target.value })} style={{ ...inp, width: "65px", padding: "1px 4px", fontSize: "10px", height: "20px" }} /></span>
                            <span style={{ fontWeight: "800", fontSize: "14px", borderTop: "1px solid var(--color-border)", paddingTop: "4px" }}>NET AMOUNT:</span>
                            <span style={{ textAlign: "right", fontWeight: "800", fontSize: "15px", color: "var(--color-primary)", borderTop: "1px solid var(--color-border)", paddingTop: "4px" }}>₹{fmt(netFinal)}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* Bottom Action Toolbar (Legacy Visual InfoSoft Parity: New, Pending, Save, Print, Copies, Preview, Return, Duplicate, WhatsApp, Delete) */}
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", borderTop: "1px solid #e2e8f0", paddingTop: "10px" }}>
                    <button onClick={() => openSalesForm(false)} style={{ ...btn("#0284c7"), fontSize: "12px", fontWeight: "600" }} title="Start Fresh New Bill">
                      <Plus size={13} />New
                    </button>

                    <button
                      onClick={holdCurrentSalesBill}
                      style={{ ...btn("#f59e0b"), fontSize: "12px", fontWeight: "600" }}
                      title="Hold current bill temporarily to attend to another customer"
                    >
                      ⏸️ Pending ({pendingSalesBills.length})
                    </button>

                    <button onClick={handleSaveSales} style={{ ...btn(isReturn ? "#ef4444" : "#16a34a"), fontSize: "13px", fontWeight: "700" }}>
                      <CheckCircle size={14} />{salesForm.id ? "Update Bill" : (isReturn ? "Save Return" : "Save Bill")}
                    </button>

                    <button onClick={() => {
                      const validItems = salesItems.filter((si: any) => si.itemId && int(si.qty) > 0);
                      const grossAmount = validItems.reduce((s: number, si: any) => s + num(si.amount || 0), 0);
                      const lessDisc = grossAmount * num(salesForm.discount) / 100;
                      const netAmount = grossAmount - lessDisc;
                      const sign = isReturn ? -1 : 1;
                      const b = {
                        id: salesForm.id || "preview",
                        billNo: salesForm.billNo || (salesBills.length + 1),
                        date: salesForm.date || today(),
                        ...salesForm,
                        items: validItems.length > 0 ? validItems : salesItems,
                        grossAmount: grossAmount * sign,
                        lessDisc: lessDisc * sign,
                        netAmount: (netAmount - num(salesForm.crNote) + num(salesForm.otherAdj) + num(salesForm.tcsValue)) * sign,
                        isReturn,
                        status: "Completed",
                        printCopies
                      };
                      handlePrintSalesBill(b);
                    }} style={{ ...btn("#2563eb"), fontSize: "13px", fontWeight: "600" }}>
                      🖨️ Print Bill
                    </button>

                    {/* Print Copies Selector (1 | 2) */}
                    <button
                      type="button"
                      onClick={() => setPrintCopies(prev => prev === 1 ? 2 : 1)}
                      style={{
                        ...btn(printCopies === 2 ? "#7c3aed" : "#64748b"),
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "6px 10px"
                      }}
                      title="Toggle 1 Copy (Customer) or 2 Copies (Shop + Customer)"
                    >
                      Copies: <strong>{printCopies}</strong>
                    </button>

                    {/* Preview Modal Trigger */}
                    <button
                      onClick={() => {
                        const validItems = salesItems.filter((si: any) => si.itemId && int(si.qty) > 0);
                        const grossAmount = validItems.reduce((s: number, si: any) => s + num(si.amount || 0), 0);
                        const lessDisc = grossAmount * num(salesForm.discount) / 100;
                        const netAmount = grossAmount - lessDisc;
                        const sign = isReturn ? -1 : 1;
                        const b = {
                          id: salesForm.id || "preview",
                          billNo: salesForm.billNo || (salesBills.length + 1),
                          date: salesForm.date || today(),
                          ...salesForm,
                          items: validItems.length > 0 ? validItems : salesItems,
                          grossAmount: grossAmount * sign,
                          lessDisc: lessDisc * sign,
                          netAmount: (netAmount - num(salesForm.crNote) + num(salesForm.otherAdj) + num(salesForm.tcsValue)) * sign,
                          isReturn,
                          status: "Completed"
                        };
                        setSalesPreviewBill(b);
                        setShowSalesPreviewModal(true);
                      }}
                      style={{ ...btn("#475569"), fontSize: "12px", fontWeight: "600" }}
                    >
                      👁️ Preview
                    </button>

                    {/* Z Return Quick Toggle */}
                    <button
                      onClick={() => setIsReturn((prev: boolean) => !prev)}
                      style={{ ...btn(isReturn ? "#b91c1c" : "#64748b"), fontSize: "12px", fontWeight: "600" }}
                      title="Toggle Sales Return Mode"
                    >
                      ↩️ {isReturn ? "Exit Return" : "Z Return"}
                    </button>

                    {/* Duplicate Bill */}
                    <button
                      onClick={() => setShowDuplicateModal(true)}
                      style={{ ...btn("#0891b2"), fontSize: "12px", fontWeight: "600" }}
                      title="Clone items from a previous bill"
                    >
                      📋 Duplicate
                    </button>

                    {/* Send WhatsApp */}
                    <button onClick={() => {
                      const validItems = salesItems.filter((si: any) => si.itemId && int(si.qty) > 0);
                      const grossAmount = validItems.reduce((s: number, si: any) => s + num(si.amount || 0), 0);
                      const lessDisc = grossAmount * num(salesForm.discount) / 100;
                      const netAmount = grossAmount - lessDisc;
                      const sign = isReturn ? -1 : 1;
                      const b = {
                        id: salesForm.id || "preview",
                        billNo: salesForm.billNo || (salesBills.length + 1),
                        date: salesForm.date || today(),
                        ...salesForm,
                        items: validItems.length > 0 ? validItems : salesItems,
                        grossAmount: grossAmount * sign,
                        lessDisc: lessDisc * sign,
                        netAmount: (netAmount - num(salesForm.crNote) + num(salesForm.otherAdj) + num(salesForm.tcsValue)) * sign,
                        isReturn,
                        status: "Completed"
                      };
                      if (!b.mobile) {
                        showToast("Please enter patient mobile number for WhatsApp", "error");
                        return;
                      }
                      handleWhatsAppBill(b);
                    }} style={{ ...btn("#15803d"), fontSize: "12px", fontWeight: "600" }}>
                      💬 WhatsApp
                    </button>

                    {/* Barcode Camera Scanner */}
                    <button
                      onClick={() => { setScannerTarget("sales"); setShowCameraScanner(true); }}
                      style={{ ...btn("#0284c7"), fontSize: "12px" }}
                    >
                      📷 Scan
                    </button>

                    {/* Delete / Discard */}
                    <button
                      onClick={() => {
                        if (salesForm.id) {
                          handleDeleteSalesBill(salesForm);
                        } else {
                          showConfirm("Discard this bill?", () => {
                            setSalesForm(emptySalesForm());
                            setSalesItems([emptySalesItem()]);
                            setShowSalesForm(false);
                            showToast("Bill discarded");
                          });
                        }
                      }}
                      style={{
                        background: "#fef2f2",
                        border: "1px solid #fecaca",
                        color: "#ef4444",
                        borderRadius: "6px",
                        padding: "6px 10px",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginLeft: "auto"
                      }}
                      title={salesForm.id ? "Delete this Bill" : "Discard Bill"}
                    >
                      <Trash2 size={15} />
                    </button>
                    <button
                      onClick={() => openSalesForm(false)}
                      style={{ ...btn("#2563eb", "white"), fontSize: "12px", padding: "5px 14px", fontWeight: "700" }}
                      title="New Sales Bill (Alt+N)"
                    >
                      ➕ New (Alt+N)
                    </button>
                  </div>
                </div>
              )}

              {/* Ensure form is always open */}
              {!showSalesForm && (
                <div style={{ textAlign: "center", padding: "40px" }}>
                  <button onClick={() => openSalesForm(false)} style={{ ...btn("var(--color-primary)"), padding: "8px 16px" }}><Plus size={15} /> Open Sales Bill Form</button>
                </div>
              )}

              {/* ── MODAL: PENDING SALES BILLS QUEUE ── */}
              {showPendingModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "600px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>⏸️ Pending (Held) Sales Bills ({pendingSalesBills.length})</div>
                      <button onClick={() => setShowPendingModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                      {pendingSalesBills.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "30px 0", color: "#64748b", fontSize: "13px" }}>
                          No held bills in the pending queue.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                          {pendingSalesBills.map((pb: any) => (
                            <div key={pb.id} style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                              <div>
                                <div style={{ fontWeight: "700", fontSize: "13px", color: "#1e293b" }}>{pb.patientName || "Walk-in"} {pb.salesForm?.mobile ? `(${pb.salesForm.mobile})` : ""}</div>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>Held at: {pb.heldAt} | Items: {pb.salesItems?.length || 0} | Total: ₹{fmt(pb.totalAmt || 0)}</div>
                              </div>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <button onClick={() => resumePendingSalesBill(pb)} style={{ ...btn("#16a34a"), padding: "4px 10px", fontSize: "12px" }}>▶️ Resume</button>
                                <button onClick={() => discardPendingSalesBill(pb.id)} style={{ ...btn("#ef4444"), padding: "4px 10px", fontSize: "12px" }}>🗑️ Discard</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowPendingModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: PREVIEW SALES INVOICE ── */}
              {showSalesPreviewModal && salesPreviewBill && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "680px", maxHeight: "85vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>👁️ Invoice Preview - Bill #{salesPreviewBill.billNo}</div>
                      <button onClick={() => setShowSalesPreviewModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1, fontFamily: "monospace", fontSize: "12px" }}>
                      <div style={{ textAlign: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: "8px", marginBottom: "8px" }}>
                        <div style={{ fontWeight: "800", fontSize: "15px" }}>{(currentUser?.pharmacyName || "SHIV DHARA MEDICAL STORE").toUpperCase()}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>20, GIRIRAJ COMPLEX NIKOL GAAM ROAD, NIKOL, AHMEDABAD</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>DL NO: 20 GARA 588, 21 GARA 588 | PH: 9924237606</div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", fontSize: "11px", marginBottom: "8px" }}>
                        <div><strong>Patient:</strong> {salesPreviewBill.patientName || "Walk-in"}</div>
                        <div style={{ textAlign: "right" }}><strong>Bill No:</strong> {salesPreviewBill.billSeries || "G"}-{salesPreviewBill.billNo}</div>
                        <div><strong>Doctor:</strong> {salesPreviewBill.doctorName || "—"}</div>
                        <div style={{ textAlign: "right" }}><strong>Date:</strong> {new Date(salesPreviewBill.date).toLocaleDateString("en-IN")}</div>
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", marginBottom: "10px" }}>
                        <thead>
                          <tr style={{ borderTop: "1px solid #cbd5e1", borderBottom: "1px solid #cbd5e1", background: "#f8fafc" }}>
                            <th style={{ textAlign: "left", padding: "4px" }}>Item</th>
                            <th style={{ textAlign: "center", padding: "4px" }}>Unit</th>
                            <th style={{ textAlign: "left", padding: "4px" }}>Batch</th>
                            <th style={{ textAlign: "center", padding: "4px" }}>Exp</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>Qty</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>MRP</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>Amt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(salesPreviewBill.items || []).map((it: any, i: number) => (
                            <tr key={i} style={{ borderBottom: "1px dotted #e2e8f0" }}>
                              <td style={{ padding: "4px" }}>{it.itemName}</td>
                              <td style={{ textAlign: "center", padding: "4px" }}>{it.unit || it.pack || "10's"}</td>
                              <td style={{ padding: "4px" }}>{it.batchNo || "NA"}</td>
                              <td style={{ textAlign: "center", padding: "4px" }}>{it.expiry || it.expiryDate || "—"}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>{it.qty}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>₹{fmt(it.mrp)}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>₹{fmt(it.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "6px", display: "flex", justifyContent: "space-between", fontWeight: "800", fontSize: "13px" }}>
                        <span>NET AMOUNT:</span>
                        <span style={{ color: "var(--color-primary)" }}>₹{fmt(salesPreviewBill.netAmount)}</span>
                      </div>
                      <div style={{ textAlign: "center", marginTop: "12px", color: "#64748b", fontStyle: "italic", fontSize: "11px" }}>
                        "{salesPreviewBill.billMsg || "HAVE A FAST RECOVERY & GOOD HEALTH"}"
                      </div>
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", background: "#f8fafc" }}>
                      <button onClick={() => { setShowSalesPreviewModal(false); handlePrintSalesBill(salesPreviewBill); }} style={{ ...btn("#2563eb"), padding: "6px 16px" }}>🖨️ Print Now</button>
                      <button onClick={() => setShowSalesPreviewModal(false)} style={{ ...btn("#64748b"), padding: "6px 16px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: DUPLICATE SALES BILL ── */}
              {showDuplicateModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "600px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>📋 Duplicate Previous Sales Bill</div>
                      <button onClick={() => setShowDuplicateModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0" }}>
                      <input
                        placeholder="Search bill# or patient to clone..."
                        value={dupSearch}
                        onChange={e => setDupSearch(e.target.value)}
                        style={{ ...inp, width: "100%" }}
                      />
                    </div>
                    <div style={{ padding: "12px 16px", overflowY: "auto", flex: 1 }}>
                      {(() => {
                        const q = dupSearch.toLowerCase();
                        const list = salesBills.filter((b: any) => !q || String(b.billNo).includes(q) || (b.patientName || "").toLowerCase().includes(q) || (b.mobile || "").includes(q)).slice(0, 20);
                        if (!list.length) {
                          return <div style={{ textAlign: "center", padding: "20px 0", color: "#64748b", fontSize: "13px" }}>No matching bills found.</div>;
                        }
                        return (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {list.map((b: any) => (
                              <div key={b.id} style={{ border: "1px solid #e2e8f0", borderRadius: "6px", padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                                <div>
                                  <div style={{ fontWeight: "700", fontSize: "12px", color: "#1e293b" }}>Bill #{b.billNo} - {b.patientName || "Walk-in"}</div>
                                  <div style={{ fontSize: "11px", color: "#64748b" }}>Date: {new Date(b.date).toLocaleDateString("en-IN")} | Net: ₹{fmt(Math.abs(num(b.netAmount)))} | Items: {b.items?.length || 0}</div>
                                </div>
                                <button onClick={() => duplicateSalesBill(b)} style={{ ...btn("#0891b2"), padding: "4px 10px", fontSize: "11px" }}>Clone Items</button>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowDuplicateModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Cancel</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── DRAWER / MODAL: BROWSE ALL SALES BILLS ── */}
              {salesBillListDrawer && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "720px", maxHeight: "85vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>📋 Recent Sales Bills ({salesBills.length})</div>
                      <button onClick={() => setSalesBillListDrawer(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0" }}>
                      <input
                        placeholder="Filter by bill#, patient name, or mobile..."
                        value={listDrawerSearch}
                        onChange={e => setListDrawerSearch(e.target.value)}
                        style={{ ...inp, width: "100%" }}
                      />
                    </div>
                    <div style={{ padding: "12px 16px", overflowY: "auto", flex: 1 }}>
                      {(() => {
                        const q = listDrawerSearch.toLowerCase();
                        const list = salesBills.filter((b: any) => !q || String(b.billNo).includes(q) || (b.patientName || "").toLowerCase().includes(q) || (b.mobile || "").includes(q)).slice(0, 30);
                        if (!list.length) {
                          return <div style={{ textAlign: "center", padding: "30px 0", color: "#64748b", fontSize: "13px" }}>No bills found.</div>;
                        }
                        return (
                          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                            <thead>
                              <tr style={{ background: "#f1f5f9", textAlign: "left" }}>
                                <th style={{ padding: "6px" }}>Bill#</th>
                                <th style={{ padding: "6px" }}>Date</th>
                                <th style={{ padding: "6px" }}>Patient</th>
                                <th style={{ padding: "6px" }}>Mode</th>
                                <th style={{ padding: "6px", textAlign: "right" }}>Net Amt</th>
                                <th style={{ padding: "6px", textAlign: "center" }}>Action</th>
                              </tr>
                            </thead>
                            <tbody>
                              {list.map((b: any) => (
                                <tr key={b.id} style={{ borderBottom: "1px solid #e2e8f0" }}>
                                  <td style={{ padding: "6px", fontWeight: "700" }}>#{b.billNo}</td>
                                  <td style={{ padding: "6px", color: "#64748b" }}>{new Date(b.date).toLocaleDateString("en-IN")}</td>
                                  <td style={{ padding: "6px" }}>{b.patientName || "Walk-in"}</td>
                                  <td style={{ padding: "6px", textTransform: "capitalize" }}>{b.paymentMode || "cash"}</td>
                                  <td style={{ padding: "6px", textAlign: "right", fontWeight: "700", color: b.isReturn ? "#ef4444" : "#16a34a" }}>
                                    ₹{fmt(Math.abs(num(b.netAmount)))}
                                  </td>
                                  <td style={{ padding: "6px", textAlign: "center" }}>
                                    <button
                                      onClick={() => { openSalesForm(b.isReturn, b); setSalesBillListDrawer(false); }}
                                      style={{ ...btn("#2563eb"), padding: "2px 8px", fontSize: "11px" }}
                                    >
                                      Open
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        );
                      })()}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setSalesBillListDrawer(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: PAYMENTS
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "payments" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px", flexWrap: "wrap", gap: "10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>💳 Payment Receipts ({payments.length})</h2>
                  <div style={{ position: "relative" }}>
                    <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "#64748b" }} />
                    <input
                      placeholder="Search Party Name..."
                      value={paymentSearch}
                      onChange={e => setPaymentSearch(e.target.value)}
                      style={{ ...inp, width: "220px", paddingLeft: "30px", borderRadius: "20px", background: "#f8fafc" }}
                    />
                  </div>
                </div>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button onClick={() => openPaymentForm("payment")} style={{ ...btn() }}><Plus size={14} />Payment</button>
                  <button onClick={() => openPaymentForm("receipt")} style={{ ...btn("var(--color-primary)") }}><Plus size={14} />Receipt</button>
                  <button onClick={() => setShowKhataForm(true)} style={{ ...btn("var(--color-primary)") }}><Plus size={14} />📒 Khata Entry</button>
                  <button onClick={() => setShowAdvanceForm(true)} style={{ ...btn("var(--color-primary)") }}><Plus size={14} />💰 Advance</button>
                </div>
              </div>
              {/* Sub tabs */}
              <div style={{ display: "flex", gap: "4px", marginBottom: "14px", background: "#f1f5f9", padding: "4px", borderRadius: "8px", flexWrap: "wrap" }}>
                {[{ id: "payments", l: "💳 Payments/Receipts" }, { id: "khata", l: "📒 Khata/Udhar" }, { id: "advance", l: "💰 Advance Deposit" }].map(t => (
                  <button key={t.id} onClick={() => setOwnerSubTab(t.id || "")} style={{ ...btn(ownerSubTab === t.id ? "var(--color-primary)" : "transparent", ownerSubTab === t.id ? "white" : "#64748b"), fontSize: "12px", padding: "6px 14px", border: "none" }}>{t.l}</button>
                ))}
              </div>

              {/* KHATA FORM */}
              {showKhataForm && (
                <div style={{ background: "white", borderRadius: "8px", padding: "20px", marginBottom: "16px", border: "2px solid #fde68a" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                    <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: "#92400e" }}>📒 New Khata / Due Entry</h3>
                    <button onClick={() => setShowKhataForm(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: "10px", marginBottom: "12px" }}>
                    <div><label style={lbl}>Customer Name *</label><input value={khataForm.customerName || ""} onChange={e => setKhataForm({ ...khataForm, customerName: e.target.value.toUpperCase() })} placeholder="Name" style={inp} /></div>
                    <div><label style={lbl}>Phone</label><input value={khataForm.customerPhone || ""} onChange={e => setKhataForm({ ...khataForm, customerPhone: e.target.value })} placeholder="Mobile" style={inp} type="tel" /></div>
                    <div><label style={lbl}>Amount *</label><input type="number" value={khataForm.amount || ""} onChange={e => setKhataForm({ ...khataForm, amount: e.target.value })} placeholder="₹" style={inp} /></div>
                    <div><label style={lbl}>Date</label><input type="date" value={khataForm.date || today()} onChange={e => setKhataForm({ ...khataForm, date: e.target.value })} style={inp} /></div>
                    <div style={{ gridColumn: "span 2" }}><label style={lbl}>Note</label><input value={khataForm.note || ""} onChange={e => setKhataForm({ ...khataForm, note: e.target.value })} placeholder="Medicine details / reason" style={inp} /></div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={() => handleSaveKhata(khataForm)} style={{ ...btn("var(--color-primary)", "#1a1a1a") }}><CheckCircle size={13} />Save Khata</button>
                    <button onClick={() => setShowKhataForm(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}><X size={13} />Cancel</button>
                  </div>
                </div>
              )}

              {/* ADVANCE FORM */}
              {showAdvanceForm && (
                <div style={{ background: "white", borderRadius: "8px", padding: "20px", marginBottom: "16px", border: "2px solid #ddd6fe" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "12px" }}>
                    <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700", color: "#5b21b6" }}>💰 New Advance Deposit</h3>
                    <button onClick={() => setShowAdvanceForm(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: "10px", marginBottom: "12px" }}>
                    <div><label style={lbl}>Customer Name *</label><input value={advanceForm.customerName || ""} onChange={e => setAdvanceForm({ ...advanceForm, customerName: e.target.value.toUpperCase() })} placeholder="Name" style={inp} /></div>
                    <div><label style={lbl}>Phone</label><input value={advanceForm.customerPhone || ""} onChange={e => setAdvanceForm({ ...advanceForm, customerPhone: e.target.value })} placeholder="Mobile" style={inp} type="tel" /></div>
                    <div><label style={lbl}>Amount *</label><input type="number" value={advanceForm.amount || ""} onChange={e => setAdvanceForm({ ...advanceForm, amount: e.target.value })} placeholder="₹" style={inp} /></div>
                    <div><label style={lbl}>Note</label><input value={advanceForm.note || ""} onChange={e => setAdvanceForm({ ...advanceForm, note: e.target.value })} placeholder="Reason" style={inp} /></div>
                  </div>
                  <button onClick={handleSaveAdvance} style={{ ...btn("var(--color-primary)") }}><CheckCircle size={13} />Save Advance</button>
                </div>
              )}

              {/* KHATA LIST */}
              {(!ownerSubTab || ownerSubTab === "khata") && ownerSubTab === "khata" && (
                <div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                    <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: "8px", padding: "12px", textAlign: "center" }}>
                      <div style={{ fontSize: "20px", fontWeight: "800", color: "#92400e" }}>₹{fmt(khataEntries.filter(e => !e.cleared).reduce((s, e) => s + num(e.amount) - num(e.paidAmount), 0), 0)}</div>
                      <div style={{ fontSize: "11px", color: "#78716c" }}>Total Pending Dues</div>
                    </div>
                    <div style={{ background: "#f0fdf4", border: "1px solid #86efac", borderRadius: "8px", padding: "12px", textAlign: "center" }}>
                      <div style={{ fontSize: "20px", fontWeight: "800", color: "#15803d" }}>{khataEntries.filter(e => e.cleared).length}</div>
                      <div style={{ fontSize: "11px", color: "#78716c" }}>Cleared Entries</div>
                    </div>
                    <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "12px", textAlign: "center" }}>
                      <div style={{ fontSize: "20px", fontWeight: "800", color: "#dc2626" }}>{khataEntries.filter(e => !e.cleared).length}</div>
                      <div style={{ fontSize: "11px", color: "#78716c" }}>Pending Entries</div>
                    </div>
                  </div>
                  {khataEntries.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>📒 No khata entries</div> :
                    [...khataEntries].reverse().map(entry => (
                      <div key={entry.id} style={{ background: "white", borderRadius: "8px", border: `1px solid ${entry.cleared ? "#86efac" : "#fde68a"}`, padding: "14px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                        <div>
                          <div style={{ fontWeight: "700", fontSize: "14px" }}>{entry.customerName} {entry.cleared && <span style={{ background: "#dcfce7", color: "#15803d", fontSize: "10px", padding: "2px 6px", borderRadius: "8px", marginLeft: "6px" }}>✓ Cleared</span>}</div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>{entry.date} {entry.customerPhone && `· 📞${entry.customerPhone}`} {entry.note && `· ${entry.note}`}</div>
                          <div style={{ fontSize: "12px", marginTop: "4px" }}>Pending: <strong style={{ color: "#dc2626" }}>₹{fmt(num(entry.amount) - num(entry.paidAmount))}</strong> / Total: ₹{fmt(entry.amount)}</div>
                        </div>
                        {!entry.cleared && (
                          showKhataCollect === entry.id ? (
                            <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                              <input type="number" value={khataCollectAmt} onChange={e => setKhataCollectAmt(e.target.value)} placeholder="₹ Amount" style={{ ...inp, width: "100px", padding: "5px 8px" }} />
                              <button onClick={() => handleCollectKhataPayment(entry.id, khataCollectAmt)} style={{ ...btn("#16a34a"), fontSize: "11px", padding: "5px 10px" }}>✓ Save</button>
                              <button onClick={() => { setShowKhataCollect(null); setKhataCollectAmt(""); }} style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), fontSize: "11px", padding: "5px 8px" }}><X size={12} /></button>
                            </div>
                          ) : (
                            <button onClick={() => setShowKhataCollect(entry.id)} style={{ ...btn("var(--color-primary)", "#1a1a1a"), fontSize: "12px" }}>💰 Collect</button>
                          )
                        )}
                        <button onClick={() => handleDeleteKhataEntry(entry.id)} style={{ ...btn("#fef2f2", "#ef4444"), border: "1px solid #fecaca", fontSize: "11px", padding: "5px 8px" }} title="Delete Entry"><Trash2 size={12} /></button>
                      </div>
                    ))
                  }
                </div>
              )}

              {/* ADVANCE LIST */}
              {ownerSubTab === "advance" && (
                <div>
                  {advanceDeposits.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>💰 No advance deposits</div> :
                    advanceDeposits.map(a => (
                      <div key={a.id} style={{ background: "white", borderRadius: "8px", border: "1px solid #ddd6fe", padding: "14px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                          <div style={{ fontWeight: "700" }}>{a.customerName}</div>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>{new Date(a.createdAt).toLocaleDateString("en-IN")} {a.note && `· ${a.note}`}</div>
                          <div style={{ fontSize: "12px", marginTop: "3px" }}>Balance: <strong style={{ color: "#7c3aed" }}>₹{fmt(num(a.amount) - num(a.usedAmount))}</strong> / Deposited: ₹{fmt(a.amount)}</div>
                        </div>
                        <div style={{ textAlign: "right", display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
                          <div style={{ fontSize: "11px", color: "#64748b" }}>{a.customerPhone}</div>
                          <button onClick={() => handleDeleteAdvanceDeposit(a.id)} style={{ ...btn("#fef2f2", "#ef4444"), border: "1px solid #fecaca", fontSize: "11px", padding: "4px 8px" }} title="Delete Advance"><Trash2 size={12} /></button>
                        </div>
                      </div>
                    ))
                  }
                </div>
              )}


              {/* Payment Form */}
              {showPaymentForm && (
                <div style={{ background: "white", borderRadius: "6px", padding: "20px", marginBottom: "16px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "14px" }}>
                    <h3 style={{ margin: 0, fontSize: "13px", fontWeight: "700", color: "var(--color-text-dark)" }}>{paymentForm.type === "payment" ? "💸 Payment Entry" : "💰 Receipt Entry"}</h3>
                    <button onClick={() => setShowPaymentForm(false)} style={{ background: "none", border: "none", cursor: "pointer" }}><X size={18} /></button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: "10px", marginBottom: "14px" }}>
                    <div><label style={lbl}>Date</label><input type="date" value={paymentForm.date || today()} onChange={e => setPaymentForm({ ...paymentForm, date: e.target.value })} style={inp} /></div>
                    <div>
                      <label style={lbl}>Account / Party Name *</label>
                      <input list="acct-list" value={paymentForm.accountName || ""} onChange={e => setPaymentForm({ ...paymentForm, accountName: e.target.value })} placeholder="Name" style={inp} />
                      <datalist id="acct-list">{suppliers.map(s => <option key={s.id} value={s.name} />)}</datalist>
                    </div>
                    <div><label style={lbl}>Amount *</label><input type="number" value={paymentForm.amount || ""} onChange={e => setPaymentForm({ ...paymentForm, amount: e.target.value })} placeholder="₹ Amount" style={inp} /></div>
                    <div><label style={lbl}>Payment Mode</label><select value={paymentForm.mode || "cash"} onChange={e => setPaymentForm({ ...paymentForm, mode: e.target.value })} style={inp}><option value="cash">Cash</option><option value="cheque">Cheque</option><option value="neft">NEFT/UPI</option></select></div>
                    {(paymentForm.mode === "cheque" || paymentForm.mode === "neft") && <>
                      <div><label style={lbl}>Bank Name</label><input value={paymentForm.bankName || ""} onChange={e => setPaymentForm({ ...paymentForm, bankName: e.target.value })} placeholder="Bank" style={inp} /></div>
                      <div><label style={lbl}>Cheque / Ref No</label><input value={paymentForm.chequeNo || ""} onChange={e => setPaymentForm({ ...paymentForm, chequeNo: e.target.value })} placeholder="No" style={inp} /></div>
                    </>}
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={handleSavePayment} style={{ ...btn("var(--color-primary)") }}><CheckCircle size={13} />Save</button>
                    <button onClick={() => setShowPaymentForm(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}><X size={13} />Cancel</button>
                  </div>
                </div>
              )}

              {payments.length === 0 && !showPaymentForm ? (
                <div style={{ textAlign: "center", padding: "60px", color: "#64748b" }}><div style={{ fontSize: "44px" }}>💳</div><p>No payment entries found</p></div>
              ) : (
                <>
                  {/* Summary */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "10px", marginBottom: "16px" }}>
                    {[
                      { label: "Total Payments", val: "₹" + fmt(payments.filter(p => p.type === "payment").reduce((s, p) => s + num(p.amount), 0), 0), color: "#ef4444", bg: "#fef2f2" },
                      { label: "Total Receipts", val: "₹" + fmt(payments.filter(p => p.type === "receipt").reduce((s, p) => s + num(p.amount), 0), 0), color: "#16a34a", bg: "#f0fdf4" },
                      { label: "Entries", val: payments.length, color: "#3b82f6", bg: "#eff6ff" },
                    ].map(s => (
                      <div key={s.label} style={{ background: s.bg, borderRadius: "5px", padding: "12px 14px" }}>
                        <div style={{ fontSize: "20px", fontWeight: "800", color: s.color }}>{s.val}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{s.label}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ background: "white", borderRadius: "6px", border: "1px solid var(--color-border)", overflow: "hidden" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                      <thead><tr style={{ background: "#f1f5f9" }}>{["Vch#", "Date", "Type", "Party Name", "Mode", "Cheque/Ref", "Amount", "Actions"].map(h => <th key={h} style={{ padding: "10px 12px", textAlign: ["Amount", "Actions"].includes(h) ? "right" : "left", fontWeight: "600", color: "var(--color-text-dark)", fontSize: "12px", textTransform: "uppercase" }}>{h}</th>)}</tr></thead>
                      <tbody>
                        {[...payments].reverse().filter(p => {
                          const q = paymentSearch.toLowerCase();
                          return !q || (p.accountName || "").toLowerCase().includes(q) || (p.vchNo || "").toString().includes(q);
                        }).map(p => (
                          <tr key={p.id} style={{ borderBottom: "1px solid #e9ecef" }}>
                            <td style={{ padding: "10px 12px", color: "#64748b" }}>#{p.vchNo}</td>
                            <td style={{ padding: "10px 12px" }}>{p.date}</td>
                            <td style={{ padding: "10px 12px" }}><span style={{ background: p.type === "payment" ? "#fef2f2" : "#f0fdf4", color: p.type === "payment" ? "#dc2626" : "#16a34a", padding: "2px 8px", borderRadius: "5px", fontSize: "11px", fontWeight: "700" }}>{p.type === "payment" ? "Payment" : "Receipt"}</span></td>
                            <td style={{ padding: "10px 12px", fontWeight: "600" }}>{p.accountName}</td>
                            <td style={{ padding: "10px 12px", textTransform: "uppercase", fontSize: "12px" }}>{p.mode}</td>
                            <td style={{ padding: "10px 12px", color: "#64748b", fontSize: "12px" }}>{p.chequeNo || p.bankName || "—"}</td>
                            <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: "800", color: p.type === "payment" ? "#ef4444" : "#16a34a" }}>₹{fmt(p.amount)}</td>
                            <td style={{ padding: "10px 12px", textAlign: "right" }}><button onClick={() => handleDeletePayment(p.id)} style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", borderRadius: "6px", padding: "4px 8px", cursor: "pointer" }} title="Delete Payment"><Trash2 size={12} /></button></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: REPORTS & ALERTS
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "reports" && (() => {
            const { filtered: fOrders, revenue, returns, purchaseTotal, profit } = getSalesReport();
            const expiredItems = items.filter(i => isExpired(i.expiryDate));
            const expiringItems = items.filter(i => isExpiringSoon(i.expiryDate) && !isExpired(i.expiryDate));
            const lowStockItems = items.filter(i => i.stock > 0 && i.stock <= (i.minimum || 5));
            return (
              <>
                {/* Report Sub-Tabs */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px", flexWrap: "wrap", gap: "15px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                    <h2 style={{ margin: 0, fontSize: "17px", fontWeight: "800" }}>📊 Reports</h2>
                    <div style={{ position: "relative" }}>
                      <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "#64748b" }} />
                      <input
                        placeholder="Search in Report..."
                        value={reportSearch}
                        onChange={e => setReportSearch(e.target.value)}
                        style={{ ...inp, width: "220px", paddingLeft: "30px", borderRadius: "20px", background: "#f8fafc" }}
                      />
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
                    {[{ id: "today", l: "Today" }, { id: "week", l: "7 Days" }, { id: "month", l: "Month" }, { id: "all", l: "All" }].map(p => (
                      <button key={p.id} onClick={() => setReportPeriod(p.id)} style={{ ...btn(reportPeriod === p.id ? "#3b82f6" : "#f1f5f9", reportPeriod === p.id ? "white" : "#64748b"), fontSize: "11px", padding: "5px 10px" }}>{p.l}</button>
                    ))}
                  </div>
                </div>
                <div style={{ display: "flex", gap: "4px", flexWrap: "wrap", marginBottom: "16px", background: "#f1f5f9", padding: "4px", borderRadius: "8px" }}>
                  {[
                    { id: "summary", l: "📊 Summary" },
                    { id: "sales_reg", l: "🧾 Sales Register" },
                    { id: "purchase_reg", l: "📦 Purchase Register" },
                    { id: "stock", l: "📋 Stock Report" },
                    { id: "item_wise", l: "💊 Item Wise" },
                    { id: "doctor_wise", l: "🩺 Doctor Wise" },
                    { id: "daily", l: "📅 Daily Summary" },
                    { id: "gstr1", l: "📑 GSTR-1" },
                    { id: "gstr3b", l: "📑 GSTR-3B" },
                    { id: "best_sellers", l: "🏆 Best Sellers" },
                    { id: "dead_stock", l: "💀 Dead Stock" },
                    { id: "growth", l: "📈 Growth Chart" },
                    { id: "patient_alerts", l: "⏰ Patient Alerts" },
                    { id: "prescriptions_owner", l: "📋 Prescriptions" },
                  ].map(t => (
                    <button key={t.id} onClick={() => setReportSubTab(t.id)} style={{ padding: "7px 12px", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "700", fontSize: "11px", background: reportSubTab === t.id ? "white" : "transparent", color: reportSubTab === t.id ? "var(--color-primary)" : "#64748b", boxShadow: reportSubTab === t.id ? "0 1px 4px rgba(0,0,0,0.1)" : "none" }}>{t.l}</button>
                  ))}
                </div>


                {/* ─── GSTR-1 ─── */}
                {reportSubTab === "gstr1" && (() => {
                  const data = getGSTR1(gstr1Month, gstr1Year);
                  return (
                    <div>
                      <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "14px", flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "800" }}>📑 GSTR-1 — HSN Wise Sales Summary</h3>
                        <select value={gstr1Month} onChange={e => setGstr1Month(e.target.value)} style={{ ...inp, width: "120px" }}>
                          {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, i) => <option key={i} value={String(i)}>{m}</option>)}
                        </select>
                        <select value={gstr1Year} onChange={e => setGstr1Year(e.target.value)} style={{ ...inp, width: "90px" }}>
                          {[2023, 2024, 2025, 2026].map(y => <option key={y} value={String(y)}>{y}</option>)}
                        </select>
                        <span style={{ fontSize: "12px", color: "#64748b" }}>Bills: {data.billCount}</span>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "10px", marginBottom: "14px" }}>
                        {[{ l: "Total Sales", v: "₹" + fmt(data.totalSales), c: "var(--color-primary)" }, { l: "Total Tax", v: "₹" + fmt(data.totalTax), c: "#dc2626" }, { l: "Taxable Value", v: "₹" + fmt(data.totalSales - data.totalTax), c: "#16a34a" }].map(s => (
                          <div key={s.l} style={{ background: "white", borderRadius: "8px", padding: "12px", border: "1px solid #e2e8f0", textAlign: "center" }}>
                            <div style={{ fontSize: "11px", color: "#64748b" }}>{s.l}</div>
                            <div style={{ fontSize: "16px", fontWeight: "800", color: s.c }}>{s.v}</div>
                          </div>
                        ))}
                      </div>
                      <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                          <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                            {["HSN Code", "GST %", "Qty", "Taxable Amt", "CGST", "SGST", "Total"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                          </tr></thead>
                          <tbody>
                            {data.rows.length === 0 ? <tr><td colSpan={7} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No sales data for this period</td></tr> :
                              data.rows.map((r, i) => (
                                <tr key={r.hsn} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#f8fafc" }}>
                                  <td style={{ padding: "8px 10px", fontWeight: "700" }}>{r.hsn}</td>
                                  <td style={{ padding: "8px 10px", textAlign: "center" }}>{r.gst}%</td>
                                  <td style={{ padding: "8px 10px", textAlign: "center" }}>{r.qty}</td>
                                  <td style={{ padding: "8px 10px", fontWeight: "700" }}>₹{fmt(r.taxable)}</td>
                                  <td style={{ padding: "8px 10px", color: "#dc2626" }}>₹{fmt(r.cgst)}</td>
                                  <td style={{ padding: "8px 10px", color: "#dc2626" }}>₹{fmt(r.sgst)}</td>
                                  <td style={{ padding: "8px 10px", fontWeight: "800", color: "var(--color-text-dark)" }}>₹{fmt(r.total)}</td>
                                </tr>
                              ))}
                          </tbody>
                          <tfoot><tr style={{ background: "#f0f4ff", fontWeight: "800" }}>
                            <td colSpan={2} style={{ padding: "8px 10px" }}>Total</td>
                            <td style={{ padding: "8px 10px", textAlign: "center" }}>{data.rows.reduce((s, r) => s + r.qty, 0)}</td>
                            <td style={{ padding: "8px 10px" }}>₹{fmt(data.rows.reduce((s, r) => s + r.taxable, 0))}</td>
                            <td style={{ padding: "8px 10px", color: "#dc2626" }}>₹{fmt(data.rows.reduce((s, r) => s + r.cgst, 0))}</td>
                            <td style={{ padding: "8px 10px", color: "#dc2626" }}>₹{fmt(data.rows.reduce((s, r) => s + r.sgst, 0))}</td>
                            <td style={{ padding: "8px 10px", color: "var(--color-text-dark)" }}>₹{fmt(data.totalSales)}</td>
                          </tr></tfoot>
                        </table>
                      </div>
                      <div style={{ marginTop: "10px", fontSize: "11px", color: "#64748b" }}>* CGST & SGST are 50% each of total GST. For interstate supply use IGST = full GST amount.</div>
                    </div>
                  );
                })()}

                {/* ─── GSTR-3B ─── */}
                {reportSubTab === "gstr3b" && (() => {
                  const data = getGSTR3B(gstr3bMonth, gstr3bYear);
                  const netPayable = Math.max(0, data.outputTax - data.inputTax);
                  return (
                    <div>
                      <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "14px", flexWrap: "wrap" }}>
                        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "800" }}>📑 GSTR-3B — Tax Summary</h3>
                        <select value={gstr3bMonth} onChange={e => setGstr3bMonth(e.target.value)} style={{ ...inp, width: "120px" }}>
                          {["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"].map((m, i) => <option key={i} value={String(i)}>{m}</option>)}
                        </select>
                        <select value={gstr3bYear} onChange={e => setGstr3bYear(e.target.value)} style={{ ...inp, width: "90px" }}>
                          {[2023, 2024, 2025, 2026].map(y => <option key={y} value={String(y)}>{y}</option>)}
                        </select>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(2,1fr)", gap: "12px", marginBottom: "16px" }}>
                        <div style={{ background: "#fef2f2", borderRadius: "10px", padding: "16px", border: "1px solid #fecaca" }}>
                          <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "8px", fontWeight: "700" }}>3.1 — Outward Supplies (Sales)</div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}><span style={{ fontSize: "12px" }}>Total Sales:</span><span style={{ fontWeight: "800", color: "var(--color-text-dark)" }}>₹{fmt(data.totalSales)}</span></div>
                          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #fecaca", paddingTop: "6px", marginTop: "4px" }}><span style={{ fontSize: "12px", fontWeight: "700" }}>Output Tax:</span><span style={{ fontWeight: "900", color: "#dc2626", fontSize: "16px" }}>₹{fmt(data.outputTax)}</span></div>
                        </div>
                        <div style={{ background: "#f0fdf4", borderRadius: "10px", padding: "16px", border: "1px solid #bbf7d0" }}>
                          <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "8px", fontWeight: "700" }}>4 — Input Tax Credit (Purchase)</div>
                          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}><span style={{ fontSize: "12px" }}>Total Purchase:</span><span style={{ fontWeight: "800", color: "var(--color-text-dark)" }}>₹{fmt(data.totalPurchase)}</span></div>
                          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid #bbf7d0", paddingTop: "6px", marginTop: "4px" }}><span style={{ fontSize: "12px", fontWeight: "700" }}>Input Tax (ITC):</span><span style={{ fontWeight: "900", color: "#16a34a", fontSize: "16px" }}>₹{fmt(data.inputTax)}</span></div>
                        </div>
                      </div>
                      <div style={{ background: netPayable > 0 ? "#fef2f2" : "#f0fdf4", borderRadius: "12px", padding: "18px", border: "2px solid " + (netPayable > 0 ? "#fecaca" : "#bbf7d0"), textAlign: "center" }}>
                        <div style={{ fontSize: "13px", color: "#64748b", marginBottom: "6px" }}>Net Tax Payable (Output - ITC)</div>
                        <div style={{ fontSize: "28px", fontWeight: "900", color: netPayable > 0 ? "#dc2626" : "#16a34a" }}>₹{fmt(netPayable)}</div>
                        <div style={{ fontSize: "12px", color: "#64748b", marginTop: "4px" }}>{netPayable > 0 ? "Payable to Government" : "Sufficient ITC — nothing payable"}</div>
                        {netPayable > 0 && <div style={{ marginTop: "10px", fontSize: "11px", color: "#dc2626", fontWeight: "700" }}>= CGST ₹{fmt(netPayable / 2)} + SGST ₹{fmt(netPayable / 2)}</div>}
                      </div>
                      <div style={{ marginTop: "10px", fontSize: "11px", color: "#64748b" }}>* Estimated values based on app data. Verify with CA before final filing.</div>
                    </div>
                  );
                })()}

                {/* BEST SELLERS */}
                {reportSubTab === "best_sellers" && (() => {
                  const bs = getBestSellers(reportPeriod === "all" ? "all" : reportPeriod);
                  return (
                    <div>
                      <h3 style={{ margin: "0 0 14px", fontSize: "15px", fontWeight: "800" }}>🏆 Best Selling Medicines</h3>
                      {bs.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>No sales data</div> :
                        bs.map((item, i) => (
                          <div key={i} style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "12px 16px", marginBottom: "8px", display: "flex", alignItems: "center", gap: "12px" }}>
                            <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: i === 0 ? "#fef9c3" : i === 1 ? "#f1f5f9" : i === 2 ? "#fff7ed" : "#f8fafc", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", fontWeight: "900", color: i === 0 ? "#854d0e" : i === 1 ? "#475569" : i === 2 ? "#92400e" : "#64748b", flexShrink: 0 }}>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}</div>
                            <div style={{ flex: 1 }}><div style={{ fontWeight: "700", fontSize: "13px" }}>{item.name}</div><div style={{ fontSize: "11px", color: "#64748b" }}>Revenue: ₹{fmt(item.revenue, 0)}</div></div>
                            <div style={{ textAlign: "right" }}><div style={{ fontWeight: "800", fontSize: "16px", color: "#1e293b" }}>{item.qty}</div><div style={{ fontSize: "10px", color: "#64748b" }}>units sold</div></div>
                            <div style={{ width: "80px", background: "#f1f5f9", borderRadius: "4px", height: "8px", overflow: "hidden" }}><div style={{ height: "100%", background: "linear-gradient(90deg,#3b82f6,#1d4ed8)", width: `${Math.min(100, (item.qty / (bs[0]?.qty || 1)) * 100)}%` }} /></div>
                          </div>
                        ))
                      }
                    </div>
                  );
                })()}

                {/* DEAD STOCK */}
                {reportSubTab === "dead_stock" && (() => {
                  const ds = getDeadStock(90);
                  const totalVal = ds.reduce((s, i) => s + num(i.stockValue), 0);
                  return (
                    <div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                        <h3 style={{ margin: 0, fontSize: "15px", fontWeight: "800" }}>💀 Dead Stock (90+ days not sold)</h3>
                        <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "8px", padding: "8px 14px", fontSize: "13px", fontWeight: "700", color: "#dc2626" }}>💸 ₹{fmt(totalVal, 0)} blocked</div>
                      </div>
                      {ds.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>🎉 No dead stock!</div> :
                        ds.map(item => (
                          <div key={item.id} style={{ background: "white", borderRadius: "8px", border: "1px solid #fecaca", padding: "12px 16px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>
                              <div style={{ fontWeight: "700", fontSize: "13px" }}>{item.name}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>{item.company} · {item.division} · Rack: {item.location || "—"}</div>
                            </div>
                            <div style={{ textAlign: "right" }}>
                              <div style={{ fontWeight: "800", color: "#dc2626" }}>₹{fmt(item.stockValue, 0)}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>{item.stock} {item.unit || "units"}</div>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  );
                })()}

                {/* GROWTH CHART */}
                {reportSubTab === "growth" && (() => {
                  const months = getMonthlyGrowth();
                  const maxVal = Math.max(...months.map(m => m.sales), 1);
                  return (
                    <div>
                      <h3 style={{ margin: "0 0 14px", fontSize: "15px", fontWeight: "800" }}>📈 Month-on-Month Growth (Last 6 Months)</h3>
                      <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e2e8f0", padding: "20px", marginBottom: "14px" }}>
                        <div style={{ display: "flex", alignItems: "flex-end", gap: "8px", height: "160px", padding: "0 4px" }}>
                          {months.map((m, i) => (
                            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", height: "100%", justifyContent: "flex-end" }}>
                              <div style={{ fontSize: "10px", fontWeight: "700", color: "#16a34a" }}>₹{m.sales >= 1000 ? `${(m.sales / 1000).toFixed(1)}k` : fmt(m.sales, 0)}</div>
                              <div style={{ width: "100%", borderRadius: "6px 6px 0 0", background: "linear-gradient(180deg,#4ade80,#16a34a)", height: `${Math.max(4, (m.sales / maxVal) * 120)}px` }} />
                              <div style={{ fontSize: "9px", color: "#64748b", textAlign: "center", transform: "rotate(-20deg)", whiteSpace: "nowrap" }}>{m.label}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: "10px" }}>
                        {months.map((m, i) => (
                          <div key={i} style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "12px" }}>
                            <div style={{ fontWeight: "700", marginBottom: "6px" }}>{m.label}</div>
                            <div style={{ fontSize: "12px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" }}>
                              <span style={{ color: "#64748b" }}>Sales:</span><span style={{ fontWeight: "700", color: "#16a34a" }}>₹{fmt(m.sales, 0)}</span>
                              <span style={{ color: "#64748b" }}>Purchase:</span><span style={{ fontWeight: "700", color: "#3b82f6" }}>₹{fmt(m.purchase, 0)}</span>
                              <span style={{ color: "#64748b" }}>Profit:</span><span style={{ fontWeight: "700", color: m.profit >= 0 ? "#16a34a" : "#dc2626" }}>₹{fmt(m.profit, 0)}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* PATIENT ALERTS / DUE DATES */}
                {reportSubTab === "patient_alerts" && (() => {
                  const alerts = getDueDateAlerts();
                  const allPats = [...new Set(salesBills.filter(b => b.patientName).map(b => b.patientName))];
                  return (
                    <div>
                      <h3 style={{ margin: "0 0 14px", fontSize: "15px", fontWeight: "800" }}>⏰ Medicine Refill Alerts</h3>
                      {alerts.length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>✅ No pending refill alerts</div> :
                        alerts.map((bill, i) => (
                          <div key={i} style={{ background: "white", borderRadius: "8px", border: `1px solid ${bill.daysLeft <= 2 ? "#fecaca" : "#fde68a"}`, padding: "14px", marginBottom: "8px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <div>
                              <div style={{ fontWeight: "700", fontSize: "13px" }}>{bill.patientName}</div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>📞 {bill.mobile || "—"} · Bill #{bill.billNo} · {new Date(bill.date).toLocaleDateString("en-IN")}</div>
                              <div style={{ fontSize: "11px", marginTop: "4px" }}>{(bill.items || []).filter(si => si.itemName).slice(0, 2).map(si => si.itemName).join(", ")}</div>
                            </div>
                            <div style={{ textAlign: "right", display: "flex", gap: "8px", alignItems: "center" }}>
                              <div style={{ background: bill.daysLeft <= 2 ? "#fef2f2" : "#fffbeb", borderRadius: "8px", padding: "6px 12px", textAlign: "center" }}>
                                <div style={{ fontWeight: "800", fontSize: "16px", color: bill.daysLeft <= 2 ? "#dc2626" : "#92400e" }}>{bill.daysLeft}d</div>
                                <div style={{ fontSize: "9px", color: "#64748b" }}>remaining</div>
                              </div>
                              {(() => { const ph = (bill.mobile || "").replace(/\D/g, ""); const msg = `Dear ${bill.patientName}, your medicines from Shiv Dhara Medical are due for refill. Please visit or call 9924237606.`; return (<a href={`https://wa.me/91${ph}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" style={{ background: "#dcfce7", border: "none", padding: "6px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "13px", textDecoration: "none", display: "inline-block" }} title="WhatsApp Reminder">💬</a>); })()}
                            </div>
                          </div>
                        ))
                      }
                      {/* Patient history search */}
                      <div style={{ marginTop: "20px", background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", padding: "16px" }}>
                        <h4 style={{ margin: "0 0 10px", fontSize: "13px", fontWeight: "700" }}>🔍 Patient Medicine History</h4>
                        <div style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
                          <select style={{ ...inp, flex: 1 }} onChange={e => { setOwnerSubTab(e.target.value ? `ph_${e.target.value}` : "") }}>
                            <option value="">-- Select Patient --</option>
                            {allPats.map(p => <option key={p} value={p}>{p}</option>)}
                          </select>
                        </div>
                        {ownerSubTab?.startsWith("ph_") && (() => {
                          const pname = ownerSubTab.replace("ph_", "");
                          const hist = getPatientHistory(pname);
                          return hist.map(b => (
                            <div key={b.id} style={{ background: "#f8fafc", borderRadius: "6px", padding: "10px", marginBottom: "6px", display: "flex", justifyContent: "space-between" }}>
                              <div><div style={{ fontWeight: "600", fontSize: "12px" }}>Bill #{b.billNo} — {new Date(b.date).toLocaleDateString("en-IN")}</div>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>{(b.items || []).filter(si => si.itemName).map(si => si.itemName).join(", ")}</div></div>
                              <div style={{ fontWeight: "700", color: "#16a34a" }}>₹{fmt(b.netAmount)}</div>
                            </div>
                          ));
                        })()}
                      </div>
                    </div>
                  );
                })()}

                {/* PRESCRIPTIONS FOR OWNER */}
                {reportSubTab === "prescriptions_owner" && (
                  <div>
                    <h3 style={{ margin: "0 0 14px", fontSize: "15px", fontWeight: "800" }}>📋 Customer Prescriptions</h3>
                    {([]).length === 0 ? <div style={{ textAlign: "center", padding: "40px", color: "#64748b" }}>No prescriptions submitted</div> :
                      [...([])].reverse().map(p => (
                        <div key={p.id} style={{ background: "white", borderRadius: "8px", border: `1px solid ${p.status === "Pending" ? "#fde68a" : p.status === "Ready" ? "#86efac" : "#e2e8f0"}`, padding: "14px", marginBottom: "8px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "10px" }}>
                            <div>
                              <div style={{ fontWeight: "700" }}>{p.customerName} <span style={{ background: p.status === "Pending" ? "#fffbeb" : p.status === "Ready" ? "#f0fdf4" : "#f1f5f9", color: p.status === "Pending" ? "#92400e" : p.status === "Ready" ? "#15803d" : "#475569", fontSize: "10px", padding: "2px 8px", borderRadius: "8px", marginLeft: "8px" }}>{p.status}</span></div>
                              <div style={{ fontSize: "11px", color: "#64748b" }}>{new Date(p.createdAt).toLocaleDateString("en-IN")} {p.note && `· ${p.note}`}</div>
                            </div>
                            <div style={{ display: "flex", gap: "6px" }}>
                              {p.status === "Pending" && <button onClick={() => (() => { })(p.id, "Ready")} style={{ ...btn("var(--color-primary)", "#1a1a1a"), fontSize: "11px", padding: "4px 10px" }}>✓ Ready</button>}
                              {p.status === "Ready" && <button onClick={() => (() => { })(p.id, "Delivered")} style={{ ...btn("#16a34a"), fontSize: "11px", padding: "4px 10px" }}>✓ Delivered</button>}
                            </div>
                          </div>
                          {p.imageData && <img src={p.imageData} alt="prescription" style={{ maxWidth: "300px", maxHeight: "200px", objectFit: "contain", borderRadius: "6px", border: "1px solid #e2e8f0" }} />}
                        </div>
                      ))
                    }
                  </div>
                )}

                {reportSubTab === "summary" && (<>
                  {/* Stats */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: "12px", marginBottom: "20px" }}>
                    {[
                      { l: "Sales", val: "₹" + fmt(revenue, 0), color: "#16a34a", bg: "#f0fdf4" },
                      { l: "Purchase", val: "₹" + fmt(purchaseTotal, 0), color: "#3b82f6", bg: "#eff6ff" },
                      { l: "Returns", val: "₹" + fmt(returns, 0), color: "#ef4444", bg: "#fef2f2" },
                      { l: "Gross Profit", val: "₹" + fmt(profit, 0), color: profit >= 0 ? "#16a34a" : "#ef4444", bg: profit >= 0 ? "#f0fdf4" : "#fef2f2" },
                      { l: "Bills", val: fOrders.length, color: "#8b5cf6", bg: "#f5f3ff" },
                      { l: "Expired", val: expiredItems.length, color: "#ef4444", bg: "#fef2f2" },
                      { l: "Expiring Soon", val: expiringItems.length, color: "#fd7e14", bg: "#fff7ed" },
                      { l: "Low Stock", val: lowStockItems.length, color: "#f59e0b", bg: "#fffbeb" },
                    ].map(s => (
                      <div key={s.l} style={{ background: s.bg, borderRadius: "5px", padding: "12px 14px", border: `1px solid ${s.color}22` }}>
                        <div style={{ fontSize: "20px", fontWeight: "800", color: s.color }}>{s.val}</div>
                        <div style={{ fontSize: "11px", color: "#64748b" }}>{s.l}</div>
                      </div>
                    ))}
                  </div>
                  {/* Expiry Alerts */}
                  {expiredItems.length > 0 && (
                    <div style={{ background: "white", borderRadius: "6px", border: "1px solid #fecaca", marginBottom: "14px", overflow: "hidden" }}>
                      <div style={{ background: "#fef2f2", padding: "10px 14px", fontWeight: "700", fontSize: "13px", color: "#dc2626" }}>🚫 Expired Items ({expiredItems.length})</div>
                      {expiredItems.map(item => {
                        const dv = getDivision(item.division); return (<div key={item.id} style={{ padding: "10px 14px", borderTop: "1px solid #fee2e2", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div><div style={{ fontWeight: "600", fontSize: "13px" }}>{dv.icon} {item.name}</div><div style={{ fontSize: "11px", color: "#dc2626" }}>Exp: {item.expiryDate} · Stock: {item.stock}</div></div>
                          <button onClick={() => handleDeleteItem(item.id)} style={{ ...btn("#ef4444"), fontSize: "11px", padding: "5px 9px" }}><Trash2 size={11} />Remove</button>
                        </div>);
                      })}
                    </div>
                  )}
                  {expiringItems.length > 0 && (
                    <div style={{ background: "white", borderRadius: "6px", border: "1px solid #fdba74", marginBottom: "14px", overflow: "hidden" }}>
                      <div style={{ background: "#fff7ed", padding: "10px 14px", fontWeight: "700", fontSize: "13px", color: "#c2410c" }}>⏰ Expiring Soon ({expiringItems.length})</div>
                      {expiringItems.map(item => {
                        const dv = getDivision(item.division); const days = Math.floor(((parseExpiry(item.expiryDate) || new Date()) - new Date()) / 86400000); return (<div key={item.id} style={{ padding: "10px 14px", borderTop: "1px solid #fed7aa", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div><div style={{ fontWeight: "600", fontSize: "13px" }}>{dv.icon} {item.name}</div><div style={{ fontSize: "11px", color: "#c2410c" }}>{days} din bachya · Stock: {item.stock}</div></div>
                          <button onClick={() => { setQuickStockItem(item); setQuickQty(""); setActiveSection("inventory"); setOwnerSubTab(item.division); }} style={{ ...btn("#fd7e14"), fontSize: "11px", padding: "5px 9px" }}>+📦 Stock</button>
                        </div>);
                      })}
                    </div>
                  )}
                  {lowStockItems.length > 0 && (
                    <div style={{ background: "white", borderRadius: "6px", border: "1px solid #fde68a", marginBottom: "14px", overflow: "hidden" }}>
                      <div style={{ background: "#fffbeb", padding: "10px 14px", fontWeight: "700", fontSize: "13px", color: "#b45309" }}>📉 Low Stock ({lowStockItems.length})</div>
                      {lowStockItems.map(item => {
                        const dv = getDivision(item.division); return (<div key={item.id} style={{ padding: "10px 14px", borderTop: "1px solid #fef3c7", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <div><div style={{ fontWeight: "600", fontSize: "13px" }}>{dv.icon} {item.name}</div><div style={{ fontSize: "11px", color: "#b45309" }}>Current: {item.stock} · Min: {item.minimum || 5}</div></div>
                          <button onClick={() => { setQuickStockItem(item); setQuickQty(""); }} style={{ ...btn("var(--color-primary)"), fontSize: "11px", padding: "5px 9px" }}>+📦 Stock</button>
                        </div>);
                      })}
                    </div>
                  )}
                  {/* Recent Sales */}
                  {fOrders.length > 0 && (
                    <div style={{ background: "white", borderRadius: "6px", padding: "16px", border: "1px solid var(--color-border)" }}>
                      <h4 style={{ margin: "0 0 12px", fontSize: "14px", fontWeight: "700" }}>Recent Sales Bills</h4>
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", minWidth: "380px" }}>
                          <thead><tr style={{ background: "#f1f5f9" }}>{["Bill", "Patient", "Items", "Mode", "Net Amount"].map(h => <th key={h} style={{ padding: "8px", textAlign: h === "Net Amount" ? "right" : "left", fontWeight: "600", color: "var(--color-text-dark)" }}>{h}</th>)}</tr></thead>
                          <tbody>
                            {[...fOrders].reverse().slice(0, 15).map(b => (
                              <tr key={b.id} style={{ borderBottom: "1px solid #e9ecef" }}>
                                <td style={{ padding: "8px" }}><div style={{ fontWeight: "600" }}>#{b.billNo}</div><div style={{ fontSize: "10px", color: "#64748b" }}>{new Date(b.date).toLocaleDateString("en-IN")}</div></td>
                                <td style={{ padding: "8px" }}>{b.patientName || "—"}</td>
                                <td style={{ padding: "8px" }}>{b.items?.filter(si => si.itemId).length || 0}</td>
                                <td style={{ padding: "8px", textTransform: "uppercase", fontSize: "11px" }}>{b.paymentMode}</td>
                                <td style={{ padding: "8px", textAlign: "right", fontWeight: "700", color: "#16a34a" }}>₹{fmt(num(b.netAmount))}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  {/* Stock Statement */}
                  <div style={{ background: "white", borderRadius: "6px", border: "1px solid var(--color-border)", marginBottom: "14px", overflow: "hidden" }}>
                    <div style={{ background: "#f1f5f9", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
                      <h4 style={{ margin: 0, fontSize: "13px", fontWeight: "700" }}>📦 Stock Statement</h4>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <select value={stockReportComp} onChange={e => setStockReportComp(e.target.value)} style={{ ...inp, width: "auto", fontSize: "12px", padding: "5px 8px" }}>
                          <option value="">All Companies</option>
                          {[...new Set(items.map(i => i.company).filter(Boolean))].map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                        <select value={stockReportSupp} onChange={e => setStockReportSupp(e.target.value)} style={{ ...inp, width: "auto", fontSize: "12px", padding: "5px 8px" }}>
                          <option value="">All Suppliers</option>
                          {suppliers.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", minWidth: "750px" }}>
                        <thead><tr style={{ background: "#f1f5f9" }}>{["No", "Item Name", "Loc", "Company", "Unit", "Batch", "ExpDt", "Stock", "Exp Qty", "Qty", "MRP", "P.Rate", "Amt", "ST"].map(h => <th key={h} style={{ padding: "7px 8px", textAlign: ["Stock", "Qty", "MRP", "P.Rate", "Amt"].includes(h) ? "right" : "left", fontWeight: "700", color: "#475569", fontSize: "10px", whiteSpace: "nowrap" }}>{h}</th>)}</tr></thead>
                        <tbody>
                          {items.filter(i => (!stockReportComp || i.company === stockReportComp) && (!stockReportSupp || i.supplier === stockReportSupp)).map((item, idx) => {
                            const exp = isExpired(item.expiryDate), expSoon = isExpiringSoon(item.expiryDate);
                            const dv = getDivision(item.division);
                            return (
                              <tr key={item.id} style={{ borderBottom: "1px solid #e9ecef", background: exp ? "#fef2f2" : expSoon ? "#fff7ed" : "white" }}>
                                <td style={{ padding: "6px 8px", color: "#64748b", fontWeight: "600" }}>{idx + 1}</td>
                                <td style={{ padding: "6px 8px", fontWeight: "600" }}>{dv.icon} {item.name}</td>
                                <td style={{ padding: "6px 8px", color: "#64748b" }}>{item.location || "—"}</td>
                                <td style={{ padding: "6px 8px", color: "#64748b", fontSize: "11px" }}>{item.company || "—"}</td>
                                <td style={{ padding: "6px 8px" }}>{item.unit || "pcs"}</td>
                                <td style={{ padding: "6px 8px" }}>{item.batchNo || "—"}</td>
                                <td style={{ padding: "6px 8px", fontSize: "11px", color: exp ? "#ef4444" : expSoon ? "#fd7e14" : "inherit" }}>{item.expiryDate || "—"}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: "700", color: item.stock <= 0 ? "#ef4444" : item.stock <= (item.minimum || 5) ? "#fd7e14" : "#16a34a" }}>{item.stock}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right" }}>{exp ? item.stock : 0}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right" }}>{item.stock}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right" }}>₹{fmt(item.mrp || item.price)}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right" }}>₹{fmt(item.pRate || 0)}</td>
                                <td style={{ padding: "6px 8px", textAlign: "right", fontWeight: "600" }}>₹{fmt(num(item.pRate || 0) * int(item.stock))}</td>
                                <td style={{ padding: "6px 8px" }}><span style={{ background: exp ? "#fef2f2" : expSoon ? "#fff7ed" : item.stock > 0 ? "#f0fdf4" : "#f1f5f9", color: exp ? "#ef4444" : expSoon ? "#fd7e14" : item.stock > 0 ? "#16a34a" : "#64748b", padding: "1px 5px", borderRadius: "4px", fontSize: "10px", fontWeight: "700" }}>{exp ? "EXP" : expSoon ? "SOON" : item.stock > 0 ? "OK" : "OOS"}</span></td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot><tr>
                          <td colSpan="12" style={{ padding: "8px", textAlign: "right", fontWeight: "700", borderTop: "2px solid #e2e8f0" }}>Total Stock Value:</td>
                          <td style={{ padding: "8px", textAlign: "right", fontWeight: "800", color: "#16a34a", borderTop: "2px solid #e2e8f0" }}>₹{fmt(items.filter(i => (!stockReportComp || i.company === stockReportComp)).reduce((s, i) => s + num(i.pRate || 0) * int(i.stock), 0))}</td>
                          <td style={{ borderTop: "2px solid #e2e8f0" }}></td>
                        </tr></tfoot>
                      </table>
                    </div>
                  </div>
                </>)}

                {/* ─── SALES REGISTER ─── */}
                {reportSubTab === "sales_reg" && (
                  <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                    <div style={{ padding: "12px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontWeight: "700", fontSize: "14px" }}>🧾 Sales Register ({fOrders.length} bills)</div>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                          {["#", "Date", "Bill No", "Patient", "Doctor", "Items", "Payment", "Amount"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                          {[...fOrders].reverse().filter(b => {
                            const q = reportSearch.toLowerCase();
                            return !q || (b.billNo || "").toLowerCase().includes(q) || (b.patientName || "").toLowerCase().includes(q) || (b.doctorName || "").toLowerCase().includes(q);
                          }).map((b, i) => (
                            <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                              <td style={{ padding: "8px 10px", color: "#64748b" }}>{fOrders.length - i}</td>
                              <td style={{ padding: "8px 10px" }}>{new Date(b.date).toLocaleDateString("en-IN")}</td>
                              <td style={{ padding: "8px 10px", fontWeight: "600" }}>{b.billNo || "—"}</td>
                              <td style={{ padding: "8px 10px" }}>{b.patientName || "—"}</td>
                              <td style={{ padding: "8px 10px", color: "#3b82f6" }}>{b.doctorName || "—"}</td>
                              <td style={{ padding: "8px 10px" }}>{b.items?.length || 0}</td>
                              <td style={{ padding: "8px 10px", textTransform: "uppercase" }}>{b.paymentMode || "cash"}</td>
                              <td style={{ padding: "8px 10px", fontWeight: "800", color: "#16a34a" }}>₹{fmt(b.netAmount)}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot><tr style={{ background: "#f0fdf4", fontWeight: "800" }}>
                          <td colSpan={7} style={{ padding: "8px 10px", textAlign: "right" }}>Total:</td>
                          <td style={{ padding: "8px 10px", color: "#16a34a" }}>₹{fmt(fOrders.reduce((s, b) => s + num(b.netAmount), 0))}</td>
                        </tr></tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* ─── PURCHASE REGISTER ─── */}
                {reportSubTab === "purchase_reg" && (
                  <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                    <div style={{ padding: "12px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontWeight: "700", fontSize: "14px" }}>📦 Purchase Register ({purchaseBills.length} bills)</div>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                          {["#", "Date", "Entry", "Bill No", "Supplier", "Items", "Payment", "Amount"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                          {purchaseBills.length === 0 ? <tr><td colSpan={8} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No purchase bills</td></tr> :
                            [...purchaseBills].reverse().map((b, i) => (
                              <tr key={b.id} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                                <td style={{ padding: "8px 10px", color: "#64748b" }}>{purchaseBills.length - i}</td>
                                <td style={{ padding: "8px 10px" }}>{b.billDate || "—"}</td>
                                <td style={{ padding: "8px 10px", color: "#8b5cf6", fontWeight: "600" }}>E#{b.entryNo || "—"}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "600" }}>{b.billNo || "—"}</td>
                                <td style={{ padding: "8px 10px" }}>{b.partyName || "—"}</td>
                                <td style={{ padding: "8px 10px" }}>{b.items?.length || 0}</td>
                                <td style={{ padding: "8px 10px", textTransform: "uppercase" }}>{b.paymentMode || "cash"}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "800", color: "#3b82f6" }}>₹{fmt(b.total || b.finalTotal || b.totalAmount)}</td>
                              </tr>
                            ))}
                        </tbody>
                        <tfoot><tr style={{ background: "#eff6ff", fontWeight: "800" }}>
                          <td colSpan={7} style={{ padding: "8px 10px", textAlign: "right" }}>Total:</td>
                          <td style={{ padding: "8px 10px", color: "#3b82f6" }}>₹{fmt(purchaseBills.reduce((s, b) => s + num(b.total || b.finalTotal || b.totalAmount), 0))}</td>
                        </tr></tfoot>
                      </table>
                    </div>
                  </div>
                )}

                {/* ─── STOCK REPORT ─── */}
                {reportSubTab === "stock" && (
                  <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                    <div style={{ padding: "12px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontWeight: "700", fontSize: "14px" }}>📋 Stock Report ({items.length} items)</div>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                          {["Item Name", "Division", "GST%", "MRP", "Rate", "Stock", "Expiry", "Status"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                          {[...items].sort((a, b) => a.name.localeCompare(b.name)).filter(item => {
                            const q = reportSearch.toLowerCase();
                            return !q || (item.name || "").toLowerCase().includes(q) || (item.company || "").toLowerCase().includes(q);
                          }).map((item, i) => {
                            const expired = isExpired(item.expiryDate);
                            const expiring = isExpiringSoon(item.expiryDate) && !expired;
                            const lowStock = item.stock > 0 && item.stock <= (item.minimum || 5);
                            return (
                              <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9", background: expired ? "#fef2f2" : expiring ? "#fff7ed" : i % 2 === 0 ? "white" : "#fafafa" }}>
                                <td style={{ padding: "8px 10px", fontWeight: "600" }}>{item.name}</td>
                                <td style={{ padding: "8px 10px" }}>{getDivision(item.division).label}</td>
                                <td style={{ padding: "8px 10px", textAlign: "center" }}>{item.gst || 0}%</td>
                                <td style={{ padding: "8px 10px" }}>₹{fmt(item.mrp)}</td>
                                <td style={{ padding: "8px 10px" }}>₹{fmt(item.price)}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "800", color: item.stock <= 0 ? "#ef4444" : lowStock ? "#f59e0b" : "#16a34a" }}>{item.stock || 0}</td>
                                <td style={{ padding: "8px 10px", color: expired ? "#ef4444" : expiring ? "#f59e0b" : "#374151" }}>{item.expiryDate || "—"}</td>
                                <td style={{ padding: "8px 10px" }}>
                                  {expired && <span style={{ background: "#fef2f2", color: "#ef4444", padding: "2px 7px", borderRadius: "10px", fontSize: "10px", fontWeight: "700" }}>EXPIRED</span>}
                                  {expiring && <span style={{ background: "#fff7ed", color: "#f59e0b", padding: "2px 7px", borderRadius: "10px", fontSize: "10px", fontWeight: "700" }}>EXPIRING</span>}
                                  {lowStock && !expired && !expiring && <span style={{ background: "#fffbeb", color: "#d97706", padding: "2px 7px", borderRadius: "10px", fontSize: "10px", fontWeight: "700" }}>LOW</span>}
                                  {!expired && !expiring && !lowStock && item.stock > 0 && <span style={{ background: "#f0fdf4", color: "#16a34a", padding: "2px 7px", borderRadius: "10px", fontSize: "10px", fontWeight: "700" }}>OK</span>}
                                  {item.stock <= 0 && <span style={{ background: "#f1f5f9", color: "#64748b", padding: "2px 7px", borderRadius: "10px", fontSize: "10px", fontWeight: "700" }}>OUT</span>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ─── ITEM WISE ─── */}
                {reportSubTab === "item_wise" && (() => {
                  const itemSales = {};
                  fOrders.forEach(b => b.items && b.items.forEach(it => {
                    if (!itemSales[it.itemName]) itemSales[it.itemName] = { name: it.itemName, qty: 0, amount: 0, bills: 0 };
                    itemSales[it.itemName].qty += int(it.qty);
                    itemSales[it.itemName].amount += num(it.amount || 0);
                    itemSales[it.itemName].bills += 1;
                  }));
                  const rows = Object.values(itemSales).sort((a, b) => b.amount - a.amount);
                  return (
                    <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                      <div style={{ padding: "12px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontWeight: "700", fontSize: "14px" }}>💊 Item Wise Sale ({rows.length} items)</div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                          {["#", "Item Name", "Qty Sold", "Bills", "Amount"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                          {rows.filter(r => {
                            const q = reportSearch.toLowerCase();
                            return !q || (r.name || "").toLowerCase().includes(q);
                          }).length === 0 ? <tr><td colSpan={5} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No sales data</td></tr> :
                            rows.filter(r => {
                              const q = reportSearch.toLowerCase();
                              return !q || (r.name || "").toLowerCase().includes(q);
                            }).map((r, i) => (
                              <tr key={r.name} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                                <td style={{ padding: "8px 10px", color: "#64748b" }}>{i + 1}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "600" }}>{r.name}</td>
                                <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: "700", color: "#3b82f6" }}>{r.qty}</td>
                                <td style={{ padding: "8px 10px", textAlign: "center" }}>{r.bills}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "800", color: "#16a34a" }}>₹{fmt(r.amount)}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

                {/* ─── DOCTOR WISE ─── */}
                {reportSubTab === "doctor_wise" && (() => {
                  const docSales = {};
                  fOrders.forEach(b => {
                    const doc = b.doctorName || "No Doctor";
                    if (!docSales[doc]) docSales[doc] = { name: doc, bills: 0, amount: 0, patients: new Set() };
                    docSales[doc].bills += 1;
                    docSales[doc].amount += num(b.netAmount);
                    if (b.patientName) docSales[doc].patients.add(b.patientName);
                  });
                  const rows = Object.values(docSales).sort((a, b) => b.amount - a.amount);
                  return (
                    <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                      <div style={{ padding: "12px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontWeight: "700", fontSize: "14px" }}>👨‍⚕️ Doctor Wise Sales ({rows.length} doctors)</div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                          {["#", "Doctor Name", "Bills", "Patients", "Amount"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                          {rows.length === 0 ? <tr><td colSpan={5} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No data</td></tr> :
                            rows.map((r, i) => (
                              <tr key={r.name} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                                <td style={{ padding: "8px 10px", color: "#64748b" }}>{i + 1}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "600", color: "#1d4ed8" }}>{r.name}</td>
                                <td style={{ padding: "8px 10px", textAlign: "center", fontWeight: "700" }}>{r.bills}</td>
                                <td style={{ padding: "8px 10px", textAlign: "center" }}>{r.patients.size}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "800", color: "#16a34a" }}>₹{fmt(r.amount)}</td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}

                {/* ─── DAILY SUMMARY ─── */}
                {reportSubTab === "daily" && (() => {
                  const dailyMap = {};
                  salesBills.filter(b => !b.isReturn && b.date).forEach(b => {
                    const dt = new Date(b.date);
                    if (isNaN(dt.getTime())) return;
                    const d = dt.toLocaleDateString("en-IN");
                    if (!dailyMap[d]) dailyMap[d] = { date: d, bills: 0, amount: 0, dateObj: dt };
                    dailyMap[d].bills += 1; dailyMap[d].amount += num(b.netAmount);
                  });
                  const rows = Object.values(dailyMap).sort((a, b) => b.dateObj.getTime() - a.dateObj.getTime());
                  return (
                    <div style={{ background: "white", borderRadius: "8px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                      <div style={{ padding: "12px 16px", background: "#f8fafc", borderBottom: "1px solid #e2e8f0", fontWeight: "700", fontSize: "14px" }}>📅 Daily Sales Summary</div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                        <thead><tr style={{ background: "#f1f5f9", color: "var(--color-text-dark)" }}>
                          {["Date", "Bills", "Amount"].map(h => <th key={h} style={{ padding: "8px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                        </tr></thead>
                        <tbody>
                          {rows.length === 0 ? <tr><td colSpan={3} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No data</td></tr> :
                            rows.map((r, i) => (
                              <tr key={r.date} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#fafafa" }}>
                                <td style={{ padding: "9px 10px", fontWeight: "600" }}>{r.date}</td>
                                <td style={{ padding: "9px 10px", textAlign: "center", color: "#3b82f6", fontWeight: "700" }}>{r.bills}</td>
                                <td style={{ padding: "9px 10px", fontWeight: "800", color: "#16a34a" }}>₹{fmt(r.amount)}</td>
                              </tr>
                            ))}
                        </tbody>
                        <tfoot><tr style={{ background: "#f0fdf4", fontWeight: "800" }}>
                          <td colSpan={2} style={{ padding: "8px 10px", textAlign: "right" }}>Total:</td>
                          <td style={{ padding: "8px 10px", color: "#16a34a" }}>₹{fmt(rows.reduce((s, r) => s + r.amount, 0))}</td>
                        </tr></tfoot>
                      </table>
                    </div>
                  );
                })()}

              </>
            );
          })()}


          {/* ══════════════════════════════════════════
            OWNER: PURCHASE RETURN / DEBIT NOTE
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "purchase_challan" && (
            <PurchaseChallan
              setScannerTarget={setScannerTarget}
              setShowCameraScanner={setShowCameraScanner}
              openListOnMount={challanDrawerRequested}
              onDrawerClosed={() => setChallanDrawerRequested(false)}
              onConvertToBill={(chln: any) => {
                setSelectedChallanForBill(chln);
                setActiveSection("purchase_chln_to_bill");
              }}
            />
          )}

          {isOwner && activeSection === "purchase_chln_to_bill" && (
            <PurchaseChlnToBill
              setScannerTarget={setScannerTarget}
              setShowCameraScanner={setShowCameraScanner}
              initialChallan={selectedChallanForBill}
              onClearInitialChallan={() => setSelectedChallanForBill(null)}
            />
          )}

          {isOwner && activeSection === "sale_transfer" && (
            <SaleTransfer
              setScannerTarget={setScannerTarget}
              setShowCameraScanner={setShowCameraScanner}
            />
          )}

          {isOwner && activeSection === "stock_entry_itemwise" && (
            <StockEntryItemwise />
          )}

          {isOwner && activeSection === "stock_adjust" && (
            <StockAdjust />
          )}

          {isOwner && activeSection === "order_processing" && (
            <OrderProcessing />
          )}

          {isOwner && activeSection === "purchase_order" && (
            <PurchaseOrder />
          )}

          {isOwner && activeSection === "expiry_list" && (
            <ExpiryList />
          )}

          {isOwner && activeSection === "sales_receipt" && (
            <SalesReceipt />
          )}

          {isOwner && activeSection === "purchase_payment" && (
            <PurchasePayment />
          )}

          {isOwner && activeSection === "cash_entry" && (
            <CashEntry />
          )}

          {isOwner && (activeSection === "bank_entry" || activeSection === "bank") && (
            <BankEntry />
          )}

          {isOwner && activeSection === "jv_entry" && (
            <JVEntry />
          )}

          {isOwner && activeSection === "purchase_return" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>↩️ Purchase Return / Debit Note ({purchaseReturns.length})</h2>
                <div style={{ position: "relative" }}>
                  <Search size={14} style={{ position: "absolute", left: "10px", top: "10px", color: "#64748b" }} />
                  {(() => {
                    const q = (purchaseReturnSearch || "").toLowerCase();
                    const filtered = q ? purchaseReturns.filter((r: any) => (String(r.entryNo || r.returnNo) || "").toLowerCase().includes(q) || (r.partyName || r.supplierName || "").toLowerCase().includes(q) || (r.refBillNo || "").toLowerCase().includes(q) || matchesDate(r.date || r.entryDate, q)).slice(0, 15) : [];
                    return (
                      <>
                        <input
                          placeholder="Search Return# / Party / Ref Bill / Date... + Enter"
                          value={purchaseReturnSearch || ""}
                          onChange={e => {
                            setPurchaseReturnSearch(e.target.value);
                            setPurchaseReturnSearchDropdown(true);
                            setPurchaseReturnSearchHighlight(0);
                          }}
                          onKeyDown={e => {
                            if (e.key === "ArrowDown") { e.preventDefault(); setPurchaseReturnSearchHighlight(prev => Math.min(prev + 1, filtered.length - 1)); }
                            else if (e.key === "ArrowUp") { e.preventDefault(); setPurchaseReturnSearchHighlight(prev => Math.max(prev - 1, 0)); }
                            else if (e.key === "Enter") {
                              e.preventDefault();
                              if (filtered.length > 0 && purchaseReturnSearchDropdown) {
                                openPurchaseReturnForm(filtered[purchaseReturnSearchHighlight]);
                                setPurchaseReturnSearchDropdown(false);
                                setPurchaseReturnSearch("");
                              } else if (q) {
                                const match = purchaseReturns.find((r: any) => (String(r.entryNo || r.returnNo) || "").toLowerCase() === q || (r.partyName || r.supplierName || "").toLowerCase() === q || (r.refBillNo || "").toLowerCase() === q || matchesDate(r.date || r.entryDate, q));
                                if (match) {
                                  openPurchaseReturnForm(match);
                                  setPurchaseReturnSearchDropdown(false);
                                  setPurchaseReturnSearch("");
                                } else {
                                  showToast("No purchase return found matching: " + purchaseReturnSearch, "error");
                                }
                              }
                            }
                          }}
                          onFocus={() => setPurchaseReturnSearchDropdown(true)}
                          onBlur={() => setTimeout(() => setPurchaseReturnSearchDropdown(false), 200)}
                          style={{ ...inp, width: "320px", paddingLeft: "30px", borderRadius: "20px", background: "#f8fafc" }}
                        />
                        {purchaseReturnSearchDropdown && filtered.length > 0 && (
                          <div style={{ position: "absolute", top: "100%", left: 0, right: 0, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "var(--shadow-lg)", zIndex: 50, marginTop: "4px", overflow: "hidden" }}>
                            {filtered.map((r: any, idx: number) => (
                              <div key={r.id} onClick={() => { openPurchaseReturnForm(r); setPurchaseReturnSearchDropdown(false); setPurchaseReturnSearch(""); }} style={{ padding: "8px 12px", cursor: "pointer", background: idx === purchaseReturnSearchHighlight ? "#f1f5f9" : "white", borderBottom: "1px solid #f1f5f9" }} onMouseEnter={() => setPurchaseReturnSearchHighlight(idx)}>
                                <div style={{ fontSize: "12px", fontWeight: "600", color: "#1e293b" }}>Return #{r.returnNo || r.entryNo} — {r.partyName}</div>
                                <div style={{ fontSize: "10px", color: "#64748b" }}>Ref Bill: {r.refBillNo || "N/A"} | Amt: ₹{fmt(r.total)} | Reason: {r.reason || "Expired"}</div>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    );
                  })()}
                </div>
              </div>

              {/* ══════════════════════════════════════════
                OWNER: PURCHASE RETURN / DEBIT NOTE FORM
            ══════════════════════════════════════════ */}
              {showPurchaseReturnForm && (
                <div style={{ background: "white", borderRadius: "8px", padding: "10px 14px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)", display: "flex", flexDirection: "column", gap: "8px", height: "calc(100vh - 48px)", maxHeight: "calc(100vh - 48px)", overflow: "hidden" }}>

                  {/* ── TOP HEADER / TOOLBAR (MATCHES TRANSECTION.PDF PAGE 4) ── */}
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid var(--color-border)", paddingBottom: "8px", flexWrap: "wrap", gap: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                      <span style={{ fontWeight: "800", fontSize: "14px", color: "#dc2626", display: "flex", alignItems: "center", gap: "6px" }}>
                        ↩️ Purchase Return / Debit Note Entry
                      </span>

                      {/* Bill Series & Entry No */}
                      <div style={{ display: "flex", alignItems: "center", background: "#fef2f2", padding: "2px 8px", borderRadius: "6px", border: "1px solid #fecaca", gap: "4px" }}>
                        <span style={{ fontSize: "11px", color: "#991b1b", fontWeight: "600" }}>Entry:</span>
                        <input
                          value={purchaseReturnForm.billSeries || "G"}
                          onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, billSeries: e.target.value.toUpperCase() })}
                          maxLength={3}
                          style={{ width: "24px", textAlign: "center", fontWeight: "800", background: "white", border: "1px solid #f87171", borderRadius: "3px", padding: "1px", fontSize: "11px", color: "#991b1b" }}
                          title="Bill Series (e.g. G, A, R)"
                        />
                        <input
                          value={purchaseReturnForm.entryNo || ""}
                          readOnly
                          style={{ width: "40px", textAlign: "center", fontWeight: "800", background: "#fee2e2", border: "1px solid #fca5a5", borderRadius: "3px", padding: "1px", fontSize: "11px", color: "#b91c1c" }}
                          title="Sequential Entry Number"
                        />
                      </div>

                      {/* Sequential Nav */}
                      <div style={{ display: "flex", gap: "2px" }}>
                        <button onClick={handlePrevPurchaseReturn} style={{ ...btn("#f1f5f9", "#334155"), padding: "2px 7px", fontSize: "11px", border: "1px solid #cbd5e1" }} title="Previous Purchase Return">◀ Prev</button>
                        <button onClick={handleNextPurchaseReturn} style={{ ...btn("#f1f5f9", "#334155"), padding: "2px 7px", fontSize: "11px", border: "1px solid #cbd5e1" }} title="Next Purchase Return">Next ▶</button>
                      </div>

                      {/* Type Selector (TAX / RETAIL) */}
                      <select
                        value={purchaseReturnForm.billType || "TAX"}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, billType: e.target.value })}
                        style={{ ...inp, width: "auto", padding: "2px 6px", height: "24px", fontSize: "11px", fontWeight: "700", background: "#eff6ff", color: "#1d4ed8", borderColor: "#bfdbfe" }}
                      >
                        <option value="TAX">TAX (Exclusive)</option>
                        <option value="RETAIL">RETAIL (Inclusive)</option>
                      </select>

                      {/* Tax Zone Badge */}
                      <select
                        value={purchaseReturnForm.taxZone || "sgst_ugst"}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, taxZone: e.target.value })}
                        style={{ ...inp, width: "auto", padding: "2px 6px", height: "24px", fontSize: "11px", fontWeight: "600" }}
                      >
                        <option value="sgst_ugst">RD (Within State - SGST/CGST)</option>
                        <option value="igst">RD (Outside State - IGST)</option>
                        <option value="exempt">Tax Exempt</option>
                      </select>

                      {/* Checkboxes: GST ON FREE, Return MRP, Calculate GST */}
                      <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                        <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "var(--color-text-dark)", fontWeight: "600" }}>
                          <input
                            type="checkbox"
                            checked={!!purchaseReturnForm.gstOnFree}
                            onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, gstOnFree: e.target.checked })}
                            style={{ width: "13px", height: "13px" }}
                          />
                          GST ON FREE
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "var(--color-text-dark)", fontWeight: "600" }}>
                          <input
                            type="checkbox"
                            checked={purchaseReturnForm.returnMrp !== false}
                            onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, returnMrp: e.target.checked })}
                            style={{ width: "13px", height: "13px" }}
                          />
                          Return MRP
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", cursor: "pointer", color: "#1d4ed8", fontWeight: "700" }}>
                          <input
                            type="checkbox"
                            checked={purchaseReturnForm.calculateGst !== false}
                            onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, calculateGst: e.target.checked })}
                            style={{ width: "13px", height: "13px" }}
                          />
                          Calculate GST
                        </label>
                      </div>
                    </div>

                    <button onClick={() => setShowPurchaseReturnForm(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={16} /></button>
                  </div>

                  {/* Lock Status Banner */}
                  {(() => {
                    const check = isDateLocked("purchaseReturn", purchaseReturnForm.entryDate || purchaseReturnForm.date || today());
                    if (!check.isLocked) return null;
                    return (
                      <div style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "6px", padding: "6px 12px", display: "flex", alignItems: "center", gap: "8px", color: "#dc2626", fontSize: "12px", fontWeight: "600" }}>
                        <span>🔒</span>
                        <span>This date ({new Date(purchaseReturnForm.entryDate || purchaseReturnForm.date || today()).toLocaleDateString("en-IN")}) is <strong>LOCKED by Supervisor</strong> ({check.label}). Saving and deletion are blocked.</span>
                      </div>
                    );
                  })()}

                  {/* ── HEADER FORM FIELDS ── */}
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "6px", background: "#f8fafc", borderRadius: "6px", padding: "8px 10px", border: "1px solid var(--color-border)" }}>
                    {/* Party Name */}
                    <div style={{ gridColumn: "span 2" }}>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "700" }}>Party / Supplier Name *</label>
                      <input
                        list="pr-supp-list"
                        value={purchaseReturnForm.partyName || purchaseReturnForm.supplierName || ""}
                        onChange={e => {
                          const s = suppliers.find((x: any) => x.name === e.target.value);
                          setPurchaseReturnForm({
                            ...purchaseReturnForm,
                            partyName: e.target.value,
                            supplierName: e.target.value,
                            supplierId: s?.id || "",
                            area: s?.address || purchaseReturnForm.area || "",
                            mobile: s?.mobile || purchaseReturnForm.mobile || "",
                            gstin: s?.gstin || purchaseReturnForm.gstin || "",
                            panNo: s?.panNo || purchaseReturnForm.panNo || ""
                          });
                        }}
                        placeholder="Select or type Supplier Name..."
                        style={{ ...inp, fontWeight: "600" }}
                      />
                      <datalist id="pr-supp-list">
                        {suppliers.map((s: any) => (
                          <option key={s.id} value={s.name}>{s.mobile ? `(${s.mobile})` : ""}</option>
                        ))}
                      </datalist>
                    </div>

                    {/* Ref No */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Ref No</label>
                      <input
                        value={purchaseReturnForm.refNo || ""}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, refNo: e.target.value })}
                        placeholder="Ref No"
                        style={{ ...inp, fontWeight: "600" }}
                      />
                    </div>

                    {/* P.Bill No (Original Bill) */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>P.Bill No</label>
                      <input
                        value={purchaseReturnForm.refBillNo || ""}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, refBillNo: e.target.value })}
                        placeholder="Orig. Bill No"
                        style={{ ...inp, fontWeight: "600" }}
                      />
                    </div>

                    {/* Bill Date */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Bill Date</label>
                      <input
                        type="date"
                        value={purchaseReturnForm.billDate || today()}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, billDate: e.target.value })}
                        style={inp}
                      />
                    </div>

                    {/* Entry Date */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Entry Date</label>
                      <input
                        type="date"
                        value={purchaseReturnForm.entryDate || purchaseReturnForm.date || today()}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, entryDate: e.target.value, date: e.target.value })}
                        style={inp}
                      />
                    </div>

                    {/* Reason */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Return Reason</label>
                      <select
                        value={purchaseReturnForm.reason || "Expired"}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, reason: e.target.value })}
                        style={inp}
                      >
                        <option value="Expired">Expired</option>
                        <option value="Damaged">Damaged / Breakage</option>
                        <option value="Near Expiry">Near Expiry</option>
                        <option value="Excess Stock">Excess Stock</option>
                        <option value="Rate Difference">Rate Difference</option>
                        <option value="Return to Vendor">Return to Vendor</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>

                    {/* Detail */}
                    <div>
                      <label style={{ ...lbl, color: "var(--color-text-muted)", fontWeight: "600" }}>Detail / Note</label>
                      <input
                        value={purchaseReturnForm.detail || ""}
                        onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, detail: e.target.value })}
                        placeholder="Detail note..."
                        style={inp}
                      />
                    </div>
                  </div>

                  {/* Party Metadata Badge */}
                  {(() => {
                    const s = suppliers.find((x: any) => x.id === purchaseReturnForm.supplierId || x.name === purchaseReturnForm.partyName);
                    if (!s && !purchaseReturnForm.partyName) return null;
                    return (
                      <div style={{ display: "flex", gap: "12px", background: "#f1f5f9", padding: "4px 10px", borderRadius: "5px", fontSize: "11px", color: "#475569", flexWrap: "wrap" }}>
                        <span><strong>Area:</strong> {s?.address || purchaseReturnForm.area || "—"}</span>
                        <span><strong>Mobile:</strong> {s?.mobile || purchaseReturnForm.mobile || "—"}</span>
                        <span><strong>GSTIN:</strong> {s?.gstin || purchaseReturnForm.gstin || "—"}</span>
                        <span><strong>Balance:</strong> ₹{fmt(s?.balance || 0)}</span>
                      </div>
                    );
                  })()}

                  {/* ── RETURN ITEMS GRID (MATCHES TRANSECTION.PDF PAGE 4 COLS) ── */}
                  <div style={{ flex: 1, minHeight: 0, overflowY: "auto", overflowX: "auto", border: "1px solid var(--color-border)", borderRadius: "6px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                      <thead style={{ position: "sticky", top: 0, zIndex: 10 }}>
                        <tr style={{ background: "#f1f5f9" }}>
                          {[
                            { l: "No", w: "32px", a: "center" },
                            { l: "Item Name *", w: "210px", a: "left" },
                            { l: "Unit", w: "55px", a: "center" },
                            { l: "Batch", w: "85px", a: "left" },
                            { l: "Exp Dt", w: "68px", a: "center" },
                            { l: "Mrp", w: "68px", a: "right" },
                            { l: "PRate", w: "68px", a: "right" },
                            { l: "Qty", w: "52px", a: "center" },
                            { l: "Fr", w: "46px", a: "center" },
                            { l: "D%", w: "50px", a: "center" },
                            { l: "Gst%", w: "58px", a: "center" },
                            { l: "Disc", w: "65px", a: "right" },
                            { l: "Amount", w: "80px", a: "right" },
                            { l: "", w: "30px", a: "center" },
                          ].map(h => (
                            <th
                              key={h.l}
                              style={{
                                width: h.w,
                                minWidth: h.w,
                                padding: "5px 4px",
                                textAlign: h.a as any,
                                fontWeight: "700",
                                color: "var(--color-text-dark)",
                                fontSize: "11px",
                                whiteSpace: "nowrap",
                                borderBottom: "1px solid #cbd5e1",
                                boxSizing: "border-box"
                              }}
                            >
                              {h.l}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {purchaseReturnItems.map((pi: any, idx: number) => {
                          const isRowActive = activePurchaseReturnItemIdx === idx;
                          return (
                            <tr
                              key={idx}
                              onClick={() => setActivePurchaseReturnItemIdx(idx)}
                              style={{
                                borderBottom: "1px solid #e2e8f0",
                                background: isRowActive ? "#fef2f2" : idx % 2 === 0 ? "white" : "#fafafa"
                              }}
                            >
                              {/* No */}
                              <td style={{ width: "32px", minWidth: "32px", padding: "3px 4px", textAlign: "center", fontWeight: "600", color: "#64748b", fontSize: "11px", boxSizing: "border-box" }}>
                                {idx + 1}
                              </td>

                              {/* Item Name (Compact 210px width) */}
                              <td style={{ width: "210px", minWidth: "210px", padding: "2px 4px", position: "relative", boxSizing: "border-box" }}>
                                {(() => {
                                  const q = (purchaseReturnItemSearch[idx] || "").toLowerCase();
                                  const filtered = items.filter((i: any) => !q || (i.name || "").toLowerCase().includes(q) || (i.company || "").toLowerCase().includes(q));
                                  const hi = purchaseReturnItemHighlight[idx] || 0;
                                  const selectItem = (i: any) => {
                                    updatePurchaseReturnItem(idx, "itemId", i.id);
                                    setActivePurchaseReturnItemIdx(idx);
                                    setPurchaseReturnItemSearch((prev: any) => ({ ...prev, [idx]: undefined }));
                                    setPurchaseReturnItemHighlight((prev: any) => ({ ...prev, [idx]: 0 }));
                                    setPurchaseReturnItemDropdown(null);
                                  };
                                  return (
                                    <>
                                      <input
                                        value={purchaseReturnItemSearch[idx] !== undefined ? purchaseReturnItemSearch[idx] : (pi.itemName || "")}
                                        onChange={e => {
                                          const r = e.target.getBoundingClientRect();
                                          setPurchaseReturnDropdownPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: Math.max(r.width, 240) });
                                          setPurchaseReturnItemSearch({ ...purchaseReturnItemSearch, [idx]: e.target.value });
                                          setPurchaseReturnItemHighlight({ ...purchaseReturnItemHighlight, [idx]: 0 });
                                          setPurchaseReturnItemDropdown(idx);
                                          setActivePurchaseReturnItemIdx(idx);
                                        }}
                                        onFocus={e => {
                                          const r = e.target.getBoundingClientRect();
                                          setPurchaseReturnDropdownPos({ top: r.bottom + window.scrollY, left: r.left + window.scrollX, width: Math.max(r.width, 240) });
                                          setPurchaseReturnItemSearch((prev: any) => ({ ...prev, [idx]: prev[idx] ?? "" }));
                                          setPurchaseReturnItemHighlight((prev: any) => ({ ...prev, [idx]: 0 }));
                                          setPurchaseReturnItemDropdown(idx);
                                          setActivePurchaseReturnItemIdx(idx);
                                        }}
                                        onBlur={() => setTimeout(() => setPurchaseReturnItemDropdown(null), 200)}
                                        placeholder="Search medicine to return..."
                                        style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 6px", height: "24px", fontSize: "11px", fontWeight: "600" }}
                                        autoComplete="off"
                                        onKeyDown={e => {
                                          if (purchaseReturnItemDropdown === idx && filtered.length > 0) {
                                            if (e.key === "ArrowDown") { e.preventDefault(); setPurchaseReturnItemHighlight((prev: any) => ({ ...prev, [idx]: Math.min((prev[idx] || 0) + 1, filtered.length - 1) })); return; }
                                            if (e.key === "ArrowUp") { e.preventDefault(); setPurchaseReturnItemHighlight((prev: any) => ({ ...prev, [idx]: Math.max((prev[idx] || 0) - 1, 0) })); return; }
                                            if (e.key === "Enter") { e.preventDefault(); e.stopPropagation(); const item = filtered[hi]; if (item) { selectItem(item); } return; }
                                          }
                                        }}
                                      />
                                      {purchaseReturnItemDropdown === idx && (purchaseReturnItemSearch[idx] || "").length >= 0 && (
                                        <div style={{ position: "fixed", top: purchaseReturnDropdownPos.top, left: purchaseReturnDropdownPos.left, zIndex: 9999, background: "white", border: "1px solid var(--color-border)", borderRadius: "8px", boxShadow: "0 8px 24px rgba(0,0,0,0.15)", minWidth: purchaseReturnDropdownPos.width }}>
                                          {filtered.map((i: any, pos: number) => (
                                            <div
                                              key={i.id}
                                              onMouseDown={() => selectItem(i)}
                                              onMouseEnter={() => setPurchaseReturnItemHighlight((prev: any) => ({ ...prev, [idx]: pos }))}
                                              style={{ padding: "6px 10px", cursor: "pointer", borderBottom: "1px solid #e9ecef", fontSize: "11px", display: "flex", justifyContent: "space-between", alignItems: "center", background: pos === hi ? "#eff6ff" : "white" }}
                                            >
                                              <div>
                                                <strong>{i.name}</strong>
                                                <div style={{ fontSize: "10px", color: "#64748b" }}>{i.company || "Generic"} | Stock: {i.stock || 0}</div>
                                              </div>
                                              <span style={{ color: "#dc2626", fontWeight: "700", fontSize: "11px" }}>₹{i.pRate || i.price || i.mrp}</span>
                                            </div>
                                          ))}
                                          {filtered.length === 0 && (
                                            <div style={{ padding: "8px", color: "#64748b", fontSize: "11px", textAlign: "center" }}>No items found</div>
                                          )}
                                        </div>
                                      )}
                                    </>
                                  );
                                })()}
                              </td>

                              {/* Unit */}
                              <td style={{ width: "55px", minWidth: "55px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.unit || ""}
                                  onChange={e => updatePurchaseReturnItem(idx, "unit", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  placeholder="Unit"
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                  title="Unit (e.g. 10T, 1B)"
                                />
                              </td>

                              {/* Batch */}
                              <td style={{ width: "85px", minWidth: "85px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.batchNo || ""}
                                  onChange={e => updatePurchaseReturnItem(idx, "batchNo", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  placeholder="Batch"
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 4px", height: "24px", fontSize: "10px" }}
                                />
                              </td>

                              {/* Exp Dt */}
                              <td style={{ width: "68px", minWidth: "68px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  value={pi.expiryDate || ""}
                                  onChange={e => {
                                    let v = e.target.value.replace(/[^0-9/]/g, "");
                                    if (v.length === 2 && !v.includes("/") && !pi.expiryDate?.includes("/")) v = v + "/";
                                    updatePurchaseReturnItem(idx, "expiryDate", v);
                                  }}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  placeholder="MM/YY"
                                  maxLength={5}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                />
                              </td>

                              {/* Mrp */}
                              <td style={{ width: "68px", minWidth: "68px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.mrp || ""}
                                  onChange={e => updatePurchaseReturnItem(idx, "mrp", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  placeholder="0.00"
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 4px", height: "24px", fontSize: "10px", textAlign: "right" }}
                                />
                              </td>

                              {/* PRate */}
                              <td style={{ width: "68px", minWidth: "68px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.rate || ""}
                                  onChange={e => updatePurchaseReturnItem(idx, "rate", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  placeholder="0.00"
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 4px", height: "24px", fontSize: "10px", textAlign: "right", fontWeight: "700" }}
                                />
                              </td>

                              {/* Qty */}
                              <td style={{ width: "52px", minWidth: "52px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  min="1"
                                  value={pi.qty || ""}
                                  onChange={e => updatePurchaseReturnItem(idx, "qty", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "11px", textAlign: "center", fontWeight: "700", color: "#dc2626" }}
                                />
                              </td>

                              {/* Fr (Free Qty) */}
                              <td style={{ width: "46px", minWidth: "46px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  min="0"
                                  value={pi.freeQty || "0"}
                                  onChange={e => updatePurchaseReturnItem(idx, "freeQty", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                />
                              </td>

                              {/* D% */}
                              <td style={{ width: "50px", minWidth: "50px", padding: "2px", boxSizing: "border-box" }}>
                                <input
                                  type="number"
                                  value={pi.disc || "0"}
                                  onChange={e => updatePurchaseReturnItem(idx, "disc", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "2px 2px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                />
                              </td>

                              {/* Gst% */}
                              <td style={{ width: "58px", minWidth: "58px", padding: "2px", boxSizing: "border-box" }}>
                                <select
                                  value={pi.gst || "5"}
                                  onChange={e => updatePurchaseReturnItem(idx, "gst", e.target.value)}
                                  onFocus={() => setActivePurchaseReturnItemIdx(idx)}
                                  style={{ ...inp, width: "100%", boxSizing: "border-box", padding: "1px 1px", height: "24px", fontSize: "10px", textAlign: "center" }}
                                >
                                  {GST_RATES.map((r: any) => <option key={r} value={r}>{r}%</option>)}
                                </select>
                              </td>

                              {/* Disc Amount */}
                              <td style={{ width: "65px", minWidth: "65px", padding: "3px 4px", color: "#ef4444", textAlign: "right", fontSize: "10px", whiteSpace: "nowrap", boxSizing: "border-box" }}>
                                -₹{fmt(pi.discAmt || 0)}
                              </td>

                              {/* Amount */}
                              <td style={{ width: "80px", minWidth: "80px", padding: "3px 4px", fontWeight: "800", color: "#dc2626", textAlign: "right", fontSize: "11px", whiteSpace: "nowrap", boxSizing: "border-box" }}>
                                ₹{fmt(pi.amount || 0)}
                              </td>

                              {/* Delete Row */}
                              <td style={{ width: "30px", minWidth: "30px", padding: "2px", textAlign: "center", boxSizing: "border-box" }}>
                                <button
                                  onClick={() => setPurchaseReturnItems(prev => prev.filter((_, i) => i !== idx))}
                                  style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#ef4444", borderRadius: "4px", padding: "2px 4px", cursor: "pointer" }}
                                  title="Remove row"
                                >
                                  <X size={11} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                      <tfoot>
                        <tr style={{ borderTop: "2px solid var(--color-border)", background: "#f8fafc" }}>
                          <td colSpan={9} style={{ padding: "5px 8px", fontWeight: "700", textAlign: "right", fontSize: "11px", color: "#64748b" }}>TOTALS →</td>
                          <td style={{ padding: "5px 4px", fontWeight: "800", textAlign: "right", fontSize: "11px", color: "#ef4444", whiteSpace: "nowrap" }}>
                            -₹{fmt(purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.discAmt || 0), 0))}
                          </td>
                          <td></td>
                          <td style={{ padding: "5px 4px", fontWeight: "800", textAlign: "right", fontSize: "11px", color: "var(--color-primary)", whiteSpace: "nowrap" }}>
                            ₹{fmt(purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.base || 0), 0))}
                          </td>
                          <td style={{ padding: "5px 4px", fontWeight: "800", textAlign: "right", fontSize: "12px", color: "#dc2626", whiteSpace: "nowrap" }}>
                            ₹{fmt(purchaseReturnItems.reduce((s: any, pi: any) => s + num(pi.amount || 0), 0))}
                          </td>
                          <td></td>
                        </tr>
                        <tr style={{ background: "#fef2f2", borderTop: "1px solid #fee2e2" }}>
                          <td colSpan={9} style={{ padding: "4px 8px", fontWeight: "700", textAlign: "right", fontSize: "10px", color: "#b91c1c" }}>GST BREAKDOWN →</td>
                          <td colSpan={5} style={{ padding: "4px 8px", fontWeight: "700", fontSize: "10px", color: "#b91c1c", textAlign: "right" }}>
                            {(() => {
                              const gT = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.base || 0) * num(pi.gst || 0) / 100, 0);
                              return `SGST: ₹${fmt(gT / 2)} | CGST: ₹${fmt(gT / 2)} | IGST: ₹${fmt(gT)}`;
                            })()}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  {/* ── ACTIVE ITEM DETAILS CARD & SUMMARY BOX (MATCHES TRANSECTION.PDF PAGE 4) ── */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: "10px", alignItems: "start" }}>

                    {/* Left: Active Item Details & Tax Grid */}
                    {(() => {
                      const cur = purchaseReturnItems[activePurchaseReturnItemIdx] || purchaseReturnItems[0] || {};
                      const itemMaster = items.find((i: any) => i.id === cur.itemId || i.name === cur.itemName);
                      const baseTot = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.base || 0), 0);
                      const gstTot = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.base || 0) * num(pi.gst || 0) / 100, 0);
                      return (
                        <div style={{ background: "#f8fafc", border: "1px solid var(--color-border)", borderRadius: "6px", padding: "8px 12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: "4px" }}>
                            <span style={{ fontSize: "12px", fontWeight: "800", color: "#0f172a" }}>
                              💊 {cur.itemName || "Select an item to view live store details"}
                            </span>
                            {cur.batchNo && (
                              <span style={{ fontSize: "10px", background: "#fef2f2", color: "#991b1b", padding: "1px 6px", borderRadius: "4px", fontWeight: "700" }}>
                                Batch: {cur.batchNo} ({cur.expiryDate || "No Exp"})
                              </span>
                            )}
                          </div>
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "6px", fontSize: "11px" }}>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Company:</span>
                              <strong style={{ color: "#334155" }}>{itemMaster?.company || "—"}</strong>
                            </div>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Packing:</span>
                              <strong style={{ color: "#334155" }}>{cur.unit || itemMaster?.unit || itemMaster?.packing || "—"}</strong>
                            </div>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Location:</span>
                              <strong style={{ color: "#1d4ed8" }}>📍 {cur.location || itemMaster?.location || itemMaster?.rack || "—"}</strong>
                            </div>
                            <div>
                              <span style={{ color: "#64748b", display: "block", fontSize: "10px" }}>Store Stock:</span>
                              <strong style={{ color: (itemMaster?.stock || 0) > 0 ? "#16a34a" : "#dc2626" }}>{itemMaster?.stock || 0} Units</strong>
                            </div>
                          </div>

                          {/* Tax Grid from transection.pdf page 4 */}
                          <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: "4px", background: "white", padding: "4px 8px", borderRadius: "4px", border: "1px solid #e2e8f0", textAlign: "center", fontSize: "10px" }}>
                            <div><span style={{ color: "#64748b", display: "block" }}>Base</span><strong>₹{fmt(baseTot)}</strong></div>
                            <div><span style={{ color: "#64748b", display: "block" }}>SGST</span><strong>₹{fmt(gstTot / 2)}</strong></div>
                            <div><span style={{ color: "#64748b", display: "block" }}>CGST</span><strong>₹{fmt(gstTot / 2)}</strong></div>
                            <div><span style={{ color: "#64748b", display: "block" }}>IGST</span><strong>₹{fmt(gstTot)}</strong></div>
                            <div><span style={{ color: "#64748b", display: "block" }}>Total Tax</span><strong style={{ color: "#1d4ed8" }}>₹{fmt(gstTot)}</strong></div>
                            <div><span style={{ color: "#64748b", display: "block" }}>Cess</span><strong>₹0.00</strong></div>
                          </div>

                          {/* Return Message / Remark Input */}
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                            <span style={{ fontSize: "11px", fontWeight: "700", color: "#475569", whiteSpace: "nowrap" }}>Msg:</span>
                            <input
                              value={purchaseReturnForm.billMsg || ""}
                              onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, billMsg: e.target.value })}
                              placeholder="Debit Note / Return memo remarks..."
                              style={{ ...inp, height: "24px", fontSize: "11px", padding: "2px 6px" }}
                            />
                          </div>
                        </div>
                      );
                    })()}

                    {/* Right: Summary & Adjustments Box (Matches Page 4 format) */}
                    {(() => {
                      const gross = purchaseReturnItems.reduce((s: any, pi: any) => s + num(pi.amount || 0), 0);
                      const base = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.base || 0), 0);
                      const discAmt = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.discAmt || 0), 0);
                      const gstTot = purchaseReturnItems.reduce((s: any, pi: any) => s + (pi.base || 0) * num(pi.gst || 0) / 100, 0);
                      const netTotal = gross - num(purchaseReturnForm.discAfterGst) - num(purchaseReturnForm.lessOther) + num(purchaseReturnForm.otherAdj) - num(purchaseReturnForm.lessDisc) - num(purchaseReturnForm.crNote);
                      return (
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "6px 10px", fontSize: "11px" }}>
                          <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "2px 10px" }}>
                            <span>Base Amount:</span><span style={{ textAlign: "right", fontWeight: "600" }}>₹{fmt(base)}</span>
                            <span style={{ color: "#ef4444" }}>Less Disc:</span><span style={{ textAlign: "right", color: "#ef4444" }}>-₹{fmt(discAmt)}</span>
                            <span>Taxable:</span><span style={{ textAlign: "right" }}>₹{fmt(base)}</span>
                            <span style={{ color: "#64748b" }}>GST Total:</span><span style={{ textAlign: "right", color: "#1d4ed8", fontWeight: "700" }}>₹{fmt(gstTot)}</span>
                            <span style={{ color: "#64748b" }}>Disc After GST:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseReturnForm.discAfterGst || "0"} onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, discAfterGst: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>Less Other:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseReturnForm.lessOther || "0"} onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, lessOther: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>Other +/-:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseReturnForm.otherAdj || "0"} onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, otherAdj: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#ef4444" }}>Less Disc:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseReturnForm.lessDisc || "0"} onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, lessDisc: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ color: "#64748b" }}>Cr Note:</span><span style={{ textAlign: "right" }}><input type="number" value={purchaseReturnForm.crNote || "0"} onChange={e => setPurchaseReturnForm({ ...purchaseReturnForm, crNote: e.target.value })} style={{ ...inp, width: "60px", padding: "1px 3px", fontSize: "10px", height: "18px" }} /></span>
                            <span style={{ fontWeight: "800", borderTop: "1px solid #cbd5e1", paddingTop: "4px" }}>NET RETURN TOTAL:</span>
                            <span style={{ textAlign: "right", fontWeight: "900", color: "#dc2626", fontSize: "14px", borderTop: "1px solid #cbd5e1", paddingTop: "4px" }}>₹{fmt(netTotal)}</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* ── BOTTOM ACTION TOOLBAR (ZERO SCROLL COMPLIANT) ── */}
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center", borderTop: "1px solid var(--color-border)", paddingTop: "8px" }}>
                    <button onClick={() => setPurchaseReturnItems(prev => [...prev, emptyPurchaseReturnItem()])} style={{ ...btn("var(--color-primary)"), fontSize: "12px", padding: "5px 10px" }}>
                      <Plus size={13} /> Add Row
                    </button>
                    <button
                      onClick={handleSavePurchaseReturn}
                      style={{ ...btn("#dc2626"), fontSize: "12px", padding: "5px 12px", fontWeight: "700" }}
                    >
                      <CheckCircle size={14} /> Save Debit Note & Deduct Stock
                    </button>
                    <button
                      onClick={() => printPurchaseReturnVoucher({ ...purchaseReturnForm, items: purchaseReturnItems })}
                      style={{ ...btn("#0284c7"), fontSize: "12px", padding: "5px 10px" }}
                    >
                      <Printer size={13} /> Print Debit Note
                    </button>
                    <button
                      onClick={holdCurrentPurchaseReturn}
                      style={{ ...btn("#eab308", "#713f12"), fontSize: "12px", padding: "5px 10px" }}
                      title="Hold draft return"
                    >
                      ⏸️ Hold ({pendingPurchaseReturns.length})
                    </button>
                    <button
                      onClick={() => setShowDuplicatePurchaseReturnModal(true)}
                      style={{ ...btn("#6366f1"), fontSize: "12px", padding: "5px 10px" }}
                      title="Duplicate from existing return"
                    >
                      📋 Duplicate
                    </button>
                    {purchaseReturnForm.id && (
                      <button
                        onClick={() => handleDeletePurchaseReturn(purchaseReturnForm)}
                        style={{ ...btn("#ef4444"), fontSize: "12px", padding: "5px 10px" }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    )}
                    <button
                      onClick={() => openPurchaseReturnForm()}
                      style={{ ...btn("#2563eb", "white"), fontSize: "12px", padding: "5px 14px", fontWeight: "700" }}
                      title="New Purchase Return (Alt+N)"
                    >
                      ➕ New (Alt+N)
                    </button>
                  </div>
                </div>
              )}

              {/* Ensure form is always open */}
              {!showPurchaseReturnForm && (
                <div style={{ textAlign: "center", padding: "40px" }}>
                  <button onClick={() => openPurchaseReturnForm()} style={{ ...btn("var(--color-primary)"), padding: "8px 16px" }}>➕ Open Purchase Return Form</button>
                </div>
              )}

              {/* ── MODAL: PENDING PURCHASE RETURN QUEUE ── */}
              {showPendingPurchaseReturnModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "600px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>⏸️ Pending (Held) Purchase Returns ({pendingPurchaseReturns.length})</div>
                      <button onClick={() => setShowPendingPurchaseReturnModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                      {pendingPurchaseReturns.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "30px 0", color: "#64748b", fontSize: "13px" }}>
                          No held purchase returns in the pending queue.
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                          {pendingPurchaseReturns.map((pb: any) => (
                            <div key={pb.id} style={{ border: "1px solid #cbd5e1", borderRadius: "8px", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                              <div>
                                <div style={{ fontWeight: "700", fontSize: "13px", color: "#1e293b" }}>{pb.partyName || "Supplier"} {pb.purchaseReturnForm?.refBillNo ? `(Ref Bill: ${pb.purchaseReturnForm.refBillNo})` : ""}</div>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>Held at: {pb.heldAt} | Items: {pb.purchaseReturnItems?.length || 0} | Total: ₹{fmt(pb.totalAmt || 0)}</div>
                              </div>
                              <div style={{ display: "flex", gap: "8px" }}>
                                <button onClick={() => resumePendingPurchaseReturn(pb)} style={{ ...btn("#16a34a"), padding: "4px 10px", fontSize: "12px" }}>▶️ Resume</button>
                                <button onClick={() => discardPendingPurchaseReturn(pb.id)} style={{ ...btn("#ef4444"), padding: "4px 10px", fontSize: "12px" }}>🗑️ Discard</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowPendingPurchaseReturnModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: PREVIEW DEBIT NOTE / RETURN VOUCHER ── */}
              {showPurchaseReturnPreviewModal && purchaseReturnPreview && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "680px", maxHeight: "85vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>👁️ Debit Note Voucher - Return #{purchaseReturnPreview.returnNo || purchaseReturnPreview.entryNo}</div>
                      <button onClick={() => setShowPurchaseReturnPreviewModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1, fontFamily: "monospace", fontSize: "12px" }}>
                      <div style={{ textAlign: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: "8px", marginBottom: "8px" }}>
                        <div style={{ fontWeight: "800", fontSize: "15px" }}>{(currentUser?.pharmacyName || "SHIV DHARA MEDICAL STORE").toUpperCase()}</div>
                        <div style={{ fontSize: "11px", color: "#dc2626", fontWeight: "700" }}>PURCHASE RETURN / DEBIT NOTE MEMO</div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", fontSize: "11px", marginBottom: "8px" }}>
                        <div><strong>Party:</strong> {purchaseReturnPreview.partyName || purchaseReturnPreview.supplierName || "Supplier"}</div>
                        <div style={{ textAlign: "right" }}><strong>DN Entry:</strong> {purchaseReturnPreview.billSeries || "G"}-{purchaseReturnPreview.returnNo || purchaseReturnPreview.entryNo}</div>
                        <div><strong>Orig Bill:</strong> {purchaseReturnPreview.refBillNo || "—"}</div>
                        <div style={{ textAlign: "right" }}><strong>Date:</strong> {new Date(purchaseReturnPreview.date || purchaseReturnPreview.entryDate || today()).toLocaleDateString("en-IN")}</div>
                        <div><strong>Reason:</strong> {purchaseReturnPreview.reason || "Expired"}</div>
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px", marginBottom: "10px" }}>
                        <thead>
                          <tr style={{ borderTop: "1px solid #cbd5e1", borderBottom: "1px solid #cbd5e1", background: "#f8fafc" }}>
                            <th style={{ textAlign: "left", padding: "4px" }}>Item</th>
                            <th style={{ textAlign: "center", padding: "4px" }}>Unit</th>
                            <th style={{ textAlign: "left", padding: "4px" }}>Batch</th>
                            <th style={{ textAlign: "center", padding: "4px" }}>Exp</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>Qty</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>PRate</th>
                            <th style={{ textAlign: "right", padding: "4px" }}>Amt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(purchaseReturnPreview.items || []).map((it: any, i: number) => (
                            <tr key={i} style={{ borderBottom: "1px dotted #e2e8f0" }}>
                              <td style={{ padding: "4px" }}>{it.itemName || it.name}</td>
                              <td style={{ textAlign: "center", padding: "4px" }}>{it.unit || "—"}</td>
                              <td style={{ padding: "4px" }}>{it.batchNo || "—"}</td>
                              <td style={{ textAlign: "center", padding: "4px" }}>{it.expiryDate || "—"}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>{it.qty} {it.freeQty > 0 ? `+${it.freeQty}` : ""}</td>
                              <td style={{ textAlign: "right", padding: "4px" }}>₹{fmt(it.rate || it.ptr || 0)}</td>
                              <td style={{ textAlign: "right", padding: "4px", fontWeight: "700" }}>₹{fmt(it.amount || 0)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <div style={{ borderTop: "1px solid #cbd5e1", paddingTop: "6px", display: "flex", justifyContent: "space-between", fontWeight: "800", fontSize: "13px" }}>
                        <span>TOTAL DEBIT NOTE VALUE:</span>
                        <span style={{ color: "#dc2626" }}>₹{fmt(purchaseReturnPreview.total || 0)}</span>
                      </div>
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", background: "#f8fafc" }}>
                      <button
                        onClick={() => {
                          const win = window.open('', '_blank');
                          if (win) {
                            win.document.write(`<html><head><title>Debit Note Voucher</title><style>body{font-family:monospace;padding:20px;}</style></head><body>${document.querySelector('[fontFamily="monospace"]')?.outerHTML || ''}</body></html>`);
                            win.document.close();
                            win.print();
                          }
                        }}
                        style={{ ...btn("#0284c7"), padding: "6px 16px" }}
                      >
                        <Printer size={14} /> Print
                      </button>
                      <button onClick={() => setShowPurchaseReturnPreviewModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── MODAL: DUPLICATE PURCHASE RETURN ── */}
              {showDuplicatePurchaseReturnModal && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
                  <div style={{ background: "white", borderRadius: "10px", width: "100%", maxWidth: "550px", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-xl)" }}>
                    <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "15px", color: "#0f172a" }}>📋 Clone / Duplicate Past Purchase Return</div>
                      <button onClick={() => setShowDuplicatePurchaseReturnModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "16px", overflowY: "auto", flex: 1 }}>
                      <p style={{ fontSize: "12px", color: "#64748b", marginBottom: "10px" }}>Select a past debit note below to copy its item list into a new fresh return entry:</p>
                      {purchaseReturns.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "20px 0", color: "#64748b", fontSize: "12px" }}>No previous returns to clone.</div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          {purchaseReturns.slice(0, 20).map((r: any) => (
                            <div
                              key={r.id}
                              onClick={() => duplicatePurchaseReturn(r)}
                              style={{ border: "1px solid #cbd5e1", borderRadius: "6px", padding: "8px 12px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc", transition: "0.2s" }}
                              onMouseEnter={e => e.currentTarget.style.background = "#eff6ff"}
                              onMouseLeave={e => e.currentTarget.style.background = "#f8fafc"}
                            >
                              <div>
                                <strong style={{ fontSize: "12px" }}>{r.partyName || r.supplierName || "Supplier"}</strong>
                                <div style={{ fontSize: "11px", color: "#64748b" }}>DN #{r.returnNo || r.entryNo} | Date: {new Date(r.date || r.entryDate).toLocaleDateString("en-IN")}</div>
                              </div>
                              <div style={{ textAlign: "right" }}>
                                <strong style={{ color: "#dc2626", fontSize: "12px" }}>₹{fmt(r.total || 0)}</strong>
                                <div style={{ fontSize: "10px", color: "#0284c7" }}>{r.items?.length || 0} Items</div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: "10px 16px", borderTop: "1px solid #e2e8f0", textAlign: "right", background: "#f8fafc" }}>
                      <button onClick={() => setShowDuplicatePurchaseReturnModal(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Cancel</button>
                    </div>
                  </div>
                </div>
              )}

              {/* ── DRAWER: BROWSE ALL PURCHASE RETURNS ── */}
              {purchaseReturnListDrawer && (
                <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", justifyContent: "flex-end" }}>
                  <div style={{ background: "white", width: "100%", maxWidth: "700px", height: "100%", display: "flex", flexDirection: "column", boxShadow: "var(--shadow-2xl)" }}>
                    <div style={{ padding: "14px 18px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <div style={{ fontWeight: "800", fontSize: "16px", color: "#0f172a" }}>↩️ Debit Note Register ({purchaseReturns.length})</div>
                      <button onClick={() => setPurchaseReturnListDrawer(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748b" }}><X size={18} /></button>
                    </div>
                    <div style={{ padding: "10px 18px", borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
                      <input
                        placeholder="Filter by Supplier, DN#, Ref Bill..."
                        value={purchaseReturnSearch}
                        onChange={e => setPurchaseReturnSearch(e.target.value)}
                        style={{ ...inp, width: "100%" }}
                      />
                    </div>
                    <div style={{ padding: "16px 18px", overflowY: "auto", flex: 1 }}>
                      {(() => {
                        const q = (purchaseReturnSearch || "").toLowerCase();
                        const filtered = purchaseReturns.filter((r: any) =>
                          !q ||
                          (String(r.returnNo || r.entryNo) || "").toLowerCase().includes(q) ||
                          (r.partyName || r.supplierName || "").toLowerCase().includes(q) ||
                          (r.refBillNo || "").toLowerCase().includes(q)
                        );
                        if (filtered.length === 0) {
                          return <div style={{ textAlign: "center", padding: "40px 0", color: "#64748b" }}>No purchase returns found.</div>;
                        }
                        return (
                          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                            {filtered.map((r: any) => (
                              <div key={r.id} style={{ border: "1px solid #e2e8f0", borderRadius: "8px", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "center", background: "white", boxShadow: "0 1px 2px rgba(0,0,0,0.05)" }}>
                                <div
                                  style={{ cursor: "pointer", flex: 1 }}
                                  onClick={() => { openPurchaseReturnForm(r); setPurchaseReturnListDrawer(false); }}
                                >
                                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                    <span style={{ fontWeight: "800", color: "#dc2626", fontSize: "13px" }}>DN #{r.returnNo || r.entryNo}</span>
                                    <span style={{ fontWeight: "700", color: "#1e293b", fontSize: "13px" }}>{r.partyName || r.supplierName}</span>
                                    <span style={{ fontSize: "11px", background: "#fef2f2", color: "#991b1b", padding: "1px 6px", borderRadius: "10px" }}>{r.reason || "Expired"}</span>
                                  </div>
                                  <div style={{ fontSize: "11px", color: "#64748b", marginTop: "3px" }}>
                                    Date: {new Date(r.date || r.entryDate).toLocaleDateString("en-IN")} | Orig Bill: {r.refBillNo || "—"} | Items: {r.items?.length || 0}
                                  </div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                  <div style={{ textAlign: "right" }}>
                                    <div style={{ fontWeight: "900", color: "#dc2626", fontSize: "14px" }}>₹{fmt(r.total)}</div>
                                  </div>
                                  <button
                                    onClick={() => printPurchaseReturnVoucher(r)}
                                    style={{ ...btn("#0284c7"), padding: "4px 8px", fontSize: "11px" }}
                                    title="Print Debit Note"
                                  >
                                    <Printer size={12} />
                                  </button>
                                  <button
                                    onClick={() => { openPurchaseReturnForm(r); setPurchaseReturnListDrawer(false); }}
                                    style={{ ...btn("var(--color-primary)"), padding: "4px 8px", fontSize: "11px" }}
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeletePurchaseReturn(r)}
                                    style={{ ...btn("#ef4444"), padding: "4px 8px", fontSize: "11px" }}
                                    title="Delete & Restore Stock"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                    <div style={{ padding: "12px 18px", borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "center", background: "#f8fafc" }}>
                      <span style={{ fontWeight: "700", fontSize: "12px", color: "#64748b" }}>
                        Total ({purchaseReturns.length}): <strong style={{ color: "#dc2626" }}>₹{fmt(purchaseReturns.reduce((s: any, r: any) => s + num(r.total), 0))}</strong>
                      </span>
                      <button onClick={() => setPurchaseReturnListDrawer(false)} style={{ ...btn("#64748b"), padding: "6px 14px" }}>Close</button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: BANK ENTRY
        ══════════════════════════════════════════ */}
          {isOwner && activeSection === "bank" && (
            <>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>🏦 Bank Entry ({(bankEntries || []).length})</h2>
                <button onClick={() => setShowBankForm(p => !p)} style={{ ...btn() }}><Plus size={14} />New Entry</button>
              </div>
              {showBankForm && (
                <div style={{ background: "white", borderRadius: "12px", padding: "18px", marginBottom: "14px", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-card)" }}>
                  <h3 style={{ margin: "0 0 14px", fontSize: "14px", fontWeight: "700" }}>🏦 New Bank Voucher</h3>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))", gap: "10px", marginBottom: "14px" }}>
                    <div><label style={lbl}>Date</label><input type="date" value={bankForm.date || today()} onChange={e => setBankForm({ ...bankForm, date: e.target.value })} style={inp} /></div>
                    <div><label style={lbl}>Type</label><select value={bankForm.type || "deposit"} onChange={e => setBankForm({ ...bankForm, type: e.target.value })} style={inp}><option value="deposit">Deposit (DR)</option><option value="withdraw">Withdraw (CR)</option><option value="transfer">Transfer</option></select></div>
                    <div><label style={lbl}>Account Name</label><input list="supp-bank" value={bankForm.accountName || ""} onChange={e => setBankForm({ ...bankForm, accountName: e.target.value })} placeholder="Party name" style={inp} /><datalist id="supp-bank">{suppliers.map(s => <option key={s.id} value={s.name} />)}</datalist></div>
                    <div><label style={lbl}>Bank</label><input value={bankForm.bank || ""} onChange={e => setBankForm({ ...bankForm, bank: e.target.value })} placeholder="Bank name" style={inp} /></div>
                    <div><label style={lbl}>Chq No / Ref</label><input value={bankForm.chequeNo || ""} onChange={e => setBankForm({ ...bankForm, chequeNo: e.target.value })} placeholder="Cheque/NEFT ref" style={inp} /></div>
                    <div><label style={lbl}>Amount (₹) *</label><input type="number" value={bankForm.amount || ""} onChange={e => setBankForm({ ...bankForm, amount: e.target.value })} placeholder="0.00" style={inp} /></div>
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={() => { if (!bankForm.accountName || !bankForm.amount) { showToast("Account and amount required", "error"); return; } const e = { id: uid(), vchNo: (bankEntries || []).length + 1, ...bankForm, date: bankForm.date || today(), createdAt: new Date().toISOString() }; saveBankEntries([...(bankEntries || []), e]); setBankForm({ date: today(), type: "deposit", accountName: "", bank: "", amount: "", chequeNo: "", remark: "" }); setShowBankForm(false); showToast("Bank entry saved!"); }} style={{ ...btn("#16a34a") }}><CheckCircle size={13} />Save</button>
                    <button onClick={() => setShowBankForm(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}><X size={13} />Cancel</button>
                  </div>
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "14px" }}>
                <div style={{ background: "#f0fdf4", borderRadius: "10px", padding: "14px" }}><div style={{ fontSize: "20px", fontWeight: "800", color: "#16a34a" }}>₹{fmt((bankEntries || []).filter(e => e.type === "deposit").reduce((s, e) => s + num(e.amount), 0), 0)}</div><div style={{ fontSize: "11px", color: "#64748b" }}>Total Deposits</div></div>
                <div style={{ background: "#fef2f2", borderRadius: "10px", padding: "14px" }}><div style={{ fontSize: "20px", fontWeight: "800", color: "#ef4444" }}>₹{fmt((bankEntries || []).filter(e => e.type === "withdraw").reduce((s, e) => s + num(e.amount), 0), 0)}</div><div style={{ fontSize: "11px", color: "#64748b" }}>Total Withdrawals</div></div>
                <div style={{ background: "#eff6ff", borderRadius: "10px", padding: "14px" }}><div style={{ fontSize: "20px", fontWeight: "800", color: "#3b82f6" }}>{(bankEntries || []).length}</div><div style={{ fontSize: "11px", color: "#64748b" }}>Total Entries</div></div>
              </div>
              {(bankEntries || []).length === 0 ? (
                <div style={{ textAlign: "center", padding: "50px", color: "#64748b" }}><div style={{ fontSize: "40px" }}>🏦</div><p>No bank entries found. Click New Entry to add.</p></div>
              ) : (
                <div style={{ background: "white", borderRadius: "12px", border: "1px solid #e2e8f0", overflow: "hidden" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                    <thead><tr style={{ background: "#f8fafc" }}>{["Vch#", "Date", "Type", "Account", "Bank", "Cheque/Ref", "Amount", ""].map(h => <th key={h} style={{ padding: "9px 12px", textAlign: h === "Amount" ? "right" : "left", fontWeight: "700", color: "#475569", fontSize: "11px" }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {[...(bankEntries || [])].reverse().map(e => (
                        <tr key={e.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          <td style={{ padding: "9px 12px", color: "#64748b" }}>#{e.vchNo}</td>
                          <td style={{ padding: "9px 12px" }}>{e.date}</td>
                          <td style={{ padding: "9px 12px" }}><span style={{ background: e.type === "deposit" ? "#d1fae5" : e.type === "withdraw" ? "#fee2e2" : "#dbeafe", color: e.type === "deposit" ? "#065f46" : e.type === "withdraw" ? "#991b1b" : "#1d4ed8", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700", textTransform: "capitalize" }}>{e.type}</span></td>
                          <td style={{ padding: "9px 12px", fontWeight: "600" }}>{e.accountName}</td>
                          <td style={{ padding: "9px 12px" }}>{e.bank || "—"}</td>
                          <td style={{ padding: "9px 12px", color: "#64748b" }}>{e.chequeNo || "—"}</td>
                          <td style={{ padding: "9px 12px", textAlign: "right", fontWeight: "800", color: e.type === "deposit" ? "#16a34a" : "#ef4444" }}>₹{fmt(e.amount)}</td>
                          <td style={{ padding: "9px 12px", textAlign: "right" }}><button onClick={() => handleDeleteBankEntry(e.id)} style={{ background: "none", border: "none", color: "#ef4444", cursor: "pointer" }} title="Delete Entry"><Trash2 size={12} /></button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* ══════════════════════════════════════════
            OWNER: MASTERS (Suppliers + Customers)
        ══════════════════════════════════════════ */}
          {/* ══════════════════════════════════════════ */}
          {/* OWNER: MASTERS (MODULARIZED COMPONENT)     */}
          {/* ══════════════════════════════════════════ */}
          {isOwner && activeSection === "masters" && (
            <MastersModule
              ownerSubTab={ownerSubTab}
              setOwnerSubTab={setOwnerSubTab}
              setShowWipModal={setShowWipModal}
              kitViewMode={kitViewMode}
              setKitViewMode={setKitViewMode}
              contractEmpViewMode={contractEmpViewMode}
              setContractEmpViewMode={setContractEmpViewMode}
            />
          )}

          {/* QUICK STOCK MODAL */}
          {quickStockItem && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 500, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
              <div style={{ background: "white", borderRadius: "6px", padding: "24px", width: "100%", maxWidth: "320px", boxShadow: "0 20px 50px rgba(0,0,0,0.3)" }}>
                <h3 style={{ margin: "0 0 5px", fontSize: "16px", fontWeight: "800" }}>📦 Stock Update</h3>
                <p style={{ margin: "0 0 14px", fontSize: "13px", color: "#64748b" }}>{getDivision(quickStockItem.division).icon} {quickStockItem.name}</p>
                <div style={{ background: "#f1f5f9", borderRadius: "4px", padding: "8px 12px", marginBottom: "12px", fontSize: "13px" }}>Current: <strong>{quickStockItem.stock} {quickStockItem.unit || "pcs"}</strong></div>
                <label style={lbl}>Add / Remove Qty (+50 or -10)</label>
                <input type="number" value={quickQty} onChange={e => setQuickQty(e.target.value)} onKeyDown={e => e.key === "Enter" && handleQuickStock()} placeholder="+50 or -10" style={{ ...inp, fontSize: "15px", marginTop: "4px", marginBottom: "12px" }} autoFocus />
                {quickQty && <div style={{ background: "#f0fdf4", borderRadius: "8px", padding: "8px 12px", fontSize: "13px", color: "#16a34a", marginBottom: "12px" }}>New Stock: <strong>{Math.max(0, int(quickStockItem.stock) + int(quickQty))} {quickStockItem.unit || "pcs"}</strong></div>}
                <div style={{ display: "flex", gap: "10px" }}>
                  <button onClick={handleQuickStock} style={{ ...btn("var(--color-primary)"), flex: 1, justifyContent: "center", padding: "10px" }}>✓ Update</button>
                  <button onClick={() => { setQuickStockItem(null); setQuickQty(""); }} style={{ ...btn("#e9ecef", "#495057"), padding: "10px 16px" }}>Cancel</button>
                </div>
              </div>
            </div>
          )}


          {/* ── DAY END CASH SUMMARY MODAL ── */}
          {showDayEnd && (() => {
            const todayStr = today();
            const cashSales = salesBills.filter(b => !b.isReturn && b.date === todayStr && (b.paymentMode === "cash" || b.paymentMode === "split")).reduce((s, b) => s + num(b.paymentMode === "split" ? b.splitCash || b.netAmount : b.netAmount), 0);
            const upiSales = salesBills.filter(b => !b.isReturn && b.date === todayStr && (b.paymentMode === "upi" || b.paymentMode === "split")).reduce((s, b) => s + num(b.paymentMode === "split" ? b.splitUpi || 0 : b.netAmount), 0);
            const creditSales = salesBills.filter(b => !b.isReturn && b.date === todayStr && (b.paymentMode === "credit")).reduce((s, b) => s + num(b.netAmount), 0);
            const diff = num(physicalCash) - cashSales;
            return (
              <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 2000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
                <div style={{ background: "white", borderRadius: "12px", padding: "28px", width: "100%", maxWidth: "460px", boxShadow: "0 25px 60px rgba(0,0,0,0.3)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                    <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>🏁 Day End Summary — {todayStr}</h2>
                    <button onClick={() => setShowDayEnd(false)} style={{ background: "#f1f5f9", border: "none", padding: "6px 10px", borderRadius: "8px", cursor: "pointer" }}>✕</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "16px" }}>
                    {[
                      { l: "💵 Cash Sales", val: cashSales, color: "#16a34a" },
                      { l: "📱 UPI Sales", val: upiSales, color: "#3b82f6" },
                      { l: "📒 Credit Sales", val: creditSales, color: "#f59e0b" },
                      { l: "📊 Total Sales", val: cashSales + upiSales + creditSales, color: "var(--color-text-dark)" },
                    ].map(s => (
                      <div key={s.l} style={{ background: "#f8fafc", borderRadius: "8px", padding: "12px", textAlign: "center" }}>
                        <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{s.l}</div>
                        <div style={{ fontSize: "20px", fontWeight: "800", color: s.color }}>₹{fmt(s.val, 0)}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginBottom: "14px" }}>
                    <label style={lbl}>Physical Cash Count (Actual ₹ in drawer)</label>
                    <input type="number" value={physicalCash} onChange={e => setPhysicalCash(e.target.value)} placeholder="Enter actual cash amount" style={{ ...inp, fontSize: "16px" }} autoFocus />
                  </div>
                  {physicalCash && (
                    <div style={{ background: diff === 0 ? "#f0fdf4" : diff > 0 ? "#fffbeb" : "#fef2f2", border: `1px solid ${diff === 0 ? "#86efac" : diff > 0 ? "#fde68a" : "#fecaca"}`, borderRadius: "8px", padding: "12px", marginBottom: "14px", textAlign: "center" }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: diff === 0 ? "#15803d" : diff > 0 ? "#92400e" : "#dc2626" }}>
                        {diff === 0 ? "✅ Perfect Match!" : diff > 0 ? `📈 Excess: ₹${fmt(diff)}` : `📉 Short: ₹${fmt(Math.abs(diff))}`}
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748b", marginTop: "4px" }}>System: ₹{fmt(cashSales)} | Physical: ₹{fmt(num(physicalCash))}</div>
                    </div>
                  )}
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={handleSaveDayEnd} style={{ ...btn("#16a34a"), flex: 1, justifyContent: "center", padding: "12px" }}><CheckCircle size={14} />Save Summary</button>
                    <button onClick={() => setShowDayEnd(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), padding: "12px 16px" }}><X size={13} /></button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ── SHORTCUT HELP MODAL ── */}
          {showShortcuts && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }} onClick={() => setShowShortcuts(false)}>
              <div style={{ background: "white", borderRadius: "6px", padding: "24px", width: "100%", maxWidth: "560px", boxShadow: "0 25px 60px rgba(0,0,0,0.3)", borderTop: "3px solid var(--color-primary)" }} onClick={e => e.stopPropagation()}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                  <h2 style={{ margin: 0, fontSize: "18px", fontWeight: "800" }}>⌨️ Keyboard Shortcuts</h2>
                  <button onClick={() => setShowShortcuts(false)} style={{ background: "#f1f5f9", border: "none", padding: "6px 10px", borderRadius: "8px", cursor: "pointer", fontSize: "16px" }}>✕</button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
                  {/* Navigation */}
                  <div>
                    <div style={{ fontWeight: "800", fontSize: "12px", color: "#3b82f6", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Navigation (Alt+Key)</div>
                    {[
                      ["Alt + H", "Dashboard"],
                      ["Alt + I", "Inventory"],
                      ["Alt + P", "Purchase Bill"],
                      ["Alt + S", "Sales Bill"],
                      ["Alt + Y", "Payments"],
                      ["Alt + R", "Reports"],
                      ["Alt + M", "Masters / Suppliers"],
                    ].map(([k, l]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #e9ecef" }}>
                        <span style={{ fontSize: "13px", color: "#475569" }}>{l}</span>
                        <kbd style={{ background: "#f1f5f9", border: "1px solid var(--color-border)", borderRadius: "5px", padding: "2px 8px", fontSize: "11px", fontWeight: "700", fontFamily: "monospace" }}>{k}</kbd>
                      </div>
                    ))}
                  </div>
                  {/* Divisions */}
                  <div>
                    <div style={{ fontWeight: "800", fontSize: "12px", color: "#16a34a", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Divisions (F Keys)</div>
                    {[
                      ["F2", "💊 Medicines"],
                      ["F3", "🩺 Surgical Items"],
                      ["F4", "✨ Cosmetics"],
                      ["F5", "🍼 Baby Products"],
                      ["F6", "🩻 Health Devices"],
                      ["F7", "💪 Vitamins"],
                      ["F8", "🌿 Ayurvedic"],
                      ["F9", "🏥 OTC Products"],
                    ].map(([k, l]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #e9ecef" }}>
                        <span style={{ fontSize: "13px", color: "#475569" }}>{l}</span>
                        <kbd style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "5px", padding: "2px 8px", fontSize: "11px", fontWeight: "700", fontFamily: "monospace" }}>{k}</kbd>
                      </div>
                    ))}
                  </div>
                  {/* Quick Actions */}
                  <div>
                    <div style={{ fontWeight: "800", fontSize: "12px", color: "#8b5cf6", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>Quick Actions (Ctrl+Key)</div>
                    {[
                      ["Ctrl + N", "New Sales Bill"],
                      ["Ctrl + B", "New Purchase Bill"],
                      ["Ctrl + Q", "New Payment Entry"],
                    ].map(([k, l]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #e9ecef" }}>
                        <span style={{ fontSize: "13px", color: "#475569" }}>{l}</span>
                        <kbd style={{ background: "#f5f3ff", border: "1px solid #ddd6fe", borderRadius: "5px", padding: "2px 8px", fontSize: "11px", fontWeight: "700", fontFamily: "monospace" }}>{k}</kbd>
                      </div>
                    ))}
                  </div>
                  {/* General */}
                  <div>
                    <div style={{ fontWeight: "800", fontSize: "12px", color: "#ef4444", marginBottom: "10px", textTransform: "uppercase", letterSpacing: "0.5px" }}>General</div>
                    {[
                      ["Esc", "Close / Cancel any form"],
                      ["?", "Show / Hide this help"],
                      ["Ctrl + S", "Save current open form"],
                      ["Enter", "Next field → Last field saves form"],
                    ].map(([k, l]) => (
                      <div key={k} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "5px 0", borderBottom: "1px solid #e9ecef" }}>
                        <span style={{ fontSize: "13px", color: "#475569" }}>{l}</span>
                        <kbd style={{ background: "#fef2f2", border: "1px solid #fecaca", borderRadius: "5px", padding: "2px 8px", fontSize: "11px", fontWeight: "700", fontFamily: "monospace" }}>{k}</kbd>
                      </div>
                    ))}
                    <div style={{ marginTop: "14px", background: "#f1f5f9", borderRadius: "8px", padding: "10px 12px", fontSize: "11px", color: "#64748b" }}>
                      💡 Press <kbd style={{ background: "#f1f5f9", border: "1px solid var(--color-border)", borderRadius: "4px", padding: "1px 5px", fontSize: "10px", fontWeight: "700" }}>?</kbd> anytime to show this panel
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}




          {/* ══ USER MASTER MODAL ══ */}

          {/* --- WIP MODAL --- */}
          {showWipModal && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(15,23,42,0.6)", backdropFilter: "blur(4px)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ background: "white", width: "400px", borderRadius: "16px", overflow: "hidden", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", border: "1px solid var(--color-border)" }}>
                <div style={{ background: "#f8fafc", padding: "20px 24px", borderBottom: "1px solid var(--color-border)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div style={{ fontSize: "16px", fontWeight: "700", color: "var(--color-text-dark)", display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "20px" }}>??</span> ???? ???????????? ??
                  </div>
                  <button onClick={() => setShowWipModal("")} style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}><X size={20} /></button>
                </div>
                <div style={{ padding: "30px 24px", textAlign: "center" }}>
                  <div style={{ fontSize: "16px", color: "var(--color-text-dark)", fontWeight: "800", marginBottom: "8px" }}>{showWipModal}</div>
                  <div style={{ fontSize: "13px", color: "var(--color-text-muted)", lineHeight: "1.6" }}>
                    ? ???? ?? ?????? ??? ???? ?????? ??.<br />? ??????? ????? ??? ???????? ???? ??????? ???? ?? ???? ??? ??? ??????? ???? ?? ?? ??? ????? ???? ??? ???? ???? ???? ????? ????.
                  </div>
                  <button onClick={() => setShowWipModal("")} style={{ marginTop: "24px", background: "var(--color-primary)", color: "var(--color-text-dark)", padding: "10px 32px", borderRadius: "8px", border: "none", cursor: "pointer", fontWeight: "700", fontSize: "14px" }}>Close</button>
                </div>
              </div>
            </div>
          )}
          {showUserMaster && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%", background: "#ffffff", zIndex: 9999, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: "Inter, sans-serif" }}>

              {/* Header */}
              <div style={{ background: "linear-gradient(90deg, #1e3a8a, #0f172a)", padding: "16px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ background: "rgba(255,255,255,0.15)", padding: "6px", borderRadius: "8px" }}><Users size={20} color="#93c5fd" /></div>
                  <span style={{ color: "#ffffff", fontWeight: "700", fontSize: "16px", letterSpacing: "0.5px" }}>User Master</span>
                </div>
                <button onClick={() => setShowUserMaster(false)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", width: "32px", height: "32px", borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.9)"} onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}><X size={18} /></button>
              </div>

              {/* Main Content (2 Columns) */}
              <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

                {/* Left Col: User Details */}
                <div style={{ flex: 1, borderRight: "1px solid #e2e8f0", padding: "20px", display: "flex", flexDirection: "column", overflowY: "auto", background: "#f8fafc" }}>
                  <div style={{ color: "#64748b", fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>User Details</div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                    {[
                      { lbl: "Login ID", key: "loginId", ph: "e.g. admin_01" },
                      { lbl: "Password", key: "password", ph: "••••••••", type: umShowPass ? "text" : "password" },
                      { lbl: "Re-Enter Password", key: "rePassword", ph: "••••••••", type: umShowPass ? "text" : "password" },
                      { lbl: "Full Name", key: "fullName", ph: "John Doe" }
                    ].map(f => (
                      <div key={f.key}>
                        <div style={{ display: "flex", justifyContent: "space-between" }}>
                          <label style={{ display: "block", color: "#475569", fontSize: "12px", marginBottom: "6px", fontWeight: "600" }}>{f.lbl}</label>
                          {f.key === "password" && <label style={{ color: "#2563eb", fontSize: "11px", cursor: "pointer" }}><input type="checkbox" checked={umShowPass} onChange={e => setUmShowPass(e.target.checked)} style={{ marginRight: 4 }} />Show</label>}
                        </div>
                        <input type={f.type || "text"} placeholder={f.ph} value={umForm[f.key] || ""} onChange={e => setUmForm(prev => ({ ...prev, [f.key]: e.target.value }))} style={{ width: "100%", background: "#ffffff", border: "1px solid #cbd5e1", padding: "10px 12px", borderRadius: "8px", color: "#0f172a", fontSize: "13px", outline: "none", boxSizing: "border-box", transition: "border 0.2s" }} onFocus={e => e.target.style.borderColor = "#3b82f6"} onBlur={e => e.target.style.borderColor = "#cbd5e1"} />
                      </div>
                    ))}

                    <div>
                      <label style={{ display: "block", color: "#475569", fontSize: "12px", marginBottom: "6px", fontWeight: "600" }}>User Type</label>
                      <select value={umForm.userType || "User"} onChange={e => setUmForm(prev => ({ ...prev, userType: e.target.value }))} style={{ width: "100%", background: "#ffffff", border: "1px solid #cbd5e1", padding: "10px 12px", borderRadius: "8px", color: "#0f172a", fontSize: "13px", outline: "none", boxSizing: "border-box" }}>
                        <option>Administrator</option>
                        <option>User</option>
                        <option>Supervisor</option>
                        <option>Cashier</option>
                      </select>
                    </div>

                    <div>
                      <label style={{ display: "block", color: "#475569", fontSize: "12px", marginBottom: "6px", fontWeight: "600" }}>Description</label>
                      <textarea placeholder="Optional notes..." value={umForm.description || ""} onChange={e => setUmForm(prev => ({ ...prev, description: e.target.value }))} style={{ width: "100%", background: "#ffffff", border: "1px solid #cbd5e1", padding: "10px 12px", borderRadius: "8px", color: "#0f172a", fontSize: "13px", outline: "none", boxSizing: "border-box", minHeight: "50px", resize: "none" }} />
                    </div>

                    <label style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569", fontSize: "13px", cursor: "pointer", marginTop: "4px" }}>
                      <input type="checkbox" checked={umForm.isDefault || false} onChange={e => setUmForm(prev => ({ ...prev, isDefault: e.target.checked }))} style={{ width: "16px", height: "16px", cursor: "pointer" }} />
                      Make this User Default User
                    </label>
                  </div>

                  <div style={{ flex: 1 }} />

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginTop: "20px" }}>
                    <button onClick={() => {
                      setUmForm({ loginId: "", password: "", rePassword: "", fullName: "", userType: "User", description: "", isDefault: false });
                      setUmEditId(null);
                      setUmSelectedUser(null);
                      setUmGroupUserSel({});
                    }} style={{ padding: "10px", background: "#e2e8f0", border: "none", borderRadius: "8px", color: "#334155", fontWeight: "600", cursor: "pointer" }}>New User</button>

                    <button onClick={() => {
                      if (!(umForm.loginId || "").trim()) { showToast("Login ID required!", "error"); return; }
                      if (!umEditId && umForm.password !== umForm.rePassword) { showToast("Passwords do not match!", "error"); return; }

                      let upd;
                      if (umEditId) {
                        upd = appUsers.map(u => u.id === umEditId ? {
                          ...u,
                          loginId: (umForm.loginId || "").trim(),
                          fullName: (umForm.fullName || "").trim(),
                          userType: umForm.userType || "User",
                          description: umForm.description || "",
                          isDefault: !!umForm.isDefault,
                          password: umForm.password ? umForm.password : u.password
                        } : u);
                      } else {
                        const newU = {
                          id: uid(),
                          loginId: (umForm.loginId || "").trim(),
                          fullName: (umForm.fullName || "").trim(),
                          userType: umForm.userType || "User",
                          description: umForm.description || "",
                          isDefault: !!umForm.isDefault,
                          password: umForm.password
                        };
                        upd = [...appUsers, newU];
                      }

                      setAppUsers(upd);
                      save("store_appusers", upd);
                      try { localStorage.setItem("store_appusers", JSON.stringify(upd)); } catch (_) { }
                      showToast("User saved successfully!");
                      setUmForm({ loginId: "", password: "", rePassword: "", fullName: "", userType: "User", description: "", isDefault: false });
                      setUmEditId(null);
                      setUmSelectedUser(null);
                      setUmGroupUserSel({});
                    }} style={{ padding: "10px", background: "#2563eb", border: "none", borderRadius: "8px", color: "#ffffff", fontWeight: "600", cursor: "pointer" }}>Save User</button>

                    <button onClick={() => {
                      // Collect checked IDs or selected user ID
                      const checkedIds = Object.keys(umGroupUserSel).filter(k => umGroupUserSel[k]);
                      const idsToDelete = checkedIds.length > 0 ? checkedIds : (umSelectedUser ? [umSelectedUser.id] : []);

                      if (idsToDelete.length === 0) {
                        showToast("Please select/tick a user to delete!", "error");
                        return;
                      }

                      const upd = appUsers.filter(u => !idsToDelete.includes(u.id));
                      setAppUsers(upd);
                      save("store_appusers", upd);
                      try { localStorage.setItem("store_appusers", JSON.stringify(upd)); } catch (_) { }

                      setUmSelectedUser(null);
                      setUmEditId(null);
                      setUmGroupUserSel({});
                      setUmForm({ loginId: "", password: "", rePassword: "", fullName: "", userType: "User", description: "", isDefault: false });
                      showToast("User(s) deleted successfully!");
                    }} style={{ padding: "10px", background: "#fee2e2", border: "1px solid #fecaca", borderRadius: "8px", color: "#dc2626", fontWeight: "600", cursor: "pointer" }}>Delete</button>

                    <button onClick={() => {
                      if (!umSelectedUser) { showToast("Select a user first!", "error"); return; }
                      setUmForm(f => ({ ...f, password: "", rePassword: "" }));
                      showToast("Enter new password and click Save User.");
                    }} style={{ padding: "10px", background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: "8px", color: "#475569", fontSize: "12px", cursor: "pointer", fontWeight: "600" }}>Change Pass</button>
                  </div>
                </div>

                {/* Right Col: Groups & Users List */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#ffffff" }}>

                  {/* Groups Section */}
                  <div style={{ padding: "18px 20px", borderBottom: "1px solid #e2e8f0" }}>
                    <div style={{ color: "#64748b", fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "10px" }}>Groups</div>
                    <div style={{ display: "flex", gap: "8px", marginBottom: "10px" }}>
                      <input value={umGroupForm} onChange={e => setUmGroupForm(e.target.value)} placeholder="New group name..." style={{ flex: 1, background: "#ffffff", border: "1px solid #cbd5e1", padding: "8px 10px", borderRadius: "6px", color: "#0f172a", fontSize: "13px", outline: "none" }} />
                      <button onClick={() => {
                        if (!umGroupForm.trim()) return;
                        const ng = { id: uid(), name: umGroupForm.trim(), users: [] };
                        const upd = [...userGroups, ng];
                        setUserGroups(upd);
                        save("store_user_groups", upd);
                        try { localStorage.setItem("store_user_groups", JSON.stringify(upd)); } catch (_) { }
                        setUmGroupForm("");
                        setUmSelectedGroup(ng);
                        showToast("Group created!");
                      }} style={{ padding: "0 14px", background: "#2563eb", border: "none", borderRadius: "6px", color: "#ffffff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><Plus size={16} /></button>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", maxHeight: "80px", overflowY: "auto" }}>
                      {userGroups.map(g => (
                        <div key={g.id} onClick={() => {
                          setUmSelectedGroup(g);
                          const selMap = {};
                          (g.users || []).forEach(uid => { selMap[uid] = true; });
                          setUmGroupUserSel(selMap);
                        }} style={{ padding: "5px 12px", background: umSelectedGroup?.id === g.id ? "#3b82f6" : "#f1f5f9", borderRadius: "20px", fontSize: "12px", color: umSelectedGroup?.id === g.id ? "#ffffff" : "#475569", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "6px", transition: "0.2s" }}>
                          {g.name}
                          <X size={13} style={{ cursor: "pointer", opacity: 0.8 }} onClick={(e) => {
                            e.stopPropagation();
                            const upd = userGroups.filter(xg => xg.id !== g.id);
                            setUserGroups(upd);
                            save("store_user_groups", upd);
                            try { localStorage.setItem("store_user_groups", JSON.stringify(upd)); } catch (_) { }
                            if (umSelectedGroup?.id === g.id) setUmSelectedGroup(null);
                            showToast("Group deleted!");
                          }} />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Users Section */}
                  <div style={{ padding: "18px 20px", flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                      <div style={{ color: "#64748b", fontSize: "12px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px" }}>Users List ({appUsers.length})</div>
                      {umSelectedGroup && (
                        <button onClick={() => {
                          const assignedUserIds = Object.keys(umGroupUserSel).filter(k => umGroupUserSel[k]);
                          const upd = userGroups.map(g => g.id === umSelectedGroup.id ? { ...g, users: assignedUserIds } : g);
                          setUserGroups(upd);
                          save("store_user_groups", upd);
                          try { localStorage.setItem("store_user_groups", JSON.stringify(upd)); } catch (_) { }
                          showToast("Assigned users saved to group " + umSelectedGroup.name + "!");
                        }} style={{ padding: "5px 12px", background: "#dcfce7", border: "1px solid #bbf7d0", color: "#166534", borderRadius: "6px", fontSize: "12px", cursor: "pointer", fontWeight: "600" }}>Save to {umSelectedGroup.name}</button>
                      )}
                    </div>

                    <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "8px" }}>
                      {appUsers.length === 0 ? (
                        <div style={{ color: "#94a3b8", textAlign: "center", padding: "30px 0", fontSize: "13px" }}>No users found. Click "New User" to create one.</div>
                      ) : (
                        appUsers.map(u => {
                          const isChecked = !!umGroupUserSel[u.id];
                          const isSelected = umSelectedUser?.id === u.id;
                          return (
                            <div key={u.id}
                              onClick={() => {
                                setUmSelectedUser(u);
                                setUmEditId(u.id);
                                setUmForm({ loginId: u.loginId, password: "", rePassword: "", fullName: u.fullName || "", userType: u.userType || "User", description: u.description || "", isDefault: !!u.isDefault });
                                setGrSelectedUser(u);
                                setUmGroupUserSel(s => ({ ...s, [u.id]: !s[u.id] }));
                              }}
                              style={{ display: "flex", alignItems: "center", gap: "12px", padding: "10px 14px", background: isSelected || isChecked ? "#eff6ff" : "#ffffff", border: `1px solid ${isSelected || isChecked ? "#93c5fd" : "#e2e8f0"}`, borderRadius: "10px", cursor: "pointer", transition: "0.2s" }}
                            >
                              <div
                                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "22px", height: "22px", borderRadius: "6px", background: isChecked ? "#2563eb" : "#f1f5f9", border: `1px solid ${isChecked ? "#2563eb" : "#cbd5e1"}`, cursor: "pointer", transition: "0.2s" }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setUmGroupUserSel(s => ({ ...s, [u.id]: !s[u.id] }));
                                  setUmSelectedUser(u);
                                  setUmEditId(u.id);
                                  setUmForm({ loginId: u.loginId, password: "", rePassword: "", fullName: u.fullName || "", userType: u.userType || "User", description: u.description || "", isDefault: !!u.isDefault });
                                }}
                              >
                                {isChecked && <CheckCircle size={14} color="#ffffff" />}
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ color: "#0f172a", fontSize: "14px", fontWeight: "700" }}>{u.loginId}</div>
                                <div style={{ color: "#64748b", fontSize: "12px" }}>{u.fullName ? u.fullName + " • " : ""}{u.userType || "User"}</div>
                              </div>
                              {u.isDefault && <span style={{ fontSize: "10px", padding: "2px 6px", background: "#fef3c7", color: "#92400e", borderRadius: "4px", fontWeight: "600" }}>Default</span>}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}



          {/* APPLICATION SETUP MODAL */}
          <ApplicationSetupModal />

          {/* DATA UTILITY MODAL */}
          {/* SUPERVISOR — DATA UTILITY (MODULAR COMPONENT) */}
          {showDataUtility && <DataUtilityModal onClose={() => setShowDataUtility(false)} />}


          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR — DATA MERGE FACILITY (100% FULLSCREEN MODERN THEME) */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR — DATA MERGE FACILITY (MODULAR COMPONENT) */}
          {showMergeFacility && <MergeFacilityModal onClose={() => setShowMergeFacility(false)} />}


          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR — STOCK RATE DETAIL & PRICE LEDGER (100% FULLSCREEN) */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR — STOCK RATE DETAIL (MODULAR COMPONENT) */}
          {showStockRateDetail && <StockRateDetailModal onClose={() => setShowStockRateDetail(false)} />}


          {/* BILL LOCK MODAL - FULLSCREEN */}
          {/* SUPERVISOR — BILL LOCK MANAGEMENT (MODULAR COMPONENT) */}
          {showLockBill && <LockBillModal onClose={() => setShowLockBill(false)} />}

          {/* USERWISE CHANGES FULLSCREEN MODAL (SUPERVISOR) */}
          {/* SUPERVISOR — USERWISE CHANGES & AUDIT TRAIL (MODULAR COMPONENT) */}
          {showUserwiseChanges && <UserwiseChangesModal onClose={() => setShowUserwiseChanges(false)} />}


          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR — BILL NUMBER CHANGE & RENUMBERING (100% FULLSCREEN) */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR — BILL NUMBER CHANGE (MODULAR COMPONENT) */}
          {showBillNumberChange && <BillNumberChangeModal onClose={() => setShowBillNumberChange(false)} />}

          {/* GROUP/USER RIGHTS MODAL */}
          {showGroupRights && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, width: "100%", height: "100%", background: "#ffffff", zIndex: 9999, display: "flex", flexDirection: "column", overflow: "hidden", fontFamily: "Inter, sans-serif" }}>

              {/* Header */}
              <div style={{ background: "linear-gradient(90deg, #1e3a8a, #0f172a)", padding: "14px 22px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <Users size={18} color="#93c5fd" />
                  <span style={{ color: "#ffffff", fontWeight: "700", fontSize: "15px", letterSpacing: "0.5px" }}>Group / User Rights Management</span>
                </div>
                <button onClick={() => setShowGroupRights(false)} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "#fff", width: "30px", height: "30px", borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "0.2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(239,68,68,0.9)"} onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}><X size={18} /></button>
              </div>

              {/* Toolbar */}
              <div style={{ background: "#f8fafc", padding: "10px 18px", borderBottom: "1px solid #e2e8f0", display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                {[
                  {
                    label: "Select All", action: () => {
                      if (!grSelectedUser) { showToast("Select a user from the left first!", "error"); return; }
                      const r = {}; MENU_RIGHTS_LIST.forEach(m => { r[m] = true; });
                      const next = { ...grUserRights, [grSelectedUser.id]: r };
                      setGrUserRights(next);
                      save("store_gr_rights", next);
                      try { localStorage.setItem("store_gr_rights", JSON.stringify(next)); } catch (_) { }
                      showToast("All rights granted!");
                    }
                  },
                  {
                    label: "Remove All", action: () => {
                      if (!grSelectedUser) { showToast("Select a user from the left first!", "error"); return; }
                      const next = { ...grUserRights, [grSelectedUser.id]: {} };
                      setGrUserRights(next);
                      save("store_gr_rights", next);
                      try { localStorage.setItem("store_gr_rights", JSON.stringify(next)); } catch (_) { }
                      showToast("All rights removed!");
                    }
                  },
                  {
                    label: "Save", action: () => {
                      save("store_gr_rights", grUserRights);
                      try { localStorage.setItem("store_gr_rights", JSON.stringify(grUserRights)); } catch (_) { }
                      showToast("Rights saved successfully!");
                    }, primary: true
                  },
                  { label: "Close", action: () => setShowGroupRights(false), danger: true }
                ].map(btn => (
                  <button key={btn.label}
                    onClick={btn.action}
                    style={{
                      padding: "7px 16px",
                      background: btn.primary ? "#2563eb" : btn.danger ? "#fee2e2" : "#ffffff",
                      border: btn.primary ? "1px solid #1d4ed8" : btn.danger ? "1px solid #fecaca" : "1px solid #cbd5e1",
                      color: btn.primary ? "#ffffff" : btn.danger ? "#dc2626" : "#334155",
                      borderRadius: "6px", fontSize: "13px", fontWeight: "600", cursor: "pointer", transition: "0.2s"
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
                <div style={{ flex: 1 }} />
                {grSelectedUser && <span style={{ color: "#475569", fontSize: "13px", fontWeight: "600" }}>Selected User: <span style={{ color: "#2563eb", fontWeight: "700" }}>{grSelectedUser.loginId}</span></span>}
              </div>

              {/* Main Content (2 Columns) */}
              <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>

                {/* Left Col: Users */}
                <div style={{ width: "260px", borderRight: "1px solid #e2e8f0", display: "flex", flexDirection: "column", background: "#f8fafc" }}>
                  <div style={{ padding: "12px 18px", background: "#f1f5f9", borderBottom: "1px solid #e2e8f0", color: "#475569", fontSize: "12px", fontWeight: "700", letterSpacing: "1px" }}>USERS ({appUsers.length})</div>
                  <div style={{ flex: 1, overflowY: "auto", padding: "8px" }}>
                    <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                      {appUsers.map(u => (
                        <div key={u.id}
                          onClick={() => setGrSelectedUser(u)}
                          style={{
                            padding: "10px 14px",
                            background: grSelectedUser?.id === u.id ? "#eff6ff" : "transparent",
                            border: `1px solid ${grSelectedUser?.id === u.id ? "#93c5fd" : "transparent"}`,
                            borderRadius: "8px", cursor: "pointer", transition: "0.2s",
                            display: "flex", alignItems: "center", gap: "10px"
                          }}>
                          <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: grSelectedUser?.id === u.id ? "#3b82f6" : "#cbd5e1" }} />
                          <div style={{ color: grSelectedUser?.id === u.id ? "#1e3a8a" : "#334155", fontSize: "14px", fontWeight: grSelectedUser?.id === u.id ? "700" : "500" }}>{u.loginId}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Col: Menu Rights */}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#ffffff" }}>
                  <div style={{ padding: "12px 24px", background: "#f1f5f9", borderBottom: "1px solid #e2e8f0", color: "#475569", fontSize: "12px", fontWeight: "700", letterSpacing: "1px" }}>MENU SELECTION FOR RIGHTS</div>

                  <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
                    {!grSelectedUser ? (
                      <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#94a3b8", fontSize: "14px" }}>Select a user from the left to configure rights.</div>
                    ) : (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "12px" }}>
                        {MENU_RIGHTS_LIST.map(item => {
                          const isActive = !!(grUserRights[grSelectedUser?.id || "_"]?.[item]);
                          return (
                            <div key={item}
                              onClick={() => {
                                const userRights = { ...(grUserRights[grSelectedUser.id] || {}), [item]: !isActive };
                                const next = { ...grUserRights, [grSelectedUser.id]: userRights };
                                setGrUserRights(next);
                                save("store_gr_rights", next);
                                try { localStorage.setItem("store_gr_rights", JSON.stringify(next)); } catch (_) { }
                              }}
                              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 14px", background: isActive ? "#f0fdf4" : "#ffffff", border: `1px solid ${isActive ? "#bbf7d0" : "#e2e8f0"}`, borderRadius: "8px", cursor: "pointer", transition: "0.2s" }}
                            >
                              <span style={{ color: isActive ? "#15803d" : "#475569", fontSize: "13px", fontWeight: "600" }}>{item}</span>

                              {/* Modern Toggle Switch */}
                              <div style={{ width: "38px", height: "20px", background: isActive ? "#22c55e" : "#cbd5e1", borderRadius: "20px", position: "relative", transition: "background 0.3s" }}>
                                <div style={{ position: "absolute", top: "2px", left: isActive ? "20px" : "2px", width: "16px", height: "16px", background: "#ffffff", borderRadius: "50%", transition: "left 0.3s", boxShadow: "0 1px 3px rgba(0,0,0,0.2)" }} />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* ══ BACKUP DOWNLOAD MODAL ══ */}
          {showBackupPassModal && !showForgotBackupPass && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 5000, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ background: "#1e293b", borderRadius: "12px", padding: "28px", width: "360px", border: "1px solid #334155", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
                <div style={{ fontSize: "18px", fontWeight: "700", color: "var(--color-text-dark)", marginBottom: "4px" }}>🔐 Backup Password</div>
                <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "20px" }}>Enter password to download backup</div>

                <input
                  type="password"
                  placeholder="Enter password..."
                  value={backupPassInput}
                  onChange={e => setBackupPassInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && doEncryptedBackup()}
                  autoFocus
                  style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #475569", background: "#0f172a", color: "var(--color-text-dark)", fontSize: "14px", boxSizing: "border-box", outline: "none", marginBottom: "10px" }}
                />

                {backupPassError && <div style={{ color: "#dc2626", fontSize: "12px", marginBottom: "12px" }}>{backupPassError}</div>}

                <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", alignItems: "center" }}>
                  <button onClick={() => { setShowForgotBackupPass(true); setForgotOldPass(""); setForgotNewPass(""); setForgotConfirmPass(""); setBackupPassError(""); }}
                    style={{ padding: "6px 10px", borderRadius: "6px", border: "none", background: "transparent", color: "#2563eb", cursor: "pointer", fontSize: "12px", textDecoration: "underline" }}
                  >🔁 Forgot Password?</button>
                  <div style={{ display: "flex", gap: "8px" }}>
                    <button onClick={() => { setShowBackupPassModal(false); setBackupPassInput(""); setBackupPassError(""); }} style={{ padding: "8px 18px", borderRadius: "8px", border: "1px solid #475569", background: "transparent", color: "#64748b", cursor: "pointer", fontSize: "13px" }}>Cancel</button>
                    <button onClick={doEncryptedBackup} style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: "#f59e0b", color: "#000", cursor: "pointer", fontSize: "13px", fontWeight: "700" }}>💾 Download</button>
                  </div>
                </div>
              </div>
            </div>
          )}
          {/* ══ CHANGE LOGIN PASSWORD MODAL ══ */}
          {showBackupPassModal && showForgotBackupPass && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 5000, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ background: "#1e293b", borderRadius: "12px", padding: "28px", width: "400px", border: "1px solid #334155", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
                <div style={{ fontSize: "20px", fontWeight: "800", color: "var(--color-text-dark)", marginBottom: "4px" }}>🔑 Login Password Change Karo</div>
                <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "20px", lineHeight: "1.6" }}>Your <b style={{ color: "#d97706" }}>Login password</b> will change — old password will be verified first</div>

                {/* OLD PASSWORD */}
                <div style={{ marginBottom: "10px" }}>
                  <label style={{ fontSize: "11px", color: "#64748b", display: "block", marginBottom: "4px" }}>🔒 Juno Password (Current)</label>
                  <input
                    type="password"
                    placeholder="Enter old password..."
                    value={forgotOldPass}
                    onChange={e => { setForgotOldPass(e.target.value); (() => { })(""); }}
                    autoFocus
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #475569", background: "#0f172a", color: "var(--color-text-dark)", fontSize: "14px", boxSizing: "border-box", outline: "none" }}
                  />
                </div>

                {/* DIVIDER */}
                <div style={{ borderTop: "1px solid #334155", margin: "14px 0" }} />

                {/* NEW PASSWORD */}
                <div style={{ marginBottom: "10px" }}>
                  <label style={{ fontSize: "11px", color: "#64748b", display: "block", marginBottom: "4px" }}>🆕 Navo Password</label>
                  <input
                    type="password"
                    placeholder="Enter new password..."
                    value={forgotNewPass}
                    onChange={e => { setForgotNewPass(e.target.value); (() => { })(""); }}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #475569", background: "#0f172a", color: "var(--color-text-dark)", fontSize: "14px", boxSizing: "border-box", outline: "none" }}
                  />
                </div>
                <div style={{ marginBottom: "6px" }}>
                  <label style={{ fontSize: "11px", color: "#64748b", display: "block", marginBottom: "4px" }}>✅ Navo Password Confirm</label>
                  <input
                    type="password"
                    placeholder="Confirm new password..."
                    value={forgotConfirmPass}
                    onChange={e => { setForgotConfirmPass(e.target.value); (() => { })(""); }}
                    onKeyDown={e => e.key === "Enter" && handleForgotBackupPass()}
                    style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #475569", background: "#0f172a", color: "var(--color-text-dark)", fontSize: "14px", boxSizing: "border-box", outline: "none" }}
                  />
                </div>

                {backupPassError && <div style={{ color: "#dc2626", fontSize: "12px", marginTop: "8px", background: "rgba(248,113,113,0.1)", padding: "8px 10px", borderRadius: "6px" }}>{backupPassError}</div>}

                <div style={{ display: "flex", gap: "8px", marginTop: "20px", justifyContent: "flex-end" }}>
                  <button onClick={() => { setShowForgotBackupPass(false); setForgotOldPass(""); setForgotNewPass(""); setForgotConfirmPass(""); (() => { })(""); }} style={{ padding: "8px 18px", borderRadius: "8px", border: "1px solid #475569", background: "transparent", color: "#64748b", cursor: "pointer", fontSize: "13px" }}>← Back</button>
                  <button onClick={handleForgotBackupPass} style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: "#22c55e", color: "#fff", cursor: "pointer", fontSize: "13px", fontWeight: "700" }}>🔁 Password Change Karo</button>
                </div>
              </div>
            </div>
          )}

          {/* ══ RESTORE PASSWORD MODAL ══ */}
          {showRestorePassModal && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.7)", zIndex: 5000, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ background: "#1e293b", borderRadius: "12px", padding: "28px", width: "340px", border: "1px solid #334155", boxShadow: "0 20px 60px rgba(0,0,0,0.5)" }}>
                <div style={{ fontSize: "18px", fontWeight: "700", color: "var(--color-text-dark)", marginBottom: "6px" }}>🔑 Restore Data</div>
                <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "20px" }}>Enter your Login Password (used during backup) to restore</div>
                <input
                  type="password"
                  placeholder="Enter Login Password..."
                  value={restorePassInput}
                  onChange={e => setRestorePassInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && doRestoreData()}
                  autoFocus
                  style={{ width: "100%", padding: "10px 12px", borderRadius: "8px", border: "1px solid #475569", background: "#0f172a", color: "var(--color-text-dark)", fontSize: "14px", boxSizing: "border-box", outline: "none" }}
                />
                {backupPassError && <div style={{ color: "#dc2626", fontSize: "12px", marginTop: "8px" }}>{backupPassError}</div>}
                <div style={{ display: "flex", gap: "10px", marginTop: "20px", justifyContent: "flex-end" }}>
                  <button onClick={() => { setShowRestorePassModal(false); setRestorePassInput(""); }} style={{ padding: "8px 18px", borderRadius: "8px", border: "1px solid #475569", background: "transparent", color: "#64748b", cursor: "pointer", fontSize: "13px" }}>Cancel</button>
                  <button onClick={doRestoreData} style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: "#22c55e", color: "#000", cursor: "pointer", fontSize: "13px", fontWeight: "700" }}>✅ Restore</button>
                </div>
              </div>
            </div>
          )}



          {/* ══════════════════════════════════════════
            BARCODE — NEW ITEM MODAL
        ══════════════════════════════════════════ */}
          {barcodeNewItemModal && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.75)", zIndex: 9998, display: "flex", alignItems: "center", justifyContent: "center", padding: "12px" }}>
              <div style={{ background: "white", borderRadius: "16px", width: "100%", maxWidth: "480px", maxHeight: "92vh", overflow: "auto", boxShadow: "0 25px 60px rgba(0,0,0,0.4)" }}>

                {/* ── Header ── */}
                <div style={{
                  padding: "14px 18px", borderRadius: "16px 16px 0 0", background:
                    barcodeFetching ? "#6366f1" : barcodeFetchSource ? "#16a34a" : "#f59e0b",
                  color: "var(--color-text-dark)", transition: "background 0.3s"
                }}>
                  <div style={{ fontWeight: "800", fontSize: "15px" }}>
                    {barcodeFetching
                      ? "🔍 Searching on the internet..."
                      : barcodeFetchSource
                        ? "✅ Product info found — Please confirm"
                        : "📦 Navo Item — Details bharvo"}
                  </div>
                  <div style={{ fontSize: "11px", opacity: 0.9, marginTop: "2px" }}>
                    Barcode: <b>{barcodeNewItemModal.code}</b>
                    {barcodeFetchSource && <span> · 🤖 {barcodeFetchSource}</span>}
                    <span style={{ marginLeft: "8px", background: "rgba(255,255,255,0.25)", padding: "1px 8px", borderRadius: "8px" }}>
                      {barcodeNewItemModal.target === 'inventory' ? '📦 Inventory' :
                        barcodeNewItemModal.target === 'purchase' ? '📋 Purchase Bill' : '🧾 Sales Bill'}
                    </span>
                  </div>
                </div>

                {/* ── Loading ── */}
                {barcodeFetching ? (
                  <div style={{ padding: "32px 20px", textAlign: "center", color: "#6366f1" }}>
                    <div style={{ fontSize: "36px", marginBottom: "10px", display: "inline-block", animation: "spin 1s linear infinite" }}>🔄</div>
                    <div style={{ fontWeight: "700", fontSize: "15px", marginBottom: "6px" }}>🔍 Searching in product database...</div>
                    <div style={{ fontSize: "12px", color: "#a5b4fc", marginBottom: "12px" }}>Dove, Colgate, Himalaya, Patanjali, Dabur...</div>
                    <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: "8px", padding: "8px 14px", fontSize: "12px", color: "#e0e7ff", fontFamily: "monospace", letterSpacing: "1px" }}>
                      {barcodeNewItemModal?.code}
                    </div>
                    <div style={{ marginTop: "10px", fontSize: "11px", color: "#a5b4fc" }}>2-3 seconds lagse...</div>
                  </div>
                ) : (
                  <div style={{ padding: "16px 18px" }}>

                    {/* ── Item Fields ── */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", marginBottom: "14px" }}>
                      <div style={{ gridColumn: "1/-1" }}>
                        <label style={lbl}>📂 Category *</label>
                        <select value={barcodeNewItemForm.division || ""} onChange={e => setBarcodeNewItemForm(f => ({ ...f, division: e.target.value }))} style={{ ...inp, fontWeight: "700" }}>
                          {DIVISIONS.map(d => <option key={d.id} value={d.id}>{d.icon} {d.label}</option>)}
                        </select>
                      </div>
                      <div style={{ gridColumn: "1/-1" }}>
                        <label style={lbl}>💊 Item Name *</label>
                        <input value={barcodeNewItemForm.name || ""} onChange={e => setBarcodeNewItemForm(f => ({ ...f, name: e.target.value }))}
                          style={{ ...inp, fontWeight: "700", border: barcodeNewItemForm.name ? "2px solid #16a34a" : "2px solid #fca5a5" }}
                          placeholder="Enter Medicine / Product name" autoFocus />
                      </div>
                      <div>
                        <label style={lbl}>🏢 Company</label>
                        <input value={barcodeNewItemForm.company || ""} onChange={e => setBarcodeNewItemForm(f => ({ ...f, company: e.target.value }))}
                          style={inp} placeholder="Manufacturer" />
                      </div>
                      <div>
                        <label style={lbl}>📦 Unit</label>
                        <select value={barcodeNewItemForm.unit || "strip"} onChange={e => setBarcodeNewItemForm(f => ({ ...f, unit: e.target.value }))} style={inp}>
                          {["strip", "tablet", "bottle", "tube", "box", "packet", "sachet", "vial", "kg", "gm", "ml", "pair", "piece"].map(u => <option key={u}>{u}</option>)}
                        </select>
                      </div>
                      <div>
                        <label style={lbl}>💰 MRP (₹)</label>
                        <input type="number" value={barcodeNewItemForm.mrp || ""} onChange={e => setBarcodeNewItemForm(f => ({ ...f, mrp: e.target.value }))}
                          style={inp} placeholder="0" />
                      </div>
                      <div>
                        <label style={lbl}>🏷️ Purchase Rate (₹)</label>
                        <input type="number" value={barcodeNewItemForm.pRate || ""} onChange={e => setBarcodeNewItemForm(f => ({ ...f, pRate: e.target.value }))}
                          style={inp} placeholder="0" />
                      </div>
                      <div>
                        <label style={lbl}>📊 GST %</label>
                        <select value={barcodeNewItemForm.gst || "5"} onChange={e => setBarcodeNewItemForm(f => ({ ...f, gst: e.target.value }))} style={inp}>
                          {["0", "5", "12", "18", "28"].map(g => <option key={g} value={g}>{g}%</option>)}
                        </select>
                      </div>
                      {barcodeNewItemModal.target === 'inventory' && (
                        <div>
                          <label style={lbl}>📦 Opening Stock</label>
                          <input type="number" value={barcodeNewItemForm.stock || "0"} onChange={e => setBarcodeNewItemForm(f => ({ ...f, stock: e.target.value }))}
                            style={inp} />
                        </div>
                      )}
                      <div>
                        <label style={lbl}>🔖 HSN Code</label>
                        <input value={barcodeNewItemForm.hsn || ""} onChange={e => setBarcodeNewItemForm(f => ({ ...f, hsn: e.target.value }))}
                          style={inp} placeholder="30049099" />
                      </div>
                    </div>

                    {/* ── Barcode chip ── */}
                    <div style={{ background: "#f8fafc", borderRadius: "8px", padding: "8px 12px", marginBottom: "14px", display: "flex", alignItems: "center", gap: "8px", border: "1px solid #e2e8f0" }}>
                      <span>🔍</span>
                      <span style={{ fontFamily: "monospace", fontWeight: "700", fontSize: "13px", flex: 1 }}>{barcodeNewItemModal.code}</span>

                      {barcodeFetchSource && <span style={{ fontSize: "11px", color: "#16a34a", fontWeight: "700" }}>✅ Auto-filled</span>}
                    </div>

                    {/* ── Buttons ── */}
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button onClick={() => { setBarcodeNewItemModal(null); setBarcodeNewItemForm({}); setBarcodeFetching(false); setBarcodeFetchSource(""); }}
                        style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), flex: 1 }}><X size={14} />Cancel</button>
                      <button onClick={handleBarcodeNewItemSave}
                        style={{ ...btn(barcodeFetchSource ? "#16a34a" : "#f59e0b"), flex: 2, fontWeight: "800" }}>
                        <Plus size={14} />
                        {barcodeNewItemModal.target === 'inventory'
                          ? "Inventory Ma Add Karo ✓"
                          : "Inventory + Bill Ma Add ✓"}
                      </button>
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748b", textAlign: "center", marginTop: "8px" }}>
                      {barcodeNewItemModal.target !== 'inventory' && "Item inventory ma save thashe → pachhi qty nakhi → bill ma add thashe"}
                    </div>

                  </div>
                )}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════
            CAMERA BARCODE SCANNER
      ══════════════════════════════════════════ */}
          {showCameraScanner && (
            <CameraBarcodeScanner
              onDetected={(code) => {
                setShowCameraScanner(false);
                handleBarcodeDetected(code, scannerTarget);
              }}
              onClose={() => setShowCameraScanner(false)}
            />
          )}

          {/* ══════════════════════════════════════════
            LABEL PRINT MODAL
        ══════════════════════════════════════════ */}
          {showLabelPrint && labelItem && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
              <div style={{ background: "white", borderRadius: "14px", width: "100%", maxWidth: "500px", boxShadow: "0 25px 50px rgba(0,0,0,0.3)" }}>
                <div style={{ padding: "14px 18px", background: "#7c3aed", color: "var(--color-text-dark)", borderRadius: "14px 14px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: "800", fontSize: "15px" }}>🏷️ Label Print — {labelItem.name}</span>
                  <button onClick={() => setShowLabelPrint(false)} style={{ background: "transparent", border: "none", color: "var(--color-text-dark)", fontSize: "20px", cursor: "pointer" }}>✕</button>
                </div>
                <div style={{ padding: "18px" }}>
                  <div style={{ marginBottom: "14px" }}>
                    <label style={lbl}>Kitna Labels Print Karna Hai?</label>
                    <input type="number" min="1" max="100" value={labelQty} onChange={e => setLabelQty(Math.max(1, int(e.target.value)))} style={{ ...inp, width: "100px" }} />
                  </div>
                  {/* Label Preview */}
                  <div id="label-preview" style={{ border: "2px dashed #7c3aed", borderRadius: "8px", padding: "12px", marginBottom: "14px", background: "#faf5ff" }}>
                    <div style={{ fontWeight: "900", fontSize: "14px", color: "var(--color-text-dark)", marginBottom: "2px" }}>{labelItem.name}</div>
                    {labelItem.company && <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{labelItem.company}</div>}
                    <div style={{ display: "flex", gap: "12px", fontSize: "12px", marginBottom: "4px" }}>
                      <span style={{ fontWeight: "700" }}>MRP: ₹{labelItem.mrp}</span>
                      {labelItem.gst > 0 && <span>GST: {labelItem.gst}%</span>}
                      {labelItem.hsn && <span>HSN: {labelItem.hsn}</span>}
                    </div>
                    {labelItem.barcode && <div style={{ fontFamily: "monospace", fontSize: "13px", fontWeight: "900", color: "#000", letterSpacing: "2px" }}>||||| {labelItem.barcode} |||||</div>}
                    <div style={{ fontSize: "10px", color: "#64748b", marginTop: "4px" }}>Shiv Dhara Medical Store, Nikol, Ahmedabad</div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <button onClick={() => setShowLabelPrint(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}>Cancel</button>
                    <button onClick={() => {
                      let html = "<html><head><style>@media print{@page{margin:5mm;size:60mm 40mm;}body{margin:0;}}.label{width:58mm;height:38mm;border:1px solid #ccc;padding:4mm;font-family:Arial,sans-serif;box-sizing:border-box;page-break-after:always;display:flex;flex-direction:column;justify-content:space-between;}.nm{font-weight:900;font-size:11px;}.co{font-size:9px;color:#666;}.row{display:flex;gap:8px;font-size:9px;}.mrp{font-weight:900;font-size:12px;}.bc{font-family:monospace;font-size:11px;font-weight:900;letter-spacing:2px;}.ft{font-size:8px;color:#666;}</style></head><body>";
                      for (let i = 0; i < labelQty; i++) {
                        html += `<div class='label'><div><div class='nm'>${labelItem.name}</div>${labelItem.company ? `<div class='co'>${labelItem.company}</div>` : ""}</div><div class='row'><span class='mrp'>MRP: ₹${labelItem.mrp}</span>${labelItem.gst > 0 ? `<span>GST:${labelItem.gst}%</span>` : ""}</div>${labelItem.barcode ? `<div class='bc'>|||${labelItem.barcode}|||</div>` : ""}<div class='ft'>Shiv Dhara Medical, Nikol, Ahmedabad</div></div>`;
                      }
                      html += "</body></html>";
                      const w = window.open("", "_blank", "width=600,height=400");
                      w.document.write(html);
                      w.document.close();
                      w.focus();
                      setTimeout(() => { w.print(); }, 500);
                      setShowLabelPrint(false);
                    }} style={{ ...btn("#7c3aed") }}><Printer size={14} /> Print {labelQty} Label{labelQty > 1 ? "s" : ""}</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════
            SUPPLIER LEDGER MODAL
        ══════════════════════════════════════════ */}
          {showSupplierLedger && ledgerSupplierId && (() => {
            const ld = getSupplierLedger(ledgerSupplierId);
            if (!ld.supplier) return null;
            let running = 0;
            return (
              <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
                <div style={{ background: "white", borderRadius: "14px", width: "100%", maxWidth: "750px", maxHeight: "90vh", overflow: "auto", boxShadow: "0 25px 50px rgba(0,0,0,0.3)" }}>
                  <div style={{ padding: "16px 20px", background: "#7c3aed", color: "var(--color-text-dark)", borderRadius: "14px 14px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: "800", fontSize: "16px" }}>📒 {ld.supplier.name} — Ledger</div>
                      <div style={{ fontSize: "12px", opacity: 0.85 }}>{ld.supplier.phone || ""} {ld.supplier.city ? `| ${ld.supplier.city}` : ""}</div>
                    </div>
                    <button onClick={() => setShowSupplierLedger(false)} style={{ ...btn("#ffffff22"), color: "var(--color-text-dark)", fontSize: "18px", padding: "4px 10px" }}>✕</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "12px", padding: "14px 16px", background: "#f5f3ff" }}>
                    {[
                      { l: "Total Purchase", v: "₹" + fmt(ld.totalPurchase), c: "var(--color-primary)" },
                      { l: "Total Returns", v: "₹" + fmt(ld.totalReturns || 0), c: "#dc2626" },
                      { l: "Total Paid", v: "₹" + fmt(ld.totalPaid), c: "#16a34a" },
                    ].map(s => (
                      <div key={s.l} style={{ background: "white", borderRadius: "8px", padding: "12px", textAlign: "center", border: "1px solid #ede9fe" }}>
                        <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{s.l}</div>
                        <div style={{ fontSize: "16px", fontWeight: "800", color: s.c }}>{s.v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: "8px 16px", background: ld.outstanding > 0 ? "#fef2f2" : "#f0fdf4", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e2e8f0" }}>
                    <span style={{ fontWeight: "700", color: "#64748b" }}>Outstanding Balance:</span>
                    <span style={{ fontWeight: "900", fontSize: "18px", color: ld.outstanding > 0 ? "#dc2626" : "#16a34a" }}>{ld.outstanding > 0 ? "▲" : "✅"} ₹{fmt(Math.abs(ld.outstanding))}</span>
                  </div>
                  <div style={{ padding: "14px 16px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead><tr style={{ background: "#7c3aed", color: "var(--color-text-dark)" }}>
                        {["Date", "Type", "Reference", "Debit (Dr)", "Credit (Cr)", "Balance"].map(h => <th key={h} style={{ padding: "7px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {ld.entries.length === 0 ? <tr><td colSpan={6} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No transactions</td></tr> :
                          ld.entries.map((e, i) => {
                            running += e.dr - e.cr;
                            return (
                              <tr key={i} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#faf5ff" }}>
                                <td style={{ padding: "8px 10px" }}>{new Date(e.date).toLocaleDateString("en-IN")}</td>
                                <td style={{ padding: "8px 10px" }}><span style={{ background: e.dr > 0 ? "#fef2f2" : "#f0fdf4", color: e.dr > 0 ? "#dc2626" : "#16a34a", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>{e.type}</span></td>
                                <td style={{ padding: "8px 10px", color: "#64748b" }}>{e.ref}</td>
                                <td style={{ padding: "8px 10px", color: "#dc2626", fontWeight: "700" }}>{e.dr > 0 ? "₹" + fmt(e.dr) : "-"}</td>
                                <td style={{ padding: "8px 10px", color: "#16a34a", fontWeight: "700" }}>{e.cr > 0 ? "₹" + fmt(e.cr) : "-"}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "800", color: running > 0 ? "#dc2626" : "#16a34a" }}>₹{fmt(Math.abs(running))}{running > 0 ? " Dr" : " Cr"}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ padding: "12px 16px", borderTop: "1px solid #e2e8f0", display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <button onClick={() => setShowSupplierLedger(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}>Close</button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ══════════════════════════════════════════
            BARCODE QTY MODAL
        ══════════════════════════════════════════ */}
          {barcodeQtyModal && (() => {
            const isPurchase = barcodeQtyModal.target === 'purchase';
            const overStock = !isPurchase && int(barcodeQtyInput) > barcodeQtyModal.maxQty;
            const noStock = !isPurchase && barcodeQtyModal.maxQty === 0;
            const { item } = barcodeQtyModal;
            const div = DIVISIONS.find(d => d.id === item.division) || DIVISIONS[0];
            return (
              <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ background: "white", borderRadius: "16px", padding: "28px", minWidth: "320px", maxWidth: "440px", boxShadow: "0 25px 60px rgba(0,0,0,0.3)" }}>
                  {/* Header */}
                  <div style={{ textAlign: "center", marginBottom: "18px" }}>
                    <div style={{ fontSize: "32px", marginBottom: "6px" }}>{div.icon}</div>
                    <div style={{ display: "inline-block", background: div.bg, color: div.color, border: `1px solid ${div.border}`, borderRadius: "12px", padding: "2px 10px", fontSize: "11px", fontWeight: "700", marginBottom: "8px" }}>{div.label}</div>
                    <div style={{ fontWeight: "800", fontSize: "17px", color: "var(--color-text-dark)", marginBottom: "4px" }}>{item.name}</div>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      MRP: ₹{fmt(item.mrp || item.price || 0)} | Rate: ₹{fmt(item.pRate || item.price || 0)}
                      {!isPurchase && <span> | Stock: <b style={{ color: barcodeQtyModal.maxQty > 0 ? "#16a34a" : "#dc2626" }}>{barcodeQtyModal.maxQty}</b> available</span>}
                      {isPurchase && <span style={{ color: "var(--color-primary)", fontWeight: "700" }}> | Purchase Bill</span>}
                    </div>
                  </div>
                  {/* Qty Input */}
                  <div style={{ marginBottom: "16px" }}>
                    <label style={{ ...lbl, fontSize: "13px", fontWeight: "700", color: "var(--color-text-dark)", display: "block", marginBottom: "8px", textAlign: "center" }}>
                      {isPurchase ? "How many packets purchased?" : "How many packets to buy?"}
                    </label>
                    <input
                      type="number" min="1"
                      value={barcodeQtyInput}
                      onChange={e => setBarcodeQtyInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter" && !overStock && !noStock) handleBarcodeQtyConfirm(); }}
                      style={{ ...inp, fontSize: "24px", fontWeight: "800", textAlign: "center", color: "var(--color-text-dark)", width: "100%", border: `2px solid ${overStock ? "#dc2626" : "#bfdbfe"}`, borderRadius: "10px", padding: "12px" }}
                      autoFocus
                    />
                    {overStock && <div style={{ color: "#dc2626", fontSize: "12px", fontWeight: "700", marginTop: "6px", textAlign: "center" }}>❌ Only {barcodeQtyModal.maxQty} in stock!</div>}
                    {noStock && <div style={{ color: "#dc2626", fontSize: "12px", fontWeight: "700", marginTop: "6px", textAlign: "center" }}>⚠️ Out of stock! Add stock via Purchase bill first.</div>}
                  </div>
                  {/* Buttons */}
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={() => setBarcodeQtyModal(null)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), flex: 1 }}><X size={14} />Cancel</button>
                    <button onClick={handleBarcodeQtyConfirm} disabled={overStock || noStock}
                      style={{ ...btn(isPurchase ? "#0891b2" : "#16a34a"), flex: 2, opacity: (overStock || noStock) ? 0.5 : 1 }}>
                      <CheckCircle size={14} />{isPurchase ? "Purchase ma Add ✓" : "Sales Bill ma Add ✓"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}




          {/* ══════════════════════════════════════════
            LABEL PRINT MODAL
        ══════════════════════════════════════════ */}
          {showLabelPrint && labelItem && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
              <div style={{ background: "white", borderRadius: "14px", width: "100%", maxWidth: "500px", boxShadow: "0 25px 50px rgba(0,0,0,0.3)" }}>
                <div style={{ padding: "14px 18px", background: "#7c3aed", color: "var(--color-text-dark)", borderRadius: "14px 14px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontWeight: "800", fontSize: "15px" }}>🏷️ Label Print — {labelItem.name}</span>
                  <button onClick={() => setShowLabelPrint(false)} style={{ background: "transparent", border: "none", color: "var(--color-text-dark)", fontSize: "20px", cursor: "pointer" }}>✕</button>
                </div>
                <div style={{ padding: "18px" }}>
                  <div style={{ marginBottom: "14px" }}>
                    <label style={lbl}>Kitna Labels Print Karna Hai?</label>
                    <input type="number" min="1" max="100" value={labelQty} onChange={e => setLabelQty(Math.max(1, int(e.target.value)))} style={{ ...inp, width: "100px" }} />
                  </div>
                  {/* Label Preview */}
                  <div id="label-preview" style={{ border: "2px dashed #7c3aed", borderRadius: "8px", padding: "12px", marginBottom: "14px", background: "#faf5ff" }}>
                    <div style={{ fontWeight: "900", fontSize: "14px", color: "var(--color-text-dark)", marginBottom: "2px" }}>{labelItem.name}</div>
                    {labelItem.company && <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{labelItem.company}</div>}
                    <div style={{ display: "flex", gap: "12px", fontSize: "12px", marginBottom: "4px" }}>
                      <span style={{ fontWeight: "700" }}>MRP: ₹{labelItem.mrp}</span>
                      {labelItem.gst > 0 && <span>GST: {labelItem.gst}%</span>}
                      {labelItem.hsn && <span>HSN: {labelItem.hsn}</span>}
                    </div>
                    {labelItem.barcode && <div style={{ fontFamily: "monospace", fontSize: "13px", fontWeight: "900", color: "#000", letterSpacing: "2px" }}>||||| {labelItem.barcode} |||||</div>}
                    <div style={{ fontSize: "10px", color: "#64748b", marginTop: "4px" }}>Shiv Dhara Medical Store, Nikol, Ahmedabad</div>
                  </div>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <button onClick={() => setShowLabelPrint(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}>Cancel</button>
                    <button onClick={() => {
                      let html = "<html><head><style>@media print{@page{margin:5mm;size:60mm 40mm;}body{margin:0;}}.label{width:58mm;height:38mm;border:1px solid #ccc;padding:4mm;font-family:Arial,sans-serif;box-sizing:border-box;page-break-after:always;display:flex;flex-direction:column;justify-content:space-between;}.nm{font-weight:900;font-size:11px;}.co{font-size:9px;color:#666;}.row{display:flex;gap:8px;font-size:9px;}.mrp{font-weight:900;font-size:12px;}.bc{font-family:monospace;font-size:11px;font-weight:900;letter-spacing:2px;}.ft{font-size:8px;color:#666;}</style></head><body>";
                      for (let i = 0; i < labelQty; i++) {
                        html += `<div class='label'><div><div class='nm'>${labelItem.name}</div>${labelItem.company ? `<div class='co'>${labelItem.company}</div>` : ""}</div><div class='row'><span class='mrp'>MRP: ₹${labelItem.mrp}</span>${labelItem.gst > 0 ? `<span>GST:${labelItem.gst}%</span>` : ""}</div>${labelItem.barcode ? `<div class='bc'>|||${labelItem.barcode}|||</div>` : ""}<div class='ft'>Shiv Dhara Medical, Nikol, Ahmedabad</div></div>`;
                      }
                      html += "</body></html>";
                      const w = window.open("", "_blank", "width=600,height=400");
                      w.document.write(html);
                      w.document.close();
                      w.focus();
                      setTimeout(() => { w.print(); }, 500);
                      setShowLabelPrint(false);
                    }} style={{ ...btn("#7c3aed") }}><Printer size={14} /> Print {labelQty} Label{labelQty > 1 ? "s" : ""}</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════
            SUPPLIER LEDGER MODAL
        ══════════════════════════════════════════ */}
          {showSupplierLedger && ledgerSupplierId && (() => {
            const ld = getSupplierLedger(ledgerSupplierId);
            if (!ld.supplier) return null;
            let running = 0;
            return (
              <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9000, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
                <div style={{ background: "white", borderRadius: "14px", width: "100%", maxWidth: "750px", maxHeight: "90vh", overflow: "auto", boxShadow: "0 25px 50px rgba(0,0,0,0.3)" }}>
                  <div style={{ padding: "16px 20px", background: "#7c3aed", color: "var(--color-text-dark)", borderRadius: "14px 14px 0 0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontWeight: "800", fontSize: "16px" }}>📒 {ld.supplier.name} — Ledger</div>
                      <div style={{ fontSize: "12px", opacity: 0.85 }}>{ld.supplier.phone || ""} {ld.supplier.city ? `| ${ld.supplier.city}` : ""}</div>
                    </div>
                    <button onClick={() => setShowSupplierLedger(false)} style={{ ...btn("#ffffff22"), color: "var(--color-text-dark)", fontSize: "18px", padding: "4px 10px" }}>✕</button>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "12px", padding: "14px 16px", background: "#f5f3ff" }}>
                    {[
                      { l: "Total Purchase", v: "₹" + fmt(ld.totalPurchase), c: "var(--color-primary)" },
                      { l: "Total Returns", v: "₹" + fmt(ld.totalReturns || 0), c: "#dc2626" },
                      { l: "Total Paid", v: "₹" + fmt(ld.totalPaid), c: "#16a34a" },
                    ].map(s => (
                      <div key={s.l} style={{ background: "white", borderRadius: "8px", padding: "12px", textAlign: "center", border: "1px solid #ede9fe" }}>
                        <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{s.l}</div>
                        <div style={{ fontSize: "16px", fontWeight: "800", color: s.c }}>{s.v}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ padding: "8px 16px", background: ld.outstanding > 0 ? "#fef2f2" : "#f0fdf4", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #e2e8f0" }}>
                    <span style={{ fontWeight: "700", color: "#64748b" }}>Outstanding Balance:</span>
                    <span style={{ fontWeight: "900", fontSize: "18px", color: ld.outstanding > 0 ? "#dc2626" : "#16a34a" }}>{ld.outstanding > 0 ? "▲" : "✅"} ₹{fmt(Math.abs(ld.outstanding))}</span>
                  </div>
                  <div style={{ padding: "14px 16px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                      <thead><tr style={{ background: "#7c3aed", color: "var(--color-text-dark)" }}>
                        {["Date", "Type", "Reference", "Debit (Dr)", "Credit (Cr)", "Balance"].map(h => <th key={h} style={{ padding: "7px 10px", textAlign: "left", fontWeight: "700" }}>{h}</th>)}
                      </tr></thead>
                      <tbody>
                        {ld.entries.length === 0 ? <tr><td colSpan={6} style={{ padding: "20px", textAlign: "center", color: "#64748b" }}>No transactions</td></tr> :
                          ld.entries.map((e, i) => {
                            running += e.dr - e.cr;
                            return (
                              <tr key={i} style={{ borderBottom: "1px solid #f1f5f9", background: i % 2 === 0 ? "white" : "#faf5ff" }}>
                                <td style={{ padding: "8px 10px" }}>{new Date(e.date).toLocaleDateString("en-IN")}</td>
                                <td style={{ padding: "8px 10px" }}><span style={{ background: e.dr > 0 ? "#fef2f2" : "#f0fdf4", color: e.dr > 0 ? "#dc2626" : "#16a34a", padding: "2px 8px", borderRadius: "10px", fontSize: "11px", fontWeight: "700" }}>{e.type}</span></td>
                                <td style={{ padding: "8px 10px", color: "#64748b" }}>{e.ref}</td>
                                <td style={{ padding: "8px 10px", color: "#dc2626", fontWeight: "700" }}>{e.dr > 0 ? "₹" + fmt(e.dr) : "-"}</td>
                                <td style={{ padding: "8px 10px", color: "#16a34a", fontWeight: "700" }}>{e.cr > 0 ? "₹" + fmt(e.cr) : "-"}</td>
                                <td style={{ padding: "8px 10px", fontWeight: "800", color: running > 0 ? "#dc2626" : "#16a34a" }}>₹{fmt(Math.abs(running))}{running > 0 ? " Dr" : " Cr"}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                  <div style={{ padding: "12px 16px", borderTop: "1px solid #e2e8f0", display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                    <button onClick={() => setShowSupplierLedger(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)") }}>Close</button>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* ══════════════════════════════════════════
            BARCODE QTY MODAL
        ══════════════════════════════════════════ */}
          {barcodeQtyModal && (() => {
            const isPurchase = barcodeQtyModal.target === 'purchase';
            const overStock = !isPurchase && int(barcodeQtyInput) > barcodeQtyModal.maxQty;
            const noStock = !isPurchase && barcodeQtyModal.maxQty === 0;
            const { item } = barcodeQtyModal;
            const div = DIVISIONS.find(d => d.id === item.division) || DIVISIONS[0];
            return (
              <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <div style={{ background: "white", borderRadius: "16px", padding: "28px", minWidth: "320px", maxWidth: "440px", boxShadow: "0 25px 60px rgba(0,0,0,0.3)" }}>
                  {/* Header */}
                  <div style={{ textAlign: "center", marginBottom: "18px" }}>
                    <div style={{ fontSize: "32px", marginBottom: "6px" }}>{div.icon}</div>
                    <div style={{ display: "inline-block", background: div.bg, color: div.color, border: `1px solid ${div.border}`, borderRadius: "12px", padding: "2px 10px", fontSize: "11px", fontWeight: "700", marginBottom: "8px" }}>{div.label}</div>
                    <div style={{ fontWeight: "800", fontSize: "17px", color: "var(--color-text-dark)", marginBottom: "4px" }}>{item.name}</div>
                    <div style={{ fontSize: "12px", color: "#64748b" }}>
                      MRP: ₹{fmt(item.mrp || item.price || 0)} | Rate: ₹{fmt(item.pRate || item.price || 0)}
                      {!isPurchase && <span> | Stock: <b style={{ color: barcodeQtyModal.maxQty > 0 ? "#16a34a" : "#dc2626" }}>{barcodeQtyModal.maxQty}</b> available</span>}
                      {isPurchase && <span style={{ color: "var(--color-primary)", fontWeight: "700" }}> | Purchase Bill</span>}
                    </div>
                  </div>
                  {/* Qty Input */}
                  <div style={{ marginBottom: "16px" }}>
                    <label style={{ ...lbl, fontSize: "13px", fontWeight: "700", color: "var(--color-text-dark)", display: "block", marginBottom: "8px", textAlign: "center" }}>
                      {isPurchase ? "How many packets purchased?" : "How many packets to buy?"}
                    </label>
                    <input
                      type="number" min="1"
                      value={barcodeQtyInput}
                      onChange={e => setBarcodeQtyInput(e.target.value)}
                      onKeyDown={e => { if (e.key === "Enter" && !overStock && !noStock) handleBarcodeQtyConfirm(); }}
                      style={{ ...inp, fontSize: "24px", fontWeight: "800", textAlign: "center", color: "var(--color-text-dark)", width: "100%", border: `2px solid ${overStock ? "#dc2626" : "#bfdbfe"}`, borderRadius: "10px", padding: "12px" }}
                      autoFocus
                    />
                    {overStock && <div style={{ color: "#dc2626", fontSize: "12px", fontWeight: "700", marginTop: "6px", textAlign: "center" }}>❌ Only {barcodeQtyModal.maxQty} in stock!</div>}
                    {noStock && <div style={{ color: "#dc2626", fontSize: "12px", fontWeight: "700", marginTop: "6px", textAlign: "center" }}>⚠️ Out of stock! Add stock via Purchase bill first.</div>}
                  </div>
                  {/* Buttons */}
                  <div style={{ display: "flex", gap: "10px" }}>
                    <button onClick={() => setBarcodeQtyModal(null)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), flex: 1 }}><X size={14} />Cancel</button>
                    <button onClick={handleBarcodeQtyConfirm} disabled={overStock || noStock}
                      style={{ ...btn(isPurchase ? "#0891b2" : "#16a34a"), flex: 2, opacity: (overStock || noStock) ? 0.5 : 1 }}>
                      <CheckCircle size={14} />{isPurchase ? "Purchase ma Add ✓" : "Sales Bill ma Add ✓"}
                    </button>
                  </div>
                </div>
              </div>
            );
          })()}



          {/* ══════════════════════════════════════════
            LABEL PRINT MODAL
        ══════════════════════════════════════════ */}
          {showLabelPrint && labelItem && (
            <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, background: "rgba(0,0,0,0.6)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ background: "white", borderRadius: "14px", padding: "24px", minWidth: "340px", maxWidth: "460px", boxShadow: "0 25px 60px rgba(0,0,0,0.3)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                  <div style={{ fontWeight: "800", fontSize: "16px", color: "#7c3aed" }}>🏷️ Print Medicine Label</div>
                  <button onClick={() => setShowLabelPrint(false)} style={{ background: "none", border: "none", cursor: "pointer", fontSize: "20px", color: "#64748b" }}>✕</button>
                </div>
                <div style={{ background: "#faf5ff", borderRadius: "10px", padding: "14px", marginBottom: "16px", border: "1px solid #e9d5ff" }}>
                  <div style={{ fontWeight: "800", fontSize: "15px", marginBottom: "4px" }}>{labelItem.name}</div>
                  {labelItem.company && <div style={{ fontSize: "12px", color: "#64748b", marginBottom: "2px" }}>{labelItem.company}</div>}
                  <div style={{ display: "flex", gap: "16px", fontSize: "12px", marginTop: "6px" }}>
                    <span>MRP: <b>₹{fmt(labelItem.mrp || labelItem.price || 0)}</b></span>
                    {labelItem.expiryDate && <span>Exp: <b>{labelItem.expiryDate}</b></span>}
                    {labelItem.barcode && <span>Barcode: <b>{labelItem.barcode}</b></span>}
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                  <div>
                    <label style={lbl}>Batch No (optional)</label>
                    <input value={labelBatch || ""} onChange={e => setLabelBatch(e.target.value)} style={inp} placeholder="Batch no" />
                  </div>
                  <div>
                    <label style={lbl}>Number of Labels</label>
                    <input type="number" min="1" max="100" value={labelQty} onChange={e => setLabelQty(e.target.value)} style={inp} />
                  </div>
                </div>
                <div style={{ display: "flex", gap: "10px" }}>
                  <button onClick={() => setShowLabelPrint(false)} style={{ ...btn("var(--color-border)", "var(--color-text-dark)"), flex: 1 }}><X size={13} />Cancel</button>
                  <button onClick={() => {
                    const html = generateLabelHTML(labelItem, labelBatch, int(labelQty) || 1);
                    const win = window.open("", "_blank", "width=700,height=500");
                    win.document.write(html); win.document.close();
                    setShowLabelPrint(false);
                  }} style={{ ...btn("#7c3aed"), flex: 2 }}>🖨️ Print {labelQty || 1} Label{int(labelQty) > 1 ? "s" : ""}</button>
                </div>
              </div>
            </div>
          )}

          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          {/* SUPERVISOR MODALS (MODULARIZED COMPONENTS)                     */}
          {/* ═══════════════════════════════════════════════════════════════ */}
          <TransferDataModal isOpen={showTransferData} onClose={() => setShowTransferData(false)} />
          <TransferOtherDataModal isOpen={showTransferOtherData} onClose={() => setShowTransferOtherData(false)} />
          <ChallanProblemModal isOpen={showChallanProblem} onClose={() => setShowChallanProblem(false)} />
          <ChangeBillsModal isOpen={showChangeBills} onClose={() => setShowChangeBills(false)} />
          <SalesBillDeleteModal isOpen={showSalesBillDelete} onClose={() => setShowSalesBillDelete(false)} />
          <PurchaseBillDeleteModal isOpen={showPurchaseBillDelete} onClose={() => setShowPurchaseBillDelete(false)} />

          {stockEntryModalOpen && (
            <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.65)", zIndex: 10000, display: "flex", justifyContent: "center", alignItems: "center", padding: "16px" }}>
              <div style={{ width: "1250px", maxWidth: "98vw", maxHeight: "92vh", background: "#f8fafc", borderRadius: "10px", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 20px 40px rgba(0,0,0,0.35)", border: "1px solid var(--color-border)" }}>
                <div style={{ padding: "8px 14px", background: "#0284c7", color: "white", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
                  <span style={{ fontWeight: "800", fontSize: "13px", display: "flex", alignItems: "center", gap: "6px" }}>
                    📦 Stock Entry Itemwise — Quick Add for Purchase Bill
                  </span>
                  <button
                    onClick={() => {
                      setStockEntryModalOpen(false);
                      setStockEntryTargetIdx(null);
                    }}
                    style={{ background: "none", border: "none", color: "white", cursor: "pointer", fontSize: "16px", fontWeight: "700" }}
                  >
                    ✕
                  </button>
                </div>
                <div style={{ flex: 1, overflowY: "auto", padding: "10px" }}>
                  <StockEntryItemwise
                    isModal={true}
                    initialItemName={stockEntryInitialName}
                    onClose={() => {
                      setStockEntryModalOpen(false);
                      setStockEntryTargetIdx(null);
                    }}
                    onItemCreated={(newItem: any, newBatch: any) => {
                      if (stockEntryTargetIdx !== null && newItem) {
                        updatePurchaseItem(stockEntryTargetIdx, "itemId", newItem.id);
                        if (newBatch?.batchNo) {
                          updatePurchaseItem(stockEntryTargetIdx, "batchNo", newBatch.batchNo);
                        }
                        if (newBatch?.expiryDate) {
                          updatePurchaseItem(stockEntryTargetIdx, "expiryDate", newBatch.expiryDate);
                        }
                        if (newBatch?.mrp) {
                          updatePurchaseItem(stockEntryTargetIdx, "mrp", newBatch.mrp);
                        }
                        if (newBatch?.pRate) {
                          updatePurchaseItem(stockEntryTargetIdx, "ptr", newBatch.pRate);
                        }
                        if (newItem.unit) {
                          updatePurchaseItem(stockEntryTargetIdx, "unit", newItem.unit);
                        }
                        if (newItem.gst) {
                          updatePurchaseItem(stockEntryTargetIdx, "gst", newItem.gst);
                        }
                      }
                      setStockEntryModalOpen(false);
                      setStockEntryTargetIdx(null);
                      showToast(`✅ '${newItem.name}' added to Purchase Bill!`);
                    }}
                  />
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
