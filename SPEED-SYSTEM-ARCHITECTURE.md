# Speed Calculation System - Conflict-Free Architecture

## 🎯 Arsitektur Baru (Clean & No Overlap)

### **Prinsip Desain**
1. **Single Source of Truth**: Hanya satu fungsi yang update speed display per event
2. **Freshness Check**: GPS speed hanya digunakan jika < 2 detik (untuk hindari stale data)
3. **Automatic Fallback**: Haversine hanya dihitung jika GPS speed tidak tersedia/stale
4. **No Race Condition**: Timestamp-based priority system

---

## 📊 Data Flow (Updated)

```
┌─────────────────────────────────────────────────────────────┐
│                    ESP32 (sodiq.ino)                        │
│                                                             │
│  GPS Module (UBLOX)                                        │
│    ├─> Position: lat, lng → Topic: awikwokgps             │
│    └─> Speed: speed_2d → Topic: awikwokkecepatan          │
│                           (mm/s converted to km/h)          │
└─────────────────────────────────────────────────────────────┘
                          ↓ MQTT (HiveMQ)
┌─────────────────────────────────────────────────────────────┐
│              Frontend (tracking-mqtt.js)                    │
│                                                             │
│  Topic: awikwokkecepatan                                   │
│  ├─> handleSpeedData(speed)                                │
│  │    ├─> Store: window.lastReceivedGPSSpeed = speed      │
│  │    ├─> Store: window.lastGPSSpeedTime = now            │
│  │    ├─> Update display: "15.8 km/h (GPS-Module)"        │
│  │    └─> Update telemetryDataManager                      │
│  │                                                          │
│  Topic: awikwokgps                                         │
│  └─> handleGPSData(lat, lng)                               │
│       ├─> Calculate Haversine distance (for tracking)      │
│       ├─> Check GPS speed freshness:                       │
│       │   ├─ Fresh (< 2s)? Use GPS speed ✅                │
│       │   └─ Stale/Missing? Calculate Haversine ⚠️         │
│       ├─> Update position on map                           │
│       └─> Update tracking path                             │
└─────────────────────────────────────────────────────────────┘
```

---

## 🔄 Scenarios & Behavior

### **Scenario 1: Normal Operation (GPS Speed Available)**
```
Time    Event                        Action                         Display
────────────────────────────────────────────────────────────────────────────
0ms     GPS Speed arrives            handleSpeedData(18.5)          
        awikwokkecepatan=18.5        └─> Store GPS speed + timestamp
                                     └─> Display: 18.5 km/h ✅
                                     
50ms    GPS Position arrives         handleGPSData(lat, lng)
        awikwokgps={...}             ├─> Check: GPS speed age = 50ms
                                     ├─> Fresh! Use GPS speed: 18.5
                                     └─> Display: 18.5 km/h ✅
                                     (Haversine NOT calculated for speed)
```
**Result**: GPS module speed digunakan, Haversine HANYA untuk distance tracking ✅

---

### **Scenario 2: GPS Speed Delayed/Missing**
```
Time    Event                        Action                         Display
────────────────────────────────────────────────────────────────────────────
0ms     GPS Position arrives         handleGPSData(lat, lng)
        awikwokgps={...}             ├─> Check: No GPS speed yet
                                     ├─> Fallback: Calculate Haversine
                                     └─> Display: 16.2 km/h ⚠️
                                     (Source: Haversine-Fallback)

2500ms  GPS Speed arrives            handleSpeedData(18.5)
        awikwokkecepatan=18.5        └─> Store GPS speed + timestamp
                                     └─> Display: 18.5 km/h ✅

3500ms  GPS Position arrives         handleGPSData(lat, lng)
        awikwokgps={...}             ├─> Check: GPS speed age = 1000ms
                                     ├─> Fresh! Use GPS speed: 18.5
                                     └─> Display: 18.5 km/h ✅
```
**Result**: System automatically switches from Haversine to GPS speed ✅

---

### **Scenario 3: GPS Speed Timeout (Stale Data)**
```
Time    Event                        Action                         Display
────────────────────────────────────────────────────────────────────────────
0ms     GPS Speed arrives            handleSpeedData(18.5)
        awikwokkecepatan=18.5        └─> Store GPS speed + timestamp
                                     
2100ms  GPS Position arrives         handleGPSData(lat, lng)
        awikwokgps={...}             ├─> Check: GPS speed age = 2100ms
                                     ├─> STALE! (> 2s timeout)
                                     ├─> Fallback: Calculate Haversine
                                     └─> Display: 17.3 km/h ⚠️
```
**Result**: Prevents using old/stale GPS speed, fallback ke Haversine ✅

---

## 🛡️ Conflict Prevention Mechanisms

