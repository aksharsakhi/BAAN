#!/bin/bash

# BAAN Storage Node Setup Script
# Usage: ./setup.sh

echo "🚀 Setting up BAAN Storage Node..."

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js v18 or higher."
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'.' -f1 | sed 's/v//')
if [ "$NODE_VERSION" -lt 18 ]; then
    echo "❌ Node.js version must be 18 or higher. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js $(node -v) detected"

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Create .env file if it doesn't exist
if [ ! -f ".env" ]; then
    echo "📝 Creating .env file..."
    cat > .env << EOF
# BAAN Storage Node Configuration
SUPABASE_URL=https://flfzdjwxmkrnqxzeyheq.supabase.co
SUPABASE_ANON_KEY=sb_publishable_Ee2D3nxSSycSSQD0mJH5sw_20hUE4fF
EOF
    echo "✅ .env file created with default Supabase credentials"
else
    echo "✅ .env file already exists"
fi

echo ""
echo "🎉 Setup complete!"
echo "To start the node, run: npm start"
echo "For development mode: npm run dev"

