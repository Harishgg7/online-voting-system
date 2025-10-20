import json
from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware  # FIXED: Updated import for web3.py v7.x
import os
from web3.exceptions import ContractLogicError



# --- BLOCKCHAIN CONFIGURATION (Based on your successful deployment) ---
# 1. Contract Address obtained from 'truffle migrate' output
CONTRACT_ADDRESS = '0xF11380a81053a85465B3472A335C06C30F9b0935' 



# 2. Ganache RPC URL
GANACHE_URL = 'http://127.0.0.1:8545' 



# 3. Path to the compiled contract ABI file
# Adjusted path relative to 'backend/' directory (assumes 'build' is in the project root)
ABI_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'build', 'contracts', 'VotingContract.json')



# 4. The Admin/Owner Account (the first account in Ganache, used for deployment)
ADMIN_ACCOUNT_ADDRESS = '0x594300D089cDf40B43EA056406bA163685f3A634' 
# 5. Raw hex private key of the admin account (0x removed, converted to bytes in class)
ADMIN_PRIVATE_KEY_HEX = 'e932932456b7178ca623e1a2308651091fe1a3d8ec7715c100a68092444af612' 



# --- LOAD ABI ---
try:
    with open(ABI_PATH, 'r') as f:
        contract_json = json.load(f)
        CONTRACT_ABI = contract_json['abi']
except FileNotFoundError:
    # Raise a specific error if the compiled artifact is missing
    raise FileNotFoundError(f"Error: VotingContract.json not found at {ABI_PATH}. Did you run 'truffle compile'?")




class BlockchainController:
    def __init__(self):
        # 1. Connect to Web3 provider (Ganache)
        self.w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
        
        # Check connection implicitly (will raise ConnectionError if failed)
        if not self.w3.is_connected():
            raise ConnectionError(f"Web3 failed to connect to RPC endpoint: {GANACHE_URL}")


        # 2. Handle PoA (Proof-of-Authority) consensus if using Ganache/Geth
        # FIXED: Using the updated middleware for web3.py v7.x - must instantiate the class
        self.w3.middleware_onion.inject(ExtraDataToPOAMiddleware, layer=0)
        
        # 3. Contract setup
        self.contract = self.w3.eth.contract(address=CONTRACT_ADDRESS, abi=CONTRACT_ABI)
        
        # 4. Private Key conversion (for signing transactions)
        self.admin_private_key = bytes.fromhex(ADMIN_PRIVATE_KEY_HEX)
        self.admin_address = self.w3.to_checksum_address(ADMIN_ACCOUNT_ADDRESS)



    # --- HELPER FUNCTION FOR TRANSACTION HANDLING ---
    def _send_signed_transaction(self, tx_build):
        """Signs and sends a transaction using the Admin/Owner account."""
        tx_build.update({
            'from': self.admin_address,
            'nonce': self.w3.eth.get_transaction_count(self.admin_address),
            # Gas is estimated dynamically or use a safe fixed value for Ganache
            'gas': 300000 
        })


        signed_tx = self.w3.eth.account.sign_transaction(tx_build, private_key=self.admin_private_key)
        tx_hash = self.w3.eth.send_raw_transaction(signed_tx.raw_transaction)
        
        # Wait for the transaction to be mined and confirmed
        receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash)


        if receipt['status'] == 0:
            # Transaction reverted on the blockchain (Solidity require failed)
            # Fetch and raise the specific revert reason if possible
            raise ContractLogicError("Transaction reverted by the smart contract.")


        return self.w3.to_hex(tx_hash)



    # --- WRITE FUNCTION: CAST VOTE ---
    def cast_vote(self, voter_hash: str, candidate_id: int) -> str:
        """Records a vote on the blockchain."""
        
        # Convert voter_hash (0x-prefixed hex string) to bytes32 format for Web3.py
        voter_id_bytes = Web3.to_bytes(hexstr=voter_hash)
        
        tx_build = self.contract.functions.castVote(voter_id_bytes, candidate_id).build_transaction({})
        
        # _send_signed_transaction handles the signing, nonce, gas, and sending
        return self._send_signed_transaction(tx_build)



    # --- WRITE FUNCTION: ADD CANDIDATE (onlyOwner) ---
    def add_candidate(self, name: str) -> str:
        """Registers a new candidate. Must be called by the contract owner/admin."""
        
        tx_build = self.contract.functions.addCandidate(name).build_transaction({})


        # _send_signed_transaction handles all steps
        return self._send_signed_transaction(tx_build)



    # --- READ FUNCTION: GET CANDIDATE COUNT ---
    def get_candidate_count(self) -> int:
        """Reads the total number of registered candidates from the blockchain."""
        # .call() is a read operation and requires no transaction
        return self.contract.functions.candidatesCount().call()