### **1. Freshness Timeout (2 seconds)**
```javascript
const timeSinceLastGPSSpeed = currentTime - window.lastGPSSpeedTime;

if (timeSinceLastGPSSpeed < 2000) {
    // Use GPS speed (fresh)
} else {
    // GPS speed too old, calculate Haversine
}
```
**Why 2s?** ESP32 publishes @ 1Hz, 2s allows 1 missed packet tolerance

---

### **2. No Duplicate Speed Statistics**
```javascript
// ✅ ONLY handleSpeedData updates speed statistics
function handleSpeedData(speed) {
    speedStats.sum += speed;  // Count GPS speed only
    speedStats.count++;
}

// ✅ handleGPSData does NOT update speed stats
function handleGPSData(lat, lng) {
    // Calculate Haversine for display fallback
    // BUT statistics are GPS-only for accuracy
}
```

---

### **3. Clear Logging for Debugging**
```javascript
// GPS Speed received
📡 [GPS-SPEED] Received from ESP32: 18.5 km/h (timestamp: 1234567890)

// GPS Position with fresh GPS speed
✅ [SPEED-SOURCE] Using fresh GPS module speed: 18.5 km/h (age: 50ms)

// GPS Position with stale speed (fallback)
⚠️ [SPEED-SOURCE] GPS speed stale, using Haversine: 17.2 km/h

// Display update
🚀 [TELEMETRY] Speed display updated: 18.5 km/h (source: GPS-Module)
```

---

## 🧪 Testing Checklist

### **Test 1: Normal Flight (GPS Speed Working)**
- [ ] Start ESP32, verify GPS fix
- [ ] Console shows: `📡 [GPS-SPEED] Received...`
- [ ] Speed card updates smoothly
- [ ] Tooltip shows: "Speed source: GPS-Module"

### **Test 2: GPS Speed Disabled (Firmware Lama)**
- [ ] Comment out speed publish di ESP32
- [ ] Re-upload firmware
- [ ] Console shows: `⚠️ [SPEED-SOURCE] GPS speed unavailable, using Haversine`
- [ ] Speed card still updates (Haversine fallback)
- [ ] Tooltip shows: "Speed source: Haversine-Fallback"

### **Test 3: Intermittent GPS Speed**
- [ ] Simulate packet loss (disconnect GPS briefly)
- [ ] Verify automatic fallback to Haversine
- [ ] Verify automatic recovery to GPS speed
- [ ] No stuck values or race conditions

---

## 📝 Key Improvements vs Previous Version

| Aspect | Previous (Buggy) | Current (Fixed) ✅ |
|--------|------------------|-------------------|
| **Conflict** | Both handlers update speed | Only one handler per event |
| **Stale Data** | Old GPS speed used forever | 2s timeout, auto-fallback |
| **Statistics** | Counted Haversine (inaccurate) | GPS speed only (accurate) |
| **Debugging** | Hard to trace source | Clear source labels |
| **Race Condition** | Possible double-update | Timestamp-based priority |

---

## ⚠️ Important Notes

1. **Haversine is NOT deleted** - masih digunakan untuk:
   - Distance tracking (`totalDistance`)
   - Speed fallback jika GPS speed tidak ada
   - Backward compatibility

2. **Priority System**:
   - Priority 1: GPS module speed (< 2s old)
   - Priority 2: Haversine calculation
   - Priority 3: Last known speed

3. **No Overlap**:
   - `handleSpeedData()` → Display update + Statistics
   - `handleGPSData()` → Position + Conditional speed (fallback only)

---

## 🚀 Deployment Notes

### **ESP32 Firmware Update Required**
```cpp
// File: sodiq.ino
// Added in GPS publish section:
float speed_kmh = (gps.state.speed_2d * 0.0036);
client.publish("awikwokkecepatan", String(speed_kmh, 2).c_str(), true);
```

### **Server Changes** (Already Applied)
- `server_fixed.js`: Added `case 'speed'` handler
- `mqtt-client.js`: Already has speed topic parser

### **Frontend Changes** (Already Applied)
- `tracking-mqtt.js`: Freshness check + dual-source logic
- `script.js`: telemetryDataManager exposed globally

---

## 📞 Troubleshooting

**Problem**: Speed stuck at 0.0 km/h
**Check**:
1. Console shows `📡 [GPS-SPEED]` messages? → ESP32 publishing
2. Console shows `⚠️ [SPEED-SOURCE]` fallback? → GPS speed not arriving
3. Verify ESP32 Serial Monitor shows speed publish

**Problem**: Speed jumps randomly
**Check**:
1. If tooltip shows "Haversine-Fallback" → GPS speed not working, expected behavior
2. If tooltip shows "GPS-Module" → GPS module issue, check satellites

**Problem**: Speed always shows Haversine
**Check**:
1. ESP32 firmware includes speed publish code?
2. MQTT topic `awikwokkecepatan` subscribed in frontend?
3. Network connectivity between ESP32 and broker?
