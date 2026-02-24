#!/bin/bash

# 1. Define a Help Function
usage() {
    echo "Usage: $0 [-h] [-a] [-b]"
    echo "  -h   Help (I will explain this slowly to you)"
    echo "  -a   Activate the 'Awesome' protocol"
    echo "  -b   Release the 'Business' Badgers"
    exit 1
}

# 2. Check if no arguments were provided at all
if [ $# -eq 0 ]; then
    echo "Error: You didn't give me any flags!"
    echo "Try running: $0 -h"
    exit 1
fi

# 3. The Main Loop (getopts)
while getopts "hab" opt; do
    case ${opt} in
        h)
            echo "--- HELP MENU ---"
            usage
            ;;
        a)
            echo "--------------------------------"
            echo "Processing flag -a..."
            echo "Status: Attempting to divide by zero."
            echo "Result: The universe survived. Awesome mode enabled."
            echo "--------------------------------"
            ;;
        b)
            echo "--------------------------------"
            echo "Processing flag -b..."
            echo "Status: Converting caffeine into code."
            echo "Result: 404 Sleep Not Found. Business Badgers deployed."
            echo "--------------------------------"
            ;;
        \?)
            echo "Invalid Option: -$OPTARG"
            usage
            ;;
    esac
done