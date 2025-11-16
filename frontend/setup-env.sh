#!/bin/bash
# Quick script to setup .env.local

cat > .env.local << EOF
NEXT_PUBLIC_FACTORY_ADDRESS=0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_RPC_URL=http://127.0.0.1:8545
EOF

echo "✅ .env.local created successfully!"
cat .env.local

