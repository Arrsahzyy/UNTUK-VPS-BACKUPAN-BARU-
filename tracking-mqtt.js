/**
 * Tracking MQTT Integration - Sesuai Source Code
 * Mengintegrasikan peta tracking dengan MQTT client
 * 
 * @author KRTI Team  
 * @version 1.0.0
 */

// =============================================================================
// GLOBAL VARIABLES - Sesuai dengan source code
// =============================================================================
let map = null;
let marker = null;
let polyline = null;
let geofence = null;
let drawing = false;
let geofencePoints = [];
let insideGeofence = true;

// --- Tracking variables ---
let tracking = false;
let trackPoints = [];
let historyMarkers = [];
let lastPointTime = null;
let totalDistance = 0;
let totalTime = 0;
let copyCoordMode = false;
let lastCurrent = null;
let lastVoltage = null;
let lastPower = null;
let lastRelayStatus = null;

// --- Geofencing variables ---
let autoFollow = true;

// --- Speed & Statistics ---
let speedStats = {
  avg: 0,
  max: 0,
  min: Infinity,
  sum: 0,
  count: 0
};

let currentStats = { sum: 0, count: 0, max: 0, min: Infinity };
let voltageStats = { sum: 0, count: 0, max: 0, min: Infinity };
let powerStats = { sum: 0, count: 0, max: 0, min: Infinity };

// MQTT Configuration - Sesuai dengan source code
const MQTT_CONFIG = {
    broker: "wss://broker.hivemq.com:8884/mqtt",
    topics: {
        gps: "awikwokgps",
        speed: "awikwokkecepatan",
        voltage: "awikwoktegangan", 
        current: "awikwokarus",
        power: "awikwokdaya",
        relay: "awikwokrelay",
        emergency: "awikwokemergency"
    }
};

let mqttClient = null;

// =============================================================================
// INITIALIZATION
// =============================================================================
function initializeTrackingSystem() {
    console.log('🚁 [TRACKING-MQTT] Initializing UAV Tracking System...');
    
    // Initialize GPS position tracking variables
    window.lastGPSPosition = null;
    window.lastGPSTime = null;
    window.lastDisplayedSpeed = 0;
    window.lastDisplayedLat = null;
    window.lastDisplayedLon = null;
    
    // ✅ FIX: Initialize speed tracking variables
    window.lastReceivedGPSSpeed = undefined; // GPS module speed
    window.lastGPSSpeedTime = 0; // Timestamp of last GPS speed
    window.lastCalculatedSpeed = 0; // Fallback speed value
    window.lastSpeedSource = 'Initializing'; // Track source for debugging
    
    console.log('✅ [INIT] Speed tracking variables initialized');
    
    // Initialize map connection (to existing FlightMap)
    initializeMap();
    
    // Setup event listeners
    setupEventListeners();
    
    // Initialize MQTT connection - connect immediately for position updates
    initializeMQTT();
    
    // Setup keyboard shortcuts
    setupKeyboardShortcuts();
    
    // Ensure auto-follow is enabled by default
    autoFollow = true;
    
    // Check if there's buffered GPS data to apply
    checkBufferedGPSData();
    
    console.log('✅ [TRACKING-MQTT] UAV Tracking System initialized successfully!');
    console.log('🚀 [TRACKING-MQTT] Speed calculation based on GPS position changes enabled');
    console.log('🗺️ [TRACKING-MQTT] Auto-follow enabled - aircraft position will be tracked on map');
}

// Function to check and apply buffered GPS data
function checkBufferedGPSData() {
    if (window.bufferedGPSData) {
        console.log('📦 [TRACKING-MQTT] Applying buffered GPS data:', window.bufferedGPSData);
        const { lat, lng } = window.bufferedGPSData;
        
        // Apply to FlightMap if available
        if (window.dashboard && window.dashboard.components && window.dashboard.components.flightMap) {
            window.dashboard.components.flightMap.updateUAVPosition(lat, lng);
            console.log('✅ [TRACKING-MQTT] Applied buffered GPS to FlightMap');
            
            // Clear buffer
            window.bufferedGPSData = null;
        }
    }
}

// =============================================================================
// MAP INITIALIZATION
// =============================================================================
function initializeMap() {
    // DON'T initialize new map - use existing FlightMap from script.js
    console.log('🗺️ [TRACKING-MQTT] Skipping map initialization - using existing FlightMap from script.js');
    
    // Wait for FlightMap to be available and get reference to it
    const checkFlightMap = setInterval(() => {
        if (window.dashboard && window.dashboard.components && window.dashboard.components.flightMap) {
            map = window.dashboard.components.flightMap.map;
            
            if (map) {
                // Initialize polyline for tracking path on existing map
                polyline = L.polyline([], { 
                    color: 'red', 
                    weight: 3,
                    opacity: 0.7
                }).addTo(map);
                
                console.log('✅ [TRACKING-MQTT] Connected to existing FlightMap successfully');
                clearInterval(checkFlightMap);
            }
        }
    }, 500); // Check every 500ms
    
    // Stop checking after 10 seconds
    setTimeout(() => {
        clearInterval(checkFlightMap);
        if (!map) {
            console.error('❌ [TRACKING-MQTT] Failed to connect to FlightMap after 10 seconds');
        }
    }, 10000);
}

