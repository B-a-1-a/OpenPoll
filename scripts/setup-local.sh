#!/bin/bash

# OpenPoll Local Setup Script
# This script deploys contracts and configures the frontend automatically

set -e  # Exit on error

echo "🚀 OpenPoll Local Setup"
echo "======================="
echo ""

# Check if we're in the right directory
if [ ! -f "hardhat.config.js" ]; then
    echo "❌ Error: Please run this script from the OpenPoll root directory"
    exit 1
fi

# Step 1: Deploy contracts
echo "📦 Step 1: Deploying contracts..."
echo ""
npx hardhat run scripts/deploy.js --network localhost

# Step 2: Extract factory address from deployment
echo ""
echo "📝 Step 2: Configuring frontend..."
LATEST_DEPLOYMENT="deployments/localhost-latest.json"

if [ ! -f "$LATEST_DEPLOYMENT" ]; then
    echo "❌ Error: Deployment file not found at $LATEST_DEPLOYMENT"
    exit 1
fi

# Extract factory address using node
FACTORY_ADDRESS=$(node -e "console.log(require('./$LATEST_DEPLOYMENT').factory)")

if [ -z "$FACTORY_ADDRESS" ]; then
    echo "❌ Error: Could not extract factory address"
    exit 1
fi

echo "   Factory Address: $FACTORY_ADDRESS"

# Step 3: Create frontend .env.local
ENV_FILE="frontend/.env.local"
cat > "$ENV_FILE" << EOF
NEXT_PUBLIC_FACTORY_ADDRESS=$FACTORY_ADDRESS
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
EOF

echo "   ✅ Created $ENV_FILE"
echo ""

# Step 4: Show next steps
echo "✅ Setup Complete!"
echo ""
echo "📋 Next Steps:"
echo "   1. Make sure Hardhat node is running in another terminal:"
echo "      npx hardhat node"
echo ""
echo "   2. Start the frontend:"
echo "      cd frontend && npm install && npm run dev"
echo ""
echo "   3. Open http://localhost:3000"
echo ""
echo "🎉 Happy polling!"

