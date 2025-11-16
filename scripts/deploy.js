const { ethers } = require("hardhat");

async function main() {
  console.log("Starting OpenPoll deployment...\n");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "ETH\n");

  // Deploy Semaphore Verifier (using mock for hackathon - in production use real Semaphore verifier)
  console.log("Deploying Semaphore Verifier...");
  const SemaphoreVerifier = await ethers.getContractFactory("SemaphoreVerifier");
  const verifier = await SemaphoreVerifier.deploy();
  await verifier.waitForDeployment();
  const verifierAddress = await verifier.getAddress();
  console.log("✓ Semaphore Verifier deployed to:", verifierAddress);

  // For hackathon, use deployer address as verification service
  // In production, this would be a dedicated service with secure key management
  const verificationServiceAddress = deployer.address;
  console.log("✓ Using verification service address:", verificationServiceAddress);

  // Deploy PollFactory
  console.log("\nDeploying PollFactory...");
  const PollFactory = await ethers.getContractFactory("PollFactory");
  const factory = await PollFactory.deploy(verifierAddress, verificationServiceAddress);
  await factory.waitForDeployment();
  const factoryAddress = await factory.getAddress();
  console.log("✓ PollFactory deployed to:", factoryAddress);

  // Save deployment addresses
  const fs = require('fs');
  const deploymentInfo = {
    network: (await ethers.provider.getNetwork()).name,
    chainId: Number((await ethers.provider.getNetwork()).chainId),
    contracts: {
      SemaphoreVerifier: verifierAddress,
      PollFactory: factoryAddress,
      VerificationService: verificationServiceAddress
    },
    deployer: deployer.address,
    timestamp: new Date().toISOString()
  };

  const deploymentsDir = './deployments';
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  fs.writeFileSync(
    `${deploymentsDir}/deployment-${Date.now()}.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );

  fs.writeFileSync(
    `${deploymentsDir}/latest.json`,
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log("\n✅ Deployment complete!");
  console.log("\nContract addresses saved to ./deployments/latest.json");
  console.log("\nNext steps:");
  console.log("1. Update verification-service/.env with SIGNING_PRIVATE_KEY");
  console.log("2. Start the verification service: npm run verification-service");
  console.log("3. Start the frontend: npm run frontend");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

