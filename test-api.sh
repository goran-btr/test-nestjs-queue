#!/bin/bash

# Test script za NestJS Queue projekt

PORT=${1:-3000}

echo "=================================="
echo "Testing NestJS Queue API on port $PORT"
echo "=================================="
echo ""

echo "1. Health check:"
curl -s http://localhost:$PORT/health | jq .
echo ""
echo ""

echo "2. Adding job to queue:"
curl -s -X POST http://localhost:$PORT/add-job \
  -H "Content-Type: application/json" \
  -d '{"message": "Test job from script", "timestamp": "'$(date -Iseconds)'"}' | jq .
echo ""
echo ""

echo "3. Waiting 1 second..."
sleep 1
echo ""

echo "4. Queue info:"
curl -s http://localhost:$PORT/queue-info | jq .
echo ""
echo ""

echo "5. Adding 5 more jobs:"
for i in {1..5}; do
  curl -s -X POST http://localhost:$PORT/add-job \
    -H "Content-Type: application/json" \
    -d '{"message": "Batch job '$i'", "timestamp": "'$(date -Iseconds)'"}' > /dev/null
  echo "  Job $i added"
done
echo ""

echo "6. Final queue info:"
curl -s http://localhost:$PORT/queue-info | jq .
echo ""
echo ""

echo "=================================="
echo "Test completed!"
echo "=================================="