// =============================================================================
// MQTT FUNCTIONS - Sesuai Source Code
// =============================================================================
function initializeMQTT() {
    console.log('📡 Initializing MQTT connection...');
    
    try {
        if (typeof mqtt === 'undefined') {
            console.error('❌ MQTT.js library not loaded!');
            return;
        }
        
        // Update status
        updateMQTTStatus('connecting');
        
        // Connect to MQTT broker
        connectMQTT();
        
    } catch (error) {
        console.error('❌ MQTT initialization error:', error);
        updateMQTTStatus('error');
    }
}

function connectMQTT() {
    if (mqttClient) {
        mqttClient.end(); // Pastikan koneksi sebelumnya ditutup
    }
    
    const clientId = 'WEBSITETD-track-' + Math.random().toString(16).substr(2, 8);
    console.log('🔗 Connecting to MQTT broker with client ID:', clientId);
    
    mqttClient = mqtt.connect(MQTT_CONFIG.broker, {
        clientId: clientId,
        keepalive: 60,
        connectTimeout: 30000,
        reconnectPeriod: 5000,
        clean: true
    });
    
    // MQTT Connection events
    mqttClient.on('connect', () => {
        console.log("✅ Connected to MQTT broker");
        updateMQTTStatus('connected');
        
        // Subscribe ke semua topik
        subscribeToAllTopics();
    });

    mqttClient.on('reconnect', () => {
        console.log("🔄 Reconnecting to MQTT...");
        updateMQTTStatus('reconnecting');
    });

    mqttClient.on('error', (err) => {
        console.error("❌ MQTT Error:", err);
        updateMQTTStatus('error');
    });

    mqttClient.on('close', () => {
        console.log("🔴 MQTT Disconnected");
        updateMQTTStatus('disconnected');
    });

    // Handle incoming messages
    mqttClient.on('message', (topic, message) => {
        handleMQTTMessage(topic, message.toString());
    });
}

function subscribeToAllTopics() {
    const topics = Object.values(MQTT_CONFIG.topics);
    
    topics.forEach(topic => {
        mqttClient.subscribe(topic, { qos: 1 }, (error) => {
            if (error) {
                console.error(`❌ Failed to subscribe to ${topic}:`, error);
            } else {
                console.log(`✅ Subscribed to topic: ${topic}`);
            }
        });
    });
}

// =============================================================================
// MQTT MESSAGE HANDLING - Sesuai Source Code
// =============================================================================
function handleMQTTMessage(topic, message) {
    try {
        console.log(`📨 Received: ${topic} -> ${message}`);
        
        // Handle GPS data - ALWAYS process GPS to update position regardless of tracking status
        if (topic === MQTT_CONFIG.topics.gps) {
            handleGPSData(message);
        }
        // Handle sensor data
        else if (topic === MQTT_CONFIG.topics.current) {
            handleCurrentData(parseFloat(message));
        }
        else if (topic === MQTT_CONFIG.topics.voltage) {
            handleVoltageData(parseFloat(message));
        }
        else if (topic === MQTT_CONFIG.topics.power) {
            handlePowerData(parseFloat(message));
        }
        else if (topic === MQTT_CONFIG.topics.relay) {
            handleRelayStatus(message.trim());
        }
        else if (topic === MQTT_CONFIG.topics.speed) {
            handleSpeedData(parseFloat(message));
        }
        
    } catch (error) {
        console.error('❌ Error handling MQTT message:', error);
    }
}

