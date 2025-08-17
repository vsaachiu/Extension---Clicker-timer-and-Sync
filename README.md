# Clicker Timer and Sync Chrome Extension

A Chrome Extension that provides a user-friendly interface to manage event listeners and click emulation across browser tabs with real-time timer logging functionality.

## Features

- **Event Listeners**: Add click listeners to specific elements by ID across web pages
- **Click Emulation**: Programmatically trigger clicks on specified elements in other tabs
- **Real-time Timer**: Records elapsed time between clicks with millisecond precision
- **Timer Logging**: Maintains a persistent log of all recorded timer values
- **Cross-tab Synchronization**: Coordinates actions across multiple browser tabs
- **Persistent Storage**: Saves configuration and logs across browser sessions

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable "Developer mode" in the top right corner
3. Click "Load unpacked" and select the extension directory
4. The extension icon should appear in your browser toolbar

## Usage

### Setting up Event Listeners

1. Click the extension icon to open the popup
2. In the "Event Listeners" section:
   - Enter an element ID in the input field
   - Click "Add" to start listening for clicks on that element
   - The element ID will appear in the list below
   - Use "Delete" to remove listeners

### Setting up Click Emulation

1. In the "Click Emulation" section:
   - Enter an element ID that should be clicked automatically
   - Click "Add" to add it to the clicker list
   - Use "Delete" to remove clickers

### Timer Functionality

- The timer starts when the first monitored element is clicked
- Subsequent clicks on monitored elements will:
  1. Log the elapsed time since the previous click
  2. Reset the timer to start counting again
- The timer display shows real-time elapsed time in `HH:MM:SS.mmm` format
- All logged times are saved and displayed in the Timer Log section

### How It Works

1. **First Click**: When you click on any element with an ID in your "Event Listeners" list, the timer starts
2. **Cross-tab Clicking**: The extension automatically triggers clicks on all elements in your "Click Emulation" list across all open tabs
3. **Subsequent Clicks**: Each additional click on monitored elements logs the elapsed time and resets the timer
4. **Real-time Updates**: The timer display updates in real-time showing current elapsed time

## File Structure

```
├── manifest.json          # Extension configuration and permissions
├── popup.html             # User interface HTML
├── popup.js               # UI logic and storage management
├── background.js          # Service worker for message relay and timer management
├── content.js            # Injected script for DOM interaction
└── README.md             # This file
```

## Technical Details

### Permissions Required
- `tabs`: To query and send messages across browser tabs
- `storage`: To persist configuration and timer logs
- `activeTab`: To inject content scripts

### Communication Flow
1. Content scripts detect clicks on monitored elements
2. Messages are sent to the background script
3. Background script manages timer state and relays messages
4. Other tabs receive click commands and execute them
5. Popup receives timer updates for real-time display

### Storage
- Uses `chrome.storage.local` for persistence
- Stores: input IDs, output IDs, and timer log entries
- Data persists across browser sessions

## Troubleshooting

### Elements Not Found
- Ensure the element IDs exist on the target pages
- Check browser console for warnings about missing elements
- Some pages may load content dynamically - the extension includes DOM observation to handle this

### Cross-tab Communication Issues
- Ensure the extension has permissions for all target tabs
- Some special pages (chrome://, moz-extension://) cannot be accessed
- Check that content scripts are properly injected

### Timer Not Working
- The timer requires at least one click to start
- Check that event listeners are properly configured
- Verify that the background script is running (visible in chrome://extensions/)

## Development

To modify or debug the extension:

1. Make changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon for the extension
4. Test the changes

For debugging:
- Use browser developer tools to inspect popup.html
- Check the background script logs in the extension's service worker view
- Monitor content script activity in the page's console

## Browser Compatibility

- Designed for Chrome extensions with Manifest V3
- Compatible with Chrome 88+ and other Chromium-based browsers
- Uses modern JavaScript features (async/await, arrow functions)

## License

This extension is provided as-is for educational and development purposes.
