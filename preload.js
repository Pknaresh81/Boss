const {
    contextBridge,
    ipcRenderer
} = require('electron');

function bindListener(channel, handler) {
    const wrapped = (_event, data) => handler(data);
    ipcRenderer.on(channel, wrapped);
    return () => ipcRenderer.removeListener(channel, wrapped);
}

contextBridge.exposeInMainWorld(
    'electronAPI',
    {

        // ==========================================
        // BROWSER
        // ==========================================

        openBrowser: (browserName) =>
            ipcRenderer.invoke(
                'open-selected-browser',
                browserName
            ),

            
clearBrowserData: (browserType) =>
    ipcRenderer.invoke(
        'clear-browser-data',
        browserType
    ),


getBrowserStatuses: () =>
    ipcRenderer.invoke('get-browser-statuses'),

prepareBrowsers: () =>
    ipcRenderer.invoke('prepare-browsers'),

        // ==========================================
        // NORMAL BOOKING
        // ==========================================

        startBooking: (
    bookingData,
    targetBrowser,
    windowId
) =>

    ipcRenderer.invoke(

        'start-booking',
        bookingData,
        targetBrowser,
        windowId

    ),

    // ==========================================
// WL CONFIRMATION BRIDGE
// ==========================================

onWLDecisionRequest: (callback) =>
    bindListener('wl-decision-request', callback),

sendWLDecision: (windowId, decision) => {
    return ipcRenderer.invoke(
        'wl-decision-response',
        {
            windowId,
            decision
        }
    );
},

        // ==========================================
        // TATKAL BOOKING
        // ==========================================

        startTatkalBooking: (payload) =>
            ipcRenderer.invoke(
                'start-tatkal-booking',
                payload
            ),

        // ==========================================
        // LOGIN
        // ==========================================

        startLogin: (
            payload = {}
        ) =>
            ipcRenderer.invoke(
                'start-login',
                payload
            ),

        // ==========================================
        // CAPTCHA
        // ==========================================

        solveCaptcha: (
            captchaImageSrc,
            browserType = 'WEB'
        ) =>
            ipcRenderer.invoke(
                'solve-captcha-interactively',
                captchaImageSrc,
                browserType
            ),

        submitCaptcha: (
            captcha,
            browserType = 'WEB'
        ) =>
            ipcRenderer.send(
                'submit-captcha-response',
                {
                    captcha,
                    browserType
                }
            ),

        cancelCaptcha: (
            browserType = 'WEB'
        ) =>
            ipcRenderer.send(
                'cancel-captcha-response',
                {
                    browserType
                }
            ),

        onShowCaptcha: (callback) =>
            bindListener('show-captcha-modal', callback),

        // ==========================================
        // WINDOW
        // ==========================================

        resizeWindow: (size) =>
            ipcRenderer.send(
                'resize-window',
                size
            ),

        // ==========================================
        // LICENSE
        // ==========================================

        verifyLicenseKey: (licenseKey) =>
            ipcRenderer.invoke(
                'verify-license-key',
                licenseKey
            ),

        closeLicenseWindow: () =>
    ipcRenderer.send(
        'close-license-window'
    ),    

    completeLicenseActivation: () =>
    ipcRenderer.send(
        'complete-license-activation'
    ),

        // ==========================================
        // MINI AUTOMATION WINDOW
        // ==========================================

        openMiniAutomationWindow: (
            ticketData,
            ticketIndex
        ) =>
            ipcRenderer.invoke(
                'open-mini-automation-window',
                ticketData,
                ticketIndex
            ),

        closeMiniAutomationWindow: (
            windowId
        ) =>
            ipcRenderer.send(
                'close-mini-automation-window',
                windowId
            ),

        onMiniWindowData: (callback) =>
            bindListener('mini-window-data', callback),

        onMiniWindowDataUpdate: (callback) =>
            bindListener('mini-window-data-update', callback),

          
       onBookingLockUpdate: (callback) =>
            bindListener('booking-lock-update', callback),

        onBookingProgress: (callback) =>
            bindListener('booking-progress', callback),

        onPaymentQR: (callback) =>
            bindListener('payment-qr-show', callback),

        onPaymentQRHide: (callback) =>
            bindListener('payment-qr-hide', () => callback()),

        onPaymentQRTimer: (callback) =>
            bindListener('payment-qr-timer', callback),

        // ==========================================
        // SEARCH ROUTE TRAINS (Naya Function)
        // ==========================================
        searchRouteTrains: (data) =>
            ipcRenderer.invoke(
                'search-route-trains',
                data
            ),

        irctcDevAvailability: (data) =>
            ipcRenderer.invoke(
                'irctcdev-availability',
                data
            ),

        getTrainSchedule: (payload) =>
            ipcRenderer.invoke(
                'get-train-schedule',
                payload
            ),
            
            // ==========================================
            // SECURE API KEY MANAGEMENT
            // ==========================================

            getApiKeyStatus: () =>
                ipcRenderer.invoke(
                    'api-keys:get-status'
                ),

            saveApiKeys: (values) =>
    ipcRenderer.invoke(
        'api-keys:save',
        {
            directApiSh: String(values?.directApiSh || ''),
            irctcDev: String(values?.irctcDev || '')
        }
    )
    }
);