function handleGPSData(message) {
    try {
        const { lat, lng } = JSON.parse(message);
        const latlng = [lat, lng];
        const currentTime = Date.now();

        console.log(`🛩️ GPS Update: Lat=${lat}, Lng=${lng}`);

        let distance = 0;
        let speed = 0;
        let deltaTime = 0;
        let speedSource = 'none';

        // Calculate Haversine ONLY for tracking purposes (distance traveled)
        // Speed display will be handled separately by handleSpeedData()
        if (window.lastGPSPosition && window.lastGPSTime) {
            const lastCoords = [window.lastGPSPosition.lat, window.lastGPSPosition.lng];
            distance = haversineDistance(lastCoords, latlng);
            deltaTime = (currentTime - window.lastGPSTime) / 1000;
            
            console.log(`📐 [DISTANCE] Traveled: ${distance.toFixed(4)} km in ${deltaTime.toFixed(2)}s`);
        }

        // Store current position for next calculation
        window.lastGPSPosition = { lat, lng };
        window.lastGPSTime = currentTime;

        // Only update tracking metrics if tracking is active
        if (tracking && trackPoints.length > 0) {
            totalDistance += isNaN(distance) ? 0 : distance;
            totalTime += isNaN(deltaTime) ? 0 : deltaTime;
        } else if (!tracking) {
            // Reset metrics when tracking is not active
            totalDistance = 0;
            totalTime = 0;
        }

        lastPointTime = currentTime;
        
        // ✅ SPEED HANDLING: Check if GPS module speed is available
        // If GPS speed topic hasn't sent data in the last 2 seconds, calculate fallback
        const timeSinceLastGPSSpeed = window.lastGPSSpeedTime ? (currentTime - window.lastGPSSpeedTime) : Infinity;
        
        if (timeSinceLastGPSSpeed < 2000 && window.lastReceivedGPSSpeed !== undefined) {
            // GPS module speed is fresh - use it
            speed = window.lastReceivedGPSSpeed;
            speedSource = 'GPS-Module';
            console.log(`✅ [SPEED-SOURCE] Using fresh GPS module speed: ${speed.toFixed(2)} km/h (age: ${timeSinceLastGPSSpeed}ms)`);
        } else {
            // GPS speed is stale or missing - calculate Haversine fallback
            if (deltaTime >= 0.5 && deltaTime <= 30 && distance > 0.0001) {
                speed = (distance / deltaTime) * 3600; // Convert km/s to km/h
                
                // ✅ FIX: Validate speed is reasonable (prevent GPS noise spikes)
                if (speed < 0) {
                    console.warn(`⚠️ [HAVERSINE] Negative speed detected: ${speed.toFixed(2)} km/h, using 0`);
                    speed = 0;
                } else if (speed > 200) {
                    console.warn(`⚠️ [HAVERSINE] Unrealistic speed detected: ${speed.toFixed(2)} km/h, using previous`);
                    speed = window.lastCalculatedSpeed || 0;
                }
                
                speedSource = 'Haversine-Fallback';
                console.log(`⚠️ [SPEED-SOURCE] GPS speed unavailable/stale, using Haversine: ${speed.toFixed(2)} km/h`);
            } else {
                speed = window.lastCalculatedSpeed || 0;
                speedSource = 'Previous-Value';
                console.log(`⏰ [SPEED-SOURCE] Invalid calculation, using previous: ${speed.toFixed(2)} km/h`);
            }
        }
        
        // Store calculated speed for next iteration
        window.lastCalculatedSpeed = speed;
        window.lastSpeedSource = speedSource;
        
        // ✅ CRITICAL FIX: Update telemetry data manager with calculated speed
        // This ensures the speed card in telemetry display shows the correct value
        // IMPORTANT: Only update if this is more recent than last update
        if (window.telemetryDataManager) {
            const speedTelemetryData = {
                speed: speed,
                speed_source: speedSource, // Track where speed came from
                gps_latitude: lat,
                gps_longitude: lng,
                timestamp: currentTime
            };
            
            // ✅ FIX: Prevent race condition - only update if GPS position is fresher
            // This prevents handleSpeedData from being overwritten by stale GPS data
            const currentTelemetry = window.telemetryDataManager.getCurrentData();
            const lastTelemetryUpdate = currentTelemetry.timestamp || 0;
            
            if (currentTime >= lastTelemetryUpdate - 100) {
                // Allow update if within 100ms window (account for minor timing differences)
                window.telemetryDataManager.updateTelemetry(speedTelemetryData);
                console.log(`✅ [SPEED-FIX] Updated telemetryDataManager with speed: ${speed.toFixed(2)} km/h (source: ${speedSource})`);
            } else {
                console.log(`⏭️ [SPEED-FIX] Skipping update - telemetry data is fresher (${lastTelemetryUpdate - currentTime}ms newer)`);
            }
        } else {
            console.warn('⚠️ [SPEED-FIX] telemetryDataManager not available yet');
        }
        
        // Update telemetry display with calculated speed and GPS coordinates
        updateTelemetrySpeed(speed, speedSource);
        updateTelemetryGPS(lat, lng);
        
        // Update summary
        updateSummary(speed);

        // DON'T create new aircraft marker - FlightMap handles the main UAV marker
        // Just log GPS position for tracking purposes
        console.log('✈️ [TRACKING-MQTT] GPS position for tracking:', latlng);

        // Auto follow if enabled and map is available
        if (autoFollow && map) {
            map.panTo(latlng);
            console.log('🗺️ [TRACKING-MQTT] Map panned to aircraft position');
        }

        // Only add track points and update polyline if tracking is active
        if (tracking) {
            // Create marker info
            const timestamp = new Date(currentTime).toLocaleTimeString();
            const cumulativeDistance = (totalDistance || 0).toFixed(3);
            const elapsedTime = Math.round(totalTime || 0);

            const markerInfo = createMarkerInfoPopup({
                timestamp,
                elapsedTime,
                distance: distance.toFixed(3),
                speed: speed.toFixed(2),
                cumulativeDistance,
                current: lastCurrent,
                voltage: lastVoltage,
                power: lastPower
            });

            // Add tracking markers to map
            addMarkersToMap(latlng, markerInfo);

            // Store track point
            trackPoints.push({
                lat: latlng[0],
                lng: latlng[1],
                time: currentTime,
                info: markerInfo
            });

            // Update polyline with track path
            polyline.setLatLngs(trackPoints.map(p => [p.lat, p.lng]));

            // Check geofence if exists
            checkGeofence(latlng);
        }
        
    } catch (e) {
        console.error("❌ Invalid GPS message:", e);
    }
}

function handleCurrentData(current) {
    if (!isNaN(current)) {
        lastCurrent = current;

        // Update chart if available
        updateChart('currentChart', current);

        // Update statistics
        updateStatistics(currentStats, current);

        // Update summary
        updateSummary();
        
        console.log(`⚡ Current: ${current.toFixed(2)} A`);
    }
}

function handleVoltageData(voltage) {
    if (!isNaN(voltage)) {
        lastVoltage = voltage;

        // Update chart if available
        updateChart('voltageChart', voltage);

        // Update statistics
        updateStatistics(voltageStats, voltage);

        // Update summary
        updateSummary();
        
        console.log(`🔋 Voltage: ${voltage.toFixed(2)} V`);
    }
}

function handlePowerData(power) {
    if (!isNaN(power)) {
        lastPower = power;

        // Update chart if available  
        updateChart('powerChart', power);

        // Update statistics
        updateStatistics(powerStats, power);

        // Update summary
        updateSummary();
        
        console.log(`⚡ Power: ${power.toFixed(2)} W`);
    }
}

