# Client Count Footer Fix

## Problem
The footer's "0 clients connected" text was static and never updated to reflect the actual ESP32 connection status, even when the ESP32 was online and transmitting data.

## Root Cause
The `#client-count` element in the footer was not being updated by any function in the codebase. While the `updateConnectionStatus()` method in `script.js` was correctly updating the ESP32 status indicator in the System Status card, it did not update the client counter in the footer.

## Solution Applied
Modified the `updateConnectionStatus()` function in both:
- `DASHBOARD/script.js` (line 2037)
- `script.js` (root folder, line 1807)

### Changes Made
Added client count update logic to the `updateConnectionStatus()` method:

```javascript
// Update client count in footer based on ESP32 connection status
const clientCount = Utils.safeQuerySelector('#client-count');
if (clientCount) {
    const connectedClients = status === 'connected' ? 1 : 0;
    clientCount.textContent = `${connectedClients} client${connectedClients !== 1 ? 's' : ''} connected`;
}
```

## Behavior
- **ESP32 Online**: Footer displays "1 client connected"
- **ESP32 Offline**: Footer displays "0 clients connected"
- **Timeout/Disconnected**: Footer displays "0 clients connected"

## Logic Flow
1. When telemetry data is received → `updateConnectionStatus('connected')` is called
2. Function updates ESP32 status card to "Online"
3. Function now also updates footer client count to "1 client connected"
4. When connection is lost/timeout → `updateConnectionStatus('timeout')` or `updateConnectionStatus('disconnected')`
5. ESP32 status card shows "Offline"
6. Footer client count shows "0 clients connected"

## Integration Points
The `updateConnectionStatus()` function is called from multiple locations:
- `handleTelemetryData()` - when new telemetry arrives
- `updateUI()` - during timeout detection
- Connection Manager events

## Testing
To verify the fix:
1. Start the server: `node server_fixed.js`
2. Power on ESP32 with MQTT connection
3. Open dashboard in browser
4. Check System Status card shows "Online"
5. **Verify footer shows "1 client connected"**
6. Disconnect ESP32 or wait for timeout
7. **Verify footer changes to "0 clients connected"**

## Files Modified
- `DASHBOARD/script.js` - Added client count update in `updateConnectionStatus()` method
- `script.js` (root) - Same fix applied for consistency

## Notes
- No other systems, layouts, or functions were modified
- Uses existing `Utils.safeQuerySelector()` for safe DOM access
- Follows existing code patterns and naming conventions
- Grammatically correct: "1 client" vs "0/2+ clients"
- Updates synchronously with ESP32 status indicator
