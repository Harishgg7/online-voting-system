import json
from web3 import Web3
from web3.middleware import ExtraDataToPOAMiddleware
from web3.exceptions import ContractLogicError
import os
from typing import Optional

# --- BLOCKCHAIN CONFIGURATION ---
CONTRACT_ADDRESS = '0xF11380a81053a85465B3472A335C06C30F9b0935' # TEMPORARY - Update this after redeployment
GANACHE_URL = 'http://127.0.0.1:8545' 
ADMIN_ACCOUNT_ADDRESS = '0x26861aea42e75988c66F2760E352b35FeD76E516' 
ADMIN_PRIVATE_KEY_HEX = 'b6fd71095a82a0727090b1af495cc7fcef88176e9eab06220a207fa8d8883bdb'

# Path to the compiled contract ABI file
ABI_PATH = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'build', 'contracts', 'VotingContract.json')

# Placeholder for ABI and JSON content
CONTRACT_ABI: Optional[list] = None
CONTRACT_JSON: Optional[dict] = None

# --- ABI LOADING (Now delayed and handled gracefully) ---
def _load_contract_artifacts():
    """Loads ABI and contract data, raising error only when called."""
    global CONTRACT_ABI, CONTRACT_JSON
    if CONTRACT_ABI is not None:
        return
    
    try:
        with open(ABI_PATH, 'r') as f:
            CONTRACT_JSON = json.load(f)
            CONTRACT_ABI = CONTRACT_JSON.get('abi')
            if CONTRACT_ABI is None:
                 raise ValueError("ABI is missing in the JSON file.")
    except FileNotFoundError as e:
        # Raise a ConnectionError to be caught by the service file's handler
        raise ConnectionError(f"ABI file not found at {ABI_PATH}. Did you run 'truffle compile'?") from e
    except Exception as e:
        raise ConnectionError(f"Error loading contract artifacts: {e}") from e

class BlockchainController:
    def __init__(self):
        # 0. Load artifacts immediately upon instantiation
        _load_contract_artifacts() 
        
        print(f"[Blockchain] Attempting to connect to Ganache at {GANACHE_URL}...")
        
        # 1. Connect to Web3 provider (Ganache)
        self.w3 = Web3(Web3.HTTPProvider(GANACHE_URL))
        
        # Check connection immediately
        if not self.w3.is_connected():
            raise ConnectionError(f"Web3 failed to connect to RPC endpoint: {GANACHE_URL}. Is Ganache running?")
        
        print(f"[Blockchain] Connected to Ganache successfully")
        
        # 2. Handle PoA (Proof-of-Authority) consensus
        self.w3.middleware_onion.inject(
            ExtraDataToPOAMiddleware, 
            name="extradata_to_poa",
            layer=0
        )
        print(f"[Blockchain] POA middleware injected")
        
        # 3. Verify contract address and load ABI
        if not Web3.is_address(CONTRACT_ADDRESS):
            raise ValueError(f"Invalid contract address: {CONTRACT_ADDRESS}")
        
        contract_address_checksum = self.w3.to_checksum_address(CONTRACT_ADDRESS)
        
        # 4. Contract setup (using the globally loaded ABI)
        self.contract = self.w3.eth.contract(
            address=contract_address_checksum, 
            abi=CONTRACT_ABI
        )
        print(f"[Blockchain] Contract loaded at {contract_address_checksum}")
        
        # 5. Private Key conversion (for signing transactions)
        self.admin_private_key = bytes.fromhex(ADMIN_PRIVATE_KEY_HEX)
        self.admin_address = self.w3.to_checksum_address(ADMIN_ACCOUNT_ADDRESS)
        
        # 6. Verify admin account has funds
        balance = self.w3.eth.get_balance(self.admin_address)
        print(f"[Blockchain] Admin account balance: {self.w3.from_wei(balance, 'ether')} ETH")
        
        if balance == 0:
            raise ValueError(f"Admin account {self.admin_address} has zero balance!")
        
        print(f"[Blockchain] Initialization complete")

    # --- HELPER FUNCTION FOR TRANSACTION HANDLING ---
    def _send_signed_transaction(self, tx_build):
        """Signs and sends a transaction using the Admin/Owner account."""
        try:
            tx_build.update({
                'from': self.admin_address,
                'nonce': self.w3.eth.get_transaction_count(self.admin_address),
                'gas': 300000 
            })

            signed_tx = self.w3.eth.account.sign_transaction(tx_build, private_key=self.admin_private_key)
            tx_hash = self.w3.eth.send_raw_transaction(signed_tx.raw_transaction)
            
            print(f"[Blockchain] Transaction sent: {self.w3.to_hex(tx_hash)}")
            
            receipt = self.w3.eth.wait_for_transaction_receipt(tx_hash)

            if receipt['status'] == 0:
                # Use the built-in contract logic error for clarity
                raise ContractLogicError("Transaction reverted by the smart contract.")

            print(f"[Blockchain] Transaction confirmed in block {receipt['blockNumber']}")
            return self.w3.to_hex(tx_hash)
            
        except ContractLogicError as e:
            print(f"[Blockchain] Contract logic error: {e}")
            raise
        except Exception as e:
            print(f"[Blockchain] Transaction failed: {e}")
            raise

    # --- WRITE FUNCTION: CAST VOTE ---
    def cast_vote(self, voter_hash: str, candidate_id: int) -> str:
        """Records a vote on the blockchain."""
        print(f"[Blockchain] Casting vote - Voter hash: {voter_hash[:10]}..., Candidate: {candidate_id}")
        
        voter_id_bytes = Web3.to_bytes(hexstr=voter_hash)
        tx_build = self.contract.functions.castVote(voter_id_bytes, candidate_id).build_transaction({})
        
        return self._send_signed_transaction(tx_build)

    # --- WRITE FUNCTION: ADD CANDIDATE (onlyOwner) ---
    def add_candidate(self, name: str) -> str:
        """Registers a new candidate. Must be called by the contract owner/admin."""
        print(f"[Blockchain] Adding candidate: {name}")
        
        tx_build = self.contract.functions.addCandidate(name).build_transaction({})
        return self._send_signed_transaction(tx_build)

    # --- READ FUNCTION: GET CANDIDATE COUNT ---
    def get_candidate_count(self) -> int:
        """Reads the total number of registered candidates from the blockchain."""
        count = self.contract.functions.candidatesCount().call()
        print(f"[Blockchain] Current candidate count: {count}")
        return count