function normalizeRelayPayload(rawStatus) {
    if (rawStatus === undefined || rawStatus === null) {
        return { state: null, label: '--', raw: rawStatus };
    }

    const value = rawStatus.toString().trim();

    if (!value) {
        return { state: null, label: '--', raw: rawStatus };
    }

    const normalized = value.toUpperCase();

    if (["HIDUP", "ON", "1", "TRUE"].includes(normalized)) {
        return { state: true, label: 'Relay ON', raw: rawStatus };
    }

    if (["MATI", "OFF", "0", "FALSE"].includes(normalized)) {
        return { state: false, label: 'Relay OFF', raw: rawStatus };
    }

    return { state: null, label: value, raw: rawStatus };
}

function updateRelayIndicator(relayInfo) {
    const relayStatusEl = document.getElementById('relay-status-value');
    if (relayStatusEl) {
        relayStatusEl.textContent = relayInfo.label;
        relayStatusEl.classList.remove('online', 'offline');

        if (relayInfo.state === true) {
            relayStatusEl.classList.add('online');
        } else if (relayInfo.state === false) {
            relayStatusEl.classList.add('offline');
        }
    }

    const relayPulse = document.getElementById('relay-pulse');
    if (relayPulse) {
        if (relayInfo.state === true) {
            relayPulse.style.backgroundColor = 'var(--state-success)';
        } else if (relayInfo.state === false) {
            relayPulse.style.backgroundColor = 'var(--state-danger)';
        } else {
            relayPulse.style.backgroundColor = 'var(--text-muted)';
        }
    }
}

function handleRelayStatus(status) {
    const relayInfo = normalizeRelayPayload(status);
    updateRelayIndicator(relayInfo);
    lastRelayStatus = relayInfo.state;

    console.log(`🔌 Relay: ${relayInfo.label} (raw: ${status})`);
}

function handleSpeedData(speed) {
    if (!isNaN(speed) && speed >= 0) {
        const currentTime = Date.now();
        
        // ✅ Store GPS speed globally with timestamp - will be prioritized over Haversine calculation
        window.lastReceivedGPSSpeed = speed;
        window.lastGPSSpeedTime = currentTime; // Track freshness
        console.log(`📡 [GPS-SPEED] Received from ESP32 GPS module: ${speed.toFixed(2)} km/h (timestamp: ${currentTime})`);
        
        // Update speed statistics (only count GPS module speed, not Haversine)
        speedStats.sum += speed;
        speedStats.count++;
        speedStats.max = Math.max(speedStats.max, speed);
        speedStats.min = Math.min(speedStats.min, speed);

        // Update telemetry display with GPS speed data
        updateTelemetrySpeed(speed, 'GPS-Module');
        
        // Update telemetry data manager
        if (window.telemetryDataManager) {
            window.telemetryDataManager.updateTelemetry({
                speed: speed,
                speed_source: 'GPS-Module',
                timestamp: currentTime
            });
        }
        
        // Update summary
        updateSummary(speed);
    } else {
        console.warn(`⚠️ [GPS-SPEED] Invalid speed received: ${speed}`);
    }
}

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================
function updateChart(chartName, value) {
    const chart = window[chartName];
    if (chart && chart.updateSeries) {
        let chartData = [...(chart.w.config.series[0].data || [])];
        chartData.push([Date.now(), value]);
        
        const maxDataPoints = 100;
        if (chartData.length > maxDataPoints) {
            chartData = chartData.slice(-maxDataPoints);
        }
        
        chart.updateSeries([{ data: chartData }]);
    }
}

function updateStatistics(statsObject, value) {
    statsObject.sum += value;
    statsObject.count++;
    statsObject.max = Math.max(statsObject.max || 0, value);
    statsObject.min = Math.min(statsObject.min || Infinity, value);
}

function createMarkerInfoPopup(data) {
    return `
        <b>Waktu:</b> ${data.timestamp}<br>
        <b>Durasi dari titik awal:</b> ${data.elapsedTime} detik<br>
        <b>Jarak dari titik sebelumnya:</b> ${data.distance} km<br>
        <b>Kecepatan:</b> ${data.speed} km/h<br>
        <b>Jarak dari titik pertama:</b> ${data.cumulativeDistance} km<br>
        <b>Arus:</b> ${data.current !== null ? data.current.toFixed(2) + " A" : "-"}<br>
        <b>Arus avg:</b> ${currentStats.count > 0 ? (currentStats.sum / currentStats.count).toFixed(2) : "-"} A<br>
        <b>Arus min:</b> ${currentStats.min !== Infinity ? currentStats.min.toFixed(2) : "-"} A<br>
        <b>Arus max:</b> ${currentStats.max !== -Infinity ? currentStats.max.toFixed(2) : "-"} A<br>
        <b>Tegangan:</b> ${data.voltage !== null ? data.voltage.toFixed(2) + " V" : "-"}<br>
        <b>Tegangan avg:</b> ${voltageStats.count > 0 ? (voltageStats.sum / voltageStats.count).toFixed(2) : "-"} V<br>
        <b>Tegangan min:</b> ${voltageStats.min !== Infinity ? voltageStats.min.toFixed(2) : "-"} V<br>
        <b>Tegangan max:</b> ${voltageStats.max !== -Infinity ? voltageStats.max.toFixed(2) : "-"} V<br>
        <b>Daya:</b> ${data.power !== null ? data.power.toFixed(2) + " W" : "-"}<br>
        <b>Daya avg:</b> ${powerStats.count > 0 ? (powerStats.sum / powerStats.count).toFixed(2) : "-"} W<br>
        <b>Daya min:</b> ${powerStats.min !== Infinity ? powerStats.min.toFixed(2) : "-"} W<br>
        <b>Daya max:</b> ${powerStats.max !== -Infinity ? powerStats.max.toFixed(2) : "-"} W
    `;
}

