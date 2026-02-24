#!/bin/bash

# Configuration
PROJECT_ROOT=$(pwd)/telegram-dashboard
SERVER_DIR="$PROJECT_ROOT/server"
CLIENT_DIR="$PROJECT_ROOT/client"
PID_FILE="$PROJECT_ROOT/.pids"
PORT=5001

# Function to start the server (Production Mode)
start_server() {
    echo "Starting TeleBot System (Production Mode)..."
    
    # Load NVM
    export NVM_DIR="$HOME/.nvm"
    if [ -s "$NVM_DIR/nvm.sh" ]; then
        . "$NVM_DIR/nvm.sh"
        nvm use 20 --silent || echo "Warning: Failed to switch to Node 20. Using system default."
    else
        echo "Warning: NVM not found at $NVM_DIR/nvm.sh. Using system node."
    fi
    
    # Ensure project exists
    if [ ! -d "$PROJECT_ROOT" ]; then
        echo "Error: Project directory not found at $PROJECT_ROOT"
        exit 1
    fi

    # Check for build
    if [ ! -d "$CLIENT_DIR/dist" ]; then
        echo "Build not found. Building frontend..."
        build_app
    fi

    # Start Server
    echo "Starting Node.js server..."
    cd "$SERVER_DIR"
    # Use nohup to keep running after shell closes
    nohup env PORT=$PORT node index.js > server.log 2>&1 &
    SERVER_PID=$!
    echo "Server started (PID: $SERVER_PID)"

    # Save PID
    echo "$SERVER_PID" > "$PID_FILE"
    
    # Get IP address
    IP_ADDR=$(hostname -I | awk '{print $1}')
    if [ -z "$IP_ADDR" ]; then
        IP_ADDR="localhost"
    fi

    echo ""
    echo "============================================================"
    echo "   ✅ TeleBot is LIVE!"
    echo "   👉 Access Dashboard: http://$IP_ADDR:$PORT"
    echo "============================================================"
}

# Function to stop the server
stop_server() {
    echo "Stopping application..."
    if [ -f "$PID_FILE" ]; then
        while read pid; do
            if kill -0 "$pid" 2>/dev/null; then
                echo "Killing PID $pid"
                kill "$pid"
            fi
        done < "$PID_FILE"
        rm "$PID_FILE"
    fi
    
    # Aggressive cleanup
    pkill -f "node index.js" || true
    # Vite is no longer used in production, but kill just in case
    pkill -f "vite" || true
    
    echo "Application stopped."
}

# Function to reset configuration
reset_app() {
    echo "Resetting application configuration..."
    stop_server
    
    SETTINGS_FILE="$PROJECT_ROOT/data/settings.json"
    if [ -f "$SETTINGS_FILE" ]; then
        rm "$SETTINGS_FILE"
        echo "Deleted settings.json"
    else
        echo "settings.json not found"
    fi
    
    echo "Reset complete. You can now start the server and run setup again."
}

# Function to cleanup artifacts
cleanup() {
    echo "Cleaning up build artifacts and logs..."
    stop_server
    
    rm -rf "$CLIENT_DIR/dist"
    rm -rf "$CLIENT_DIR/node_modules"
    rm -rf "$SERVER_DIR/node_modules"
    rm -f "$SERVER_DIR/server.log"
    rm -f "$CLIENT_DIR/client.log"
    
    echo "Cleanup complete."
}

# Function to build
build_app() {
    echo "Building application..."
    
    # Load NVM
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"
    nvm use 20 --silent || true
    
    echo "Installing server dependencies..."
    cd "$SERVER_DIR" && npm install
    
    echo "Installing client dependencies..."
    cd "$CLIENT_DIR" && npm install
    
    echo "Building client..."
    npm run build
    
    echo "Build complete."
}

# Argument parsing
case "$1" in
    --start-server)
        start_server
        ;;
    --stop-server)
        stop_server
        ;;
    --reset)
        reset_app
        ;;
    --cleanup)
        cleanup
        ;;
    --build)
        build_app
        ;;
    *)
        echo "Usage: $0 {--start-server|--stop-server|--reset|--cleanup|--build}"
        exit 1
        ;;
esac
