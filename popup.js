// Popup script for managing the extension's user interface
document.addEventListener('DOMContentLoaded', async function() {
    console.log('Popup loaded');
    
    // DOM elements
    const inputSelectorField = document.getElementById('inputSelector');
    const inputSelectorType = document.getElementById('inputSelectorType');
    const addInputBtn = document.getElementById('addInputBtn');
    const outputSelectorField = document.getElementById('outputSelector');
    const outputSelectorType = document.getElementById('outputSelectorType');
    const addOutputBtn = document.getElementById('addOutputBtn');
    const inputList = document.getElementById('inputList');
    const outputList = document.getElementById('outputList');
    const timerDisplay = document.getElementById('timerDisplay');
    const timerLog = document.getElementById('timerLog');
    const resetAllBtn = document.getElementById('resetAllBtn');
    const toggleOverlayBtn = document.getElementById('toggleOverlayBtn');
    
    // Storage keys
    const STORAGE_KEYS = {
        inputSelectors: 'inputSelectors',
        outputSelectors: 'outputSelectors',
        timerLog: 'timerLog'
    };
    
    // Initialize the popup
    await loadStoredData();
    setupEventListeners();
    startTimerUpdates();
    
    // Load stored data from chrome.storage.local
    async function loadStoredData() {
        try {
            const result = await chrome.storage.local.get([
                STORAGE_KEYS.inputSelectors,
                STORAGE_KEYS.outputSelectors,
                STORAGE_KEYS.timerLog
            ]);
            
            const inputSelectors = result[STORAGE_KEYS.inputSelectors] || [];
            const outputSelectors = result[STORAGE_KEYS.outputSelectors] || [];
            const timerLogData = result[STORAGE_KEYS.timerLog] || [];
            
            console.log('Loaded data:', { inputSelectors, outputSelectors, timerLogData });
            
            updateInputList(inputSelectors);
            updateOutputList(outputSelectors);
            updateTimerLog(timerLogData);
        } catch (error) {
            console.error('Error loading stored data:', error);
        }
    }
    
    // Setup event listeners for UI interactions
    function setupEventListeners() {
        addInputBtn.addEventListener('click', addInputListener);
        addOutputBtn.addEventListener('click', addOutputClicker);
        resetAllBtn.addEventListener('click', resetAll);
        toggleOverlayBtn.addEventListener('click', toggleOverlay);
        
        // Allow Enter key to add items
        inputSelectorField.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addInputListener();
        });
        
        outputSelectorField.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') addOutputClicker();
        });
    }
    
    // Add input listener
    async function addInputListener() {
        const selector = inputSelectorField.value.trim();
        const type = inputSelectorType.value;
        if (!selector) return;
        
        const selectorObj = { type, selector };
        const selectorKey = `${type}:${selector}`;
        
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.inputSelectors);
            const inputSelectors = result[STORAGE_KEYS.inputSelectors] || [];
            
            // Check if selector already exists
            const exists = inputSelectors.some(item => item.type === type && item.selector === selector);
            if (!exists) {
                inputSelectors.push(selectorObj);
                await chrome.storage.local.set({ [STORAGE_KEYS.inputSelectors]: inputSelectors });
                updateInputList(inputSelectors);
                
                // Notify content scripts about the new listener
                await notifyAllContentScripts('addListener', selectorObj);
                console.log('Added input listener:', selectorKey);
            }
            
            inputSelectorField.value = '';
        } catch (error) {
            console.error('Error adding input listener:', error);
        }
    }
    
    // Add output clicker
    async function addOutputClicker() {
        const selector = outputSelectorField.value.trim();
        const type = outputSelectorType.value;
        if (!selector) return;
        
        const selectorObj = { type, selector };
        const selectorKey = `${type}:${selector}`;
        
        try {
            const result = await chrome.storage.local.get(STORAGE_KEYS.outputSelectors);
            const outputSelectors = result[STORAGE_KEYS.outputSelectors] || [];
            
            // Check if selector already exists
            const exists = outputSelectors.some(item => item.type === type && item.selector === selector);
            if (!exists) {
                outputSelectors.push(selectorObj);
                await chrome.storage.local.set({ [STORAGE_KEYS.outputSelectors]: outputSelectors });
                updateOutputList(outputSelectors);
                console.log('Added output clicker:', selectorKey);
            }
            
            outputSelectorField.value = '';
        } catch (error) {
            console.error('Error adding output clicker:', error);
        }
    }
    
    // Remove input listener
    async function removeInputListener(type, selector) {
        try {
            console.log('Removing input listener:', type, selector);
            
            const result = await chrome.storage.local.get(STORAGE_KEYS.inputSelectors);
            const inputSelectors = result[STORAGE_KEYS.inputSelectors] || [];
            const updatedSelectors = inputSelectors.filter(item => 
                !(item.type === type && item.selector === selector)
            );
            
            await chrome.storage.local.set({ [STORAGE_KEYS.inputSelectors]: updatedSelectors });
            updateInputList(updatedSelectors);
            
            // Notify ALL content scripts about the removed listener
            await notifyAllContentScripts('removeListener', { type, selector });
            console.log('Removed input listener:', `${type}:${selector}`);
        } catch (error) {
            console.error('Error removing input listener:', error);
        }
    }
    
    // Remove output clicker
    async function removeOutputClicker(type, selector) {
        try {
            console.log('Removing output clicker:', type, selector);
            
            const result = await chrome.storage.local.get(STORAGE_KEYS.outputSelectors);
            const outputSelectors = result[STORAGE_KEYS.outputSelectors] || [];
            const updatedSelectors = outputSelectors.filter(item => 
                !(item.type === type && item.selector === selector)
            );
            
            await chrome.storage.local.set({ [STORAGE_KEYS.outputSelectors]: updatedSelectors });
            updateOutputList(updatedSelectors);
            console.log('Removed output clicker:', `${type}:${selector}`);
        } catch (error) {
            console.error('Error removing output clicker:', error);
        }
    }
    
    // Update input list display
    function updateInputList(inputSelectors) {
        if (inputSelectors.length === 0) {
            inputList.innerHTML = '<div class="empty-state">No listeners configured</div>';
            return;
        }
        
        inputList.innerHTML = inputSelectors.map((item, index) => {
            const displayText = `${item.type.toUpperCase()}: ${item.selector}`;
            const encodedType = encodeURIComponent(item.type);
            const encodedSelector = encodeURIComponent(item.selector);
            return `
                <div class="list-item">
                    <span>${escapeHtml(displayText)}</span>
                    <button class="delete-btn" onclick="window.removeInputListener('${encodedType}', '${encodedSelector}')">Delete</button>
                </div>
            `;
        }).join('');
    }
    
    // Update output list display
    function updateOutputList(outputSelectors) {
        if (outputSelectors.length === 0) {
            outputList.innerHTML = '<div class="empty-state">No clickers configured</div>';
            return;
        }
        
        outputList.innerHTML = outputSelectors.map((item, index) => {
            const displayText = `${item.type.toUpperCase()}: ${item.selector}`;
            const encodedType = encodeURIComponent(item.type);
            const encodedSelector = encodeURIComponent(item.selector);
            return `
                <div class="list-item">
                    <span>${escapeHtml(displayText)}</span>
                    <button class="delete-btn" onclick="window.removeOutputClicker('${encodedType}', '${encodedSelector}')">Delete</button>
                </div>
            `;
        }).join('');
    }
    
    // Update timer log display
    function updateTimerLog(timerLogData) {
        if (timerLogData.length === 0) {
            timerLog.innerHTML = '<div class="empty-state">No times recorded yet</div>';
            return;
        }
        
        timerLog.innerHTML = timerLogData.map((time, index) => `
            <div class="log-entry">${index + 1}. ${time}</div>
        `).join('');
        
        // Scroll to bottom to show latest entry
        timerLog.scrollTop = timerLog.scrollHeight;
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
    
    // Notify all content scripts
    async function notifyAllContentScripts(action, data) {
        try {
            const tabs = await chrome.tabs.query({});
            console.log('Notifying', tabs.length, 'tabs about:', action, data);
            
            for (const tab of tabs) {
                chrome.tabs.sendMessage(tab.id, { action, ...data }).catch((error) => {
                    // Ignore errors for tabs that don't have content scripts
                    console.log('Could not send message to tab:', tab.id, error.message);
                });
            }
        } catch (error) {
            console.error('Error notifying content scripts:', error);
        }
    }
    
    // Reset all listeners and clickers
    async function resetAll() {
        try {
            console.log('Resetting all listeners and clickers');
            
            // Clear storage
            await chrome.storage.local.set({
                [STORAGE_KEYS.inputSelectors]: [],
                [STORAGE_KEYS.outputSelectors]: [],
                [STORAGE_KEYS.timerLog]: []
            });
            
            // Update UI
            updateInputList([]);
            updateOutputList([]);
            updateTimerLog([]);
            
            // Notify all content scripts to remove all listeners
            await notifyAllContentScripts('resetAll', {});
            
            // Reset timer in background
            await chrome.runtime.sendMessage({ action: 'resetTimer' });
            
            console.log('Reset completed');
        } catch (error) {
            console.error('Error during reset:', error);
        }
    }
    
    // Toggle timer overlay
    async function toggleOverlay() {
        try {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            if (tabs.length === 0) return;
            
            const response = await chrome.tabs.sendMessage(tabs[0].id, { action: 'toggleOverlay' });
            
            // Update button text based on overlay state
            const isNowVisible = !toggleOverlayBtn.classList.contains('active');
            if (isNowVisible) {
                toggleOverlayBtn.textContent = 'Hide Timer Overlay';
                toggleOverlayBtn.classList.add('active');
            } else {
                toggleOverlayBtn.textContent = 'Show Timer Overlay';
                toggleOverlayBtn.classList.remove('active');
            }
        } catch (error) {
            console.error('Error toggling overlay:', error);
        }
    }
    
    // Escape HTML to prevent XSS
    function escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    // Start timer updates
    function startTimerUpdates() {
        // Update timer display and log every 100ms
        setInterval(async () => {
            try {
                const response = await chrome.runtime.sendMessage({ action: 'getTimerState' });
                
                if (response.isRunning && response.currentElapsed !== undefined) {
                    timerDisplay.textContent = formatTime(response.currentElapsed);
                } else if (!response.isRunning) {
                    timerDisplay.textContent = '00:00:00.000';
                }
                
                // Update timer log if it has changed
                const currentLogLength = document.querySelectorAll('#timerLog .log-entry').length;
                if (response.timerLog.length !== currentLogLength) {
                    updateTimerLog(response.timerLog);
                }
            } catch (error) {
                // Background script might not be ready, ignore errors
            }
        }, 100);
    }
    
    // Make functions globally available for onclick handlers
    window.removeInputListener = function(encodedType, encodedSelector) {
        const type = decodeURIComponent(encodedType);
        const selector = decodeURIComponent(encodedSelector);
        removeInputListener(type, selector);
    };
    
    window.removeOutputClicker = function(encodedType, encodedSelector) {
        const type = decodeURIComponent(encodedType);
        const selector = decodeURIComponent(encodedSelector);
        removeOutputClicker(type, selector);
    };
});