function addMarkersToMap(latlng, markerInfo) {
    if (trackPoints.length === 0) {
        // First point - start marker
        const startMarker = L.marker(latlng, {
            icon: L.icon({
                iconUrl: 'https://cdn-icons-png.flaticon.com/512/64/64113.png',
                iconSize: [25, 25]
            })
        }).addTo(map).bindPopup(markerInfo);
        historyMarkers.push(startMarker);
    } else {
        // Regular point - circle marker
        const m = L.circleMarker(latlng, {
            radius: 5,
            color: 'blue', 
            fillColor: '#30f',
            fillOpacity: 0.8
        }).addTo(map).bindPopup(markerInfo);
        historyMarkers.push(m);
    }
}

function haversineDistance(coord1, coord2) {
    const R = 6371; // Earth radius in km
    const [lat1, lon1] = coord1;
    const [lat2, lon2] = coord2;

    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);

    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
              Math.sin(dLon/2) * Math.sin(dLon/2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function toRad(deg) {
    return deg * Math.PI / 180;
}

// =============================================================================
// TELEMETRY CARD UPDATE FUNCTIONS
// =============================================================================
function updateTelemetrySpeed(speed, source = 'Unknown') {
    const speedElement = document.getElementById('telemetry-speed');
    const speedTrendElement = document.getElementById('speed-trend');
    
    if (speedElement) {
        // Format speed with proper decimals
        const formattedSpeed = isNaN(speed) || speed < 0.1 ? '0.0' : speed.toFixed(1);
        speedElement.textContent = `${formattedSpeed} km/h`;
        
        // Add tooltip to show speed source
        speedElement.title = `Speed source: ${source}`;
        
        // ✅ FIX: Add visual indicator for fallback mode (less reliable)
        speedElement.classList.remove('speed-low', 'speed-medium', 'speed-high', 'speed-fallback');
        
        // Warn user if using Haversine fallback (less accurate)
        if (source === 'Haversine-Fallback' || source === 'Previous-Value') {
            speedElement.classList.add('speed-fallback');
            speedElement.title = `⚠️ ${source} (GPS speed unavailable - reduced accuracy)`;
        }
        
        // Add visual feedback for speed ranges
        if (speed > 50) {
            speedElement.classList.add('speed-high');
        } else if (speed > 10) {
            speedElement.classList.add('speed-medium');
        } else {
            speedElement.classList.add('speed-low');
        }
        
        // Add pulsing effect for high speeds
        if (speed > 50) {
            speedElement.style.animation = 'speedPulse 2s infinite';
        } else {
            speedElement.style.animation = '';
        }
        
        console.log(`🚀 [TELEMETRY] Speed display updated: ${formattedSpeed} km/h (source: ${source})`);
    }
    
    // Update speed trend indicator
    if (speedTrendElement && window.lastDisplayedSpeed !== undefined) {
        const trendIcon = speedTrendElement.querySelector('i');
        if (trendIcon) {
            speedTrendElement.classList.remove('trend-up', 'trend-down', 'trend-stable');
            
            const speedDiff = speed - window.lastDisplayedSpeed;
            if (speedDiff > 1.0) {
                trendIcon.className = 'fas fa-arrow-up';
                speedTrendElement.classList.add('trend-up');
                speedTrendElement.title = `Speed increased by ${speedDiff.toFixed(1)} km/h`;
            } else if (speedDiff < -1.0) {
                trendIcon.className = 'fas fa-arrow-down';
                speedTrendElement.classList.add('trend-down');
                speedTrendElement.title = `Speed decreased by ${Math.abs(speedDiff).toFixed(1)} km/h`;
            } else {
                trendIcon.className = 'fas fa-minus';
                speedTrendElement.classList.add('trend-stable');
                speedTrendElement.title = 'Speed stable';
            }
        }
    }
    
    window.lastDisplayedSpeed = speed;
}

function updateTelemetryGPS(latitude, longitude) {
    const latElement = document.getElementById('latitude');
    const lonElement = document.getElementById('longitude');
    const latTrendElement = document.getElementById('lat-trend');
    const lonTrendElement = document.getElementById('lon-trend');
    
    if (latElement) {
        const formattedLat = latitude.toFixed(6);
        latElement.textContent = `${formattedLat}°`;
        console.log(`🌍 [TELEMETRY] Latitude updated: ${formattedLat}°`);
        
        // Update latitude trend
        if (latTrendElement && window.lastDisplayedLat !== undefined) {
            const trendIcon = latTrendElement.querySelector('i');
            if (trendIcon) {
                latTrendElement.classList.remove('trend-up', 'trend-down', 'trend-stable');
                
                if (latitude > window.lastDisplayedLat + 0.00001) {
                    trendIcon.className = 'fas fa-arrow-up';
                    latTrendElement.classList.add('trend-up');
                } else if (latitude < window.lastDisplayedLat - 0.00001) {
                    trendIcon.className = 'fas fa-arrow-down';
                    latTrendElement.classList.add('trend-down');
                } else {
                    trendIcon.className = 'fas fa-minus';
                    latTrendElement.classList.add('trend-stable');
                }
            }
        }
        window.lastDisplayedLat = latitude;
    }
    
    if (lonElement) {
        const formattedLon = longitude.toFixed(6);
        lonElement.textContent = `${formattedLon}°`;
        console.log(`🌍 [TELEMETRY] Longitude updated: ${formattedLon}°`);
        
        // Update longitude trend
        if (lonTrendElement && window.lastDisplayedLon !== undefined) {
            const trendIcon = lonTrendElement.querySelector('i');
            if (trendIcon) {
                lonTrendElement.classList.remove('trend-up', 'trend-down', 'trend-stable');
                
                if (longitude > window.lastDisplayedLon + 0.00001) {
                    trendIcon.className = 'fas fa-arrow-up';
                    lonTrendElement.classList.add('trend-up');
                } else if (longitude < window.lastDisplayedLon - 0.00001) {
                    trendIcon.className = 'fas fa-arrow-down';
                    lonTrendElement.classList.add('trend-down');
                } else {
                    trendIcon.className = 'fas fa-minus';
                    lonTrendElement.classList.add('trend-stable');
                }
            }
        }
        window.lastDisplayedLon = longitude;
    }
}

// =============================================================================
// UI UPDATE FUNCTIONS
// =============================================================================
function updateSummary(currentSpeed = 0) {
    // Update time and duration
    const timeEl = document.getElementById("sumTime");
    if (timeEl) timeEl.innerText = new Date().toLocaleTimeString();
    
    const durationEl = document.getElementById("sumDuration");
    if (durationEl) durationEl.innerText = `${Math.round(totalTime)} detik`;
    
    const distanceEl = document.getElementById("sumDistance");
    if (distanceEl) distanceEl.innerText = `${totalDistance.toFixed(3)} km`;

    // Update speed statistics
    const avgSpeed = speedStats.count > 0 ? (speedStats.sum / speedStats.count) : 0;
    const maxSpeed = speedStats.max > 0 ? speedStats.max : 0;
    const minSpeed = speedStats.min !== Infinity ? speedStats.min : 0;

    const speedEl = document.getElementById("sumSpeed");
    if (speedEl) speedEl.innerText = `${currentSpeed.toFixed(2)} km/h`;
    
    const avgSpeedEl = document.getElementById("sumAvgSpeed");
    if (avgSpeedEl) avgSpeedEl.innerText = `${avgSpeed.toFixed(2)} km/h`;
    
    const maxSpeedEl = document.getElementById("sumMaxSpeed");
    if (maxSpeedEl) maxSpeedEl.innerText = `${maxSpeed.toFixed(2)} km/h`;
    
    const minSpeedEl = document.getElementById("sumMinSpeed");
    if (minSpeedEl) minSpeedEl.innerText = `${minSpeed.toFixed(2)} km/h`;

    // Update electrical data
    updateElectricalSummary();
}

function updateElectricalSummary() {
    // Current
    const avgCurrent = currentStats.count > 0 ? (currentStats.sum / currentStats.count).toFixed(2) : "0";
    
    const currentEl = document.getElementById("arus");
    if (currentEl) currentEl.innerText = lastCurrent !== null ? lastCurrent.toFixed(2) : "0";
    
    const currentAvgEl = document.getElementById("arusAvg");
    if (currentAvgEl) currentAvgEl.innerText = avgCurrent;
    
    const currentMinEl = document.getElementById("arusMin");
    if (currentMinEl) currentMinEl.innerText = currentStats.min !== Infinity ? currentStats.min.toFixed(2) : "0";
    
    const currentMaxEl = document.getElementById("arusMax");
    if (currentMaxEl) currentMaxEl.innerText = currentStats.max !== -Infinity ? currentStats.max.toFixed(2) : "0";

    // Voltage
    const avgVoltage = voltageStats.count > 0 ? (voltageStats.sum / voltageStats.count).toFixed(2) : "0";
    
    const voltageEl = document.getElementById("tegangan");
    if (voltageEl) voltageEl.innerText = lastVoltage !== null ? lastVoltage.toFixed(2) : "0";
    
    const voltageAvgEl = document.getElementById("teganganAvg");
    if (voltageAvgEl) voltageAvgEl.innerText = avgVoltage;
    
    const voltageMinEl = document.getElementById("teganganMin");
    if (voltageMinEl) voltageMinEl.innerText = voltageStats.min !== Infinity ? voltageStats.min.toFixed(2) : "0";
    
    const voltageMaxEl = document.getElementById("teganganMax");
    if (voltageMaxEl) voltageMaxEl.innerText = voltageStats.max !== -Infinity ? voltageStats.max.toFixed(2) : "0";

    // Power
    const avgPower = powerStats.count > 0 ? (powerStats.sum / powerStats.count).toFixed(2) : "0";
    
    const powerEl = document.getElementById("daya");
    if (powerEl) powerEl.innerText = lastPower !== null ? lastPower.toFixed(2) : "0";
    
    const powerAvgEl = document.getElementById("dayaAvg");
    if (powerAvgEl) powerAvgEl.innerText = avgPower;
    
    const powerMinEl = document.getElementById("dayaMin");
    if (powerMinEl) powerMinEl.innerText = powerStats.min !== Infinity ? powerStats.min.toFixed(2) : "0";
    
    const powerMaxEl = document.getElementById("dayaMax");
    if (powerMaxEl) powerMaxEl.innerText = powerStats.max !== -Infinity ? powerStats.max.toFixed(2) : "0";
}

function updateMQTTStatus(status) {
    const mqttStatusEl = document.getElementById("mqttStatus");
    if (mqttStatusEl) {
        switch(status) {
            case 'connected':
                mqttStatusEl.innerHTML = "🟢";
                mqttStatusEl.style.color = "green";
                break;
            case 'connecting':
            case 'reconnecting':
                mqttStatusEl.innerHTML = "🟡";
                mqttStatusEl.style.color = "orange";
                break;
            case 'disconnected':
            case 'error':
            default:
                mqttStatusEl.innerHTML = "🔴";
                mqttStatusEl.style.color = "red";
                break;
        }
    }
    
    // Update connection status text if element exists
    const connectionStatusEl = document.getElementById('mqtt-connection-status');
    if (connectionStatusEl) {
        connectionStatusEl.textContent = status.toUpperCase();
        connectionStatusEl.className = `status-${status}`;
    }
}

// =============================================================================
// EVENT LISTENERS & CONTROLS
// =============================================================================
function setupEventListeners() {
    // Toggle Tracking Button
    const toggleBtn = document.getElementById('toggleTrackingBtn');
    if (toggleBtn) {
        toggleBtn.onclick = toggleTracking;
    }

    // Reset Button
    const resetBtn = document.getElementById('resetBtn');
    if (resetBtn) {
        resetBtn.onclick = resetTracking;
    }

    // Save Button
    const saveBtn = document.getElementById('saveBtn');
    if (saveBtn) {
        saveBtn.onclick = saveTrack;
    }

    // Emergency Button
    const emergencyBtn = document.getElementById('emergencyBtn');
    if (emergencyBtn) {
        emergencyBtn.onclick = sendEmergencyCommand;
    }

    // Geofence controls
    setupGeofenceControls();
    
    // Map click for coordinate copying
    if (map) {
        map.on('click', handleMapClick);
    }
}

function toggleTracking() {
    tracking = !tracking;
    
    const btn = document.getElementById('toggleTrackingBtn');
    const status = document.getElementById('trackingStatus');
    
    if (tracking) {
        // Start tracking - MQTT stays connected for position updates
        if (btn) btn.innerText = "Stop Tracking";
        if (status) {
            status.innerHTML = "🟢";
            status.style.color = "green";
        }
        
        // Ensure MQTT is connected
        if (!mqttClient || !mqttClient.connected) {
            initializeMQTT();
        }
        
        console.log('🚁 Flight tracking started - recording path');
    } else {
        // Stop tracking but KEEP MQTT connected for position updates
        if (btn) btn.innerText = "Start Tracking";
        if (status) {
            status.innerHTML = "🔴";
            status.style.color = "red";
        }
        
        console.log('🚁 Flight tracking stopped - aircraft position still monitored');
    }
}

function resetTracking() {
    // Clear track data
    trackPoints = [];
    
    // Remove polyline and recreate
    if (polyline) {
        map.removeLayer(polyline);
    }
    polyline = L.polyline([], { color: 'red' }).addTo(map);
    
    // Remove main marker
    if (marker) {
        map.removeLayer(marker);
        marker = null;
    }
    
    // Remove all history markers
    historyMarkers.forEach(m => map.removeLayer(m));
    historyMarkers = [];
    
    // Reset statistics
    lastPointTime = null;
    totalDistance = 0;
    totalTime = 0;
    lastCurrent = null;
    lastVoltage = null;
    lastPower = null;
    
    // Reset speed stats
    speedStats = {
        avg: 0,
        max: 0,
        min: Infinity,
        sum: 0,
        count: 0
    };
    
    // Reset chart stats
    currentStats = { sum: 0, count: 0, max: 0, min: Infinity };
    voltageStats = { sum: 0, count: 0, max: 0, min: Infinity };
    powerStats = { sum: 0, count: 0, max: 0, min: Infinity };
    
    // Reset charts
    resetCharts();
    
    // Update summary
    updateSummary();
    
    console.log('🔄 Tracking data reset');
    alert("🔄 Semua track, kecepatan, dan statistik sudah direset.");
}

function resetCharts() {
    const charts = ['currentChart', 'voltageChart', 'powerChart'];
    
    charts.forEach(chartName => {
        const chart = window[chartName];
        if (chart && chart.updateSeries) {
            chart.updateSeries([{ data: [] }]);
            
            if (chart.zoomX) {
                chart.zoomX(new Date().getTime() - 60000, new Date().getTime());
            }
        }
    });
}

function saveTrack() {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(trackPoints, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "uav-track.json");
    dlAnchor.click();
    
    console.log('💾 Track data saved');
}

function sendEmergencyCommand() {
    if (!mqttClient || !mqttClient.connected) {
        alert("❌ Tidak terhubung ke MQTT. Mulai tracking terlebih dahulu!");
        return;
    }
    
    if (confirm("⚠️ Apakah Anda yakin ingin mematikan relay secara EMERGENCY?")) {
        mqttClient.publish(MQTT_CONFIG.topics.emergency, "on", { qos: 1 }, (err) => {
            if (!err) {
                alert("✅ Pesan EMERGENCY telah dikirim!");
                console.log('🚨 Emergency command sent');
            } else {
                alert("❌ Gagal mengirim pesan EMERGENCY!");
                console.error('❌ Emergency command error:', err);
            }
        });
    }
}

function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
        if (e.key === 'f') {
            autoFollow = !autoFollow;
            alert(`Auto-follow: ${autoFollow ? 'ON' : 'OFF'}`);
        }
    });
}

