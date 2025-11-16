const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Deploying OpenPoll contracts...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", (await ethers.provider.getBalance(deployer.address)).toString());

  // Deploy OpenPollFactory
  console.log("\nDeploying OpenPollFactory...");
  const OpenPollFactory = await ethers.getContractFactory("OpenPollFactory");
  const factory = await OpenPollFactory.deploy();
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log("OpenPollFactory deployed to:", factoryAddress);

  // Save deployment info
  const deploymentInfo = {
    network: network.name,
    factory: factoryAddress,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
  };

  // Save to JSON file
  const deploymentPath = path.join(__dirname, "../deployments");
  if (!fs.existsSync(deploymentPath)) {
    fs.mkdirSync(deploymentPath, { recursive: true });
  }

  const filename = `${network.name}-${Date.now()}.json`;
  fs.writeFileSync(
    path.join(deploymentPath, filename),
    JSON.stringify(deploymentInfo, null, 2)
  );

  // Also save as latest
  fs.writeFileSync(
    path.join(deploymentPath, `${network.name}-latest.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\n✅ Deployment complete!");
  console.log("Deployment info saved to:", path.join(deploymentPath, filename));

  // Save contract addresses for frontend
  const frontendContractsPath = path.join(__dirname, "../frontend/lib/contracts");
  if (!fs.existsSync(frontendContractsPath)) {
    fs.mkdirSync(frontendContractsPath, { recursive: true });
  }

  const contractsConfig = {
    factoryAddress,
    chainId: network.config.chainId,
    networkName: network.name,
  };

  fs.writeFileSync(
    path.join(frontendContractsPath, "addresses.json"),
    JSON.stringify(contractsConfig, null, 2)
  );

  console.log("Contract addresses saved for frontend!");

  return { factory };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

