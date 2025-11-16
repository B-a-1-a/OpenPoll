const fs = require("fs");
const path = require("path");

console.log("🔍 Verifying OpenPoll Setup...\n");

let hasErrors = false;

// Check root dependencies
console.log("📦 Checking root dependencies...");
if (fs.existsSync(path.join(__dirname, "../node_modules"))) {
  console.log("  ✅ Root node_modules found");
} else {
  console.log("  ❌ Root node_modules not found. Run: npm install");
  hasErrors = true;
}

// Check frontend dependencies
console.log("\n📦 Checking frontend dependencies...");
if (fs.existsSync(path.join(__dirname, "../frontend/node_modules"))) {
  console.log("  ✅ Frontend node_modules found");
} else {
  console.log("  ❌ Frontend node_modules not found. Run: cd frontend && npm install");
  hasErrors = true;
}

// Check contracts
console.log("\n📄 Checking contracts...");
const contracts = ["OpenPoll.sol", "OpenPollFactory.sol"];
contracts.forEach((contract) => {
  if (fs.existsSync(path.join(__dirname, "../contracts", contract))) {
    console.log(`  ✅ ${contract} found`);
  } else {
    console.log(`  ❌ ${contract} not found`);
    hasErrors = true;
  }
});

// Check deployment directory
console.log("\n📁 Checking directories...");
if (fs.existsSync(path.join(__dirname, "../deployments"))) {
  console.log("  ✅ Deployments directory exists");
} else {
  console.log("  ❌ Deployments directory missing");
  hasErrors = true;
}

// Check frontend structure
console.log("\n🎨 Checking frontend structure...");
const frontendDirs = ["app", "components", "lib"];
frontendDirs.forEach((dir) => {
  if (fs.existsSync(path.join(__dirname, "../frontend", dir))) {
    console.log(`  ✅ frontend/${dir} exists`);
  } else {
    console.log(`  ❌ frontend/${dir} missing`);
    hasErrors = true;
  }
});

// Check for .env.local
console.log("\n⚙️  Checking configuration...");
if (fs.existsSync(path.join(__dirname, "../frontend/.env.local"))) {
  console.log("  ✅ frontend/.env.local found");
  const envContent = fs.readFileSync(
    path.join(__dirname, "../frontend/.env.local"),
    "utf8"
  );
  if (envContent.includes("NEXT_PUBLIC_FACTORY_ADDRESS=0x")) {
    console.log("  ✅ Factory address configured");
  } else {
    console.log("  ⚠️  Factory address not set in .env.local");
  }
} else {
  console.log("  ⚠️  frontend/.env.local not found (create after deployment)");
}

// Check for deployment artifacts
const latestDeployment = path.join(__dirname, "../deployments/localhost-latest.json");
if (fs.existsSync(latestDeployment)) {
  console.log("  ✅ Deployment artifacts found");
  const deployment = JSON.parse(fs.readFileSync(latestDeployment, "utf8"));
  console.log(`     Factory: ${deployment.factory}`);
  console.log(`     Semaphore: ${deployment.semaphore}`);
} else {
  console.log("  ℹ️  No deployment artifacts (run deployment script)");
}

// Summary
console.log("\n" + "=".repeat(50));
if (hasErrors) {
  console.log("❌ Setup incomplete. Please fix the errors above.");
  process.exit(1);
} else {
  console.log("✅ Setup verification passed!");
  console.log("\nNext steps:");
  console.log("1. Start Hardhat node: npx hardhat node");
  console.log("2. Deploy contracts: npx hardhat run scripts/deploy.js --network localhost");
  console.log("3. Configure frontend/.env.local with contract addresses");
  console.log("4. Start frontend: cd frontend && npm run dev");
}
console.log("=".repeat(50) + "\n");

