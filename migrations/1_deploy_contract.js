const VotingContract = artifacts.require("VotingContract");

module.exports = function (deployer) {
  // Deploy the contract
  deployer.deploy(VotingContract);
};