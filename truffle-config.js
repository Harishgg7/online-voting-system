const HDWalletProvider = require('@truffle/hdwallet-provider');
// Replace this with a 12-word mnemonic from one of your Ganache accounts
const mnemonic = "your twelve word mnemonic phrase here"; 

module.exports = {
  // Define where your contracts are located
  contracts_directory: './blockchain', 
  
  networks: {
    // Development network connected to Ganache
    development: {
      host: "127.0.0.1",     // Localhost (Ganache default)
      port: 8545,            // Ganache default port
      network_id: "*",       // Match any network id
    },
    // Optional: If you want to use a specific account from Ganache
    // ganache_cli: {
    //   provider: () => new HDWalletProvider(mnemonic, "http://127.0.0.1:8545"),
    //   network_id: 5777,
    //   gas: 6721975,
    // }
  },

  // Configure Solidity compiler
  compilers: {
    solc: {
      version: "0.8.0",    // Must match the version in your VotingContract.sol
      settings: {
        optimizer: {
          enabled: true,
          runs: 200
        },
      }
    }
  }
};