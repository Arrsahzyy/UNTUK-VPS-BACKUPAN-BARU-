#!/bin/bash

##############################################################################
# UAV Dashboard - Health Check Script
# KRTI 2025
#
# Usage: ./health-check.sh
# 
# This script checks:
#   - Application status (PM2)
#   - Server responsiveness (HTTP/HTTPS)
#   - SSL certificate validity
#   - MQTT connection status
#   - Disk space
#   - Memory usage
#   - Log errors
##############################################################################

set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# Configuration
DOMAIN="swarnakasaiteratd.tech"
APP_NAME="uav-dashboard"
PORT=3003

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}UAV Dashboard - Health Check${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Function to check status
check_status() {
    if [ $1 -eq 0 ]; then
        echo -e "${GREEN}✅ $2${NC}"
        return 0
    else
        echo -e "${RED}❌ $2${NC}"
        return 1
    fi
}

ERRORS=0

# 1. Check PM2 Status
echo -e "${YELLOW}[1/9] Checking PM2 application status...${NC}"
if pm2 describe $APP_NAME > /dev/null 2>&1; then
    STATUS=$(pm2 jlist | jq -r ".[] | select(.name==\"$APP_NAME\") | .pm2_env.status")
    if [ "$STATUS" == "online" ]; then
        check_status 0 "PM2: $APP_NAME is running"
        
        # Get uptime
        UPTIME=$(pm2 jlist | jq -r ".[] | select(.name==\"$APP_NAME\") | .pm2_env.pm_uptime")
        UPTIME_HUMAN=$(date -d @$(($UPTIME/1000)) -u +%H:%M:%S)
        echo -e "   Uptime: $UPTIME_HUMAN"
        
        # Get memory usage
        MEMORY=$(pm2 jlist | jq -r ".[] | select(.name==\"$APP_NAME\") | .monit.memory")
        MEMORY_MB=$((MEMORY / 1024 / 1024))
        echo -e "   Memory: ${MEMORY_MB} MB"
    else
        check_status 1 "PM2: $APP_NAME status is $STATUS"
        ((ERRORS++))
    fi
else
    check_status 1 "PM2: $APP_NAME not found"
    ((ERRORS++))
fi
echo ""

# 2. Check HTTP/HTTPS Accessibility
echo -e "${YELLOW}[2/9] Checking HTTP accessibility...${NC}"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:$PORT || echo "000")
if [ "$HTTP_CODE" == "200" ] || [ "$HTTP_CODE" == "302" ]; then
    check_status 0 "HTTP: localhost:$PORT responding ($HTTP_CODE)"
else
    check_status 1 "HTTP: localhost:$PORT not responding ($HTTP_CODE)"
    ((ERRORS++))
fi
echo ""

