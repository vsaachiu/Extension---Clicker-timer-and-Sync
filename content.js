// Content script injected into web pages
// Handles event listening and click emulation

console.log('Content script loaded on:', window.location.href);

// Store active listeners to avoid duplicates
let activeListeners = new Map(); // key: "type:selector", value: { elements: Set, handler: function }

// Initialize the content script
async function initialize() {
    try {
        // Get stored configuration from background
        const response = await chrome.runtime.sendMessage({ action: 'getStoredData' });
        const { inputSelectors, outputSelectors } = response;
        
        console.log('Content script initialized with:', { inputSelectors, outputSelectors });
        
        // Setup listeners for input selectors
        for (const selectorObj of inputSelectors) {
            addListener(selectorObj.type, selectorObj.selector);
        }
    } catch (error) {
        console.error('Error initializing content script:', error);
    }
}

// Add click listener to elements
function addListener(type, selector) {
    const key = `${type}:${selector}`;
    
    if (activeListeners.has(key)) {
        console.log('Listener already exists for:', key);
        return;
    }
    
    let elements;
    if (type === 'id') {
        const element = document.getElementById(selector);
        elements = element ? [element] : [];
    } else if (type === 'class') {
        elements = Array.from(document.getElementsByClassName(selector));
    } else {
        console.warn('Unknown selector type:', type);
        return;
    }
    
    if (elements.length === 0) {
        console.warn('No elements found for selector:', key);
        return;
    }
    
    // Create listener function
    const clickHandler = function(event) {
        console.log('Click detected on element with selector:', key);
        
        // Send message to background script
        chrome.runtime.sendMessage({
            action: 'listenerClick',
            type: type,
            selector: selector,
            timestamp: Date.now()
        }).catch((error) => {
            console.error('Error sending listenerClick message:', error);
        });
    };
    
    // Add listeners to all matching elements
    const elementSet = new Set();
    for (const element of elements) {
        element.addEventListener('click', clickHandler);
        elementSet.add(element);
    }
    
    // Store the listener info
    activeListeners.set(key, {
        elements: elementSet,
        handler: clickHandler
    });
    
    console.log(`Added click listeners for ${elements.length} elements with selector:`, key);
}

// Remove click listener from elements
function removeListener(type, selector) {
    const key = `${type}:${selector}`;
    
    if (!activeListeners.has(key)) {
        console.log('No listener exists for:', key);
        return;
    }
    
    const listenerInfo = activeListeners.get(key);
    
    // Remove listeners from all elements
    for (const element of listenerInfo.elements) {
        element.removeEventListener('click', listenerInfo.handler);
    }
    
    activeListeners.delete(key);
    console.log('Removed click listeners for selector:', key);
}

// Perform programmatic click on elements
function performClick(type, selector) {
    let elements;
    
    if (type === 'id') {
        const element = document.getElementById(selector);
        elements = element ? [element] : [];
    } else if (type === 'class') {
        elements = Array.from(document.getElementsByClassName(selector));
    } else {
        console.warn('Unknown selector type for click:', type);
        return;
    }
    
    if (elements.length === 0) {
        console.warn('No elements found for click selector:', `${type}:${selector}`);
        return;
    }
    
    try {
        // Click all matching elements
        for (const element of elements) {
            const clickEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window
            });
            
            element.dispatchEvent(clickEvent);
        }
        
        console.log(`Programmatic click performed on ${elements.length} elements with selector:`, `${type}:${selector}`);
    } catch (error) {
        console.error('Error performing click on elements:', `${type}:${selector}`, error);
    }
}

// Listen for messages from background and popup
chrome.runtime.onMessage.addListener(function(message, sender, sendResponse) {
    console.log('Content script received message:', message);
    
    switch (message.action) {
        case 'addListener':
            if (message.type && message.selector) {
                addListener(message.type, message.selector);
            }
            break;
            
        case 'removeListener':
            if (message.type && message.selector) {
                removeListener(message.type, message.selector);
            }
            break;
            
        case 'performClick':
            if (message.type && message.selector) {
                performClick(message.type, message.selector);
            }
            break;
            
        case 'resetAll':
            resetAllListeners();
            break;
            
        case 'getStoredData':
            sendResponse({ received: true });
            break;
            
        default:
            console.warn('Unknown message action in content script:', message.action);
    }
});

// Reset all listeners
function resetAllListeners() {
    console.log('Resetting all listeners in content script');
    
    // Remove all active listeners
    for (const [key, listenerInfo] of activeListeners) {
        for (const element of listenerInfo.elements) {
            element.removeEventListener('click', listenerInfo.handler);
        }
    }
    
    // Clear the active listeners map
    activeListeners.clear();
    
    console.log('All listeners removed from content script');
}

// Handle dynamic content changes
const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        if (mutation.type === 'childList') {
            // Check if any new elements match our listener IDs
            mutation.addedNodes.forEach(function(node) {
                if (node.nodeType === Node.ELEMENT_NODE) {
                    // Re-initialize listeners for newly added elements
                    setTimeout(() => {
                        chrome.runtime.sendMessage({ action: 'getStoredData' })
                            .then(response => {
                                const { inputSelectors } = response;
                                for (const selectorObj of inputSelectors) {
                                    const key = `${selectorObj.type}:${selectorObj.selector}`;
                                    if (!activeListeners.has(key)) {
                                        addListener(selectorObj.type, selectorObj.selector);
                                    }
                                }
                            })
                            .catch(() => {
                                // Ignore errors
                            });
                    }, 100);
                }
            });
        }
    });
});

// Start observing DOM changes
observer.observe(document.body, {
    childList: true,
    subtree: true
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize);
} else {
    initialize();
}

// Also initialize after a short delay to catch dynamically loaded content
setTimeout(initialize, 1000);
