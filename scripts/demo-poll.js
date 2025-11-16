const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("Creating demo poll...");

  // Load deployment info
  const deploymentPath = path.join(__dirname, "../deployments/localhost-latest.json");
  if (!fs.existsSync(deploymentPath)) {
    console.error("Deployment info not found. Run deploy.js first.");
    process.exit(1);
  }

  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
  
  const [creator] = await ethers.getSigners();
  console.log("Creating poll with account:", creator.address);

  // Get factory contract
  const factory = await ethers.getContractAt("OpenPollFactory", deployment.factory);

  // Create a demo poll
  const question = "Should we implement universal basic income?";
  const options = ["Yes", "No", "Needs more research"];
  const startTime = Math.floor(Date.now() / 1000); // Now
  const endTime = startTime + (7 * 24 * 60 * 60); // 7 days from now

  console.log("\nCreating poll:");
  console.log("Question:", question);
  console.log("Options:", options);
  console.log("Start:", new Date(startTime * 1000).toISOString());
  console.log("End:", new Date(endTime * 1000).toISOString());

  const tx = await factory.createPoll(question, options, startTime, endTime);
  const receipt = await tx.wait();

  // Get the poll address from events
  const event = receipt.logs.find(log => {
    try {
      return factory.interface.parseLog(log).name === "PollCreated";
    } catch {
      return false;
    }
  });

  if (event) {
    const parsedEvent = factory.interface.parseLog(event);
    const pollAddress = parsedEvent.args.pollAddress;
    const groupId = parsedEvent.args.groupId;
    
    console.log("\n✅ Demo poll created!");
    console.log("Poll address:", pollAddress);
    console.log("Group ID:", groupId.toString());
    
    // Save demo poll info
    const demoPollInfo = {
      pollAddress,
      groupId: groupId.toString(),
      question,
      options,
      startTime,
      endTime,
      creator: creator.address,
    };
    
    fs.writeFileSync(
      path.join(__dirname, "../deployments/demo-poll.json"),
      JSON.stringify(demoPollInfo, null, 2)
    );
    
    console.log("Demo poll info saved!");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

