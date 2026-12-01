#!/bin/bash
echo "Starting Angular Development Server..."
echo ""
echo "Server will be accessible on your network at:"
echo "  http://YOUR_IP_ADDRESS:4200"
echo ""
echo "To find your IP address, run: ifconfig (Linux/Mac) or ipconfig (Windows)"
echo ""
npx ng serve --host 0.0.0.0 --open