function handleMapClick(e) {
    if (!copyCoordMode) return;
    
    const coord = { lat: e.latlng.lat, lng: e.latlng.lng };
    const coordStr = JSON.stringify(coord);
    
    navigator.clipboard.writeText(coordStr).then(() => {
        alert("📋 Copied: " + coordStr);
    }).catch(err => {
        console.error("Clipboard error:", err);
    });
}

// =============================================================================
// GEOFENCE FUNCTIONS
// =============================================================================
function setupGeofenceControls() {
    const drawBtn = document.getElementById('drawGeofenceBtn');
    if (drawBtn) {
        drawBtn.onclick = startDrawingGeofence;
    }
    
    const resetGeofenceBtn = document.getElementById('resetGeofenceBtn');
    if (resetGeofenceBtn) {
        resetGeofenceBtn.onclick = resetGeofence;
    }
    
    const saveGeofenceBtn = document.getElementById('saveGeofenceBtn');
    if (saveGeofenceBtn) {
        saveGeofenceBtn.onclick = saveGeofence;
    }
    
    // Map event listeners for geofencing
    if (map) {
        map.on('contextmenu', finishDrawingGeofence);
    }
}

function startDrawingGeofence() {
    drawing = true;
    geofencePoints = [];
    
    if (geofence) {
        map.removeLayer(geofence);
        geofence = null;
    }
    
    alert('Klik pada peta untuk menandai area geofence.\nKlik kanan untuk selesai.');
    
    // Override map click handler for geofence drawing
    map.off('click');
    map.on('click', function(e) {
        if (!drawing) return;
        
        geofencePoints.push([e.latlng.lat, e.latlng.lng]);
        
        if (geofence) {
            map.removeLayer(geofence);
        }
        geofence = L.polygon(geofencePoints, { color: 'green', fillOpacity: 0.2 }).addTo(map);
    });
}