# 3. Check HTTPS (if domain configured)
echo -e "${YELLOW}[3/9] Checking HTTPS accessibility...${NC}"
if command -v curl &> /dev/null; then
    HTTPS_CODE=$(curl -s -o /dev/null -w "%{http_code}" https://$DOMAIN --max-time 10 || echo "000")
    if [ "$HTTPS_CODE" == "200" ] || [ "$HTTPS_CODE" == "302" ]; then
        check_status 0 "HTTPS: $DOMAIN responding ($HTTPS_CODE)"
    else
        check_status 1 "HTTPS: $DOMAIN not responding ($HTTPS_CODE)"
        ((ERRORS++))
    fi
else
    echo -e "${YELLOW}⚠️  curl not installed, skipping HTTPS check${NC}"
fi
echo ""

# 4. Check SSL Certificate
echo -e "${YELLOW}[4/9] Checking SSL certificate...${NC}"
if [ -f /etc/letsencrypt/live/$DOMAIN/fullchain.pem ]; then
    EXPIRY_DATE=$(openssl x509 -enddate -noout -in /etc/letsencrypt/live/$DOMAIN/fullchain.pem | cut -d= -f2)
    EXPIRY_EPOCH=$(date -d "$EXPIRY_DATE" +%s)
    NOW_EPOCH=$(date +%s)
    DAYS_LEFT=$(( ($EXPIRY_EPOCH - $NOW_EPOCH) / 86400 ))
    
    if [ $DAYS_LEFT -gt 30 ]; then
        check_status 0 "SSL: Certificate valid for $DAYS_LEFT days"
    elif [ $DAYS_LEFT -gt 7 ]; then
        echo -e "${YELLOW}⚠️  SSL: Certificate expires in $DAYS_LEFT days (renew soon)${NC}"
    else
        echo -e "${RED}❌ SSL: Certificate expires in $DAYS_LEFT days (URGENT RENEWAL)${NC}"
        ((ERRORS++))
    fi
else
    echo -e "${YELLOW}⚠️  SSL certificate not found (might not be configured yet)${NC}"
fi
echo ""

# 5. Check Nginx Status
echo -e "${YELLOW}[5/9] Checking Nginx status...${NC}"
if systemctl is-active --quiet nginx; then
    check_status 0 "Nginx: Running"
    
    # Test Nginx config
    if sudo nginx -t > /dev/null 2>&1; then
        echo -e "${GREEN}   Config: Valid${NC}"
    else
        echo -e "${RED}   Config: Invalid${NC}"
        ((ERRORS++))
    fi
else
    check_status 1 "Nginx: Not running"
    ((ERRORS++))
fi
echo ""

# 6. Check Disk Space
echo -e "${YELLOW}[6/9] Checking disk space...${NC}"
DISK_USAGE=$(df -h / | awk 'NR==2 {print $5}' | sed 's/%//')
DISK_AVAIL=$(df -h / | awk 'NR==2 {print $4}')

if [ $DISK_USAGE -lt 80 ]; then
    check_status 0 "Disk: ${DISK_USAGE}% used, ${DISK_AVAIL} available"
elif [ $DISK_USAGE -lt 90 ]; then
    echo -e "${YELLOW}⚠️  Disk: ${DISK_USAGE}% used, ${DISK_AVAIL} available (consider cleanup)${NC}"
else
    echo -e "${RED}❌ Disk: ${DISK_USAGE}% used, ${DISK_AVAIL} available (CRITICAL!)${NC}"
    ((ERRORS++))
fi
echo ""

# 7. Check Memory Usage
echo -e "${YELLOW}[7/9] Checking memory usage...${NC}"
MEMORY_TOTAL=$(free -m | awk 'NR==2 {print $2}')
MEMORY_USED=$(free -m | awk 'NR==2 {print $3}')
MEMORY_FREE=$(free -m | awk 'NR==2 {print $4}')
MEMORY_PERCENT=$(( 100 * MEMORY_USED / MEMORY_TOTAL ))

if [ $MEMORY_PERCENT -lt 80 ]; then
    check_status 0 "Memory: ${MEMORY_PERCENT}% used (${MEMORY_USED}MB / ${MEMORY_TOTAL}MB)"
elif [ $MEMORY_PERCENT -lt 90 ]; then
    echo -e "${YELLOW}⚠️  Memory: ${MEMORY_PERCENT}% used (${MEMORY_USED}MB / ${MEMORY_TOTAL}MB)${NC}"
else
    echo -e "${RED}❌ Memory: ${MEMORY_PERCENT}% used (${MEMORY_USED}MB / ${MEMORY_TOTAL}MB - HIGH!)${NC}"
    ((ERRORS++))
fi
echo ""

# 8. Check Application Logs for Errors
echo -e "${YELLOW}[8/9] Checking recent errors in logs...${NC}"
ERROR_COUNT=$(pm2 logs $APP_NAME --err --lines 100 --nostream 2>/dev/null | grep -i "error\|exception\|failed" | wc -l)

if [ $ERROR_COUNT -eq 0 ]; then
    check_status 0 "Logs: No recent errors"
elif [ $ERROR_COUNT -lt 5 ]; then
    echo -e "${YELLOW}⚠️  Logs: $ERROR_COUNT error(s) in last 100 lines${NC}"
else
    echo -e "${RED}❌ Logs: $ERROR_COUNT errors in last 100 lines (investigate!)${NC}"
    ((ERRORS++))
    echo -e "${YELLOW}   Recent errors:${NC}"
    pm2 logs $APP_NAME --err --lines 5 --nostream 2>/dev/null | tail -5
fi
echo ""

# 9. Check MQTT Connection (from logs)
echo -e "${YELLOW}[9/9] Checking MQTT connection status...${NC}"
MQTT_STATUS=$(pm2 logs $APP_NAME --lines 50 --nostream 2>/dev/null | grep -i "mqtt" | tail -1)

if echo "$MQTT_STATUS" | grep -qi "connected\|subscribed"; then
    check_status 0 "MQTT: Connected to broker"
    echo -e "   ${MQTT_STATUS}"
elif echo "$MQTT_STATUS" | grep -qi "error\|failed\|disconnected"; then
    echo -e "${RED}❌ MQTT: Connection issue detected${NC}"
    echo -e "   ${MQTT_STATUS}"
    ((ERRORS++))
else
    echo -e "${YELLOW}⚠️  MQTT: Status unclear (check logs manually)${NC}"
fi
echo ""

# Summary
echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}Health Check Summary${NC}"
echo -e "${BLUE}========================================${NC}"

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ All checks passed! Dashboard is healthy.${NC}"
    exit 0
elif [ $ERRORS -lt 3 ]; then
    echo -e "${YELLOW}⚠️  $ERRORS warning(s) found. Dashboard operational but needs attention.${NC}"
    exit 1
else
    echo -e "${RED}❌ $ERRORS critical issue(s) found! Immediate action required.${NC}"
    exit 2
fi
