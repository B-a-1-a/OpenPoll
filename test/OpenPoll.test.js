const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time } = require("@nomicfoundation/hardhat-network-helpers");

describe("OpenPoll", function () {
  let semaphore;
  let factory;
  let poll;
  let owner;
  let voter1;
  let voter2;
  let groupId;

  const question = "What is your favorite color?";
  const options = ["Red", "Blue", "Green"];
  
  beforeEach(async function () {
    [owner, voter1, voter2] = await ethers.getSigners();

    // Deploy Semaphore
    const Semaphore = await ethers.getContractFactory("Semaphore");
    semaphore = await Semaphore.deploy();
    await semaphore.waitForDeployment();

    // Deploy Factory
    const OpenPollFactory = await ethers.getContractFactory("OpenPollFactory");
    factory = await OpenPollFactory.deploy(await semaphore.getAddress());
    await factory.waitForDeployment();

    // Create a poll
    const startTime = Math.floor(Date.now() / 1000);
    const endTime = startTime + 3600; // 1 hour from now

    const tx = await factory.createPoll(question, options, startTime, endTime);
    const receipt = await tx.wait();

    // Get poll address and groupId from event
    const event = receipt.logs.find(log => {
      try {
        return factory.interface.parseLog(log).name === "PollCreated";
      } catch {
        return false;
      }
    });

    const parsedEvent = factory.interface.parseLog(event);
    const pollAddress = parsedEvent.args.pollAddress;
    groupId = parsedEvent.args.groupId;

    poll = await ethers.getContractAt("OpenPoll", pollAddress);
  });

  describe("Poll Creation", function () {
    it("Should create a poll with correct parameters", async function () {
      const pollInfo = await poll.getPollInfo();
      expect(pollInfo._question).to.equal(question);
      expect(pollInfo._optionsCount).to.equal(options.length);
      expect(pollInfo._state).to.equal(1); // Active
    });

    it("Should have correct options", async function () {
      for (let i = 0; i < options.length; i++) {
        expect(await poll.getOption(i)).to.equal(options[i]);
      }
    });

    it("Should track polls in factory", async function () {
      const pollsCount = await factory.getPollsCount();
      expect(pollsCount).to.equal(1);
      
      const polls = await factory.getPolls();
      expect(polls[0]).to.equal(await poll.getAddress());
    });
  });

  describe("Joining Poll", function () {
    it("Should allow users to join the poll", async function () {
      const identityCommitment = ethers.toBigInt(ethers.randomBytes(32));
      
      await expect(poll.connect(voter1).joinPoll(identityCommitment))
        .to.emit(poll, "VoterJoined")
        .withArgs(groupId, identityCommitment);
    });

    it("Should not allow joining after poll ends", async function () {
      const pollInfo = await poll.getPollInfo();
      await time.increaseTo(pollInfo._endTime + 1n);

      const identityCommitment = ethers.toBigInt(ethers.randomBytes(32));
      
      await expect(
        poll.connect(voter1).joinPoll(identityCommitment)
      ).to.be.revertedWith("Poll has ended");
    });
  });

  describe("Poll Closing", function () {
    it("Should allow creator to close poll after end time", async function () {
      const pollInfo = await poll.getPollInfo();
      await time.increaseTo(pollInfo._endTime + 1n);

      await expect(poll.connect(owner).closePoll())
        .to.emit(poll, "PollClosed")
        .withArgs(groupId, 0);

      const updatedInfo = await poll.getPollInfo();
      expect(updatedInfo._state).to.equal(2); // Closed
    });

    it("Should not allow non-creator to close poll", async function () {
      const pollInfo = await poll.getPollInfo();
      await time.increaseTo(pollInfo._endTime + 1n);

      await expect(
        poll.connect(voter1).closePoll()
      ).to.be.revertedWith("Only creator can call this");
    });
  });

  describe("Results", function () {
    it("Should return zero votes initially", async function () {
      const results = await poll.getResults();
      expect(results.length).to.equal(options.length);
      for (let i = 0; i < results.length; i++) {
        expect(results[i]).to.equal(0);
      }
    });
  });

  describe("Factory", function () {
    it("Should not create poll with invalid parameters", async function () {
      const startTime = Math.floor(Date.now() / 1000);
      
      // Invalid: end time before start time
      await expect(
        factory.createPoll(question, options, startTime, startTime - 100)
      ).to.be.revertedWith("Invalid time range");

      // Invalid: only one option
      await expect(
        factory.createPoll(question, ["Single"], startTime, startTime + 3600)
      ).to.be.revertedWith("Must have at least 2 options");
    });
  });
});

