# Ground Position Lock/Unlock Feature

## Overview
Fitur Lock/Unlock Ground Position memungkinkan pengguna untuk mengunci posisi ground station pada koordinat GPS tertentu atau membiarkannya mengikuti GPS real-time dari UAV.

## Fitur Utama

### 1. **Dynamic Ground Position**
- **Unlocked (Default)**: Ground position mengikuti GPS real-time dari UAV
- **Locked**: Ground position di-freeze pada koordinat GPS saat tombol lock diklik

### 2. **Flight Path Integration**
- Flight path (garis kuning) **SELALU** terhubung dari ground position ke UAV
- Saat locked: path dimulai dari ground position yang ter-freeze
- Saat unlocked: path dimulai dari ground position yang bergerak mengikuti GPS

### 3. **Visual Indicators**
- Icon unlock (🔓) = Ground position mengikuti GPS real-time
- Icon lock (🔒) = Ground position di-freeze pada posisi terakhir
- Tombol lock memiliki visual feedback dengan warna gold dan pulse animation saat aktif

## Cara Penggunaan

### Lock Ground Position
1. Klik tombol Lock (icon unlock) di map controls
2. Ground position akan freeze pada koordinat GPS terbaru
3. Icon berubah menjadi lock dan tombol menjadi gold
4. Flight path akan dimulai dari posisi yang ter-lock

### Unlock Ground Position
1. Klik tombol Lock lagi (icon lock) saat dalam status locked
2. Ground position kembali mengikuti GPS real-time
3. Icon berubah menjadi unlock dan tombol kembali normal
4. Flight path akan mengikuti ground position yang bergerak

## Technical Implementation

### Files Modified
1. **script.js** - FlightMap class
   - Added state management: `isGroundPositionLocked`, `groundPositionCoords`, `latestGPSCoords`
   - New methods: `toggleGroundPositionLock()`, `updateGroundPositionMarker()`, `resetFlightPathFromGround()`, `updateGPSCoordinates()`
   - Modified `updateFlightPath()` to always start from ground position
   - Modified `updateUAVPosition()` to integrate GPS tracking

2. **index.html**
   - Added lock/unlock button in map controls section
   - Button placed below layer switcher button

3. **style.css**
   - Added CSS for lock button states (.locked class)
   - Visual feedback with gold color and pulse animation
   - Hover states for locked/unlocked modes

### Code Structure
```javascript
// State tracking
this.isGroundPositionLocked = false;  // Lock status
this.groundPositionCoords = null;      // Locked coordinates
this.latestGPSCoords = null;           // Always track latest GPS

// Lock/Unlock logic
toggleGroundPositionLock() {
  // Toggle between locked and unlocked states
  // Update marker position accordingly
  // Reset flight path from ground position
}

// Flight path always starts from ground position
updateFlightPath() {
  const groundPos = this.isGroundPositionLocked 
    ? this.groundPositionCoords 
    : this.latestGPSCoords;
  // Build path: ground -> UAV
}
```

## Benefits

1. **Flexible Monitoring**: User can choose between static or dynamic ground position
2. **Clear Flight Path**: Always shows connection from ground to UAV
3. **Visual Feedback**: Clear indication of lock status
4. **No Breaking Changes**: All existing features remain intact
5. **Backward Compatible**: Works seamlessly with existing telemetry system

## Default Behavior

- Ground position starts **UNLOCKED** (following GPS real-time)
- If no GPS data available yet, uses default coordinates (Sumatera Barat)
- Once GPS data received, ground position updates automatically (when unlocked)
- Lock can be activated anytime to freeze current GPS position

## Notifications

- **Lock**: "Ground position locked at current GPS location"
- **Unlock**: "Ground position unlocked - following GPS"
- **Warning**: "Ground position locked at default location (no GPS data)" - when locking without GPS data

## Integration Notes

- Fully integrated with existing telemetry system
- Works with MQTT GPS updates
- Compatible with all map layers (Streets, Satellite, Terrain)
- No changes to server-side code required
- Preserves all existing map functionality

---

**Version**: 1.0.0  
**Date**: October 11, 2025  
**Author**: KRTI Team  
**Status**: Production Ready