function finishDrawingGeofence() {
    if (!drawing) return;
    
    if (geofencePoints.length < 3) {
        alert('Minimal 3 titik untuk membuat geofence.');
        return;
    }
    
    drawing = false;
    alert('Geofence selesai dibuat.');
    
    // Restore original map click handler
    map.off('click');
    map.on('click', handleMapClick);
}

function resetGeofence() {
    if (geofence) {
        map.removeLayer(geofence);
        geofence = null;
    }
    
    geofencePoints = [];
    drawing = false;
    
    alert("🔄 Geofence sudah direset.");
}

function saveGeofence() {
    if (!geofencePoints.length) {
        alert('Tidak ada geofence untuk disimpan.');
        return;
    }
    
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(geofencePoints, null, 2));
    const dlAnchor = document.createElement('a');
    dlAnchor.setAttribute("href", dataStr);
    dlAnchor.setAttribute("download", "geofence.json");
    dlAnchor.click();
}

function checkGeofence(latlng) {
    if (!geofence) return;
    
    const isInside = isPointInPolygon(latlng, geofencePoints);
    
    if (isInside !== insideGeofence) {
        insideGeofence = isInside;
        if (!isInside) {
            alert('🚨 Perhatian: UAV keluar dari geofence!');
        } else {
            alert('✅ UAV kembali masuk ke geofence.');
        }
    }
}

