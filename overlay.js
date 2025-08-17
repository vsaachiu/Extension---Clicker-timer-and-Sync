// Timer overlay content script
// Creates a floating timer display on web pages

let timerOverlay = null;
let overlayUpdateInterval = null;
let isOverlayVisible = false;

// Create the timer overlay
function createTimerOverlay() {
    if (timerOverlay) {
        return; // Already exists
    }
    
    // Create overlay container
    timerOverlay = document.createElement('div');
    timerOverlay.id = 'des-timer-overlay';
    timerOverlay.innerHTML = `
        <div class="des-timer-content">
            <div class="des-timer-title">DES Timer</div>
            <div class="des-timer-display">00:00:00.000</div>
            <div class="des-timer-close" title="Close Timer">×</div>
        </div>
    `;
    
    // Add styles
    timerOverlay.style.cssText = `
        position: fixed !important;
        top: 20px !important;
        right: 20px !important;
        z-index: 999999 !important;
        background: rgba(0, 122, 204, 0.95) !important;
        color: white !important;
        padding: 15px !important;
        border-radius: 8px !important;
        font-family: 'Courier New', monospace !important;
        font-size: 14px !important;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
        backdrop-filter: blur(10px) !important;
        border: 1px solid rgba(255, 255, 255, 0.2) !important;
        min-width: 180px !important;
        user-select: none !important;
        cursor: move !important;
    `;
    
    // Style the content
    const content = timerOverlay.querySelector('.des-timer-content');
    content.style.cssText = `
        display: flex !important;
        flex-direction: column !important;
        align-items: center !important;
        gap: 8px !important;
        position: relative !important;
    `;
    
    // Style the title
    const title = timerOverlay.querySelector('.des-timer-title');
    title.style.cssText = `
        font-size: 12px !important;
        font-weight: bold !important;
        opacity: 0.8 !important;
        margin: 0 !important;
    `;
    
    // Style the timer display
    const display = timerOverlay.querySelector('.des-timer-display');
    display.style.cssText = `
        font-size: 18px !important;
        font-weight: bold !important;
        margin: 0 !important;
        letter-spacing: 1px !important;
    `;
    
    // Style the close button
    const closeBtn = timerOverlay.querySelector('.des-timer-close');
    closeBtn.style.cssText = `
        position: absolute !important;
        top: -5px !important;
        right: -5px !important;
        width: 20px !important;
        height: 20px !important;
        background: rgba(255, 255, 255, 0.2) !important;
        border: none !important;
        border-radius: 50% !important;
        color: white !important;
        font-size: 14px !important;
        font-weight: bold !important;
        cursor: pointer !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
        line-height: 1 !important;
    `;
    
    // Add close functionality
    closeBtn.addEventListener('click', hideTimerOverlay);
    
    // Make it draggable
    makeDraggable(timerOverlay);
    
    // Append to body
    document.body.appendChild(timerOverlay);
    
    console.log('Timer overlay created');
}

// Make the overlay draggable
function makeDraggable(element) {
    let isDragging = false;
    let startX, startY, initialX, initialY;
    
    element.addEventListener('mousedown', function(e) {
        if (e.target.classList.contains('des-timer-close')) {
            return; // Don't drag when clicking close button
        }
        
        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;
        
        const rect = element.getBoundingClientRect();
        initialX = rect.left;
        initialY = rect.top;
        
        e.preventDefault();
    });
    
    document.addEventListener('mousemove', function(e) {
        if (!isDragging) return;
        
        const deltaX = e.clientX - startX;
        const deltaY = e.clientY - startY;
        
        const newX = Math.max(0, Math.min(window.innerWidth - element.offsetWidth, initialX + deltaX));
        const newY = Math.max(0, Math.min(window.innerHeight - element.offsetHeight, initialY + deltaY));
        
        element.style.left = newX + 'px';
        element.style.top = newY + 'px';
        element.style.right = 'auto';
    });
    
    document.addEventListener('mouseup', function() {
        isDragging = false;
    });
}

// Show the timer overlay
function showTimerOverlay() {
    if (isOverlayVisible) return;
    
    createTimerOverlay();
    isOverlayVisible = true;
    
    // Start updating the timer display
    overlayUpdateInterval = setInterval(async () => {
        try {
            const response = await chrome.runtime.sendMessage({ action: 'getTimerState' });
            const display = timerOverlay?.querySelector('.des-timer-display');
            
            if (display) {
                if (response.isRunning && response.currentElapsed !== undefined) {
                    display.textContent = formatTime(response.currentElapsed);
                } else {
                    display.textContent = '00:00:00.000';
                }
            }
        } catch (error) {
            // Background script might not be ready, ignore errors
        }
    }, 100);
    
    console.log('Timer overlay shown');
}

// Hide the timer overlay
function hideTimerOverlay() {
    if (!isOverlayVisible) return;
    
    if (timerOverlay) {
        timerOverlay.remove();
        timerOverlay = null;
    }
    
    if (overlayUpdateInterval) {
        clearInterval(overlayUpdateInterval);
        overlayUpdateInterval = null;
    }
    
    isOverlayVisible = false;
    
    // Notify popup that overlay was closed
    chrome.runtime.sendMessage({ action: 'overlayToggled', visible: false }).catch(() => {});
    
    console.log('Timer overlay hidden');
}

// Format time in HH:MM:SS.mmm format
function formatTime(milliseconds) {
    const totalMs = Math.floor(milliseconds);
    const ms = totalMs % 1000;
    const totalSeconds = Math.floor(totalMs / 1000);
    const seconds = totalSeconds % 60;
    const minutes = Math.floor(totalSeconds / 60) % 60;
    const hours = Math.floor(totalSeconds / 3600);
    
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}.${ms.toString().padStart(3, '0')}`;
}

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
    switch (message.action) {
        case 'showOverlay':
            showTimerOverlay();
            break;
            
        case 'hideOverlay':
            hideTimerOverlay();
            break;
            
        case 'toggleOverlay':
            if (isOverlayVisible) {
                hideTimerOverlay();
            } else {
                showTimerOverlay();
            }
            break;
    }
});

// Clean up on page unload
window.addEventListener('beforeunload', function() {
    hideTimerOverlay();
});
