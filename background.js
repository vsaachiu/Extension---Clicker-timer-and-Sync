// Background script - Service worker for Chrome Extension
// Handles message relay between tabs and manages timer state

let timerState = {
    startTime: null,
    isFirstClick: true,
    intervalId: null
};

console.log('Background script loaded');

// Listen for messages from content scripts
chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
    console.log('Background received message:', message, 'from tab:', sender.tab?.id);
    
    switch (message.action) {
        case 'listenerClick':
            handleListenerClick(message, sender);
            break;
            
        case 'getStoredData':
            handleGetStoredData(sendResponse);
            return true; // Will respond asynchronously
            
        case 'getTimerState':
            handleGetTimerState(sendResponse);
            return true; // Will respond asynchronously
            
        case 'resetTimer':
            handleResetTimer();
            break;
            
        case 'overlayToggled':
            // Handle overlay state changes if needed
            console.log('Overlay toggled:', message.visible);
            break;
            
        default:
            console.warn('Unknown message action:', message.action);
    }
});

// Handle click events from listeners
async function handleListenerClick(message, sender) {
    const currentTime = performance.now();
    
    console.log('Listener click detected:', message.selector, 'type:', message.type, 'at time:', currentTime);
    
    if (timerState.isFirstClick) {
        // First click - start the timer
        timerState.startTime = currentTime;
        timerState.isFirstClick = false;
        
        console.log('Timer started at:', timerState.startTime);
        
        // Start the interval for real-time timer updates
        startTimerInterval();
    } else {
        // Subsequent clicks - log the elapsed time and reset
        const elapsedTime = currentTime - timerState.startTime;
        
        console.log('Timer elapsed:', elapsedTime, 'ms');
        
        // Log the time to storage
        await logTimerValue(elapsedTime);
        
        // Reset timer for next measurement
        timerState.startTime = currentTime;
    }
    
    // Relay the click to other tabs
    await relayClickToOtherTabs(sender.tab.id);
}

// Start the interval for real-time timer updates
function startTimerInterval() {
    // Clear any existing interval
    if (timerState.intervalId) {
        clearInterval(timerState.intervalId);
    }
    
    // Update timer display every 10ms for smooth updates
    timerState.intervalId = setInterval(() => {
        if (timerState.startTime !== null) {
            const currentTime = performance.now();
            const elapsedTime = currentTime - timerState.startTime;
            
            // Send update to any listening popup through storage
            // The popup will poll for updates
            console.log('Timer running:', formatTime(elapsedTime));
        }
    }, 100); // Reduced frequency to 100ms for better performance
    
    console.log('Timer interval started');
}

// Send click event to all other tabs
async function relayClickToOtherTabs(senderTabId) {
    try {
        // Get stored output selectors
        const result = await chrome.storage.local.get('outputSelectors');
        const outputSelectors = result.outputSelectors || [];
        
        if (outputSelectors.length === 0) {
            console.log('No output selectors configured, skipping relay');
            return;
        }
        
        // Query all tabs
        const tabs = await chrome.tabs.query({});
        console.log('Found', tabs.length, 'tabs');
        
        // Send performClick message to all other tabs
        for (const tab of tabs) {
            if (tab.id !== senderTabId) {
                // Send message for each configured output selector
                for (const selectorObj of outputSelectors) {
                    chrome.tabs.sendMessage(tab.id, {
                        action: 'performClick',
                        type: selectorObj.type,
                        selector: selectorObj.selector
                    }).catch(() => {
                        // Ignore errors for tabs that don't have content scripts
                        console.log('Could not send message to tab:', tab.id);
                    });
                }
                
                console.log('Sent performClick messages to tab:', tab.id);
            }
        }
    } catch (error) {
        console.error('Error relaying click to other tabs:', error);
    }
}

// Handle requests for stored data
async function handleGetStoredData(sendResponse) {
    try {
        const result = await chrome.storage.local.get(['inputSelectors', 'outputSelectors']);
        sendResponse({
            inputSelectors: result.inputSelectors || [],
            outputSelectors: result.outputSelectors || []
        });
    } catch (error) {
        console.error('Error getting stored data:', error);
        sendResponse({ inputSelectors: [], outputSelectors: [] });
    }
}

// Handle requests for timer state
async function handleGetTimerState(sendResponse) {
    try {
        const result = await chrome.storage.local.get('timerLog');
        const currentTime = timerState.startTime ? performance.now() - timerState.startTime : 0;
        
        sendResponse({
            timerLog: result.timerLog || [],
            currentElapsed: currentTime,
            isRunning: !timerState.isFirstClick
        });
    } catch (error) {
        console.error('Error getting timer state:', error);
        sendResponse({ 
            timerLog: [], 
            currentElapsed: 0, 
            isRunning: false 
        });
    }
}

// Log timer value to storage
async function logTimerValue(elapsedTime) {
    try {
        const formattedTime = formatTime(elapsedTime);
        
        const result = await chrome.storage.local.get('timerLog');
        const timerLog = result.timerLog || [];
        
        timerLog.push(formattedTime);
        await chrome.storage.local.set({ timerLog: timerLog });
        
        console.log('Timer value logged to storage:', formattedTime);
    } catch (error) {
        console.error('Error logging timer value:', error);
    }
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

// Handle timer reset
function handleResetTimer() {
    console.log('Resetting timer state');
    
    // Clear any existing interval
    if (timerState.intervalId) {
        clearInterval(timerState.intervalId);
    }
    
    // Reset timer state
    timerState = {
        startTime: null,
        isFirstClick: true,
        intervalId: null
    };
    
    console.log('Timer state reset');
}

// Listen for extension startup
chrome.runtime.onStartup.addListener(() => {
    console.log('Extension started');
    timerState = {
        startTime: null,
        isFirstClick: true,
        intervalId: null
    };
});

// Listen for extension installation
chrome.runtime.onInstalled.addListener(() => {
    console.log('Extension installed/updated');
    timerState = {
        startTime: null,
        isFirstClick: true,
        intervalId: null
    };
});

// Clean up when extension is suspended (Manifest V3)
self.addEventListener('beforeunload', () => {
    if (timerState.intervalId) {
        clearInterval(timerState.intervalId);
    }
});