function isPointInPolygon(latlng, polygonPoints) {
    const x = latlng[1], y = latlng[0];
    let inside = false;
    
    for (let i = 0, j = polygonPoints.length - 1; i < polygonPoints.length; j = i++) {
        const xi = polygonPoints[i][1], yi = polygonPoints[i][0];
        const xj = polygonPoints[j][1], yj = polygonPoints[j][0];
        
        const intersect = ((yi > y) !== (yj > y)) &&
                          (x < (xj - xi) * (y - yi) / (yj - yi) + xi);
        if (intersect) inside = !inside;
    }
    
    return inside;
}

// =============================================================================
// GLOBAL EXPORTS & INITIALIZATION
// =============================================================================
// Make functions globally available
window.initializeTrackingSystem = initializeTrackingSystem;
window.handleGPSData = handleGPSData;
window.updateSummary = updateSummary;
window.tracking = tracking;
window.lastCurrent = lastCurrent;
window.lastVoltage = lastVoltage;
window.lastPower = lastPower;
window.lastRelayStatus = lastRelayStatus;
window.currentStats = currentStats;
window.voltageStats = voltageStats;
window.powerStats = powerStats;
window.speedStats = speedStats;

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚁 [TRACKING-MQTT] DOM ready, starting initialization...');
    
    // Wait for other scripts to load
    setTimeout(() => {
        console.log('🚁 [TRACKING-MQTT] Initializing tracking system...');
        initializeTrackingSystem();
        
        // Test if map element exists
        const mapElement = document.getElementById('flight-map');
        if (mapElement) {
            console.log('✅ [TRACKING-MQTT] Map container found: flight-map');
        } else {
            console.error('❌ [TRACKING-MQTT] Map container NOT found! Looking for: flight-map');
        }
    }, 2000); // Increased delay to ensure all scripts load
});

console.log('📡 [TRACKING-MQTT] Tracking MQTT module loaded and ready');
